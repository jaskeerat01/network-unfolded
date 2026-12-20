import { BookOpen, Check, ChevronLeft, ChevronRight, FlaskConical, Columns2 } from 'lucide-react';
import { useSim } from '../store';
import { chapterRange } from '../engine';
import { REFS, SCENARIOS } from '../data';
import { currentTheme } from '../theme';
import { cx } from '../utils';

export default function Sidebar() {
  const protocol = useSim((s) => s.protocol);
  const theme = useSim(currentTheme);
  const scenario = SCENARIOS[protocol];
  const flat = useSim((s) => s.flat);
  const stepIndex = useSim((s) => s.stepIndex);
  const collapsed = useSim((s) => s.sidebarCollapsed);
  const setCollapsed = useSim((s) => s.setSidebarCollapsed);
  const seekTo = useSim((s) => s.seekTo);
  const mode = useSim((s) => s.mode);
  const difficulty = useSim((s) => s.difficulty);
  const selectedNode = useSim((s) => s.selectedNode);
  const selectNode = useSim((s) => s.selectNode);

  const cur = flat[stepIndex];
  const currentChapterId = cur?.chapterId;
  const progressPct = flat.length > 1 ? Math.round((stepIndex / (flat.length - 1)) * 100) : 0;

  if (collapsed) {
    return (
      <aside className="flex w-11 shrink-0 flex-col items-center gap-2 border-r border-line bg-bg2 py-3" aria-label="Sidebar collapsed">
        <button onClick={() => setCollapsed(false)} className="rounded-md p-1.5 text-ink2 hover:bg-panel hover:text-ink" aria-label="Expand sidebar">
          <ChevronRight size={16} />
        </button>
        <BookOpen size={16} className="mt-2 text-ink3" />
      </aside>
    );
  }

  return (
    <aside className="flex w-[238px] shrink-0 flex-col border-r border-line bg-bg2" aria-label="Learning module">
      <div className="flex items-start justify-between gap-2 px-3.5 pb-2 pt-3">
        <div className="min-w-0">
          <div className="text-[11px] font-medium uppercase tracking-wide text-ink3">
            {mode === 'guided' ? 'Learning module' : mode === 'sandbox' ? 'Sandbox' : 'Compare'}
          </div>
          <div className="truncate text-sm font-semibold text-ink">{scenario.name} — {scenario.tagline}</div>
        </div>
        <button onClick={() => setCollapsed(true)} className="shrink-0 rounded-md p-1 text-ink2 hover:bg-panel hover:text-ink" aria-label="Collapse sidebar">
          <ChevronLeft size={15} />
        </button>
      </div>

      {mode === 'guided' && (
        <>
          <nav className="flex-1 space-y-0.5 overflow-y-auto px-2 pb-2" aria-label="Chapters">
            {scenario.chapters.map((ch) => {
              const range = chapterRange(flat, ch.id);
              const isCurrent = ch.id === currentChapterId;
              const isDone = range.end < stepIndex;
              const isStarted = range.start <= stepIndex && range.end >= stepIndex;
              const soft = theme.pastel[protocol];
              return (
                <div key={ch.id}>
                  <button
                    onClick={() => seekTo(range.start)}
                    aria-current={isCurrent ? 'step' : undefined}
                    className={cx(
                      'group flex w-full items-center gap-2 rounded-lg px-2 py-[7px] text-left text-[12.5px] leading-snug transition-colors',
                      isCurrent ? 'border border-ink bg-panel font-semibold text-ink shadow-[0_1.5px_0_#1f1d19]' : isDone ? 'border border-transparent text-ink2 hover:bg-panel hover:text-ink' : 'border border-transparent text-ink3 hover:bg-panel hover:text-ink2',
                    )}
                  >
                    <span className={cx(
                      'flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border text-[9px] font-bold',
                      isDone || isCurrent ? 'border-ink text-ink' : 'border-line text-ink3',
                    )} style={isDone || isCurrent ? { background: soft } : undefined}>
                      {isDone ? <Check size={11} strokeWidth={3} /> : isStarted ? <span className="pulse-dot">●</span> : ch.title.slice(0, 2)}
                    </span>
                    <span className="min-w-0 flex-1">{ch.title}</span>
                  </button>
                  {isCurrent && (
                    <div className="ml-[26px] border-l border-line pl-2.5 pt-0.5" aria-label="Steps in current chapter">
                      {ch.steps.map((st, i) => {
                        const gi = range.start + i;
                        const active = gi === stepIndex;
                        const seen = gi < stepIndex;
                        return (
                          <button
                            key={st.id}
                            onClick={() => seekTo(gi)}
                            className={cx(
                              'block w-full rounded px-1.5 py-1 text-left text-[11.5px] leading-snug transition-colors',
                              active ? 'font-semibold text-ink' : seen ? 'text-ink2 hover:text-ink' : 'text-ink3 hover:text-ink2',
                            )}
                            style={active ? { color: theme.protocol[protocol] } : undefined}
                          >
                            {st.title}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>

          <div className="border-t border-line px-3.5 py-3">
            <div className="mb-1.5 flex items-center justify-between text-[11px] text-ink3">
              <span>Module progress</span>
              <span className="font-mono">{stepIndex + 1} / {flat.length}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full border border-ink/25 bg-panel">
              <div className="h-full rounded-full transition-all duration-300" style={{ width: `${progressPct}%`, background: theme.protocol[protocol] }} />
            </div>
            {difficulty === 'advanced' && (
              <div className="mt-3">
                <div className="mb-1 text-[11px] font-medium uppercase tracking-wide text-ink3">Official references</div>
                <ul className="space-y-1">
                  {REFS[protocol].map((r) => (
                    <li key={r.url}>
                      <a href={r.url} target="_blank" rel="noreferrer" className="text-[11.5px] leading-snug text-live hover:underline">
                        {r.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </>
      )}

      {mode === 'sandbox' && (
        <div className="flex-1 overflow-y-auto px-3.5 pb-3">
          <div className="flex items-center gap-2 rounded-lg border border-line bg-panel p-2.5 text-[12px] leading-snug text-ink2">
            <FlaskConical size={15} className="shrink-0" style={{ color: theme.protocol[protocol] }} />
            <span>Free-play topology for <b className="text-ink">{scenario.name}</b>. Controls live in the right panel — select any node here to move, disable or remove it.</span>
          </div>
          <div className="mt-3 text-[11px] font-medium uppercase tracking-wide text-ink3">Nodes</div>
          <div className="mt-1.5 space-y-0.5">
            {scenario.nodes.map((n) => (
              <button
                key={n.id}
                onClick={() => selectNode(n.id)}
                className={cx(
                  'block w-full rounded-md px-2 py-1.5 text-left text-[12px] transition-colors',
                  selectedNode === n.id ? 'bg-panel2 font-medium text-ink' : 'text-ink2 hover:bg-panel hover:text-ink',
                )}
              >
                <span className="mr-1.5 inline-block h-2 w-2 rounded-full align-middle" style={{ background: theme.protocol[protocol] }} />
                {n.label}
                <span className="ml-1.5 font-mono text-[10px] text-ink3">{n.sub}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {mode === 'compare' && (
        <div className="flex-1 overflow-y-auto px-3.5 pb-3">
          <div className="flex items-center gap-2 rounded-lg border border-line bg-panel p-2.5 text-[12px] leading-snug text-ink2">
            <Columns2 size={15} className="shrink-0 text-live" />
            <span>Four miniature journeys run in sync. The table at right compares architecture, encryption and limits — note that <b className="text-ink">Freenet stores content</b>; it is not a browsing network.</span>
          </div>
        </div>
      )}
    </aside>
  );
}
