import { lazy, Suspense, useEffect, useLayoutEffect } from 'react';
import { BookOpen, Camera, Crosshair, Eye, EyeOff, FlaskConical, Maximize, Video } from 'lucide-react';
import TopBar from './components/TopBar';
import Sidebar from './components/Sidebar';
import Inspector from './components/Inspector';
import Timeline from './components/Timeline';
import SceneCanvas from './components/Scene';
import { PredictionCard } from './components/Overlays';
import { useSim } from './store';
import { currentTheme } from './theme';
import { toggleFullscreen, cx } from './utils';

const XRayModal = lazy(() => import('./components/XRayModal'));

function CanvasChrome() {
  const mode = useSim((s) => s.mode);
  const protocol = useSim((s) => s.protocol);
  const viewMode = useSim((s) => s.viewMode);
  const setViewMode = useSim((s) => s.setViewMode);
  const resetCamera = useSim((s) => s.resetCamera);
  const follow = useSim((s) => s.followPacket);
  const setFollow = useSim((s) => s.setFollowPacket);
  const hideInactive = useSim((s) => s.hideInactive);
  const setHideInactive = useSim((s) => s.setHideInactive);
  const theme = useSim(currentTheme);
  const cur = useSim((s) => s.flat[s.stepIndex]);
  const mobilePanel = useSim((s) => s.mobilePanel);
  const setMobilePanel = useSim((s) => s.setMobilePanel);

  const btn = 'flex h-8 items-center gap-1.5 rounded-lg border border-line bg-panel/95 px-2 text-[11.5px] font-medium text-ink2 backdrop-blur transition-colors hover:border-ink hover:text-ink';

  return (
    <>
      <div className="pointer-events-none absolute left-3 top-3 z-20 hidden max-w-[58%] sm:block">
        <div className="rounded-xl border border-line bg-panel/95 px-3 py-1.5 backdrop-blur">
          {mode === 'guided' && cur && (
            <>
              <span className="text-[12px] font-semibold" style={{ color: theme.protocol[protocol] }}>{cur.step.op}</span>
              <span className="mt-0.5 hidden text-[11px] text-ink3 sm:block">{cur.chapterTitle}</span>
            </>
          )}
          {mode === 'sandbox' && (
            <span className="flex items-center gap-1.5 font-mono text-[11px] text-ink2"><FlaskConical size={12} style={{ color: theme.protocol[protocol] }} /> Sandbox — fictional traffic only</span>
          )}
          {mode === 'compare' && (
            <span className="font-mono text-[11px] text-ink2">Compare — four journeys looping in sync</span>
          )}
        </div>
      </div>

      <div className="absolute right-3 top-3 z-20 flex items-center gap-1.5">
        <div className="flex items-center gap-0.5 rounded-lg border border-line bg-panel/95 p-0.5 backdrop-blur" role="tablist" aria-label="View mode">
          {(['3d', '2d'] as const).map((v) => (
            <button
              key={v}
              role="tab"
              aria-selected={viewMode === v}
              onClick={() => setViewMode(v)}
              className={cx('rounded-md px-2 py-1 font-mono text-[11px] font-semibold transition-colors', viewMode === v ? 'bg-panel2 text-ink shadow-[inset_0_0_0_1px_var(--color-ink)]' : 'text-ink3 hover:text-ink')}
            >
              {v.toUpperCase()}
            </button>
          ))}
        </div>
        <button onClick={resetCamera} className={btn} title="Reset camera (C)" aria-label="Reset camera"><Camera size={14} /><span className="hidden xl:inline">Reset view</span></button>
        {mode !== 'compare' && (
          <button onClick={() => setFollow(!follow)} aria-pressed={follow} className={cx(btn, follow && 'border-ink bg-live-soft text-ink')} title="Follow the packet">
            <Video size={14} /><span className="hidden xl:inline">{follow ? 'Following' : 'Follow packet'}</span>
          </button>
        )}
        <button onClick={() => setHideInactive(!hideInactive)} aria-pressed={hideInactive} className={cx(btn, hideInactive && 'border-ink bg-live-soft text-ink')} title="Focus current operation — fade uninvolved nodes">
          {hideInactive ? <EyeOff size={14} /> : <Eye size={14} />}
          <span className="hidden xl:inline">Focus op</span>
        </button>
        <button onClick={() => setMobilePanel(!mobilePanel)} className={cx(btn, 'lg:hidden')} aria-pressed={mobilePanel} title="Open guide panel">
          <BookOpen size={14} /><span className="hidden sm:inline">Guide</span>
        </button>
        <button onClick={toggleFullscreen} className={btn} title="Fullscreen (F)" aria-label="Fullscreen">
          <Maximize size={14} />
        </button>
      </div>

      <div className="pointer-events-none absolute bottom-3 left-3 z-20 hidden items-center gap-3 md:flex">
        <span className="flex items-center gap-2.5 rounded-full border border-line bg-panel/92 px-3 py-1 text-[10.5px] font-medium text-ink2 backdrop-blur">
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full border border-ink" style={{ background: theme.scene.packetRequest }} />request</span>
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full border border-ink" style={{ background: theme.scene.packetResponse }} />response</span>
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full border border-ink" style={{ background: theme.scene.packetExtend }} />handshake</span>
        </span>
        <span className="hidden items-center gap-1.5 rounded-full border border-line bg-panel/85 px-2.5 py-1 font-mono text-[10px] text-ink3 xl:flex">
          <Crosshair size={11} /> drag orbit · scroll zoom · click node
        </span>
      </div>
    </>
  );
}

