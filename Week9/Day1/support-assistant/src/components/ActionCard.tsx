import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Lock,
  Ticket,
  XCircle,
} from 'lucide-react';
import type { ActionStatus, PendingActionItem } from '../useConversation';

interface ActionCardProps {
  action: PendingActionItem;
  disabled: boolean;
  onDecision: (actionId: string, decision: 'confirm' | 'cancel') => void;
}

const STATUS_META: Record<
  ActionStatus,
  { label: string; colorClass: string; Icon: typeof Clock }
> = {
  pending: {
    label: 'Pending review',
    colorClass: 'text-amber-700',
    Icon: Clock,
  },
  approved: {
    label: 'Approved · Awaiting verification',
    colorClass: 'text-amber-700',
    Icon: AlertTriangle,
  },
  completed: {
    label: 'Completed',
    colorClass: 'text-emerald-700',
    Icon: CheckCircle2,
  },
  cancelled: {
    label: 'Cancelled',
    colorClass: 'text-slate-500',
    Icon: XCircle,
  },
  expired: {
    label: 'Expired',
    colorClass: 'text-red-700',
    Icon: Clock,
  },
};

export default function ActionCard({
  action,
  disabled,
  onDecision,
}: ActionCardProps) {
  const statusInfo = STATUS_META[action.status];
  const StatusIcon = statusInfo.Icon;

  return (
    <article
      data-testid="action-card"
      data-action-id={action.action_id}
      data-action-status={action.status}
      className="rounded-xl border border-slate-200 bg-white p-4"
    >
      <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <Ticket className="h-4 w-4 text-blue-600 shrink-0" aria-hidden="true" />
          <h3 className="font-display text-sm font-semibold text-slate-900">
            Support Ticket
          </h3>
        </div>
        <span
          className={`inline-flex items-center gap-1 text-xs font-semibold ${statusInfo.colorClass}`}
        >
          <StatusIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{statusInfo.label}</span>
        </span>
      </div>

      <dl className="mt-3 space-y-2.5 text-xs">
        <div className="flex items-center justify-between gap-3">
          <dt className="text-slate-500">Order</dt>
          <dd className="font-mono font-semibold text-slate-900 tabular-nums">
            {action.order_id}
          </dd>
        </div>

        <div>
          <dt className="mb-1 flex items-center justify-between text-slate-500">
            <span>Summary</span>
            <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
              <Lock className="h-3 w-3" aria-hidden="true" />
              <span>Locked payload</span>
            </span>
          </dt>
          <dd className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-800">
            {action.summary}
          </dd>
        </div>

        <div className="flex items-center justify-between gap-3 text-[11px] text-slate-500">
          <dt>Action ID</dt>
          <dd className="font-mono text-slate-700 truncate max-w-[180px]" title={action.action_id}>
            {action.action_id}
          </dd>
        </div>
      </dl>

      {action.status === 'pending' && (
        <div className="mt-4 space-y-3 border-t border-slate-100 pt-3">
          <p className="text-xs leading-relaxed text-slate-600">
            Review these exact details before creating the ticket.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={disabled}
              onClick={() => onDecision(action.action_id, 'confirm')}
              className="flex-1 cursor-pointer rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:cursor-default disabled:opacity-50 whitespace-nowrap"
            >
              Confirm and create ticket
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onDecision(action.action_id, 'cancel')}
              className="cursor-pointer rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-default disabled:opacity-50 whitespace-nowrap"
            >
              Cancel proposal
            </button>
          </div>
        </div>
      )}

      {action.status === 'approved' && (
        <div className="mt-4 space-y-3 border-t border-slate-100 pt-3">
          <p
            role="status"
            className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-950"
          >
            Approval is saved. Ticket creation has not yet been verified. Recover using this same action.
          </p>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onDecision(action.action_id, 'confirm')}
            className="w-full cursor-pointer rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-700 disabled:cursor-default disabled:opacity-50 whitespace-nowrap"
          >
            Recover approved action
          </button>
        </div>
      )}

      {action.status === 'completed' && (
        <div className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-700">
          <span className="text-slate-500">Created ticket: </span>
          <code className="font-mono font-semibold text-emerald-700">{action.ticket_id}</code>
        </div>
      )}

      {action.status === 'cancelled' && (
        <p className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-500">
          The proposal was cancelled.
        </p>
      )}

      {action.status === 'expired' && (
        <p className="mt-4 border-t border-slate-100 pt-3 text-xs text-red-700">
          This proposal expired before approval. Prepare a new proposal to continue.
        </p>
      )}
    </article>
  );
}