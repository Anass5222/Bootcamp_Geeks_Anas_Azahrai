import type { OrderRecord, PolicyDocument } from './knowledge.ts';

export type Permission =
  | 'orders:read'
  | 'policies:read'
  | 'tickets:propose'
  | 'tickets:create';

export interface ExecutionContext {
  userId: string;
  permissions: ReadonlySet<Permission>;
  requestId: string;
  deadlineMs: number;
  orders: OrderRecord[];
  policies: PolicyDocument[];
}

export class DeadlineExceeded extends Error {
  constructor(message = 'Execution deadline exceeded.') {
    super(message);
    this.name = 'DeadlineExceeded';
  }
}

export function remainingMs(context: ExecutionContext): number {
  const left = context.deadlineMs - Date.now();
  if (left <= 0) {
    throw new DeadlineExceeded();
  }
  return left;
}

export interface ToolErrorResult {
  ok: false;
  error: {
    code: string;
    message: string;
  };
}

export function toolError(code: string, message: string): ToolErrorResult {
  return {
    ok: false,
    error: { code, message },
  };
}

export interface TicketDraft {
  order_id: string;
  summary: string;
}

export interface PrepareTicketSuccess {
  ok: true;
  ticket_draft: TicketDraft;
}

export type PrepareTicketResult = PrepareTicketSuccess | ToolErrorResult;

export interface GetOrderSuccess {
  ok: true;
  order: OrderRecord;
}

export type GetOrderResult = GetOrderSuccess | ToolErrorResult;

export interface SearchPolicySuccess {
  ok: true;
  policies: PolicyDocument[];
}

export type SearchPolicyResult = SearchPolicySuccess | ToolErrorResult;

const ORDER_PATTERN = /^A[0-9]{3}$/;

export function validateTicketProposalArguments(
  raw: unknown,
): { ok: true; value: TicketDraft } | ToolErrorResult {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return toolError('invalid_arguments', 'Arguments must be a JSON object.');
  }

  const record = raw as Record<string, unknown>;
  const keys = Object.keys(record);
  const allowedKeys = new Set(['order_id', 'summary']);

  for (const key of keys) {
    if (!allowedKeys.has(key)) {
      return toolError(
        'extra_field_forbidden',
        `Unexpected field "${key}". The model may only supply order_id and summary.`,
      );
    }
  }

  if (typeof record.order_id !== 'string' || !ORDER_PATTERN.test(record.order_id)) {
    return toolError(
      'invalid_order_id',
      'Order ID must match the pattern A followed by 3 digits (e.g. A104).',
    );
  }

  if (typeof record.summary !== 'string') {
    return toolError('invalid_summary', 'Summary must be a string.');
  }

  const trimmedSummary = record.summary.trim();
  if (trimmedSummary.length < 1 || trimmedSummary.length > 500) {
    return toolError(
      'invalid_summary',
      'A ticket summary between 1 and 500 characters is required.',
    );
  }

  return {
    ok: true,
    value: {
      order_id: record.order_id,
      summary: trimmedSummary,
    },
  };
}

export const PREPARE_TICKET_TOOL = {
  name: 'prepare_support_ticket',
  description:
    'Prepare a support-ticket proposal for customer review. ' +
    'Use it when the customer requests help contacting support ' +
    'or asks to create a ticket for an explicitly identified order. ' +
    'The summary must accurately describe the customer issue. ' +
    'This operation does not create a ticket. ' +
    'The application requires separate confirmation.',
  input_schema: {
    type: 'object',
    additionalProperties: false,
    required: ['order_id', 'summary'],
    properties: {
      order_id: { type: 'string', pattern: '^A[0-9]{3}$' },
      summary: { type: 'string', minLength: 1, maxLength: 500 },
    },
  },
} as const;

export const GET_ORDER_TOOL = {
  name: 'get_order_status',
  description: 'Retrieve status and delivery details for an authorized order ID.',
  input_schema: {
    type: 'object',
    additionalProperties: false,
    required: ['order_id'],
    properties: {
      order_id: { type: 'string', pattern: '^A[0-9]{3}$' },
    },
  },
} as const;

export const SEARCH_POLICY_TOOL = {
  name: 'search_policy',
  description: 'Search store shipping, delay, support, and return policies.',
  input_schema: {
    type: 'object',
    additionalProperties: false,
    required: ['query'],
    properties: {
      query: { type: 'string', minLength: 1, maxLength: 300 },
    },
  },
} as const;

