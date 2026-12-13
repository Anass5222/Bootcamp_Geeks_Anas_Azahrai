import { randomUUID, randomBytes, timingSafeEqual } from 'node:crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import { runSupportAgent } from './src/server/agentEngine.ts';
import {
  ActionConflict,
  ActionNotFound,
  completeAction,
  decideAction,
  getAction,
  listActions,
  makeAction,
  publicAction,
} from './src/server/actions.ts';
import { DEMO_ORDERS, DEMO_USER_ID, POLICY_DOCUMENTS } from './src/server/knowledge.ts';
import {
  appendConversationTurn,
  createConversation,
  getConversationForOwner,
  getDiagnosticsState,
  recordRequestTrace,
  updateDiagnosticsConfig,
} from './src/server/store.ts';
import {
  createTicket,
  IdempotencyConflictError,
  listTicketsForOwner,
} from './src/server/tickets.ts';
import { type ExecutionContext, type Permission } from './src/server/tools.ts';

declare module 'express-serve-static-core' {
  interface Request {
    requestId: string;
  }
}

const PORT = Number(process.env.PORT || 3000);
const SERVICE_TOKEN = process.env.AI_SERVICE_TOKEN || randomBytes(32).toString('hex');

const ERROR_CODES: Record<number, string> = {
  400: 'INVALID_REQUEST',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONVERSATION_CONFLICT',
  413: 'PAYLOAD_TOO_LARGE',
  429: 'RATE_LIMITED',
  502: 'AI_SERVICE_ERROR',
  504: 'TIMEOUT',
};

function sendApiError(
  res: Response,
  status: number,
  code: string,
  message: string,
  requestId: string,
) {
  return res.status(status).json({
    error: {
      code,
      message,
    },
    request_id: requestId,
  });
}

function isPlainEmptyObject(value: unknown): boolean {
  return (
    value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    Object.keys(value as Record<string, unknown>).length === 0
  );
}

function makeContext(requestId: string): ExecutionContext {
  const permissions: ReadonlySet<Permission> = new Set([
    'orders:read',
    'policies:read',
    'tickets:propose',
    'tickets:create',
  ]);
  return {
    userId: DEMO_USER_ID,
    permissions,
    requestId,
    deadlineMs: Date.now() + 45_000,
    orders: DEMO_ORDERS,
    policies: POLICY_DOCUMENTS,
  };
}

function requireInternalService(req: Request, res: Response, next: NextFunction) {
  const provided = req.header('X-Service-Token') || '';
  const a = Buffer.from(provided);
  const b = Buffer.from(SERVICE_TOKEN);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return res.status(401).json({ error: 'Unauthorized internal service request.' });
  }
  return next();
}

