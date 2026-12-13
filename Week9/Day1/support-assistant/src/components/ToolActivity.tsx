import { Activity, ChevronDown } from 'lucide-react';
import type { MessageRunOutcome } from '../useConversation';

const TOOL_LABELS: Record<string, string> = {
  get_order_status: 'Order lookup',
  search_policy: 'Policy search',
  prepare_support_ticket: 'Prepare ticket proposal',
};

interface ToolActivityProps {
  run: MessageRunOutcome | null;
}

export default function ToolActivity({ run }: ToolActivityProps) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white">
      <details open={Boolean(run)} className="group">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 text-sm font-semibold text-slate-900">
          <span className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-slate-600" aria-hidden="true" />
            <span>Latest activity</span>
          </span>
          <ChevronDown
            className="h-4 w-4 text-slate-400 transition-transform group-open:rotate-180"
            aria-hidden="true"
          />
        </summary>

        <div className="border-t border-slate-100 px-4 py-3.5 text-xs text-slate-600">
          {!run ? (
            <p className="text-slate-500">
              Send a message to inspect tool invocations, call counts, and request tracing.
            </p>
          ) : (
            <div className="space-y-3">
              {run.tool_events.length === 0 ? (
                <p className="text-slate-500">No tool operation was processed.</p>
              ) : (
                <ul className="space-y-2">
                  {run.tool_events.map((event) => (
                    <li
                      key={event.call_id}
                      className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2"
                    >
                      <div className="flex items-center justify-between gap-2 font-medium text-slate-800">
                        <span>{TOOL_LABELS[event.name] || 'Other operation'}</span>
                        <span
                          className={`tabular-nums text-[11px] font-semibold ${
                            event.status === 'completed'
                              ? 'text-emerald-700'
                              : event.status === 'forbidden'
                                ? 'text-red-700'
                                : 'text-amber-700'
                          }`}
                        >
                          {event.status} · {event.duration_ms} ms
                        </span>
                      </div>
                      {event.detail && (
                        <p className="mt-1 text-[11px] text-slate-500">{event.detail}</p>
                      )}
                    </li>
                  ))}
                </ul>
              )}

              <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 tabular-nums text-slate-600">
                <span>Model calls: {run.model_calls}</span>
                <span>Tool calls: {run.tool_calls}</span>
              </div>

              <div className="text-[11px] text-slate-500">
                Request reference:{' '}
                <code className="font-mono text-slate-700">{run.request_id}</code>
              </div>
            </div>
          )}
        </div>
      </details>
    </section>
  );
}