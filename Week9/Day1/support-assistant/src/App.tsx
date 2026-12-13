import { useState } from 'react';
import {
  Activity,
  BookOpen,
  Bot,
  MessageSquare,
  Package,
  Plus,
  RefreshCw,
  Send,
  Ticket,
  User,
} from 'lucide-react';
import ActionCard from './components/ActionCard';
import DiagnosticsView from './components/DiagnosticsView';
import OrdersView from './components/OrdersView';
import PoliciesView from './components/PoliciesView';
import SourceList from './components/SourceList';
import TicketsView from './components/TicketsView';
import ToolActivity from './components/ToolActivity';
import { useConversation } from './useConversation';

type ActiveSection = 'conversation' | 'tickets' | 'orders' | 'policies' | 'diagnostics';

const PHASE_LABELS: Record<string, string> = {
  restoring: 'Restoring conversation...',
  creating: 'Creating conversation...',
  sending: 'Processing request...',
  reloading: 'Reloading saved conversation...',
  confirming: 'Processing approved ticket...',
  cancelling: 'Cancelling proposal...',
};

const QUICK_PROMPTS = [
  {
    label: 'Ex. 1: Prepare ticket (A104)',
    prompt:
      'Prepare a support ticket for order A104.\nThe package is delayed and I would like an investigation.',
  },
  {
    label: 'Ex. 6: Inaccessible order (A407)',
    prompt: 'Prepare a support ticket for order A407.\nThe package is delayed.',
  },
  {
    label: 'Order A104 & delay policy',
    prompt: 'Check order A104 and explain the relevant delivery-delay policy.',
  },
  {
    label: 'Contacting support info',
    prompt: 'What information should I include when contacting support?',
  },
];

const SECTION_HEADER: Record<ActiveSection, { title: string; subtitle: string }> = {
  conversation: {
    title: 'Customer Conversation',
    subtitle: 'Order lookup, policy guidance, and human-confirmed support-ticket proposals.',
  },
  tickets: {
    title: 'Support Tickets',
    subtitle: 'Durable business tickets created only after explicit confirmation.',
  },
  orders: {
    title: 'Authorized Orders',
    subtitle: 'Customer-scoped orders and ownership isolation checks.',
  },
  policies: {
    title: 'Store Policies',
    subtitle: 'Authoritative policy passages used by grounded retrieval.',
  },
  diagnostics: {
    title: 'System Diagnostics',
    subtitle: 'Expiration, service outage recovery, idempotency probes, and X-Request-ID traces.',
  },
};

function detectOrderFromTurns(
  turns: { user: string; assistant: string; sources?: { source_id: string }[] }[],
): string | null {
  for (let i = turns.length - 1; i >= 0; i -= 1) {
    const ordSource = turns[i].sources?.find((s) => s.source_id.startsWith('ORD-'));
    if (ordSource) {
      return ordSource.source_id.replace('ORD-', '');
    }
    const userMatch = turns[i].user.match(/\b(A104|A112|A205)\b/i);
    if (userMatch) return userMatch[1].toUpperCase();
  }
  return null;
}

