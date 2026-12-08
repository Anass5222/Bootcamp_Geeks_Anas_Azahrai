import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import type { SourceCard, ToolEvent } from './agentEngine.ts';

export interface SavedTurn {
  user: string;
  assistant: string;
  sources: SourceCard[];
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

export interface RequestTrace {
  request_id: string;
  timestamp: string;
  method: string;
  path: string;
  http_status: number;
  outcome: 'completed' | 'stopped' | 'error' | 'ok';
  conversation_id: string | null;
  error_code: string | null;
  model_calls: number;
  tool_calls: number;
  tool_events: ToolEvent[];
}

export interface DiagnosticsConfig {
  simulateOutage: boolean;
  modelCallBudget: number;
}

interface PersistedDatabase {
  conversations: Record<string, ConversationRecord>;
  traces: RequestTrace[];
  config: DiagnosticsConfig;
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DB_PATH = path.join(DATA_DIR, 'support_db.json');

const DEFAULT_DB: PersistedDatabase = {
  conversations: {},
  traces: [],
  config: {
    simulateOutage: false,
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
      traces: Array.isArray(parsed.traces) ? parsed.traces.slice(0, 40) : [],
      config: {
        simulateOutage: Boolean(parsed.config?.simulateOutage),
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

function persistDb(db: PersistedDatabase) {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
  } catch {
    // Non-fatal in read-only environments; in-memory state remains active
  }
}

const state: PersistedDatabase = loadDb();

export function createConversation(ownerId: string): ConversationRecord {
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
  state.conversations[id] = record;
  persistDb(state);
  return structuredClone(record);
}

export function getConversationForOwner(
  conversationId: string,
  ownerId: string,
): { status: 'ok'; conversation: ConversationRecord } | { status: 'not_found' | 'forbidden' } {
  const record = state.conversations[conversationId];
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
):
  | { status: 'ok'; conversation: ConversationRecord }
  | { status: 'not_found' | 'forbidden' | 'conflict' } {
  const record = state.conversations[conversationId];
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
    created_at: now,
  });
  record.revision += 1;
  record.updated_at = now;
  persistDb(state);
  return { status: 'ok', conversation: structuredClone(record) };
}

export function getDiagnosticsState(): {
  config: DiagnosticsConfig;
  traces: RequestTrace[];
} {
  return {
    config: { ...state.config },
    traces: structuredClone(state.traces),
  };
}

export function updateDiagnosticsConfig(partial: Partial<DiagnosticsConfig>): DiagnosticsConfig {
  if (typeof partial.simulateOutage === 'boolean') {
    state.config.simulateOutage = partial.simulateOutage;
  }
  if (
    typeof partial.modelCallBudget === 'number' &&
    Number.isFinite(partial.modelCallBudget) &&
    partial.modelCallBudget >= 1 &&
    partial.modelCallBudget <= 12
  ) {
    state.config.modelCallBudget = Math.floor(partial.modelCallBudget);
  }
  persistDb(state);
  return { ...state.config };
}

export function recordRequestTrace(trace: RequestTrace) {
  state.traces.unshift(trace);
  if (state.traces.length > 40) {
    state.traces.length = 40;
  }
  persistDb(state);
}
