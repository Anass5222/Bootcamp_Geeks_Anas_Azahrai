import { useEffect, useState } from 'react';
import { ApiError, requestJson } from './api';

export const STORAGE_KEY = 'conversation_id';

export interface SourceItem {
  source_id: string;
  title: string;
  section: string;
  text: string;
}

export interface ToolEventItem {
  call_id: string;
  name: string;
  status: string;
  duration_ms: number;
  detail?: string;
}

export type ActionStatus = 'pending' | 'approved' | 'completed' | 'cancelled' | 'expired';

export interface PendingActionItem {
  action_id: string;
  order_id: string;
  summary: string;
  status: ActionStatus;
  expires_at: number;
  ticket_id: string | null;
  created_at?: string;
}

export interface ConversationTurn {
  user: string;
  assistant: string;
  sources: SourceItem[];
  pending_action_id?: string | null;
  created_at?: string;
}

export interface MessageRunOutcome {
  answer: string;
  status: 'completed' | 'stopped';
  stop_reason: string;
  model_calls: number;
  tool_calls: number;
  tool_events: ToolEventItem[];
  sources: SourceItem[];
  pending_action?: PendingActionItem | null;
  request_id: string;
}

export type ConversationPhase =
  | 'restoring'
  | 'creating'
  | 'sending'
  | 'reloading'
  | 'confirming'
  | 'cancelling'
  | 'idle';

interface ReadConversationResponse {
  conversation_id: string;
  revision?: number;
  turns: ConversationTurn[];
  actions?: PendingActionItem[];
  request_id?: string;
}

interface CreateConversationResponse {
  conversation_id: string;
  revision?: number;
  request_id?: string;
}

interface ActionDecisionResponse {
  action: PendingActionItem;
  outcome?: 'unverified';
  message?: string;
  request_id?: string;
}

function conversationPath(id: string) {
  return `/api/conversations/${encodeURIComponent(id)}`;
}

function invalidResponse(requestId: string | null = null) {
  return new ApiError('The application returned an unexpected response.', {
    code: 'INVALID_RESPONSE',
    requestId,
  });
}

async function readConversation(id: string, signal?: AbortSignal): Promise<ReadConversationResponse> {
  const data = await requestJson<ReadConversationResponse>(conversationPath(id), { signal });

  if (!Array.isArray(data.turns)) {
    throw invalidResponse(data.request_id ?? null);
  }

  return data;
}

