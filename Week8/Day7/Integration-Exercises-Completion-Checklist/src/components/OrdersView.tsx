import { useEffect, useState } from 'react';
import { PackageCheck, ShieldAlert } from 'lucide-react';
import { ApiError, requestJson } from '../api';

interface OrderItem {
  order_id: string;
  status: string;
  carrier: string;
  tracking_number: string | null;
  estimated_delivery: string;
  items: string[];
  notes: string;
}

interface OrdersViewProps {
  onAskAboutOrder: (orderId: string) => void;
}

export default function OrdersView({ onAskAboutOrder }: OrdersViewProps) {
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [probeId, setProbeId] = useState('A407');
  const [probeResult, setProbeResult] = useState<{
    ok: boolean;
    message: string;
    code?: string;
    requestId?: string | null;
  } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    requestJson<{ orders: OrderItem[] }>('/api/orders', { signal: controller.signal })
      .then((data) => setOrders(data.orders))
      .catch(() => {})
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, []);

  async function handleProbeLookup(event: React.FormEvent) {
    event.preventDefault();
    const cleaned = probeId.trim().toUpperCase();
    if (!cleaned) return;

    try {
      const data = await requestJson<{ order: OrderItem; request_id?: string }>(
        `/api/orders/${encodeURIComponent(cleaned)}`,
      );
      setProbeResult({
        ok: true,
        message: `Authorized: Order ${data.order.order_id} is ${data.order.status} (est. ${data.order.estimated_delivery}).`,
        requestId: data.request_id,
      });
    } catch (err) {
      const apiErr = err instanceof ApiError ? err : null;
      setProbeResult({
        ok: false,
        message: apiErr?.message || 'Lookup failed.',
        code: apiErr?.code,
        requestId: apiErr?.requestId,
      });
    }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="mb-4 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Authorized Customer Orders
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Orders scoped to demonstration account <code>usr_ibrahim</code> via{' '}
              <code>GET /api/orders</code>.
            </p>
          </div>
          <PackageCheck className="h-5 w-5 text-blue-600" aria-hidden="true" />
        </div>

        {loading ? (
          <p className="py-6 text-sm text-slate-500">Loading authorized orders...</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <th className="py-2.5 pr-4">Order ID</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 pr-4">Items</th>
                  <th className="py-2.5 pr-4">Est. Delivery</th>
                  <th className="py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((order) => (
                  <tr key={order.order_id} className="hover:bg-slate-50/70">
                    <td className="py-3 pr-4 font-mono text-xs font-semibold text-slate-900 tabular-nums">
                      {order.order_id}
                    </td>
                    <td className="py-3 pr-4 capitalize text-slate-700">{order.status}</td>
                    <td className="py-3 pr-4 text-slate-600">{order.items.join(', ')}</td>
                    <td className="py-3 pr-4 tabular-nums text-slate-600">
                      {order.estimated_delivery}
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onAskAboutOrder(order.order_id)}
                        className="cursor-pointer rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                      >
                        Ask Assistant
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="mb-3 flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-amber-600" aria-hidden="true" />
          <h3 className="font-display text-base font-semibold text-slate-900">
            Verify Ownership Isolation (Exercise 6)
          </h3>
        </div>
        <p className="mb-4 text-xs leading-relaxed text-slate-600">
          Test direct API authorization with an order owned by another user (such as{' '}
          <code>A407</code>) versus your own order (<code>A104</code>).
        </p>

        <form onSubmit={handleProbeLookup} className="flex flex-wrap items-center gap-3">
          <label htmlFor="probe-order-id" className="sr-only">
            Order ID to verify
          </label>
          <input
            id="probe-order-id"
            type="text"
            value={probeId}
            onChange={(e) => setProbeId(e.target.value)}
            placeholder="e.g. A407"
            className="h-10 w-40 rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
          />
          <button
            type="submit"
            className="h-10 cursor-pointer rounded-lg bg-slate-900 px-4 text-xs font-medium text-white hover:bg-slate-800 whitespace-nowrap"
          >
            Test Orders API
          </button>
        </form>

        {probeResult && (
          <div
            role="status"
            className={`mt-4 rounded-lg border px-4 py-3 text-xs ${
              probeResult.ok
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-red-200 bg-red-50 text-red-900'
            }`}
          >
            <p className="font-medium">
              {probeResult.code ? `${probeResult.code}: ` : ''}
              {probeResult.message}
            </p>
            {probeResult.requestId && (
              <p className="mt-1 text-[11px] opacity-80">
                Request reference: <code>{probeResult.requestId}</code>
              </p>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
