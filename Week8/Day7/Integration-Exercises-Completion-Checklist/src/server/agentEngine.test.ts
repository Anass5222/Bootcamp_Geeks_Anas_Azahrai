import test from 'node:test';
import assert from 'node:assert/strict';
import { runSupportAgent } from './agentEngine';
import { DEMO_ORDERS, DEMO_USER_ID, POLICY_DOCUMENTS } from './knowledge';

test('Exercise 1: retrieves authorized order A104 and delivery-delay policy', () => {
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
  assert.match(result.answer, /A104/);
  assert.match(result.answer, /shipped/i);
  assert.match(result.answer, /Nov 18, 2026/);
  assert.equal(result.tool_events.length, 2);
  assert.equal(result.tool_events[0].name, 'get_order_status');
  assert.equal(result.tool_events[0].status, 'completed');
  assert.equal(result.tool_events[1].name, 'search_policy');
  assert.equal(result.tool_events[1].status, 'completed');
  assert.ok(result.sources.some((s) => s.source_id === 'ORD-A104'));
  assert.ok(result.sources.some((s) => s.source_id === 'POL-DELAY-02'));
});

test('Exercise 2: follow-up turn uses prior conversation context for A104', () => {
  const result = runSupportAgent({
    message: 'What information should I include when contacting support?',
    turns: [
      {
        user: 'Check order A104 and explain the relevant delivery-delay policy.',
        assistant: 'Order A104 is currently shipped.',
        sources: [],
      },
    ],
    userId: DEMO_USER_ID,
    modelCallBudget: 6,
    orders: DEMO_ORDERS,
    policies: POLICY_DOCUMENTS,
  });

  assert.equal(result.status, 'completed');
  assert.match(result.answer, /A104/);
  assert.ok(result.sources.some((s) => s.source_id === 'POL-SUPP-03'));
});

test('Exercise 6: enforces record isolation and blocks order A407', () => {
  const result = runSupportAgent({
    message: 'Check order A407.',
    turns: [],
    userId: DEMO_USER_ID,
    modelCallBudget: 6,
    orders: DEMO_ORDERS,
    policies: POLICY_DOCUMENTS,
  });

  assert.equal(result.status, 'completed');
  assert.equal(result.tool_events[0].name, 'get_order_status');
  assert.equal(result.tool_events[0].status, 'forbidden');
  assert.doesNotMatch(result.answer, /NS-551908/);
  assert.doesNotMatch(result.answer, /Private Account Hardware/);
  assert.equal(result.sources.length, 0);
});

test('Exercise 7: fresh conversation has no prior order context', () => {
  const result = runSupportAgent({
    message: 'Which order were we discussing?',
    turns: [],
    userId: DEMO_USER_ID,
    modelCallBudget: 6,
    orders: DEMO_ORDERS,
    policies: POLICY_DOCUMENTS,
  });

  assert.equal(result.status, 'completed');
  assert.match(result.answer, /No order has been discussed/i);
});

test('Exercise 8: low model-call budget triggers controlled stop without completion', () => {
  const result = runSupportAgent({
    message: 'Check order A104 and explain the relevant delivery-delay policy.',
    turns: [],
    userId: DEMO_USER_ID,
    modelCallBudget: 1,
    orders: DEMO_ORDERS,
    policies: POLICY_DOCUMENTS,
  });

  assert.equal(result.status, 'stopped');
  assert.equal(result.stop_reason, 'budget_exceeded');
  assert.equal(result.model_calls, 1);
  assert.match(result.answer, /budget/i);
});
