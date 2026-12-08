import { useEffect, useState } from 'react';
import { Activity, FolderTree, RefreshCw, SlidersHorizontal } from 'lucide-react';
import { requestJson } from '../api';
import { STORAGE_KEY } from '../useConversation';

interface DiagnosticsConfig {
  simulateOutage: boolean;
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

const ARCHITECTURE_TREE = `support-assistant/
├── frontend/
│   ├── src/
│   │   ├── api.js                 # Shared ApiError & requestJson client
│   │   ├── useConversation.js     # Restore, reload, send & draft recovery
│   │   ├── components/
│   │   │   ├── SourceList.jsx     # Retrieved evidence cards
│   │   │   └── ToolActivity.jsx   # Tool events, call counts & request_id
│   │   ├── App.jsx                # Support Assistant UI
│   │   └── index.css
├── backend/
│   └── server.js                  # Express gateway, X-Request-ID, error format & Orders API
└── ai_service/
    ├── app.py                     # Flask AI service, SQLite history & ownership checks
    └── agent.py                   # Agent loop, get_order_status & search_policy RAG`;

export default function DiagnosticsView() {
  const [config, setConfig] = useState<DiagnosticsConfig>({
    simulateOutage: false,
    modelCallBudget: 6,
  });
  const [traces, setTraces] = useState<TraceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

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

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="mb-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <SlidersHorizontal className="h-5 w-5 text-blue-600" aria-hidden="true" />
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Failure & Budget Controls (Exercises 4, 5 & 8)
              </h2>
              <p className="text-xs text-slate-500">
                Configure backend behavior to test integration failures, controlled stops, and 404 recovery.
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

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
            <h3 className="text-sm font-semibold text-slate-900">
              Exercise 5: AI Service Outage
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Simulates Flask unavailable (<code>502 AI_SERVICE_UNAVAILABLE</code>) while preserving your draft.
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
              {config.simulateOutage ? 'Outage Active (Restore Service)' : 'Simulate Service Outage'}
            </button>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
            <h3 className="text-sm font-semibold text-slate-900">
              Exercise 8: Model-Call Budget
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Set budget to <code>1</code> to trigger a controlled stop (<code>status: &quot;stopped&quot;</code>).
            </p>
            <div className="mt-3 flex items-center gap-2">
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
              Exercise 4: Invalid Saved ID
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
                            : trace.outcome === 'stopped'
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
            Course Architecture File Structure
          </h2>
        </div>
        <pre className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100">
          {ARCHITECTURE_TREE}
        </pre>
      </section>
    </div>
  );
}