export function useConversation() {
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [revision, setRevision] = useState<number | undefined>(undefined);
  const [turns, setTurns] = useState<ConversationTurn[]>([]);
  const [actions, setActions] = useState<PendingActionItem[]>([]);
  const [draft, setDraft] = useState('');
  const [latestRun, setLatestRun] = useState<MessageRunOutcome | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [phase, setPhase] = useState<ConversationPhase>('restoring');
  const [needsReload, setNeedsReload] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    let savedId: string | null = null;

    async function restore() {
      try {
        savedId = localStorage.getItem(STORAGE_KEY);

        if (!savedId) return;

        const data = await readConversation(savedId, controller.signal);

        if (active) {
          setConversationId(savedId);
          setRevision(data.revision);
          setTurns(data.turns);
          setActions(data.actions || []);
        }
      } catch (err) {
        if (!active || (err instanceof Error && err.name === 'AbortError')) return;

        const apiErr =
          err instanceof ApiError
            ? err
            : new ApiError('Could not restore the saved conversation.', { code: 'RESTORE_FAILED' });

        if (apiErr.status === 404) {
          localStorage.removeItem(STORAGE_KEY);
        } else if (savedId) {
          setConversationId(savedId);
          setNeedsReload(true);
        }

        setError(apiErr);
      } finally {
        if (active) setPhase('idle');
      }
    }

    restore();

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  async function startNew() {
    setPhase('creating');
    setError(null);

    try {
      const data = await requestJson<CreateConversationResponse>('/api/conversations', {
        method: 'POST',
        body: {},
      });

      if (typeof data.conversation_id !== 'string') {
        throw invalidResponse(data.request_id ?? null);
      }

      localStorage.setItem(STORAGE_KEY, data.conversation_id);

      setConversationId(data.conversation_id);
      setRevision(data.revision ?? 1);
      setTurns([]);
      setActions([]);
      setDraft('');
      setLatestRun(null);
      setNeedsReload(false);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err
          : new ApiError('Could not create conversation.', { code: 'CREATE_FAILED' }),
      );
    } finally {
      setPhase('idle');
    }
  }

  async function reload() {
    if (!conversationId) return;

    setPhase('reloading');
    setError(null);

    try {
      const data = await readConversation(conversationId);

      setTurns(data.turns);
      setActions(data.actions || []);
      setRevision(data.revision);
      setLatestRun(null);
      setNeedsReload(false);
    } catch (err) {
      const apiErr =
        err instanceof ApiError
          ? err
          : new ApiError('Could not reload conversation.', { code: 'RELOAD_FAILED' });

      if (apiErr.status === 404) {
        localStorage.removeItem(STORAGE_KEY);
        setConversationId(null);
        setActions([]);
        setNeedsReload(false);
      } else {
        setNeedsReload(true);
      }

      setError(apiErr);
    } finally {
      setPhase('idle');
    }
  }

  async function send(overrideMessage?: string) {
    const textToSend = (overrideMessage ?? draft).trim();
    if (phase !== 'idle' || needsReload || !textToSend) {
      return;
    }

    let id = conversationId;
    let currentRevision = revision;

    setPhase('sending');
    setError(null);
    setLatestRun(null);
    if (overrideMessage !== undefined) {
      setDraft(overrideMessage);
    }

    try {
      if (!id) {
        const created = await requestJson<CreateConversationResponse>('/api/conversations', {
          method: 'POST',
          body: {},
        });

        if (typeof created.conversation_id !== 'string') {
          throw invalidResponse(created.request_id ?? null);
        }

        id = created.conversation_id;
        currentRevision = created.revision ?? 1;

        localStorage.setItem(STORAGE_KEY, id);
        setConversationId(id);
        setRevision(currentRevision);
      }

      const data = await requestJson<MessageRunOutcome>(`${conversationPath(id)}/messages`, {
        method: 'POST',
        body: {
          message: textToSend,
          expected_revision: currentRevision,
        },
      });

      if (
        typeof data.answer !== 'string' ||
        !['completed', 'stopped'].includes(data.status) ||
        !Array.isArray(data.sources) ||
        !Array.isArray(data.tool_events)
      ) {
        throw invalidResponse(data.request_id ?? null);
      }

      setLatestRun(data);

      if (data.status === 'completed') {
        setTurns((previous) => [
          ...previous,
          {
            user: textToSend,
            assistant: data.answer,
            sources: data.sources,
            pending_action_id: data.pending_action?.action_id ?? null,
          },
        ]);
        if (data.pending_action) {
          setActions((previous) => [...previous, data.pending_action!]);
        }
        setRevision((prev) => (prev !== undefined ? prev + 1 : undefined));
        setDraft('');
      }
    } catch (err) {
      const apiErr =
        err instanceof ApiError
          ? err
          : new ApiError('The request failed.', { code: 'REQUEST_FAILED' });

      setError(apiErr);

      if (id && (apiErr.status === 409 || apiErr.status >= 500 || !apiErr.status)) {
        setNeedsReload(true);
      }
    } finally {
      setPhase('idle');
    }
  }

  async function decideAction(actionId: string, decision: 'confirm' | 'cancel') {
    if (phase !== 'idle' || needsReload || !conversationId) {
      return;
    }

    setPhase(decision === 'confirm' ? 'confirming' : 'cancelling');
    setError(null);

    try {
      await requestJson<ActionDecisionResponse>(
        `${conversationPath(conversationId)}/actions/${encodeURIComponent(actionId)}/${decision}`,
        {
          method: 'POST',
          body: {},
        },
      );

      const saved = await readConversation(conversationId);
      setTurns(saved.turns);
      setActions(saved.actions || []);
      setRevision(saved.revision);
      setNeedsReload(false);
    } catch (err) {
      const apiErr =
        err instanceof ApiError
          ? err
          : new ApiError('Could not update the proposal.', { code: 'ACTION_FAILED' });
      setError(apiErr);

      try {
        const saved = await readConversation(conversationId);
        setTurns(saved.turns);
        setActions(saved.actions || []);
        setRevision(saved.revision);
      } catch {
        setNeedsReload(true);
      }
    } finally {
      setPhase('idle');
    }
  }

  return {
    conversationId,
    turns,
    actions,
    draft,
    setDraft,
    latestRun,
    error,
    phase,
    needsReload,
    busy: phase !== 'idle',
    startNew,
    reload,
    send,
    decideAction,
  };
}