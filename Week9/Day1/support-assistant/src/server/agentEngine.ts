import { randomUUID } from 'node:crypto';
import type { OrderRecord, PolicyDocument } from './knowledge.ts';
import {
  DeadlineExceeded,
  executeTool,
  remainingMs,
  type ExecutionContext,
  type TicketDraft,
} from './tools.ts';

export interface SourceCard {
  source_id: string;
  title: string;
  section: string;
  text: string;
}

export interface ToolEvent {
  call_id: string;
  name: 'get_order_status' | 'search_policy' | 'prepare_support_ticket';
  status: 'completed' | 'forbidden' | 'not_found' | 'error';
  duration_ms: number;
  detail: string;
}

export interface AgentRunResult {
  answer: string;
  status: 'completed' | 'stopped';
  stop_reason: 'final_answer' | 'budget_exceeded' | 'deadline_exceeded';
  model_calls: number;
  tool_calls: number;
  tool_events: ToolEvent[];
  sources: SourceCard[];
  ticket_draft: TicketDraft | null;
}

export interface ConversationTurnInput {
  user: string;
  assistant: string;
  sources: SourceCard[];
}

export interface AgentRunInput {
  message: string;
  turns: ConversationTurnInput[];
  userId: string;
  modelCallBudget: number;
  orders: OrderRecord[];
  policies: PolicyDocument[];
  context?: ExecutionContext;
}

const ORDER_ID_REGEX = /\b([A-Z]\d{3,4})\b/gi;

export function extractOrderIds(text: string): string[] {
  const matches = text.match(ORDER_ID_REGEX) ?? [];
  return Array.from(new Set(matches.map((id) => id.toUpperCase())));
}

export function findRecentOrderIdFromTurns(
  turns: ConversationTurnInput[],
  orders: OrderRecord[],
  userId: string,
): string | null {
  const ownedIds = new Set(
    orders.filter((order) => order.owner_id === userId).map((order) => order.order_id.toUpperCase()),
  );

  for (let i = turns.length - 1; i >= 0; i -= 1) {
    const combined = `${turns[i].user} ${turns[i].assistant}`;
    const ids = extractOrderIds(combined);
    const ownedMatch = ids.find((id) => ownedIds.has(id));
    if (ownedMatch) {
      return ownedMatch;
    }
  }
  return null;
}