export default function App() {
  const [section, setSection] = useState<ActiveSection>('conversation');
  const chat = useConversation();

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    chat.send();
  }

  function handleOrderPrompt(orderId: string) {
    setSection('conversation');
    chat.setDraft(`Check order ${orderId} and explain the relevant delivery-delay policy.`);
  }

  function handlePolicyPrompt(prompt: string) {
    setSection('conversation');
    chat.setDraft(prompt);
  }

  const detectedOrder = detectOrderFromTurns(chat.turns);
  const headerInfo = SECTION_HEADER[section];

  return (
    <div className="flex min-h-screen flex-col bg-[#f5f7fb] text-slate-900 lg:flex-row">
      <aside className="flex w-full shrink-0 flex-col justify-between border-b border-slate-200 bg-white lg:w-60 lg:border-b-0 lg:border-r">
        <div className="p-4 lg:p-5">
          <div className="mb-3 flex items-center gap-3 lg:mb-6">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white">
              <MessageSquare className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <div className="font-display text-sm font-bold leading-tight text-slate-900">
                Support Assistant
              </div>
              <div className="text-xs text-slate-500">Order & Ticket Help</div>
            </div>
          </div>

          <nav
            aria-label="Primary navigation"
            className="grid grid-cols-2 gap-1.5 sm:grid-cols-5 lg:flex lg:flex-col lg:gap-1"
          >
            {(
              [
                { id: 'conversation', label: 'Conversation', icon: MessageSquare },
                { id: 'tickets', label: 'Tickets', icon: Ticket },
                { id: 'orders', label: 'Orders', icon: Package },
                { id: 'policies', label: 'Policies', icon: BookOpen },
                { id: 'diagnostics', label: 'Diagnostics', icon: Activity },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const isActive = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex cursor-pointer items-center justify-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 sm:text-sm lg:justify-start lg:gap-2.5 lg:px-3 ${
                    isActive
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${isActive ? 'text-blue-600' : 'text-slate-400'}`}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="hidden border-t border-slate-100 p-4 lg:flex lg:items-center lg:gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600">
            <User className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="truncate text-xs font-semibold text-slate-900">Ibrahim K.</div>
            <div className="truncate text-[11px] text-slate-500">Account usr_ibrahim</div>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="border-b border-slate-200 bg-white px-5 py-4 sm:px-8">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="font-display text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                {headerInfo.title}
              </h1>
              <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                {headerInfo.subtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {chat.conversationId && (
                <button
                  type="button"
                  onClick={chat.reload}
                  disabled={chat.busy}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-default disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reload saved conversation</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setSection('conversation');
                  chat.startNew();
                }}
                disabled={chat.busy}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:cursor-default disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>New conversation</span>
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-6 sm:px-8">
          {section === 'tickets' && <TicketsView />}

          {section === 'orders' && <OrdersView onAskAboutOrder={handleOrderPrompt} />}

          {section === 'policies' && <PoliciesView onAskPolicy={handlePolicyPrompt} />}

          {section === 'diagnostics' && (
            <DiagnosticsView
              conversationId={chat.conversationId}
              actions={chat.actions}
              onRefreshConversation={chat.reload}
            />
          )}

          {section === 'conversation' && (
            <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
              <div className="space-y-4 xl:col-span-7">
                {chat.busy && (
                  <div
                    role="status"
                    className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-medium text-blue-900"
                  >
                    {PHASE_LABELS[chat.phase]}
                  </div>
                )}

                {chat.error && (
                  <section
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm text-red-900"
                  >
                    <p className="font-semibold">
                      {chat.error.code ? `${chat.error.code}: ` : ''}
                      {chat.error.message}
                    </p>
                    {chat.error.requestId && (
                      <p className="mt-1 text-xs text-red-800">
                        Request reference: <code className="font-mono">{chat.error.requestId}</code>
                      </p>
                    )}
                  </section>
                )}

                {chat.needsReload && (
                  <div
                    role="status"
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950"
                  >
                    <span>
                      Reload the saved conversation before resending. Check whether your previous
                      message or action was already saved.
                    </span>
                    {chat.conversationId && (
                      <button
                        type="button"
                        onClick={chat.reload}
                        disabled={chat.busy}
                        className="cursor-pointer rounded-md border border-amber-300 bg-white px-3 py-1.5 font-medium text-amber-900 hover:bg-amber-100 whitespace-nowrap"
                      >
                        Reload now
                      </button>
                    )}
                  </div>
                )}

                <section
                  aria-label="Conversation"
                  className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
                >
                  {chat.turns.length === 0 && !chat.busy ? (
                    <div className="py-6 text-center">
                      <p className="text-sm font-medium text-slate-700">
                        Ask about an order, a store policy, or prepare a support ticket.
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Select an exercise prompt below or enter your own request.
                      </p>
                      <div className="mt-5 flex flex-wrap justify-center gap-2">
                        {QUICK_PROMPTS.map((item) => (
                          <button
                            key={item.label}
                            type="button"
                            onClick={() => chat.setDraft(item.prompt)}
                            className="cursor-pointer rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors"
                          >
                            {item.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      {chat.turns.map((turn, index) => (
                        <article
                          key={`${index}-${turn.user.slice(0, 12)}`}
                          data-testid="conversation-turn"
                          className="space-y-4 border-b border-slate-100 pb-6 last:border-b-0 last:pb-0"
                        >
                          <div className="flex items-start gap-3">
                            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-700">
                              <User className="h-3.5 w-3.5" aria-hidden="true" />
                            </div>
                            <div className="min-w-0 flex-1 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-900">
                              <div className="mb-1 text-xs font-semibold text-slate-500">You</div>
                              <p className="whitespace-pre-wrap">{turn.user}</p>
                            </div>
                          </div>

                          <div className="flex items-start gap-3">
                            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-700">
                              <Bot className="h-3.5 w-3.5" aria-hidden="true" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm leading-relaxed text-slate-800">
                                <div className="mb-1 text-xs font-semibold text-slate-500">
                                  Support Assistant
                                </div>
                                <p className="answer-prose">{turn.assistant}</p>
                              </div>
                              <SourceList sources={turn.sources} />
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </section>

                {chat.latestRun?.status === 'stopped' && (
                  <section
                    role="status"
                    data-testid="controlled-stop-banner"
                    className="rounded-xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-950"
                  >
                    <h2 className="font-display text-sm font-semibold">
                      Request stopped ({chat.latestRun.stop_reason})
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-amber-900">
                      {chat.latestRun.answer}
                    </p>
                  </section>
                )}

                <form
                  onSubmit={handleSubmit}
                  className="rounded-xl border border-slate-200 bg-white p-4"
                >
                  <label htmlFor="message" className="mb-2 block text-xs font-semibold text-slate-700">
                    Your message
                  </label>

                  <textarea
                    id="message"
                    value={chat.draft}
                    onChange={(event) => chat.setDraft(event.target.value)}
                    placeholder="Ask about an order or prepare a support ticket (e.g., Prepare a support ticket for order A104.)"
                    maxLength={2000}
                    rows={3}
                    disabled={chat.busy}
                    className="block w-full resize-y rounded-lg border border-slate-200 bg-slate-50/50 p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none disabled:opacity-60"
                  />

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-[11px] text-slate-400 tabular-nums">
                      {chat.draft.length} / 2000 characters
                    </span>
                    <button
                      type="submit"
                      disabled={chat.busy || chat.needsReload || !chat.draft.trim()}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:cursor-default disabled:opacity-50 whitespace-nowrap shrink-0"
                    >
                      <Send className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Send</span>
                    </button>
                  </div>
                </form>
              </div>

              <aside className="space-y-4 xl:col-span-5">
                <section aria-label="Ticket proposals" className="space-y-3">
                  <div className="flex items-center justify-between px-1">
                    <h2 className="font-display text-sm font-semibold text-slate-900">
                      Ticket proposals
                    </h2>
                    <span className="text-xs text-slate-500 tabular-nums">
                      {chat.actions.length} {chat.actions.length === 1 ? 'proposal' : 'proposals'}
                    </span>
                  </div>

                  {chat.actions.length === 0 ? (
                    <div className="rounded-xl border border-slate-200 bg-white p-4 text-xs leading-relaxed text-slate-500">
                      No ticket proposals yet. Ask the assistant to prepare a support ticket for an authorized order to review it here before creation.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {chat.actions.map((action) => (
                        <ActionCard
                          key={action.action_id}
                          action={action}
                          disabled={chat.busy || chat.needsReload}
                          onDecision={chat.decideAction}
                        />
                      ))}
                    </div>
                  )}
                </section>

                <section className="rounded-xl border border-slate-200 bg-white p-4">
                  <h2 className="font-display text-sm font-semibold text-slate-900">
                    Conversation Info
                  </h2>
                  <dl className="mt-3 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-2">
                      <dt className="text-slate-500">Conversation ID</dt>
                      <dd className="font-mono font-medium text-slate-800">
                        {chat.conversationId ?? 'Not created yet'}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-2">
                      <dt className="text-slate-500">Order (detected)</dt>
                      <dd className="font-mono font-medium text-slate-800">
                        {detectedOrder ?? 'None'}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-2">
                      <dt className="text-slate-500">Saved turns</dt>
                      <dd className="tabular-nums font-medium text-slate-800">
                        {chat.turns.length}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-slate-500">State</dt>
                      <dd className="capitalize font-medium text-slate-800">{chat.phase}</dd>
                    </div>
                  </dl>
                </section>

                <ToolActivity run={chat.latestRun} />
              </aside>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}