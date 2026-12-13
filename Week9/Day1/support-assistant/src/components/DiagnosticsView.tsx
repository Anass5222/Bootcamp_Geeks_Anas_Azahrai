import { useEffect, useState } from 'react';
import {
  Activity,
  FolderTree,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import { ApiError, requestJson } from '../api';
import { STORAGE_KEY, type PendingActionItem } from '../useConversation';

interface DiagnosticsConfig {
  simulateOutage: boolean;
  simulateTicketOutage: boolean;
  actionTtlSeconds: number;
  modelCallBudget: number;
}

interface TraceRecord {
  request_id: string;
  timestamp: string;
  method: string;
  path: string;
  http_status: number;
  outcome: string;
  conversation_id: string | null;
  error_code: string | null;
  model_calls: number;
  tool_calls: number;
}

interface DiagnosticsViewProps {
  conversationId: string | null;
  actions: PendingActionItem[];
  onRefreshConversation: () => Promise<void>;
}

const ARCHITECTURE_TREE = `support-assistant/
├── src/
│   ├── api.ts                        # Shared ApiError & requestJson client
│   ├── useConversation.ts            # Restore, reload, send & action decision state
│   ├── components/
│   │   ├── ActionCard.tsx            # Review, confirm, cancel & recover ticket proposals
│   │   ├── TicketsView.tsx           # Persisted business tickets ledger
│   │   ├── OrdersView.tsx            # Authorized orders & ownership isolation probe
│   │   ├── PoliciesView.tsx          # Store policy knowledge base
│   │   ├── DiagnosticsView.tsx       # Exercise 3–9 probes, outage & TTL controls, traces
│   │   ├── SourceList.tsx            # Retrieved evidence cards
│   │   └── ToolActivity.tsx          # Tool events, call counts & request_id
│   ├── server/
│   │   ├── tools.ts                  # TicketProposalArguments, prepare_support_ticket & checks
│   │   ├── actions.ts                # Pending action states, TTL & atomic decisions
│   │   ├── tickets.ts                # Idempotent ticket store & SHA-256 payload protection
│   │   ├── agentEngine.ts            # Agent loop, single-proposal limit & budget stop
│   │   ├── knowledge.ts              # Authorized orders & store policies
│   │   ├── store.ts                  # Atomic turn + action persistence & traces
│   │   └── agentEngine.test.ts       # Unit tests for Exercises 1–9
│   └── App.tsx                       # Support Assistant Workspace
└── server.ts                         # Express gateway, /confirm, /cancel & /internal/tickets`;

export default function DiagnosticsView({
  conversationId,
  actions,
  onRefreshConversation,
}: DiagnosticsViewProps) {
  const [config, setConfig] = useState<DiagnosticsConfig>({
    simulateOutage: false,
    simulateTicketOutage: false,
    actionTtlSeconds: 600,
    modelCallBudget: 6,
  });
  const [traces, setTraces] = useState<TraceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [probeOutput, setProbeOutput] = useState<{
    title: string;
    ok: boolean;
    detail: string;
  } | null>(null);

  async function loadDiagnostics() {
    setLoading(true);
    try {
      const data = await requestJson<{ config: DiagnosticsConfig; traces: TraceRecord[] }>(
        '/api/diagnostics',
      );
      setConfig(data.config);
      setTraces(data.traces);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDiagnostics();
  }, []);

  async function updateConfig(next: Partial<DiagnosticsConfig>) {
    setSaving(true);
    try {
      const data = await requestJson<{ config: DiagnosticsConfig }>('/api/diagnostics', {
        method: 'POST',
        body: next,
      });
      setConfig(data.config);
    } finally {
      setSaving(false);
    }
  }

  function triggerInvalidConversationReload() {
    localStorage.setItem(STORAGE_KEY, 'conv_invalid_404_test');
    window.location.reload();
  }

  async function runRepeatConfirmProbe() {
    const completed = [...actions].reverse().find((item) => item.status === 'completed');
    if (!conversationId || !completed) {
      setProbeOutput({
        title: 'Exercise 4 · Repeat Confirmation',
        ok: false,
        detail: 'Prepare and confirm a ticket proposal to completed status in Conversation first.',
      });
      return;
    }

    try {
      const res = await requestJson<{ action: PendingActionItem }>(
        `/api/conversations/${encodeURIComponent(conversationId)}/actions/${encodeURIComponent(
          completed.action_id,
        )}/confirm`,
        { method: 'POST', body: {} },
      );
      await onRefreshConversation();
      await loadDiagnostics();
      setProbeOutput({
        title: 'Exercise 4 · Repeat Confirmation',
        ok: true,
        detail: `HTTP 200 · Action ${res.action.action_id} returned status="${res.action.status}" and ticket_id="${res.action.ticket_id ?? 'none'}".`,
      });
    } catch (err) {
      const apiErr = err instanceof ApiError ? err : null;
      setProbeOutput({
        title: 'Exercise 4 · Repeat Confirmation',
        ok: false,
        detail: `HTTP ${apiErr?.status ?? 0} ${apiErr?.code ?? ''}: ${apiErr?.message ?? 'Failed.'}`,
      });
    }
  }

  async function runPayloadSubstitutionProbe() {
    const latest = actions[actions.length - 1];
    if (!conversationId || !latest) {
      setProbeOutput({
        title: 'Exercise 5 · Payload Substitution',
        ok: false,
        detail: 'Prepare a ticket proposal in Conversation first so there is an action ID to target.',
      });
      return;
    }

    try {
      await requestJson(
        `/api/conversations/${encodeURIComponent(conversationId)}/actions/${encodeURIComponent(
          latest.action_id,
        )}/confirm`,
        {
          method: 'POST',
          body: {
            order_id: 'A112',
            summary: 'Injected replacement summary from browser',
          },
        },
      );
      setProbeOutput({
        title: 'Exercise 5 · Payload Substitution',
        ok: false,
        detail: 'Unexpectedly accepted non-empty confirmation payload.',
      });
    } catch (err) {
      const apiErr = err instanceof ApiError ? err : null;
      await loadDiagnostics();
      setProbeOutput({
        title: 'Exercise 5 · Payload Substitution',
        ok: apiErr?.status === 400,
        detail: `Rejected as expected with HTTP ${apiErr?.status ?? 0} (${apiErr?.code}): ${apiErr?.message}`,
      });
    }
  }

  async function runIdempotencyConflictProbe() {
    try {
      const res = await requestJson<{
        action_key: string;
        first_status: number;
        first_body: { ticket_id?: string };
        second_status: number;
        second_body: { error?: string };
      }>('/api/diagnostics/probe-idempotency-conflict', {
        method: 'POST',
        body: {},
      });

      setProbeOutput({
        title: 'Exercise 9 · Idempotency Key Reuse Conflict',
        ok: res.first_status === 201 && res.second_status === 409,
        detail: `Key ${res.action_key}: First call -> HTTP ${res.first_status} (ticket ${res.first_body?.ticket_id}). Second call with altered summary -> HTTP ${res.second_status} ("${res.second_body?.error}").`,
      });
    } catch (err) {
      const apiErr = err instanceof ApiError ? err : null;
      setProbeOutput({
        title: 'Exercise 9 · Idempotency Key Reuse Conflict',
        ok: false,
        detail: apiErr?.message ?? 'Probe failed.',
      });
    }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="mb-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <SlidersHorizontal className="h-5 w-5 text-blue-600" aria-hidden="true" />
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Failure, Expiration & Budget Controls
              </h2>
              <p className="text-xs text-slate-500">
                Configure backend behavior to verify uncertain outcomes, proposal expiration, outages, and budget stops.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={loadDiagnostics}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Refresh Traces</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
            <h3 className="text-sm font-semibold text-slate-900">
              Exercise 8 · Ticket Service Outage
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Simulates <code>/internal/tickets</code> unavailable during confirmation (<code>HTTP 202 unverified</code>), keeping the action <code>approved</code> for recovery.
            </p>
            <button
              type="button"
              disabled={saving}
              aria-pressed={config.simulateTicketOutage}
              onClick={() => updateConfig({ simulateTicketOutage: !config.simulateTicketOutage })}
              className={`mt-3 cursor-pointer rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                config.simulateTicketOutage
                  ? 'bg-red-600 text-white hover:bg-red-700'
                  : 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
              }`}
            >
              {config.simulateTicketOutage ? 'Ticket Outage Active (Restore)' : 'Simulate Ticket Outage'}
            </button>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
            <h3 className="text-sm font-semibold text-slate-900">
              Exercise 7 · Proposal Expiration TTL
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Shorten <code>make_action</code> expiration to <code>3s</code>, wait 4 seconds, then try confirming an expired proposal.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {[3, 600].map((ttl) => (
                <button
                  key={ttl}
                  type="button"
                  disabled={saving}
                  onClick={() => updateConfig({ actionTtlSeconds: ttl })}
                  className={`cursor-pointer rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                    config.actionTtlSeconds === ttl
                      ? 'bg-blue-600 text-white'
                      : 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  {ttl === 3 ? '3s (Short TTL)' : '600s (Normal)'}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
            <h3 className="text-sm font-semibold text-slate-900">
              Model-Call Budget
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Set budget to <code>1</code> to verify a stopped run never produces a persistent pending action.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {[1, 6].map((budget) => (
                <button
                  key={budget}
                  type="button"
                  disabled={saving}
                  onClick={() => updateConfig({ modelCallBudget: budget })}
                  className={`cursor-pointer rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                    config.modelCallBudget === budget
                      ? 'bg-blue-600 text-white'
                      : 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  {budget === 1 ? 'Budget: 1 (Stop)' : 'Budget: 6 (Normal)'}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
            <h3 className="text-sm font-semibold text-slate-900">
              AI Service Outage
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Simulates AI service unavailable (<code>502 AI_SERVICE_UNAVAILABLE</code>) while preserving your draft.
            </p>
            <button
              type="button"
              disabled={saving}
              aria-pressed={config.simulateOutage}
              onClick={() => updateConfig({ simulateOutage: !config.simulateOutage })}
              className={`mt-3 cursor-pointer rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                config.simulateOutage
                  ? 'bg-red-600 text-white hover:bg-red-700'
                  : 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
              }`}
            >
              {config.simulateOutage ? 'AI Outage Active (Restore)' : 'Simulate AI Outage'}
            </button>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
            <h3 className="text-sm font-semibold text-slate-900">
              Invalid Saved ID (404)
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Writes an invalid <code>conversation_id</code> to <code>localStorage</code> and reloads to test 404 recovery.
            </p>
            <button
              type="button"
              onClick={triggerInvalidConversationReload}
              className="mt-3 cursor-pointer rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap"
            >
              Set Invalid ID & Reload
            </button>
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="mb-4 flex items-center gap-2.5">
          <ShieldCheck className="h-5 w-5 text-blue-600" aria-hidden="true" />
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Confirmation & Idempotency Probes (Exercises 4, 5 & 9)
            </h2>
            <p className="text-xs text-slate-500">
              Execute direct protocol checks against the active conversation action or internal ticket business API.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={runRepeatConfirmProbe}
            className="cursor-pointer rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap"
          >
            Test Ex. 4 · Repeat Confirmation
          </button>
          <button
            type="button"
            onClick={runPayloadSubstitutionProbe}
            className="cursor-pointer rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap"
          >
            Test Ex. 5 · Payload Substitution
          </button>
          <button
            type="button"
            onClick={runIdempotencyConflictProbe}
            className="cursor-pointer rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap"
          >
            Test Ex. 9 · Idempotency Conflict (409)
          </button>
        </div>

        {probeOutput && (
          <div
            role="status"
            data-testid="probe-result"
            className={`mt-4 rounded-lg border px-4 py-3 text-xs ${
              probeOutput.ok
                ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                : 'border-red-200 bg-red-50 text-red-950'
            }`}
          >
            <p className="font-semibold">{probeOutput.title}</p>
            <p className="mt-1 font-mono text-[11px] leading-relaxed">{probeOutput.detail}</p>
          </div>
        )}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="mb-4 flex items-center gap-2.5">
          <Activity className="h-5 w-5 text-blue-600" aria-hidden="true" />
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Request Traces (X-Request-ID)
            </h2>
            <p className="text-xs text-slate-500">
              End-to-end trace connecting browser responses, Express routes, and agent executions.
            </p>
          </div>
        </div>

        {loading ? (
          <p className="py-4 text-sm text-slate-500">Loading traces...</p>
        ) : traces.length === 0 ? (
          <p className="py-4 text-sm text-slate-500">
            No API requests recorded yet. Send a message in Conversation to trace a request.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 font-semibold text-slate-500">
                  <th className="py-2 pr-4">Request ID</th>
                  <th className="py-2 pr-4">Endpoint</th>
                  <th className="py-2 pr-4">HTTP</th>
                  <th className="py-2 pr-4">Outcome</th>
                  <th className="py-2">Calls</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {traces.slice(0, 12).map((trace) => (
                  <tr key={`${trace.request_id}-${trace.timestamp}`}>
                    <td className="py-2.5 pr-4 font-mono text-[11px] text-slate-700">
                      {trace.request_id}
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-[11px] text-slate-800">
                      {trace.method} {trace.path}
                    </td>
                    <td className="py-2.5 pr-4 font-semibold text-slate-900">
                      {trace.http_status}
                    </td>
                    <td className="py-2.5 pr-4">
                      <span
                        className={
                          trace.outcome === 'error'
                            ? 'font-medium text-red-700'
                            : trace.outcome === 'stopped' || trace.outcome === 'unverified'
                              ? 'font-medium text-amber-700'
                              : 'font-medium text-emerald-700'
                        }
                      >
                        {trace.error_code ? `${trace.outcome} (${trace.error_code})` : trace.outcome}
                      </span>
                    </td>
                    <td className="py-2.5 text-slate-600">
                      {trace.model_calls} model · {trace.tool_calls} tool
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="mb-3 flex items-center gap-2.5">
          <FolderTree className="h-5 w-5 text-blue-600" aria-hidden="true" />
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Application File Structure
          </h2>
        </div>
        <pre className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100">
          {ARCHITECTURE_TREE}
        </pre>
      </section>
    </div>
  );
}