import { randomUUID } from 'node:crypto';
import type { OrderRecord, PolicyDocument } from './knowledge.ts';

export interface SourceCard {
  source_id: string;
  title: string;
  section: string;
  text: string;
}

export interface ToolEvent {
  call_id: string;
  name: 'get_order_status' | 'search_policy';
  status: 'completed' | 'forbidden' | 'not_found';
  duration_ms: number;
  detail: string;
}

export interface AgentRunResult {
  answer: string;
  status: 'completed' | 'stopped';
  stop_reason: 'final_answer' | 'budget_exceeded';
  model_calls: number;
  tool_calls: number;
  tool_events: ToolEvent[];
  sources: SourceCard[];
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

export function runSupportAgent({
  message,
  turns,
  userId,
  modelCallBudget,
  orders,
  policies,
}: AgentRunInput): AgentRunResult {
  const trimmed = message.trim();
  const lower = trimmed.toLowerCase();

  let modelCalls = 1; // Initial planning model call
  let toolCalls = 0;
  const toolEvents: ToolEvent[] = [];
  const sources: SourceCard[] = [];

  const explicitOrderIds = extractOrderIds(trimmed);
  const asksAboutPriorOrder =
    explicitOrderIds.length === 0 &&
    (lower.includes('which order') ||
      lower.includes('were we discussing') ||
      lower.includes('that order') ||
      lower.includes('my order') ||
      lower.includes('it arrives') ||
      lower.includes('contacting support'));

  const inferredOrderId = asksAboutPriorOrder
    ? findRecentOrderIdFromTurns(turns, orders, userId)
    : null;

  const targetOrderId = explicitOrderIds[0] ?? inferredOrderId;

  const wantsPolicy =
    lower.includes('policy') ||
    lower.includes('delay') ||
    lower.includes('late') ||
    lower.includes('delivery') ||
    lower.includes('ship') ||
    lower.includes('return') ||
    lower.includes('refund') ||
    lower.includes('support') ||
    lower.includes('contact') ||
    lower.includes('include');

  let orderOutcome:
    | { kind: 'owned'; order: OrderRecord }
    | { kind: 'forbidden'; orderId: string }
    | { kind: 'not_found'; orderId: string }
    | null = null;

  if (targetOrderId) {
    toolCalls += 1;
    const found = orders.find((o) => o.order_id.toUpperCase() === targetOrderId);
    if (!found) {
      orderOutcome = { kind: 'not_found', orderId: targetOrderId };
      toolEvents.push({
        call_id: `call_${randomUUID().slice(0, 8)}`,
        name: 'get_order_status',
        status: 'not_found',
        duration_ms: 14,
        detail: `Order ${targetOrderId} was not found.`,
      });
    } else if (found.owner_id !== userId) {
      orderOutcome = { kind: 'forbidden', orderId: targetOrderId };
      toolEvents.push({
        call_id: `call_${randomUUID().slice(0, 8)}`,
        name: 'get_order_status',
        status: 'forbidden',
        duration_ms: 11,
        detail: `Access denied for order ${targetOrderId} (ownership check failed).`,
      });
    } else {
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
    matchedPolicies = searchPolicies(trimmed, policies);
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

  // Enforce model call budget before synthesis when tools were used (or if budget is 1)
  const needsSynthesisCall = toolCalls > 0 || modelCallBudget <= 1;
  if (needsSynthesisCall) {
    if (modelCalls >= modelCallBudget) {
      return {
        answer:
          'Execution stopped before generating a final response because the model-call budget was reached. No turn was saved.',
        status: 'stopped',
        stop_reason: 'budget_exceeded',
        model_calls: modelCalls,
        tool_calls: toolCalls,
        tool_events: toolEvents,
        sources,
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
        `I cannot access order ${orderOutcome.orderId} because it is not associated with your account. I can only share details for orders owned by the signed-in user.`,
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

    if (matchedPolicies.length > 0 && orderOutcome?.kind !== 'forbidden') {
      for (const pol of matchedPolicies) {
        answerParts.push(`${pol.title} (${pol.section}): ${pol.text}`);
      }
    }
  }

  if (answerParts.length === 0) {
    answerParts.push(
      'I can help check your authorized orders (such as A104, A112, or A205) and explain our shipping, delivery-delay, return, or support-contact policies.',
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
  };
}
