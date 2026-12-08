import { randomUUID, randomBytes } from 'node:crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import { runSupportAgent } from './src/server/agentEngine.ts';
import { DEMO_ORDERS, DEMO_USER_ID, POLICY_DOCUMENTS } from './src/server/knowledge.ts';
import {
  appendConversationTurn,
  createConversation,
  getConversationForOwner,
  getDiagnosticsState,
  recordRequestTrace,
  updateDiagnosticsConfig,
} from './src/server/store.ts';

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

async function startServer() {
  const app = express();

  // 3.1 Standardize public request identifiers before JSON parsing
  app.use('/api', (req: Request, res: Response, next: NextFunction) => {
    const incoming = req.header('X-Request-ID');
    req.requestId = incoming && incoming.trim() ? incoming.trim() : randomUUID();
    res.set('X-Request-ID', req.requestId);
    next();
  });

  app.use(express.json({ limit: '16kb' }));

  // Health endpoint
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

  // Load a conversation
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

    return res.json({
      conversation_id: lookup.conversation.conversation_id,
      revision: lookup.conversation.revision,
      turns: lookup.conversation.turns,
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

    // Exercise 5: Simulated integration failure when AI service is down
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

    const result = runSupportAgent({
      message: rawMessage.trim(),
      turns: lookup.conversation.turns,
      userId: DEMO_USER_ID,
      modelCallBudget: config.modelCallBudget,
      orders: DEMO_ORDERS,
      policies: POLICY_DOCUMENTS,
    });

    if (result.status === 'completed') {
      const saved = appendConversationTurn(id, DEMO_USER_ID, expectedRevision, {
        user: rawMessage.trim(),
        assistant: result.answer,
        sources: result.sources,
      });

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
      ...result,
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
      modelCallBudget:
        typeof req.body?.modelCallBudget === 'number' ? req.body.modelCallBudget : undefined,
    });

    return res.json({
      config: updated,
      request_id: req.requestId,
    });
  });

  // 3.4 Normalize Express's own failures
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