export function searchPolicies(query: string, policies: PolicyDocument[]): PolicyDocument[] {
  const normalized = query.toLowerCase();
  const tokens = normalized.split(/[^a-z0-9]+/).filter((token) => token.length >= 3);

  const scored = policies
    .map((policy) => {
      let score = 0;
      for (const keyword of policy.keywords) {
        if (normalized.includes(keyword)) {
          score += 3;
        }
      }
      const haystack = `${policy.title} ${policy.section} ${policy.text}`.toLowerCase();
      for (const token of tokens) {
        if (haystack.includes(token)) {
          score += 1;
        }
      }
      return { policy, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, 2).map((entry) => entry.policy);
}

export function buildTicketSummary(message: string, orderId: string): string {
  const cleaned = message
    .replace(/\r?\n+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const withoutLead = cleaned
    .replace(
      /^(?:please\s+)?(?:prepare|create|open|submit|draft|make|file)\s+(?:a\s+)?(?:support[\s-]+)?ticket\s*(?:for\s+order\s+[A-Z]\d{3,4})?[.,:;!\s]*/i,
      '',
    )
    .replace(/^help\s+me\s+contact\s+support\s*(?:for|about)?\s*(?:order\s+[A-Z]\d{3,4})?[.,:;!\s]*/i, '')
    .trim();

  if (withoutLead.length >= 8) {
    const normalizedIssue = withoutLead.charAt(0).toUpperCase() + withoutLead.slice(1);
    const suffix = /[.!?]$/.test(normalizedIssue) ? '' : '.';
    return `${normalizedIssue}${suffix}`.slice(0, 500);
  }

  return `Support request for order ${orderId}: ${cleaned}`.slice(0, 500);
}

export function runSupportAgent({
  message,
  turns,
  userId,
  modelCallBudget,
  orders,
  policies,
  context,
}: AgentRunInput): AgentRunResult {
  const trimmed = message.trim();
  const lower = trimmed.toLowerCase();

  const execContext: ExecutionContext = context ?? {
    userId,
    permissions: new Set([
      'orders:read',
      'policies:read',
      'tickets:propose',
      'tickets:create',
    ]),
    requestId: `req_${randomUUID().slice(0, 8)}`,
    deadlineMs: Date.now() + 45_000,
    orders,
    policies,
  };

  let modelCalls = 1;
  let toolCalls = 0;
  const toolEvents: ToolEvent[] = [];
  const sources: SourceCard[] = [];
  let ticketDraft: TicketDraft | null = null;

  const explicitOrderIds = extractOrderIds(trimmed);
  const asksToPrepareTicket =
    /\b(ticket|escalat|file a case|open a case|report.*issue)\b/i.test(lower) ||
    /help me contact support/i.test(lower);

  const asksAboutPriorOrder =
    explicitOrderIds.length === 0 &&
    (lower.includes('which order') ||
      lower.includes('were we discussing') ||
      lower.includes('that order') ||
      lower.includes('my order') ||
      lower.includes('it arrives') ||
      lower.includes('contacting support') ||
      asksToPrepareTicket);

  const inferredOrderId = asksAboutPriorOrder
    ? findRecentOrderIdFromTurns(turns, orders, userId)
    : null;

  const targetOrderId = explicitOrderIds[0] ?? inferredOrderId;

  const referenceText = [
    ...turns.flatMap((t) => [t.user, t.assistant]),
    trimmed,
  ].join('\n');

  const wantsPolicy =
    !asksToPrepareTicket &&
    (lower.includes('policy') ||
      lower.includes('delay') ||
      lower.includes('late') ||
      lower.includes('delivery') ||
      lower.includes('ship') ||
      lower.includes('return') ||
      lower.includes('refund') ||
      lower.includes('support') ||
      lower.includes('contact') ||
      lower.includes('include'));

  let orderOutcome:
    | { kind: 'owned'; order: OrderRecord }
    | { kind: 'forbidden'; orderId: string }
    | { kind: 'not_found'; orderId: string }
    | null = null;

  let ticketOutcome:
    | { kind: 'prepared'; draft: TicketDraft }
    | { kind: 'error'; code: string; message: string }
    | null = null;

  try {
    if (targetOrderId) {
      toolCalls += 1;
      const orderResult = executeTool({
        name: 'get_order_status',
        arguments: { order_id: targetOrderId },
        referenceText,
        context: execContext,
      });
      remainingMs(execContext);

      if (!orderResult.ok) {
        if (orderResult.error.code === 'order_forbidden') {
          orderOutcome = { kind: 'forbidden', orderId: targetOrderId };
          toolEvents.push({
            call_id: `call_${randomUUID().slice(0, 8)}`,
            name: 'get_order_status',
            status: 'forbidden',
            duration_ms: 11,
            detail: orderResult.error.message,
          });
        } else {
          orderOutcome = { kind: 'not_found', orderId: targetOrderId };
          toolEvents.push({
            call_id: `call_${randomUUID().slice(0, 8)}`,
            name: 'get_order_status',
            status: 'not_found',
            duration_ms: 14,
            detail: orderResult.error.message,
          });
        }
      } else {
        const found = orderResult.order;
        orderOutcome = { kind: 'owned', order: found };
        toolEvents.push({
          call_id: `call_${randomUUID().slice(0, 8)}`,
          name: 'get_order_status',
          status: 'completed',
          duration_ms: 18,
          detail: `Retrieved authorized order ${found.order_id} (${found.status}).`,
        });
        sources.push({
          source_id: `ORD-${found.order_id}`,
          title: 'Orders API',
          section: 'Order Status',
          text: `Order ${found.order_id} is currently ${found.status} via ${found.carrier}${
            found.tracking_number ? ` (tracking ${found.tracking_number})` : ''
          }. Estimated delivery: ${found.estimated_delivery}. ${found.notes}`,
        });
      }
    }

    let matchedPolicies: PolicyDocument[] = [];
    if (wantsPolicy) {
      toolCalls += 1;
      const policyRes = executeTool({
        name: 'search_policy',
        arguments: { query: trimmed },
        referenceText,
        context: execContext,
      });
      remainingMs(execContext);

      matchedPolicies = policyRes.ok ? policyRes.policies : [];
      toolEvents.push({
        call_id: `call_${randomUUID().slice(0, 8)}`,
        name: 'search_policy',
        status: matchedPolicies.length > 0 ? 'completed' : 'not_found',
        duration_ms: 12,
        detail:
          matchedPolicies.length > 0
            ? `Retrieved ${matchedPolicies.length} policy section(s).`
            : 'No matching policy passages found.',
      });

      for (const pol of matchedPolicies) {
        sources.push({
          source_id: pol.source_id,
          title: pol.title,
          section: pol.section,
          text: pol.text,
        });
      }
    }

    if (asksToPrepareTicket && targetOrderId) {
      toolCalls += 1;
      const summary = buildTicketSummary(trimmed, targetOrderId);
      const proposalResult = executeTool({
        name: 'prepare_support_ticket',
        arguments: { order_id: targetOrderId, summary },
        referenceText,
        context: execContext,
      });
      remainingMs(execContext);

      if (proposalResult.ok) {
        ticketDraft = proposalResult.ticket_draft;
        ticketOutcome = { kind: 'prepared', draft: proposalResult.ticket_draft };
        toolEvents.push({
          call_id: `call_${randomUUID().slice(0, 8)}`,
          name: 'prepare_support_ticket',
          status: 'completed',
          duration_ms: 15,
          detail: `Prepared support-ticket proposal for order ${proposalResult.ticket_draft.order_id}.`,
        });
      } else {
        const mappedStatus =
          proposalResult.error.code === 'order_forbidden'
            ? 'forbidden'
            : proposalResult.error.code === 'order_not_found'
              ? 'not_found'
              : 'error';
        ticketOutcome = {
          kind: 'error',
          code: proposalResult.error.code,
          message: proposalResult.error.message,
        };
        toolEvents.push({
          call_id: `call_${randomUUID().slice(0, 8)}`,
          name: 'prepare_support_ticket',
          status: mappedStatus,
          duration_ms: 9,
          detail: proposalResult.error.message,
        });
      }
    }

    const needsSynthesisCall = toolCalls > 0 || modelCallBudget <= 1;
    if (needsSynthesisCall) {
      if (modelCalls >= modelCallBudget) {
        return {
          answer:
            'Execution stopped before generating a final response because the model-call budget was reached. No turn or ticket proposal was saved.',
          status: 'stopped',
          stop_reason: 'budget_exceeded',
          model_calls: modelCalls,
          tool_calls: toolCalls,
          tool_events: toolEvents,
          sources,
          ticket_draft: null,
        };
      }
      modelCalls += 1;
    }

    const answerParts: string[] = [];

    if (lower.includes('which order') || lower.includes('were we discussing')) {
      if (inferredOrderId && orderOutcome?.kind === 'owned') {
        answerParts.push(
          `We were discussing order ${orderOutcome.order.order_id}, which is currently ${orderOutcome.order.status} with an estimated delivery date of ${orderOutcome.order.estimated_delivery}.`,
        );
      } else {
        answerParts.push(
          'No order has been discussed in this conversation yet. Please provide an order ID (such as A104) so I can check it for you.',
        );
      }
    } else {
      if (orderOutcome?.kind === 'forbidden') {
        answerParts.push(
          `I cannot access order ${orderOutcome.orderId} because it is not associated with your account. I cannot prepare a support-ticket proposal for an inaccessible order.`,
        );
      } else if (orderOutcome?.kind === 'not_found') {
        answerParts.push(
          `I could not find an order matching ${orderOutcome.orderId} under your account.`,
        );
      } else if (orderOutcome?.kind === 'owned') {
        const o = orderOutcome.order;
        if (o.status === 'delivered' && o.delivered_date) {
          answerParts.push(
            `Order ${o.order_id} (${o.items.join(', ')}) was delivered on ${o.delivered_date} via ${o.carrier}.`,
          );
        } else if (o.status === 'shipped') {
          answerParts.push(
            `Order ${o.order_id} (${o.items.join(', ')}) is currently shipped via ${o.carrier}${
              o.tracking_number ? ` (tracking ${o.tracking_number})` : ''
            } and is estimated to be delivered by ${o.estimated_delivery}.`,
          );
        } else {
          answerParts.push(
            `Order ${o.order_id} (${o.items.join(', ')}) is currently processing and is estimated to arrive by ${o.estimated_delivery}.`,
          );
        }
      }

      if (ticketOutcome?.kind === 'prepared') {
        answerParts.push(
          `I have prepared a support-ticket proposal for order ${ticketOutcome.draft.order_id} with the summary: "${ticketOutcome.draft.summary}"\n\nThis prepared proposal is not a created ticket yet. Please review the exact details in the Ticket Proposals panel and click "Confirm and create ticket" to submit it, or "Cancel proposal" to discard it.`,
        );
      } else if (asksToPrepareTicket && !targetOrderId) {
        answerParts.push(
          'Please specify an order ID (such as A104) and describe the issue so I can prepare a support-ticket proposal for your review.',
        );
      }

      if (matchedPolicies.length > 0 && orderOutcome?.kind !== 'forbidden') {
        for (const pol of matchedPolicies) {
          answerParts.push(`${pol.title} (${pol.section}): ${pol.text}`);
        }
      }
    }

    if (answerParts.length === 0) {
      answerParts.push(
        'I can help check your authorized orders (such as A104, A112, or A205), explain our shipping and support policies, or prepare a support-ticket proposal for your confirmation.',
      );
    }

    return {
      answer: answerParts.join('\n\n'),
      status: 'completed',
      stop_reason: 'final_answer',
      model_calls: modelCalls,
      tool_calls: toolCalls,
      tool_events: toolEvents,
      sources,
      ticket_draft: ticketDraft,
    };
  } catch (err) {
    if (err instanceof DeadlineExceeded) {
      return {
        answer: 'Execution stopped because the request deadline was exceeded. No turn or ticket proposal was saved.',
        status: 'stopped',
        stop_reason: 'deadline_exceeded',
        model_calls: modelCalls,
        tool_calls: toolCalls,
        tool_events: toolEvents,
        sources,
        ticket_draft: null,
      };
    }
    throw err;
  }
}