export default function App() {
  const protocol = useSim((s) => s.protocol);
  const textSize = useSim((s) => s.textSize);
  const mobilePanel = useSim((s) => s.mobilePanel);
  const setMobilePanel = useSim((s) => s.setMobilePanel);
  const xrayOpen = useSim((s) => s.xrayOpen);

  const darkMode = useSim((s) => s.darkMode);
  const theme = useSim(currentTheme);
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = darkMode ? 'dark' : 'light';
    root.style.setProperty('--accent', theme.protocol[protocol]);
    root.style.setProperty('--accent-soft', theme.pastel[protocol]);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme.rail);
  }, [darkMode, protocol, theme]);

  // deterministic playback clock
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      useSim.getState().tick(dt);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  // honour OS reduced-motion on first load
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      useSim.getState().setReducedMotion(true);
    }
  }, []);

  // text size scales rem-based Tailwind sizes
  useEffect(() => {
    const map = { normal: '16px', large: '17.5px', xl: '19px' } as const;
    document.documentElement.style.fontSize = map[textSize];
    return () => { document.documentElement.style.fontSize = ''; };
  }, [textSize]);

  // keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return;
      const s = useSim.getState();
      if (e.code === 'Space') {
        e.preventDefault();
        if (s.mode === 'guided') s.togglePlay();
      } else if (e.key === 'ArrowRight') {
        if (s.mode === 'guided') { e.preventDefault(); s.nextStep(); }
      } else if (e.key === 'ArrowLeft') {
        if (s.mode === 'guided') { e.preventDefault(); s.prevStep(); }
      } else if (e.key === 'r' || e.key === 'R') {
        if (s.mode === 'guided') s.restart();
      } else if (e.key === 'f' || e.key === 'F') {
        toggleFullscreen();
      } else if (e.key === 'c' || e.key === 'C') {
        s.resetCamera();
      } else if (e.key === 'Escape') {
        if (s.xrayOpen) s.setXrayOpen(false);
        else { s.setViewFromNode(null); s.selectNode(null); }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-bg font-sans text-ink">
      <TopBar />
      <div className="flex min-h-0 flex-1">
        <div className="hidden min-h-0 md:flex">
          <Sidebar />
        </div>
        <main className="flex min-w-0 flex-1 flex-col">
          <div className="relative min-h-0 flex-1 bg-bg">
            <SceneCanvas />
            <CanvasChrome />
            <div className="pointer-events-none absolute inset-x-0 bottom-3 z-30 flex justify-center">
              <PredictionCard />
            </div>
          </div>
          <Timeline />
        </main>
        <div className="hidden min-h-0 lg:flex">
          <Inspector />
        </div>
      </div>
      {mobilePanel && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-label="Guide panel">
          <div className="absolute inset-0 bg-[#1f1d19]/35 backdrop-blur-[1px]" onClick={() => setMobilePanel(false)} />
          <div className="absolute inset-y-0 right-0 flex shadow-2xl shadow-[#1f1d19]/25">
            <Inspector />
          </div>
        </div>
      )}
      {xrayOpen && (
        <Suspense fallback={null}>
          <XRayModal />
        </Suspense>
      )}
    </div>
  );
}
