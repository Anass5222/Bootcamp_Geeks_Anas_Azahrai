import { useEffect, useState } from 'react';
import { BookText, Search } from 'lucide-react';
import { requestJson } from '../api';

interface PolicyItem {
  source_id: string;
  title: string;
  section: string;
  text: string;
}

interface PoliciesViewProps {
  onAskPolicy: (prompt: string) => void;
}

export default function PoliciesView({ onAskPolicy }: PoliciesViewProps) {
  const [policies, setPolicies] = useState<PolicyItem[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    requestJson<{ policies: PolicyItem[] }>('/api/policies', { signal: controller.signal })
      .then((data) => setPolicies(data.policies))
      .catch(() => {})
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, []);

  const filtered = policies.filter((item) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      item.source_id.toLowerCase().includes(q) ||
      item.title.toLowerCase().includes(q) ||
      item.section.toLowerCase().includes(q) ||
      item.text.toLowerCase().includes(q)
    );
  });

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          <BookText className="h-5 w-5 text-blue-600" aria-hidden="true" />
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Store Policy Knowledge Base
            </h2>
            <p className="text-xs text-slate-500">
              Authoritative passages retrieved during grounded assistant responses.
            </p>
          </div>
        </div>

        <div className="relative w-full sm:w-64">
          <label htmlFor="policy-search" className="sr-only">
            Search store policies
          </label>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            id="policy-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search policies..."
            className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
          />
        </div>
      </div>

      {loading ? (
        <p className="py-6 text-sm text-slate-500">Loading store policies...</p>
      ) : filtered.length === 0 ? (
        <p className="py-6 text-sm text-slate-500">No policies match your search.</p>
      ) : (
        <div className="divide-y divide-slate-100">
          {filtered.map((policy) => (
            <article key={policy.source_id} className="py-4 first:pt-0 last:pb-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900">
                  <code className="mr-2 font-mono text-xs text-blue-700">{policy.source_id}</code>
                  {policy.title} — {policy.section}
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    onAskPolicy(`Explain the ${policy.section.toLowerCase()} in ${policy.title}.`)
                  }
                  className="cursor-pointer rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                >
                  Ask Assistant
                </button>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{policy.text}</p>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
