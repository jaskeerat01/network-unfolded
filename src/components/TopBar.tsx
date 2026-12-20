import { useEffect, useRef, useState } from 'react';
import { BookOpen, Columns2, FlaskConical, Maximize, Network, Settings2, X } from 'lucide-react';
import { useSim } from '../store';
import { PROTOCOL_ORDER, SCENARIOS } from '../data';
import { currentTheme } from '../theme';
import { toggleFullscreen, cx } from '../utils';
import type { Difficulty, ModeId, Quality } from '../types';

const MODES: { id: ModeId; label: string; icon: typeof BookOpen; hint: string }[] = [
  { id: 'guided', label: 'Guided Learning', icon: BookOpen, hint: 'Step-by-step lessons' },
  { id: 'sandbox', label: 'Sandbox', icon: FlaskConical, hint: 'Build & break topologies' },
  { id: 'compare', label: 'Compare', icon: Columns2, hint: 'All networks side by side' },
];

function Segmented<T extends string>({ options, value, onChange, size = 'md' }: {
  options: { id: T; label: string }[]; value: T; onChange: (v: T) => void; size?: 'sm' | 'md';
}) {
  return (
    <div className="flex items-center gap-0.5 rounded-lg border border-line bg-bg2 p-0.5" role="tablist">
      {options.map((o) => (
        <button
          key={o.id}
          role="tab"
          aria-selected={value === o.id}
          onClick={() => onChange(o.id)}
          className={cx(
            'rounded-md font-medium transition-colors',
            size === 'sm' ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1.5 text-xs',
            value === o.id ? 'bg-panel text-ink shadow-[inset_0_0_0_1.5px_var(--color-ink)]' : 'text-ink2 hover:text-ink',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function ToggleRow({ label, hint, on, onToggle }: { label: string; hint?: string; on: boolean; onToggle: () => void }) {
  return (
    <button onClick={onToggle} className="flex w-full items-center justify-between gap-3 rounded-md px-2 py-1.5 text-left hover:bg-panel2" aria-pressed={on}>
      <span>
        <span className="block text-xs font-medium text-ink">{label}</span>
        {hint && <span className="block text-[11px] text-ink3">{hint}</span>}
      </span>
      <span className={cx('relative h-5 w-9 shrink-0 rounded-full border border-ink transition-colors', on ? 'bg-ok-soft' : 'bg-panel2')}>
        <span className={cx('absolute top-0.5 h-3.5 w-3.5 rounded-full border border-ink transition-all', on ? 'left-[18px] bg-ok' : 'left-0.5 bg-panel')} />
      </span>
    </button>
  );
}

function SettingsMenu({ onClose }: { onClose: () => void }) {
  const darkMode = useSim((s) => s.darkMode);
  const setDarkMode = useSim((s) => s.setDarkMode);
  const difficulty = useSim((s) => s.difficulty);
  const setDifficulty = useSim((s) => s.setDifficulty);
  const quality = useSim((s) => s.quality);
  const setQuality = useSim((s) => s.setQuality);
  const textSize = useSim((s) => s.textSize);
  const setTextSize = useSim((s) => s.setTextSize);
  const reducedMotion = useSim((s) => s.reducedMotion);
  const setReducedMotion = useSim((s) => s.setReducedMotion);
  const autoRotate = useSim((s) => s.autoRotate);
  const setAutoRotate = useSim((s) => s.setAutoRotate);
  const hideInactive = useSim((s) => s.hideInactive);
  const setHideInactive = useSim((s) => s.setHideInactive);

  return (
    <div className="ink-pill absolute right-3 top-[54px] z-50 max-h-[calc(100dvh-66px)] w-[min(300px,calc(100vw-24px))] overflow-y-auto rounded-xl bg-panel p-3" role="dialog" aria-label="Settings">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-sm font-semibold text-ink">Settings</span>
        <button onClick={onClose} className="rounded-md p-1 text-ink2 hover:bg-panel2 hover:text-ink" aria-label="Close settings"><X size={15} /></button>
      </div>

      <div className="space-y-3">
        <div className="border-b border-line pb-2">
          <ToggleRow label="Dark mode" on={darkMode} onToggle={() => setDarkMode(!darkMode)} />
        </div>
        <div>
          <div className="mb-1 text-[11px] font-medium uppercase tracking-wide text-ink3">Explanation level</div>
          <Segmented<Difficulty>
            value={difficulty}
            onChange={setDifficulty}
            options={[
              { id: 'beginner', label: 'Beginner' },
              { id: 'intermediate', label: 'Intermediate' },
              { id: 'advanced', label: 'Advanced' },
            ]}
          />
          <p className="mt-1 text-[11px] leading-snug text-ink3">
            {difficulty === 'beginner' && 'Plain language, fewer nodes, camera guides you.'}
            {difficulty === 'intermediate' && 'Protocol terms plus simple explanations, node inspection.'}
            {difficulty === 'advanced' && 'Detailed logs, metadata focus, documentation links.'}
          </p>
        </div>

        <div>
          <div className="mb-1 text-[11px] font-medium uppercase tracking-wide text-ink3">Graphics quality</div>
          <Segmented<Quality>
            value={quality}
            onChange={setQuality}
            options={[
              { id: 'low', label: 'Low' },
              { id: 'medium', label: 'Medium' },
              { id: 'high', label: 'High' },
            ]}
          />
        </div>

        <div>
          <div className="mb-1 text-[11px] font-medium uppercase tracking-wide text-ink3">Text size</div>
          <Segmented
            value={textSize}
            onChange={setTextSize}
            options={[
              { id: 'normal', label: 'Normal' },
              { id: 'large', label: 'Large' },
              { id: 'xl', label: 'Extra large' },
            ]}
          />
        </div>

        <div className="border-t border-line pt-1">
          <ToggleRow label="Reduce motion" hint="Calms camera moves and pulses" on={reducedMotion} onToggle={() => setReducedMotion(!reducedMotion)} />
          <ToggleRow label="Auto-rotate camera" hint="Slow orbit when idle in overview" on={autoRotate} onToggle={() => setAutoRotate(!autoRotate)} />
          <ToggleRow label="Focus current operation" hint="Fade nodes not involved in this step" on={hideInactive} onToggle={() => setHideInactive(!hideInactive)} />
        </div>
      </div>
    </div>
  );
}

export default function TopBar() {
  const protocol = useSim((s) => s.protocol);
  const setProtocol = useSim((s) => s.setProtocol);
  const mode = useSim((s) => s.mode);
  const setMode = useSim((s) => s.setMode);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!settingsOpen) return;
    const onDown = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) setSettingsOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [settingsOpen]);

  const theme = useSim(currentTheme);
  const soft = theme.pastel[protocol];

  return (
    <header ref={barRef} className="relative z-40 flex h-[54px] shrink-0 items-center justify-between gap-2 border-b border-line bg-bg2 px-2.5 sm:gap-3 sm:px-3.5">
      <div className="flex shrink-0 items-center gap-2.5">
        <div className="ink-pill flex h-8 w-8 shrink-0 items-center justify-center rounded-lg" style={{ background: soft }}>
          <Network size={16} style={{ color: 'var(--color-ink)' }} strokeWidth={2.2} />
        </div>
        <div className="hidden leading-tight sm:block">
          <div className="whitespace-nowrap text-[15px] font-bold tracking-tight text-ink">Network Unfolded</div>
          <div className="whitespace-nowrap text-[10px] text-ink3">Tor · I2P · Freenet in 3D</div>
        </div>
      </div>

      <nav className="flex items-center gap-1 sm:mx-auto sm:gap-1.5" aria-label="Protocol">
        {PROTOCOL_ORDER.map((p) => {
          const sc = SCENARIOS[p];
          const active = protocol === p;
          const pSoft = theme.pastel[p];
          return (
            <button
              key={p}
              onClick={() => setProtocol(p)}
              aria-pressed={active}
              className={cx(
                'flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2 py-1.5 text-[12px] font-semibold transition-all sm:gap-2 sm:px-3 sm:text-[13px]',
                active ? 'ink-pill text-ink' : 'border border-transparent text-ink2 hover:border-line hover:bg-panel hover:text-ink',
              )}
              style={active ? { background: pSoft } : undefined}
            >
              <span className="h-2 w-2 shrink-0 rounded-full border border-ink/60" style={{ background: active ? theme.protocol[p] : pSoft }} />
              {sc.name}
              <span className={cx('hidden font-normal min-[1560px]:inline', active ? 'text-ink/75' : 'text-ink3')}>{sc.tagline}</span>
            </button>
          );
        })}
      </nav>

      <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
        <div className="flex items-center gap-0.5 rounded-lg border border-line bg-panel p-0.5" role="tablist" aria-label="Mode">
          {MODES.map((m) => {
            const Icon = m.icon;
            const active = mode === m.id;
            return (
              <button
                key={m.id}
                role="tab"
                aria-selected={active}
                title={m.hint}
                aria-label={m.label}
                onClick={() => setMode(m.id)}
                className={cx(
                  'flex items-center gap-1.5 whitespace-nowrap rounded-md px-1.5 py-1.5 text-xs font-semibold transition-colors sm:px-2.5',
                  active ? 'bg-panel2 text-ink shadow-[inset_0_0_0_1.5px_var(--color-ink)]' : 'text-ink2 hover:text-ink',
                )}
              >
                <Icon size={14} />
                <span className="hidden xl:inline">{m.label}</span>
              </button>
            );
          })}
        </div>

        <button
          onClick={() => setSettingsOpen((v) => !v)}
          className={cx('rounded-lg border p-1.5 transition-colors sm:p-2', settingsOpen ? 'ink-pill bg-panel text-ink' : 'border-line bg-panel text-ink2 hover:border-ink hover:text-ink')}
          aria-label="Settings"
          aria-expanded={settingsOpen}
        >
          <Settings2 size={15} />
        </button>
        <button onClick={toggleFullscreen} className="hidden rounded-lg border border-line bg-panel p-2 text-ink2 transition-colors hover:border-ink hover:text-ink sm:inline-flex" aria-label="Toggle fullscreen" title="Fullscreen (F)">
          <Maximize size={16} />
        </button>
      </div>

      {settingsOpen && (
        <SettingsMenu onClose={() => setSettingsOpen(false)} />
      )}

    </header>
  );
}
