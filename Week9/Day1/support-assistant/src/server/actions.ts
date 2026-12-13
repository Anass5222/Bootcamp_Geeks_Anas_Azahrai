import { randomUUID } from 'node:crypto';
import type { TicketDraft } from './tools.ts';
import {
  getConversationForOwner,
  getStoreState,
  persistDb,
  type PendingActionRecord,
  type PersistedDatabase,
  type StoredActionStatus,
} from './store.ts';

export type PublicActionStatus = StoredActionStatus | 'expired';

export interface PublicAction {
  action_id: string;
  order_id: string;
  summary: string;
  status: PublicActionStatus;
  expires_at: number;
  ticket_id: string | null;
  created_at: string;
}

export class ActionConflict extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ActionConflict';
  }
}

export class ActionNotFound extends Error {
  constructor(message = 'Conversation or action not found.') {
    super(message);
    this.name = 'ActionNotFound';
  }
}

export function makeAction(
  conversationId: string,
  ownerId: string,
  draft: TicketDraft,
  ttlSeconds = 600,
  nowSeconds = Math.floor(Date.now() / 1000),
): PendingActionRecord {
  return {
    id: randomUUID(),
    conversation_id: conversationId,
    owner_id: ownerId,
    order_id: draft.order_id,
    summary: draft.summary,
    status: 'pending',
    expires_at: nowSeconds + ttlSeconds,
    ticket_id: null,
    created_at: new Date(nowSeconds * 1000).toISOString(),
  };
}

export function publicAction(
  row: PendingActionRecord,
  nowSeconds = Math.floor(Date.now() / 1000),
): PublicAction {
  let status: PublicActionStatus = row.status;
  if (status === 'pending' && row.expires_at <= nowSeconds) {
    status = 'expired';
  }

  return {
    action_id: row.id,
    order_id: row.order_id,
    summary: row.summary,
    status,
    expires_at: row.expires_at,
    ticket_id: row.ticket_id,
    created_at: row.created_at,
  };
}

export function findAction(
  conversationId: string,
  ownerId: string,
  actionId: string,
  db: PersistedDatabase = getStoreState(),
): PendingActionRecord {
  const convLookup = getConversationForOwner(conversationId, ownerId, db);
  if (convLookup.status !== 'ok') {
    throw new ActionNotFound();
  }

  const row = db.pendingActions[actionId];
  if (
    !row ||
    row.conversation_id !== conversationId ||
    row.owner_id !== ownerId
  ) {
    throw new ActionNotFound();
  }

  return row;
}

export function getAction(
  conversationId: string,
  ownerId: string,
  actionId: string,
  db: PersistedDatabase = getStoreState(),
): PendingActionRecord {
  return structuredClone(findAction(conversationId, ownerId, actionId, db));
}

export function listActions(
  conversationId: string,
  ownerId: string,
  db: PersistedDatabase = getStoreState(),
  nowSeconds = Math.floor(Date.now() / 1000),
): PublicAction[] {
  const convLookup = getConversationForOwner(conversationId, ownerId, db);
  if (convLookup.status !== 'ok') {
    throw new ActionNotFound();
  }

  return Object.values(db.pendingActions)
    .filter((a) => a.conversation_id === conversationId && a.owner_id === ownerId)
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .map((a) => publicAction(a, nowSeconds));
}

export function decideAction(
  conversationId: string,
  ownerId: string,
  actionId: string,
  { confirm }: { confirm: boolean },
  db: PersistedDatabase = getStoreState(),
  nowSeconds = Math.floor(Date.now() / 1000),
): PendingActionRecord {
  const row = findAction(conversationId, ownerId, actionId, db);

  if (confirm && (row.status === 'approved' || row.status === 'completed')) {
    return structuredClone(row);
  }

  if (!confirm && row.status === 'cancelled') {
    return structuredClone(row);
  }

  if (row.status !== 'pending') {
    throw new ActionConflict('This proposal can no longer be changed.');
  }

  if (row.expires_at <= nowSeconds) {
    throw new ActionConflict('This proposal has expired.');
  }

  row.status = confirm ? 'approved' : 'cancelled';
  if (db === getStoreState()) persistDb(db);

  return structuredClone(row);
}

export function completeAction(
  conversationId: string,
  ownerId: string,
  actionId: string,
  ticketId: string,
  db: PersistedDatabase = getStoreState(),
): PendingActionRecord {
  const row = findAction(conversationId, ownerId, actionId, db);

  if (row.status === 'completed') {
    if (row.ticket_id !== ticketId) {
      throw new ActionConflict('The ticket result does not match.');
    }
    return structuredClone(row);
  }

  if (row.status !== 'approved') {
    throw new ActionConflict('The action is not approved.');
  }

  row.status = 'completed';
  row.ticket_id = ticketId;
  if (db === getStoreState()) persistDb(db);

  return structuredClone(row);
}