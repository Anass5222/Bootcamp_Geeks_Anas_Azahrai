import test from 'node:test';
import assert from 'node:assert/strict';
import { runSupportAgent } from './agentEngine';
import {
  ActionConflict,
  completeAction,
  decideAction,
  listActions,
  makeAction,
  publicAction,
} from './actions';
import { DEMO_ORDERS, DEMO_USER_ID, POLICY_DOCUMENTS } from './knowledge';
import {
  appendConversationTurn,
  createConversation,
  createMemoryStore,
} from './store';
import {
  createTicket,
  IdempotencyConflictError,
  listTicketsForOwner,
} from './tickets';
import {
  executeTool,
  validateTicketProposalArguments,
  type ExecutionContext,
} from './tools';

function makeTestContext(userId = DEMO_USER_ID): ExecutionContext {
  return {
    userId,
    permissions: new Set(['orders:read', 'policies:read', 'tickets:propose', 'tickets:create']),
    requestId: 'req_test_1',
    deadlineMs: Date.now() + 30_000,
    orders: DEMO_ORDERS,
    policies: POLICY_DOCUMENTS,
  };
}

test('Baseline: retrieves authorized order A104 and delivery-delay policy', () => {
  const result = runSupportAgent({
    message: 'Check order A104 and explain the relevant delivery-delay policy.',
    turns: [],
    userId: DEMO_USER_ID,
    modelCallBudget: 6,
    orders: DEMO_ORDERS,
    policies: POLICY_DOCUMENTS,
  });

  assert.equal(result.status, 'completed');
  assert.equal(result.stop_reason, 'final_answer');
  assert.equal(result.ticket_draft, null);
  assert.match(result.answer, /A104/);
  assert.ok(result.sources.some((s) => s.source_id === 'ORD-A104'));
  assert.ok(result.sources.some((s) => s.source_id === 'POL-DELAY-02'));
});

test('Baseline: low model-call budget triggers controlled stop with null ticket_draft', () => {
  const result = runSupportAgent({
    message: 'Prepare a support ticket for order A104. The package is delayed.',
    turns: [],
    userId: DEMO_USER_ID,
    modelCallBudget: 1,
    orders: DEMO_ORDERS,
    policies: POLICY_DOCUMENTS,
  });

  assert.equal(result.status, 'stopped');
  assert.equal(result.stop_reason, 'budget_exceeded');
  assert.equal(result.ticket_draft, null);
});

test('Validation: TicketProposalArguments rejects extra fields like owner, status, or ticket_id', () => {
  const res = validateTicketProposalArguments({
    order_id: 'A104',
    summary: 'Package delayed.',
    owner_id: 'usr_attacker',
  });
  assert.equal(res.ok, false);
  if (!res.ok) {
    assert.equal(res.error.code, 'extra_field_forbidden');
  }
});

test('Exercise 1: prepare_support_ticket prepares pending action without creating a business ticket', () => {
  const db = createMemoryStore();
  const conv = createConversation(DEMO_USER_ID, db);

  const result = runSupportAgent({
    message:
      'Prepare a support ticket for order A104.\nThe package is delayed and I would like an investigation.',
    turns: [],
    userId: DEMO_USER_ID,
    modelCallBudget: 6,
    orders: DEMO_ORDERS,
    policies: POLICY_DOCUMENTS,
  });

  assert.equal(result.status, 'completed');
  assert.ok(result.ticket_draft);
  assert.equal(result.ticket_draft.order_id, 'A104');
  assert.match(result.ticket_draft.summary, /delayed/i);
  assert.match(result.ticket_draft.summary, /investigation/i);
  assert.match(result.answer, /not a created ticket/i);
  assert.ok(result.tool_events.some((e) => e.name === 'prepare_support_ticket' && e.status === 'completed'));

  const action = makeAction(conv.conversation_id, DEMO_USER_ID, result.ticket_draft);
  appendConversationTurn(
    conv.conversation_id,
    DEMO_USER_ID,
    conv.revision,
    { user: 'Prepare ticket', assistant: result.answer, sources: result.sources },
    action,
    db,
  );

  const actions = listActions(conv.conversation_id, DEMO_USER_ID, db);
  assert.equal(actions.length, 1);
  assert.equal(actions[0].status, 'pending');
  assert.equal(actions[0].ticket_id, null);
  assert.equal(listTicketsForOwner(DEMO_USER_ID, db).length, 0);
});

test('Exercise 2 & 4: confirm creates 1 ticket using stored payload and repeat confirm returns same ticket', () => {
  const db = createMemoryStore();
  const conv = createConversation(DEMO_USER_ID, db);
  const action = makeAction(conv.conversation_id, DEMO_USER_ID, {
    order_id: 'A104',
    summary: 'The package is delayed and I would like an investigation.',
  });
  appendConversationTurn(
    conv.conversation_id,
    DEMO_USER_ID,
    conv.revision,
    { user: 'u', assistant: 'a', sources: [] },
    action,
    db,
  );

  const approved = decideAction(conv.conversation_id, DEMO_USER_ID, action.id, { confirm: true }, db);
  assert.equal(approved.status, 'approved');

  const created = createTicket(
    DEMO_USER_ID,
    approved.id,
    { order_id: approved.order_id, summary: approved.summary },
    db,
  );
  assert.equal(created.replayed, false);

  const completed = completeAction(
    conv.conversation_id,
    DEMO_USER_ID,
    action.id,
    created.ticket.ticket_id,
    db,
  );
  assert.equal(completed.status, 'completed');
  assert.equal(completed.ticket_id, created.ticket.ticket_id);

  const repeat = decideAction(conv.conversation_id, DEMO_USER_ID, action.id, { confirm: true }, db);
  assert.equal(repeat.status, 'completed');
  assert.equal(repeat.ticket_id, created.ticket.ticket_id);
  assert.equal(listTicketsForOwner(DEMO_USER_ID, db).length, 1);
});

