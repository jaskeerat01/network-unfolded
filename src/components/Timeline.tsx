import { Crosshair, Layers, Pause, Play, Repeat, RotateCcw, Send, SkipBack, SkipForward } from 'lucide-react';
import { useSim } from '../store';
import { SCENARIOS } from '../data';
import { chapterRange } from '../engine';
import { currentTheme } from '../theme';
import { cx } from '../utils';

const SPEEDS = [0.25, 0.5, 1, 2, 4];

function IconBtn({ label, onClick, children, active, disabled }: {
  label: string; onClick: () => void; children: React.ReactNode; active?: boolean; disabled?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={cx(
        'flex h-9 w-9 items-center justify-center rounded-lg border transition-colors',
        active ? 'ink-pill bg-live-soft text-ink' : 'border-line bg-panel text-ink2 hover:border-ink hover:text-ink',
        disabled && 'cursor-not-allowed opacity-40 hover:border-line hover:text-ink2',
      )}
    >
      {children}
    </button>
  );
}

export default function Timeline() {
  const mode = useSim((s) => s.mode);
  const protocol = useSim((s) => s.protocol);
  const theme = useSim(currentTheme);
  const scenario = SCENARIOS[protocol];
  const flat = useSim((s) => s.flat);
  const stepIndex = useSim((s) => s.stepIndex);
  const progress = useSim((s) => s.progress);
  const playing = useSim((s) => s.playing);
  const speed = useSim((s) => s.speed);
  const togglePlay = useSim((s) => s.togglePlay);
  const nextStep = useSim((s) => s.nextStep);
  const prevStep = useSim((s) => s.prevStep);
  const restart = useSim((s) => s.restart);
  const replayCurrent = useSim((s) => s.replayCurrent);
  const seekTo = useSim((s) => s.seekTo);
  const setSpeed = useSim((s) => s.setSpeed);
  const followPacket = useSim((s) => s.followPacket);
  const setFollowPacket = useSim((s) => s.setFollowPacket);
  const setXrayOpen = useSim((s) => s.setXrayOpen);
  const sandboxSend = useSim((s) => s.sandboxSend);
  const sandboxReset = useSim((s) => s.sandboxReset);
  const latency = useSim((s) => s.sandbox.latencyMs);
  const pending = useSim((s) => s.pendingPrediction);

  const cur = flat[stepIndex];
  const atEnd = stepIndex >= flat.length - 1 && progress >= 1;

  if (mode === 'compare') {
    return (
      <footer className="flex h-[58px] shrink-0 items-center gap-3 border-t border-line bg-bg2 px-4 text-[12px] text-ink2">
        <span className="font-medium text-ink">Compare mode</span>
        <span>Four miniature journeys loop in sync — switch protocol above to study one in depth.</span>
      </footer>
    );
  }

  if (mode === 'sandbox') {
    return (
      <footer className="flex h-[58px] shrink-0 items-center gap-3 border-t border-line bg-bg2 px-4">
        <button
          onClick={sandboxSend}
          className="ink-pill flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg px-4 py-2 text-[13px] font-semibold text-ink transition-opacity hover:opacity-90"
          style={{ background: theme.pastel[protocol] }}
        >
          <Send size={15} /> Send a message
        </button>
        <IconBtn label="Reset sandbox topology" onClick={sandboxReset}><RotateCcw size={16} /></IconBtn>
        <span className="font-mono text-[11px] text-ink3">
          path: {scenario.primaryPath.join(' → ')} · simulated {latency} ms/hop
        </span>
        <span className="ml-auto hidden text-[11px] text-ink3 md:block">Add, move or disable nodes in the right panel, then send again.</span>
      </footer>
    );
  }

  const chapterTicks = scenario.chapters.map((ch) => {
    const r = chapterRange(flat, ch.id);
    return { id: ch.id, start: r.start };
  });

  return (
    <footer className="relative shrink-0 border-t border-line bg-bg2 px-2.5 pb-2 pt-2.5 sm:px-3" aria-label="Simulation timeline">
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2 sm:flex-nowrap sm:gap-3">
        <div className="flex items-center gap-1 sm:gap-1.5">
          <IconBtn label="Restart simulation (R)" onClick={restart}><RotateCcw size={15} /></IconBtn>
          <IconBtn label="Previous step (←)" onClick={prevStep} disabled={stepIndex === 0 && progress === 0}><SkipBack size={15} /></IconBtn>
          <button
            onClick={togglePlay}
            disabled={Boolean(pending)}
            aria-label={playing ? 'Pause (Space)' : 'Play (Space)'}
            title={pending ? 'Answer the prediction to continue' : playing ? 'Pause (Space)' : 'Play (Space)'}
            className="ink-pill flex h-10 w-10 items-center justify-center rounded-full text-ink transition-transform hover:scale-105 disabled:cursor-not-allowed disabled:opacity-50"
            style={{ background: theme.pastel[protocol] }}
          >
            {atEnd && !playing ? <RotateCcw size={17} /> : playing ? <Pause size={17} /> : <Play size={17} className="ml-0.5" />}
          </button>
          <IconBtn label="Next step (→)" onClick={nextStep} disabled={stepIndex >= flat.length - 1}><SkipForward size={15} /></IconBtn>
          <IconBtn label="Replay current event" onClick={replayCurrent}><Repeat size={15} /></IconBtn>
        </div>

        <div className="order-3 w-full min-w-0 px-0.5 sm:order-none sm:flex-1 sm:px-1">
          <div className="relative">
            <input
              type="range"
              min={0}
              max={Math.max(0, flat.length - 1)}
              step={1}
              value={stepIndex}
              onChange={(e) => seekTo(Number(e.target.value))}
              className="w-full"
              aria-label="Seek to step"
            />
            {chapterTicks.slice(1).map((t) => (
              <span
                key={t.id}
                className="pointer-events-none absolute top-[3px] h-2 w-px bg-ink3/70"
                style={{ left: `${(t.start / Math.max(1, flat.length - 1)) * 100}%` }}
              />
            ))}
          </div>
          <div className="mt-0.5 flex items-center justify-between gap-2 text-[10.5px] text-ink3">
            <span className="block min-w-0 flex-1 truncate font-mono">
              <span className="text-ink2">Step {stepIndex + 1}/{flat.length}</span> · {cur?.step.title ?? ''}
            </span>
            <span className="hidden shrink-0 min-[1520px]:block">Space play · ←/→ step · R restart · C camera · F fullscreen</span>
          </div>
        </div>

        <div className="ml-auto flex items-center gap-1 sm:ml-0 sm:gap-1.5">
          <div className="hidden items-center gap-0.5 rounded-lg border border-line bg-panel p-0.5 sm:flex" aria-label="Playback speed">
            {SPEEDS.map((sp) => (
              <button
                key={sp}
                onClick={() => setSpeed(sp)}
                aria-pressed={speed === sp}
                className={cx(
                  'rounded-md px-1.5 py-1 font-mono text-[11px] transition-colors',
                  speed === sp ? 'bg-panel2 font-semibold text-ink shadow-[inset_0_0_0_1px_var(--color-ink)]' : 'text-ink3 hover:text-ink',
                )}
              >
                {sp}×
              </button>
            ))}
          </div>
          <IconBtn label="Follow the packet" onClick={() => setFollowPacket(!followPacket)} active={followPacket}><Crosshair size={16} /></IconBtn>
          <IconBtn label="Encryption X-Ray" onClick={() => setXrayOpen(true)}><Layers size={16} /></IconBtn>
        </div>
      </div>
      <div className="absolute inset-x-0 top-0 h-[2px] bg-line/60">
        <div className="h-full transition-[width] duration-100" style={{ width: `${progress * 100}%`, background: theme.protocol[protocol] }} />
      </div>
      <span className="sr-only">Protocol {protocol}</span>
    </footer>
  );
}
