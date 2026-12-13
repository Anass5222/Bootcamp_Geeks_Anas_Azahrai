import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import type { SourceCard, ToolEvent } from './agentEngine.ts';

export interface SavedTurn {
  user: string;
  assistant: string;
  sources: SourceCard[];
  pending_action_id?: string | null;
  created_at: string;
}

export interface ConversationRecord {
  conversation_id: string;
  owner_id: string;
  revision: number;
  created_at: string;
  updated_at: string;
  turns: SavedTurn[];
}

export type StoredActionStatus = 'pending' | 'approved' | 'completed' | 'cancelled';

export interface PendingActionRecord {
  id: string;
  conversation_id: string;
  owner_id: string;
  order_id: string;
  summary: string;
  status: StoredActionStatus;
  expires_at: number;
  ticket_id: string | null;
  created_at: string;
}

export interface TicketRecord {
  ticket_id: string;
  owner_id: string;
  action_key: string;
  order_id: string;
  summary: string;
  payload_hash: string;
  created_at: string;
}

export interface RequestTrace {
  request_id: string;
  timestamp: string;
  method: string;
  path: string;
  http_status: number;
  outcome: 'completed' | 'stopped' | 'error' | 'ok' | 'unverified';
  conversation_id: string | null;
  error_code: string | null;
  model_calls: number;
  tool_calls: number;
  tool_events: ToolEvent[];
}

export interface DiagnosticsConfig {
  simulateOutage: boolean;
  simulateTicketOutage: boolean;
  actionTtlSeconds: number;
  modelCallBudget: number;
}

export interface PersistedDatabase {
  conversations: Record<string, ConversationRecord>;
  pendingActions: Record<string, PendingActionRecord>;
  tickets: TicketRecord[];
  traces: RequestTrace[];
  config: DiagnosticsConfig;
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DB_PATH = path.join(DATA_DIR, 'support_db.json');

const DEFAULT_DB: PersistedDatabase = {
  conversations: {},
  pendingActions: {},
  tickets: [],
  traces: [],
  config: {
    simulateOutage: false,
    simulateTicketOutage: false,
    actionTtlSeconds: 600,
    modelCallBudget: 6,
  },
};

function loadDb(): PersistedDatabase {
  try {
    if (!fs.existsSync(DB_PATH)) {
      return structuredClone(DEFAULT_DB);
    }
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PersistedDatabase>;
    return {
      conversations: parsed.conversations ?? {},
      pendingActions: parsed.pendingActions ?? {},
      tickets: Array.isArray(parsed.tickets) ? parsed.tickets : [],
      traces: Array.isArray(parsed.traces) ? parsed.traces.slice(0, 40) : [],
      config: {
        simulateOutage: Boolean(parsed.config?.simulateOutage),
        simulateTicketOutage: Boolean(parsed.config?.simulateTicketOutage),
        actionTtlSeconds:
          typeof parsed.config?.actionTtlSeconds === 'number' &&
          parsed.config.actionTtlSeconds >= 1 &&
          parsed.config.actionTtlSeconds <= 3600
            ? Math.floor(parsed.config.actionTtlSeconds)
            : 600,
        modelCallBudget:
          typeof parsed.config?.modelCallBudget === 'number' &&
          parsed.config.modelCallBudget >= 1
            ? parsed.config.modelCallBudget
            : 6,
      },
    };
  } catch {
    return structuredClone(DEFAULT_DB);
  }
}

export function persistDb(db: PersistedDatabase) {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
  } catch {
    // Non-fatal in read-only environments; in-memory state remains active
  }
}

const state: PersistedDatabase = loadDb();

export function getStoreState(): PersistedDatabase {
  return state;
}

export function createMemoryStore(): PersistedDatabase {
  return structuredClone(DEFAULT_DB);
}

export function createConversation(
  ownerId: string,
  db: PersistedDatabase = state,
): ConversationRecord {
  const now = new Date().toISOString();
  const id = `conv_${randomUUID().slice(0, 8)}`;
  const record: ConversationRecord = {
    conversation_id: id,
    owner_id: ownerId,
    revision: 1,
    created_at: now,
    updated_at: now,
    turns: [],
  };
  db.conversations[id] = record;
  if (db === state) persistDb(db);
  return structuredClone(record);
}

export function getConversationForOwner(
  conversationId: string,
  ownerId: string,
  db: PersistedDatabase = state,
): { status: 'ok'; conversation: ConversationRecord } | { status: 'not_found' | 'forbidden' } {
  const record = db.conversations[conversationId];
  if (!record) {
    return { status: 'not_found' };
  }
  if (record.owner_id !== ownerId) {
    return { status: 'forbidden' };
  }
  return { status: 'ok', conversation: structuredClone(record) };
}

export function appendConversationTurn(
  conversationId: string,
  ownerId: string,
  expectedRevision: number | undefined,
  turn: Omit<SavedTurn, 'created_at'>,
  action: PendingActionRecord | null = null,
  db: PersistedDatabase = state,
):
  | { status: 'ok'; conversation: ConversationRecord }
  | { status: 'not_found' | 'forbidden' | 'conflict' } {
  const record = db.conversations[conversationId];
  if (!record) {
    return { status: 'not_found' };
  }
  if (record.owner_id !== ownerId) {
    return { status: 'forbidden' };
  }
  if (expectedRevision !== undefined && record.revision !== expectedRevision) {
    return { status: 'conflict' };
  }

  const now = new Date().toISOString();
  record.turns.push({
    ...turn,
    pending_action_id: action ? action.id : null,
    created_at: now,
  });
  record.revision += 1;
  record.updated_at = now;

  if (action !== null) {
    db.pendingActions[action.id] = structuredClone(action);
  }

  if (db === state) persistDb(db);
  return { status: 'ok', conversation: structuredClone(record) };
}

export function getDiagnosticsState(db: PersistedDatabase = state): {
  config: DiagnosticsConfig;
  traces: RequestTrace[];
} {
  return {
    config: { ...db.config },
    traces: structuredClone(db.traces),
  };
}

export function updateDiagnosticsConfig(
  partial: Partial<DiagnosticsConfig>,
  db: PersistedDatabase = state,
): DiagnosticsConfig {
  if (typeof partial.simulateOutage === 'boolean') {
    db.config.simulateOutage = partial.simulateOutage;
  }
  if (typeof partial.simulateTicketOutage === 'boolean') {
    db.config.simulateTicketOutage = partial.simulateTicketOutage;
  }
  if (
    typeof partial.actionTtlSeconds === 'number' &&
    Number.isFinite(partial.actionTtlSeconds) &&
    partial.actionTtlSeconds >= 1 &&
    partial.actionTtlSeconds <= 3600
  ) {
    db.config.actionTtlSeconds = Math.floor(partial.actionTtlSeconds);
  }
  if (
    typeof partial.modelCallBudget === 'number' &&
    Number.isFinite(partial.modelCallBudget) &&
    partial.modelCallBudget >= 1 &&
    partial.modelCallBudget <= 12
  ) {
    db.config.modelCallBudget = Math.floor(partial.modelCallBudget);
  }
  if (db === state) persistDb(db);
  return { ...db.config };
}

export function recordRequestTrace(
  trace: RequestTrace,
  db: PersistedDatabase = state,
) {
  db.traces.unshift(trace);
  if (db.traces.length > 40) {
    db.traces.length = 40;
  }
  if (db === state) persistDb(db);
}