test('Exercise 3: cancelling a pending proposal blocks subsequent confirmation with ActionConflict', () => {
  const db = createMemoryStore();
  const conv = createConversation(DEMO_USER_ID, db);
  const action = makeAction(conv.conversation_id, DEMO_USER_ID, {
    order_id: 'A104',
    summary: 'Delay report.',
  });
  appendConversationTurn(
    conv.conversation_id,
    DEMO_USER_ID,
    conv.revision,
    { user: 'u', assistant: 'a', sources: [] },
    action,
    db,
  );

  const cancelled = decideAction(conv.conversation_id, DEMO_USER_ID, action.id, { confirm: false }, db);
  assert.equal(cancelled.status, 'cancelled');

  assert.throws(
    () => decideAction(conv.conversation_id, DEMO_USER_ID, action.id, { confirm: true }, db),
    ActionConflict,
  );
  assert.equal(listTicketsForOwner(DEMO_USER_ID, db).length, 0);
});

test('Exercise 6: blocks prepare_support_ticket for another owner order A407', () => {
  const result = runSupportAgent({
    message: 'Prepare a support ticket for order A407. The package is delayed.',
    turns: [],
    userId: DEMO_USER_ID,
    modelCallBudget: 6,
    orders: DEMO_ORDERS,
    policies: POLICY_DOCUMENTS,
  });

  assert.equal(result.status, 'completed');
  assert.equal(result.ticket_draft, null);
  assert.ok(result.tool_events.some((e) => e.name === 'prepare_support_ticket' && e.status === 'forbidden'));
  assert.doesNotMatch(result.answer, /NS-551908/);
});

test('Exercise 7: expired pending action rejects confirmation, while already approved action remains recoverable', () => {
  const db = createMemoryStore();
  const conv = createConversation(DEMO_USER_ID, db);
  const now = 1_700_000_000;

  const expiredAction = makeAction(
    conv.conversation_id,
    DEMO_USER_ID,
    { order_id: 'A104', summary: 'Expired test.' },
    3,
    now,
  );
  appendConversationTurn(
    conv.conversation_id,
    DEMO_USER_ID,
    conv.revision,
    { user: 'u', assistant: 'a', sources: [] },
    expiredAction,
    db,
  );

  const pub = publicAction(expiredAction, now + 5);
  assert.equal(pub.status, 'expired');

  assert.throws(
    () =>
      decideAction(
        conv.conversation_id,
        DEMO_USER_ID,
        expiredAction.id,
        { confirm: true },
        db,
        now + 5,
      ),
    ActionConflict,
  );

  const approvedAction = makeAction(
    conv.conversation_id,
    DEMO_USER_ID,
    { order_id: 'A104', summary: 'Approved before expiry.' },
    3,
    now,
  );
  appendConversationTurn(
    conv.conversation_id,
    DEMO_USER_ID,
    conv.revision + 1,
    { user: 'u2', assistant: 'a2', sources: [] },
    approvedAction,
    db,
  );
  decideAction(conv.conversation_id, DEMO_USER_ID, approvedAction.id, { confirm: true }, db, now + 1);

  const recovered = decideAction(
    conv.conversation_id,
    DEMO_USER_ID,
    approvedAction.id,
    { confirm: true },
    db,
    now + 100,
  );
  assert.equal(recovered.status, 'approved');
});

test('Exercise 9: reusing an action key with a different summary raises IdempotencyConflictError', () => {
  const db = createMemoryStore();
  const key = '11111111-1111-4111-8111-111111111111';

  const first = createTicket(
    DEMO_USER_ID,
    key,
    { order_id: 'A104', summary: 'Original summary' },
    db,
  );
  assert.equal(first.replayed, false);

  const replay = createTicket(
    DEMO_USER_ID,
    key,
    { order_id: 'A104', summary: 'Original summary' },
    db,
  );
  assert.equal(replay.replayed, true);
  assert.equal(replay.ticket.ticket_id, first.ticket.ticket_id);

  assert.throws(
    () =>
      createTicket(
        DEMO_USER_ID,
        key,
        { order_id: 'A104', summary: 'Different summary' },
        db,
      ),
    IdempotencyConflictError,
  );
});

test('executeTool blocks unreferenced order IDs for prepare_support_ticket', () => {
  const res = executeTool({
    name: 'prepare_support_ticket',
    arguments: { order_id: 'A104', summary: 'Delay' },
    referenceText: 'Help me contact support.',
    context: makeTestContext(),
  });
  assert.equal(res.ok, false);
  if (!res.ok) {
    assert.equal(res.error.code, 'unreferenced_order');
  }
});