export const TOOL_DEFINITIONS = [
  GET_ORDER_TOOL,
  SEARCH_POLICY_TOOL,
  PREPARE_TICKET_TOOL,
] as const;

export function getOrderStatus(
  orderId: string,
  context: ExecutionContext,
): GetOrderResult {
  const normalized = orderId.trim().toUpperCase();
  const found = context.orders.find((o) => o.order_id.toUpperCase() === normalized);

  if (!found) {
    return toolError('order_not_found', `Order ${normalized} was not found.`);
  }

  if (found.owner_id !== context.userId) {
    return toolError(
      'order_forbidden',
      `Access denied for order ${normalized} (ownership check failed).`,
    );
  }

  return { ok: true, order: found };
}

export function searchPolicy(
  query: string,
  context: ExecutionContext,
): SearchPolicyResult {
  const normalized = query.toLowerCase();
  const tokens = normalized.split(/[^a-z0-9]+/).filter((token) => token.length >= 3);

  const scored = context.policies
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

  return {
    ok: true,
    policies: scored.slice(0, 2).map((entry) => entry.policy),
  };
}

export function prepareSupportTicket(
  orderId: string,
  summary: string,
  context: ExecutionContext,
): PrepareTicketResult {
  const cleanedSummary = summary.trim();
  if (!cleanedSummary) {
    return toolError('invalid_summary', 'A ticket summary is required.');
  }

  const lookup = getOrderStatus(orderId, context);
  if (!lookup.ok) {
    return lookup;
  }

  return {
    ok: true,
    ticket_draft: {
      order_id: lookup.order.order_id,
      summary: cleanedSummary,
    },
  };
}

export const TOOL_REGISTRY = {
  get_order_status: {
    permission: 'orders:read' as Permission,
  },
  search_policy: {
    permission: 'policies:read' as Permission,
  },
  prepare_support_ticket: {
    permission: 'tickets:propose' as Permission,
  },
} as const;

export function executeTool(params: {
  name: 'get_order_status';
  arguments: Record<string, unknown>;
  referenceText: string;
  context: ExecutionContext;
}): GetOrderResult;
export function executeTool(params: {
  name: 'search_policy';
  arguments: Record<string, unknown>;
  referenceText: string;
  context: ExecutionContext;
}): SearchPolicyResult;
export function executeTool(params: {
  name: 'prepare_support_ticket';
  arguments: Record<string, unknown>;
  referenceText: string;
  context: ExecutionContext;
}): PrepareTicketResult;
export function executeTool(params: {
  name: 'get_order_status' | 'search_policy' | 'prepare_support_ticket';
  arguments: Record<string, unknown>;
  referenceText: string;
  context: ExecutionContext;
}): GetOrderResult | SearchPolicyResult | PrepareTicketResult {
  const { name, arguments: args, referenceText, context } = params;
  remainingMs(context);

  const entry = TOOL_REGISTRY[name];
  if (!entry) {
    return toolError('unknown_tool', `Unknown tool: ${name}`);
  }

  if (!context.permissions.has(entry.permission)) {
    return toolError(
      'permission_denied',
      `Permission ${entry.permission} is required for ${name}.`,
    );
  }

  if (name === 'get_order_status' || name === 'prepare_support_ticket') {
    const requestedOrderId =
      typeof args.order_id === 'string' ? args.order_id.trim().toUpperCase() : '';
    if (!ORDER_PATTERN.test(requestedOrderId)) {
      return toolError('invalid_order_id', 'A valid order ID (e.g. A104) is required.');
    }

    const referencedIds = new Set(
      (referenceText.match(/\b([A-Z]\d{3})\b/gi) ?? []).map((id) => id.toUpperCase()),
    );
    if (!referencedIds.has(requestedOrderId)) {
      return toolError(
        'unreferenced_order',
        `Order ${requestedOrderId} was not referenced in the conversation.`,
      );
    }
  }

  if (name === 'get_order_status') {
    return getOrderStatus(String(args.order_id), context);
  }

  if (name === 'search_policy') {
    const query = typeof args.query === 'string' ? args.query.trim() : '';
    if (!query) {
      return toolError('invalid_query', 'A search query is required.');
    }
    return searchPolicy(query, context);
  }

  const validated = validateTicketProposalArguments(args);
  if (!validated.ok) {
    return validated;
  }

  return prepareSupportTicket(
    validated.value.order_id,
    validated.value.summary,
    context,
  );
}