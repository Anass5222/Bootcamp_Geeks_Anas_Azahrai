import { BookOpen, ChevronDown } from 'lucide-react';
import type { SourceItem } from '../useConversation';

interface SourceListProps {
  sources?: SourceItem[];
}

export default function SourceList({ sources = [] }: SourceListProps) {
  if (sources.length === 0) return null;

  return (
    <section
      aria-label="Retrieved sources"
      className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
    >
      <div className="mb-2.5 flex items-center gap-2 text-xs font-semibold text-slate-700">
        <BookOpen className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
        <h3 className="tabular-nums">Sources ({sources.length})</h3>
      </div>

      <div className="space-y-2">
        {sources.map((source) => (
          <details
            key={source.source_id}
            className="group rounded-lg border border-slate-200 bg-white open:border-slate-300"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-3.5 py-2.5 text-xs font-medium text-slate-800 hover:bg-slate-50/80">
              <span className="truncate">
                <code className="mr-2 font-mono text-[11px] font-semibold text-blue-700">
                  {source.source_id}
                </code>
                <span>
                  {source.title} — {source.section}
                </span>
              </span>
              <ChevronDown
                className="h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>

            <div className="border-t border-slate-100 px-3.5 py-3 text-xs leading-relaxed text-slate-600">
              <blockquote>“{source.text}”</blockquote>
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}