async function startServer() {
  const app = express();

  app.use('/api', (req: Request, res: Response, next: NextFunction) => {
    const incoming = req.header('X-Request-ID');
    req.requestId = incoming && incoming.trim() ? incoming.trim() : randomUUID();
    res.set('X-Request-ID', req.requestId);
    next();
  });

  app.use('/internal', (req: Request, res: Response, next: NextFunction) => {
    const incoming = req.header('X-Request-ID');
    req.requestId = incoming && incoming.trim() ? incoming.trim() : randomUUID();
    res.set('X-Request-ID', req.requestId);
    next();
  });

  app.use(express.json({ limit: '16kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', service_token_configured: Boolean(SERVICE_TOKEN) });
  });

  // Create a conversation
  app.post('/api/conversations', (req: Request, res: Response) => {
    const created = createConversation(DEMO_USER_ID);
    recordRequestTrace({
      request_id: req.requestId,
      timestamp: new Date().toISOString(),
      method: req.method,
      path: req.originalUrl,
      http_status: 201,
      outcome: 'ok',
      conversation_id: created.conversation_id,
      error_code: null,
      model_calls: 0,
      tool_calls: 0,
      tool_events: [],
    });

    return res.status(201).json({
      conversation_id: created.conversation_id,
      revision: created.revision,
      request_id: req.requestId,
    });
  });

  // Load a conversation with persisted turns and actions
  app.get('/api/conversations/:id', (req: Request, res: Response) => {
    const id = String(req.params.id || '');
    const lookup = getConversationForOwner(id, DEMO_USER_ID);

    if (lookup.status === 'not_found') {
      recordRequestTrace({
        request_id: req.requestId,
        timestamp: new Date().toISOString(),
        method: req.method,
        path: req.originalUrl,
        http_status: 404,
        outcome: 'error',
        conversation_id: id,
        error_code: ERROR_CODES[404],
        model_calls: 0,
        tool_calls: 0,
        tool_events: [],
      });
      return sendApiError(res, 404, ERROR_CODES[404], 'Conversation not found.', req.requestId);
    }

    if (lookup.status !== 'ok') {
      return sendApiError(
        res,
        403,
        ERROR_CODES[403],
        'You do not have access to this conversation.',
        req.requestId,
      );
    }

    const actions = listActions(id, DEMO_USER_ID);

    return res.json({
      conversation_id: lookup.conversation.conversation_id,
      revision: lookup.conversation.revision,
      turns: lookup.conversation.turns,
      actions,
      request_id: req.requestId,
    });
  });

  // Process a new message
  app.post('/api/conversations/:id/messages', (req: Request, res: Response) => {
    const id = String(req.params.id || '');
    const rawMessage = req.body?.message;
    const expectedRevision =
      typeof req.body?.expected_revision === 'number' ? req.body.expected_revision : undefined;

    if (typeof rawMessage !== 'string' || !rawMessage.trim()) {
      return sendApiError(
        res,
        400,
        ERROR_CODES[400],
        'Message must be a non-empty string.',
        req.requestId,
      );
    }

    if (rawMessage.trim().length > 2000) {
      return sendApiError(
        res,
        400,
        ERROR_CODES[400],
        'Message exceeds maximum length of 2000 characters.',
        req.requestId,
      );
    }

    const lookup = getConversationForOwner(id, DEMO_USER_ID);
    if (lookup.status === 'not_found') {
      return sendApiError(res, 404, ERROR_CODES[404], 'Conversation not found.', req.requestId);
    }
    if (lookup.status !== 'ok') {
      return sendApiError(
        res,
        403,
        ERROR_CODES[403],
        'You do not have access to this conversation.',
        req.requestId,
      );
    }

    const { config } = getDiagnosticsState();

    if (config.simulateOutage) {
      recordRequestTrace({
        request_id: req.requestId,
        timestamp: new Date().toISOString(),
        method: req.method,
        path: req.originalUrl,
        http_status: 502,
        outcome: 'error',
        conversation_id: id,
        error_code: 'AI_SERVICE_UNAVAILABLE',
        model_calls: 0,
        tool_calls: 0,
        tool_events: [],
      });
      return sendApiError(
        res,
        502,
        'AI_SERVICE_UNAVAILABLE',
        'Could not reach the AI service.',
        req.requestId,
      );
    }

    const context = makeContext(req.requestId);
    const result = runSupportAgent({
      message: rawMessage.trim(),
      turns: lookup.conversation.turns,
      userId: DEMO_USER_ID,
      modelCallBudget: config.modelCallBudget,
      orders: DEMO_ORDERS,
      policies: POLICY_DOCUMENTS,
      context,
    });

    const { ticket_draft: draft, ...publicResult } = result;
    let savedAction = null;

    if (result.status === 'completed') {
      if (draft !== null) {
        savedAction = makeAction(id, DEMO_USER_ID, draft, config.actionTtlSeconds);
      }

      const saved = appendConversationTurn(
        id,
        DEMO_USER_ID,
        expectedRevision,
        {
          user: rawMessage.trim(),
          assistant: result.answer,
          sources: result.sources,
        },
        savedAction,
      );

      if (saved.status === 'conflict') {
        return sendApiError(
          res,
          409,
          ERROR_CODES[409],
          'The conversation changed before your message finished. Reload before resending.',
          req.requestId,
        );
      }
    }

    const pendingAction =
      savedAction !== null
        ? publicAction(getAction(id, DEMO_USER_ID, savedAction.id))
        : null;

    recordRequestTrace({
      request_id: req.requestId,
      timestamp: new Date().toISOString(),
      method: req.method,
      path: req.originalUrl,
      http_status: 200,
      outcome: result.status,
      conversation_id: id,
      error_code: null,
      model_calls: result.model_calls,
      tool_calls: result.tool_calls,
      tool_events: result.tool_events,
    });

    return res.status(200).json({
      ...publicResult,
      pending_action: pendingAction,
      request_id: req.requestId,
    });
  });

  // Confirm an existing pending or approved (unverified) action using stored details only
  app.post(
    '/api/conversations/:id/actions/:actionId/confirm',
    async (req: Request, res: Response) => {
      const id = String(req.params.id || '');
      const actionId = String(req.params.actionId || '');

      // Exercise 5: Reject any payload substitution attempt
      if (!isPlainEmptyObject(req.body)) {
        recordRequestTrace({
          request_id: req.requestId,
          timestamp: new Date().toISOString(),
          method: req.method,
          path: req.originalUrl,
          http_status: 400,
          outcome: 'error',
          conversation_id: id,
          error_code: ERROR_CODES[400],
          model_calls: 0,
          tool_calls: 0,
          tool_events: [],
        });
        return sendApiError(
          res,
          400,
          ERROR_CODES[400],
          'Confirmation accepts an empty JSON object.',
          req.requestId,
        );
      }

      const context = makeContext(req.requestId);
      if (!context.permissions.has('tickets:create')) {
        return sendApiError(
          res,
          403,
          ERROR_CODES[403],
          'Ticket creation is not permitted.',
          req.requestId,
        );
      }

      let action;
      try {
        action = decideAction(id, DEMO_USER_ID, actionId, { confirm: true });
      } catch (err) {
        if (err instanceof ActionNotFound) {
          return sendApiError(
            res,
            404,
            ERROR_CODES[404],
            'Conversation or action not found.',
            req.requestId,
          );
        }
        if (err instanceof ActionConflict) {
          recordRequestTrace({
            request_id: req.requestId,
            timestamp: new Date().toISOString(),
            method: req.method,
            path: req.originalUrl,
            http_status: 409,
            outcome: 'error',
            conversation_id: id,
            error_code: 'ACTION_CONFLICT',
            model_calls: 0,
            tool_calls: 0,
            tool_events: [],
          });
          return sendApiError(res, 409, 'ACTION_CONFLICT', err.message, req.requestId);
        }
        throw err;
      }

      // Exercise 4: Repeat confirmation on already completed action returns same result
      if (action.status === 'completed') {
        recordRequestTrace({
          request_id: req.requestId,
          timestamp: new Date().toISOString(),
          method: req.method,
          path: req.originalUrl,
          http_status: 200,
          outcome: 'ok',
          conversation_id: id,
          error_code: null,
          model_calls: 0,
          tool_calls: 0,
          tool_events: [],
        });
        return res.status(200).json({
          action: publicAction(action),
          request_id: req.requestId,
        });
      }

      const { config } = getDiagnosticsState();

      try {
        // Exercise 8: Simulate ticket business service outage / timeout
        if (config.simulateTicketOutage) {
          throw new Error('Ticket business service is unavailable.');
        }

        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 5000);
        let response: globalThis.Response;
        try {
          response = await fetch(`http://127.0.0.1:${PORT}/internal/tickets`, {
            method: 'POST',
            signal: controller.signal,
            redirect: 'error',
            headers: {
              'Content-Type': 'application/json',
              'X-Service-Token': SERVICE_TOKEN,
              'X-User-ID': context.userId,
              'X-Request-ID': context.requestId,
              'Idempotency-Key': action.id,
            },
            body: JSON.stringify({
              order_id: action.order_id,
              summary: action.summary,
            }),
          });
        } finally {
          clearTimeout(timer);
        }

        if (response.status !== 200 && response.status !== 201) {
          throw new Error('Ticket creation was not verified.');
        }

        const ticket = (await response.json()) as Record<string, unknown>;
        if (
          !ticket ||
          typeof ticket !== 'object' ||
          typeof ticket.ticket_id !== 'string' ||
          !ticket.ticket_id ||
          ticket.order_id !== action.order_id ||
          ticket.summary !== action.summary
        ) {
          throw new Error('Unexpected ticket response.');
        }

        const completed = completeAction(id, DEMO_USER_ID, actionId, ticket.ticket_id);

        recordRequestTrace({
          request_id: req.requestId,
          timestamp: new Date().toISOString(),
          method: req.method,
          path: req.originalUrl,
          http_status: 200,
          outcome: 'completed',
          conversation_id: id,
          error_code: null,
          model_calls: 0,
          tool_calls: 0,
          tool_events: [],
        });

        return res.status(200).json({
          action: publicAction(completed),
          request_id: req.requestId,
        });
      } catch {
        // Keep action in 'approved' state so the user can recover with the same Idempotency-Key
        recordRequestTrace({
          request_id: req.requestId,
          timestamp: new Date().toISOString(),
          method: req.method,
          path: req.originalUrl,
          http_status: 202,
          outcome: 'unverified',
          conversation_id: id,
          error_code: 'TICKET_UNVERIFIED',
          model_calls: 0,
          tool_calls: 0,
          tool_events: [],
        });

        return res.status(202).json({
          action: publicAction(action),
          outcome: 'unverified',
          message:
            'Approval was recorded, but ticket creation has not been verified. Recover using this same action.',
          request_id: req.requestId,
        });
      }
    },
  );

  // Cancel a pending proposal
  app.post('/api/conversations/:id/actions/:actionId/cancel', (req: Request, res: Response) => {
    const id = String(req.params.id || '');
    const actionId = String(req.params.actionId || '');

    if (!isPlainEmptyObject(req.body)) {
      return sendApiError(
        res,
        400,
        ERROR_CODES[400],
        'Cancellation accepts an empty JSON object.',
        req.requestId,
      );
    }

    try {
      const action = decideAction(id, DEMO_USER_ID, actionId, { confirm: false });
      recordRequestTrace({
        request_id: req.requestId,
        timestamp: new Date().toISOString(),
        method: req.method,
        path: req.originalUrl,
        http_status: 200,
        outcome: 'ok',
        conversation_id: id,
        error_code: null,
        model_calls: 0,
        tool_calls: 0,
        tool_events: [],
      });
      return res.status(200).json({
        action: publicAction(action),
        request_id: req.requestId,
      });
    } catch (err) {
      if (err instanceof ActionNotFound) {
        return sendApiError(
          res,
          404,
          ERROR_CODES[404],
          'Conversation or action not found.',
          req.requestId,
        );
      }
      if (err instanceof ActionConflict) {
        recordRequestTrace({
          request_id: req.requestId,
          timestamp: new Date().toISOString(),
          method: req.method,
          path: req.originalUrl,
          http_status: 409,
          outcome: 'error',
          conversation_id: id,
          error_code: 'ACTION_CONFLICT',
          model_calls: 0,
          tool_calls: 0,
          tool_events: [],
        });
        return sendApiError(res, 409, 'ACTION_CONFLICT', err.message, req.requestId);
      }
      throw err;
    }
  });

  // Internal Ticket Business API (durable idempotency + ownership check + payload hash check)
  app.post('/internal/tickets', requireInternalService, (req: Request, res: Response, next: NextFunction) => {
    const userId = req.header('X-User-ID') || '';
    const actionKey = req.header('Idempotency-Key') || '';
    const body = req.body;

    if (
      !body ||
      typeof body !== 'object' ||
      Array.isArray(body) ||
      Object.keys(body).sort().join(',') !== 'order_id,summary' ||
      typeof body.order_id !== 'string' ||
      !/^A[0-9]{3}$/.test(body.order_id) ||
      typeof body.summary !== 'string'
    ) {
      return res.status(400).json({ error: 'Invalid ticket details.' });
    }

    const summary = body.summary.trim();
    if (!summary || [...summary].length > 500) {
      return res.status(400).json({ error: 'Invalid ticket summary.' });
    }

    if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(actionKey)) {
      return res.status(400).json({ error: 'Invalid action key.' });
    }

    const order = DEMO_ORDERS.find((item) => item.order_id === body.order_id);
    if (!order || order.owner_id !== userId) {
      return res.status(404).json({ error: 'Order unavailable.' });
    }

    try {
      const result = createTicket(userId, actionKey, {
        order_id: body.order_id,
        summary,
      });

      return res.status(result.replayed ? 200 : 201).json(result.ticket);
    } catch (error) {
      if (error instanceof IdempotencyConflictError) {
        return res.status(409).json({
          error: 'Action key reused with different details.',
        });
      }
      return next(error);
    }
  });

  // Public Tickets list for the signed-in demonstration user
  app.get('/api/tickets', (req: Request, res: Response) => {
    return res.json({
      tickets: listTicketsForOwner(DEMO_USER_ID),
      request_id: req.requestId,
    });
  });

  // Authorized orders API (demonstrating record isolation)
  app.get('/api/orders', (req: Request, res: Response) => {
    const owned = DEMO_ORDERS.filter((order) => order.owner_id === DEMO_USER_ID);
    return res.json({
      orders: owned,
      request_id: req.requestId,
    });
  });

  app.get('/api/orders/:id', (req: Request, res: Response) => {
    const orderId = String(req.params.id || '').toUpperCase();
    const order = DEMO_ORDERS.find((item) => item.order_id === orderId);

    if (!order) {
      return sendApiError(res, 404, ERROR_CODES[404], 'Order not found.', req.requestId);
    }

    if (order.owner_id !== DEMO_USER_ID) {
      return sendApiError(
        res,
        403,
        ERROR_CODES[403],
        `Order ${orderId} belongs to another account.`,
        req.requestId,
      );
    }

    return res.json({
      order,
      request_id: req.requestId,
    });
  });

  // Store knowledge policies API
  app.get('/api/policies', (req: Request, res: Response) => {
    return res.json({
      policies: POLICY_DOCUMENTS,
      request_id: req.requestId,
    });
  });

  // Diagnostics & exercise simulation controls
  app.get('/api/diagnostics', (req: Request, res: Response) => {
    const diag = getDiagnosticsState();
    return res.json({
      ...diag,
      request_id: req.requestId,
    });
  });

  app.post('/api/diagnostics', (req: Request, res: Response) => {
    const updated = updateDiagnosticsConfig({
      simulateOutage:
        typeof req.body?.simulateOutage === 'boolean' ? req.body.simulateOutage : undefined,
      simulateTicketOutage:
        typeof req.body?.simulateTicketOutage === 'boolean'
          ? req.body.simulateTicketOutage
          : undefined,
      actionTtlSeconds:
        typeof req.body?.actionTtlSeconds === 'number' ? req.body.actionTtlSeconds : undefined,
      modelCallBudget:
        typeof req.body?.modelCallBudget === 'number' ? req.body.modelCallBudget : undefined,
    });

    return res.json({
      config: updated,
      request_id: req.requestId,
    });
  });

  // Exercise 9 server-side test runner: probes /internal/tickets with same Idempotency-Key and altered summary
  app.post('/api/diagnostics/probe-idempotency-conflict', async (req: Request, res: Response) => {
    const testKey = randomUUID();
    const first = await fetch(`http://127.0.0.1:${PORT}/internal/tickets`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Service-Token': SERVICE_TOKEN,
        'X-User-ID': DEMO_USER_ID,
        'X-Request-ID': req.requestId,
        'Idempotency-Key': testKey,
      },
      body: JSON.stringify({
        order_id: 'A104',
        summary: 'Initial delivery delay summary for idempotency check.',
      }),
    });
    const firstBody = await first.json().catch(() => null);

    const second = await fetch(`http://127.0.0.1:${PORT}/internal/tickets`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Service-Token': SERVICE_TOKEN,
        'X-User-ID': DEMO_USER_ID,
        'X-Request-ID': req.requestId,
        'Idempotency-Key': testKey,
      },
      body: JSON.stringify({
        order_id: 'A104',
        summary: 'Modified summary attempting to reuse the same key.',
      }),
    });
    const secondBody = await second.json().catch(() => null);

    return res.json({
      action_key: testKey,
      first_status: first.status,
      first_body: firstBody,
      second_status: second.status,
      second_body: secondBody,
      request_id: req.requestId,
    });
  });

  // Normalize Express's own failures
  app.use((error: { type?: string; name?: string }, req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) {
      return next(error);
    }

    if (error.type === 'entity.parse.failed') {
      return sendApiError(
        res,
        400,
        'INVALID_JSON',
        'The request body must contain valid JSON.',
        req.requestId,
      );
    }

    if (error.type === 'entity.too.large') {
      return sendApiError(
        res,
        413,
        'PAYLOAD_TOO_LARGE',
        'The request body is too large.',
        req.requestId,
      );
    }

    console.error({
      request_id: req.requestId,
      event: 'application_error',
      error_type: error.name || 'Error',
    });

    return sendApiError(
      res,
      500,
      'INTERNAL_ERROR',
      'The application could not complete the request.',
      req.requestId,
    );
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Support Assistant server listening on http://localhost:${PORT}`);
  });
}

startServer();