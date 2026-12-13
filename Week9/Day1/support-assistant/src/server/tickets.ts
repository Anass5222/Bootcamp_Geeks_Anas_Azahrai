import { createHash, randomUUID } from 'node:crypto';
import {
  getStoreState,
  persistDb,
  type PersistedDatabase,
  type TicketRecord,
} from './store.ts';

export interface PublicTicket {
  ticket_id: string;
  order_id: string;
  summary: string;
  created_at: string;
}

export class IdempotencyConflictError extends Error {
  code = 'IDEMPOTENCY_CONFLICT';
  constructor(message = 'Action key reused with different details.') {
    super(message);
    this.name = 'IdempotencyConflictError';
  }
}

function publicTicket(row: TicketRecord): PublicTicket {
  return {
    ticket_id: row.ticket_id,
    order_id: row.order_id,
    summary: row.summary,
    created_at: row.created_at,
  };
}

export function createTicket(
  ownerId: string,
  actionKey: string,
  payload: { order_id: string; summary: string },
  db: PersistedDatabase = getStoreState(),
): { ticket: PublicTicket; replayed: boolean } {
  const canonicalPayload = {
    order_id: payload.order_id,
    summary: payload.summary,
  };

  const payloadHash = createHash('sha256')
    .update(JSON.stringify(canonicalPayload))
    .digest('hex');

  const existing = db.tickets.find(
    (item) => item.owner_id === ownerId && item.action_key === actionKey,
  );

  if (existing) {
    if (existing.payload_hash !== payloadHash) {
      throw new IdempotencyConflictError('Action key reused with different details.');
    }

    return {
      ticket: publicTicket(existing),
      replayed: true,
    };
  }

  const now = new Date().toISOString();
  const ticket: TicketRecord = {
    ticket_id: `T-${randomUUID()}`,
    owner_id: ownerId,
    action_key: actionKey,
    order_id: canonicalPayload.order_id,
    summary: canonicalPayload.summary,
    payload_hash: payloadHash,
    created_at: now,
  };

  db.tickets.unshift(ticket);
  if (db === getStoreState()) persistDb(db);

  return {
    ticket: publicTicket(ticket),
    replayed: false,
  };
}

export function listTicketsForOwner(
  ownerId: string,
  db: PersistedDatabase = getStoreState(),
): PublicTicket[] {
  return db.tickets
    .filter((item) => item.owner_id === ownerId)
    .map(publicTicket);
}