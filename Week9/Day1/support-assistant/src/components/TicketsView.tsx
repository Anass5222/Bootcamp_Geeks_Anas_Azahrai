import { useEffect, useState } from 'react';
import { RefreshCw, Ticket } from 'lucide-react';
import { requestJson } from '../api';

interface TicketItem {
  ticket_id: string;
  order_id: string;
  summary: string;
  created_at: string;
}

export default function TicketsView() {
  const [tickets, setTickets] = useState<TicketItem[]>([]);
  const [loading, setLoading] = useState(true);

  async function loadTickets(signal?: AbortSignal) {
    setLoading(true);
    try {
      const data = await requestJson<{ tickets: TicketItem[] }>('/api/tickets', { signal });
      setTickets(data.tickets);
    } catch {
      // Ignore abort errors
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    loadTickets(controller.signal);
    return () => controller.abort();
  }, []);

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          <Ticket className="h-5 w-5 text-blue-600" aria-hidden="true" />
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Created Support Tickets
            </h2>
            <p className="text-xs text-slate-500">
              Durable business records created after explicit proposal confirmation (at most one ticket per owner and action ID).
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => loadTickets()}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Refresh Tickets</span>
        </button>
      </div>

      {loading ? (
        <p className="py-6 text-sm text-slate-500">Loading support tickets...</p>
      ) : tickets.length === 0 ? (
        <div className="py-8 text-center">
          <p className="text-sm font-medium text-slate-700">No support tickets have been created yet.</p>
          <p className="mt-1 text-xs text-slate-500">
            Preparing a proposal does not create a ticket. Confirm a pending proposal in Conversation to create one.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                <th className="py-2.5 pr-4">Ticket ID</th>
                <th className="py-2.5 pr-4">Order</th>
                <th className="py-2.5 pr-4">Summary</th>
                <th className="py-2.5">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tickets.map((ticket) => (
                <tr key={ticket.ticket_id} className="hover:bg-slate-50/70">
                  <td className="py-3 pr-4 font-mono text-xs font-semibold text-emerald-700">
                    {ticket.ticket_id}
                  </td>
                  <td className="py-3 pr-4 font-mono text-xs font-semibold text-slate-900 tabular-nums">
                    {ticket.order_id}
                  </td>
                  <td className="py-3 pr-4 text-xs leading-relaxed text-slate-700">
                    {ticket.summary}
                  </td>
                  <td className="py-3 text-xs tabular-nums text-slate-500 whitespace-nowrap">
                    {new Date(ticket.created_at).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}