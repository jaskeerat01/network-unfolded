import { create } from 'zustand';
import type { Difficulty, ModeId, ProtocolId, Quality, SimNode, Vec3 } from './types';
import { SCENARIOS } from './data';
import { flatten, type FlatStep } from './engine';

export type RightTab = 'explain' | 'inspector' | 'log';
type TextSize = 'normal' | 'large' | 'xl';

interface SandboxPacket {
  active: boolean;
  /** 0..N along primaryPath segments */
  position: number;
  delivered: boolean;
  blockedAt: string | null;
}

interface SandboxState {
  extraNodes: SimNode[];
  removed: string[];
  offline: string[];
  posOverrides: Record<string, Vec3>;
  latencyMs: number;
  packet: SandboxPacket;
  sentCount: number;
  counter: number;
}

const freshSandbox = (): SandboxState => ({
  extraNodes: [],
  removed: [],
  offline: [],
  posOverrides: {},
  latencyMs: 120,
  packet: { active: false, position: 0, delivered: false, blockedAt: null },
  sentCount: 0,
  counter: 0,
});

interface SimState {
  protocol: ProtocolId;
  mode: ModeId;
  difficulty: Difficulty;
  quality: Quality;
  flat: FlatStep[];
  stepIndex: number;
  progress: number;
  playing: boolean;
  speed: number;
  selectedNode: string | null;
  viewFromNode: string | null;
  followPacket: boolean;
  viewMode: '3d' | '2d';
  hideInactive: boolean;
  autoRotate: boolean;
  cameraSignal: number;
  xrayOpen: boolean;
  xraySeparation: number;
  https: boolean;
  textSize: TextSize;
  darkMode: boolean;
  reducedMotion: boolean;
  sidebarCollapsed: boolean;
  mobilePanel: boolean;
  rightTab: RightTab;
  pendingPrediction: string | null;
  answered: Record<string, number>;
  sandbox: SandboxState;
  sandboxNote: string | null;

  // actions
  setProtocol: (p: ProtocolId) => void;
  setMode: (m: ModeId) => void;
  setDifficulty: (d: Difficulty) => void;
  setQuality: (q: Quality) => void;
  togglePlay: () => void;
  setSpeed: (s: number) => void;
  seekTo: (index: number) => void;
  nextStep: () => void;
  prevStep: () => void;
  restart: () => void;
  replayCurrent: () => void;
  tick: (dt: number) => void;
  selectNode: (id: string | null) => void;
  setViewFromNode: (id: string | null) => void;
  setFollowPacket: (v: boolean) => void;
  setViewMode: (v: '3d' | '2d') => void;
  setHideInactive: (v: boolean) => void;
  setAutoRotate: (v: boolean) => void;
  resetCamera: () => void;
  setXrayOpen: (v: boolean) => void;
  setXraySeparation: (v: number) => void;
  setHttps: (v: boolean) => void;
  setTextSize: (v: TextSize) => void;
  setDarkMode: (v: boolean) => void;
  setReducedMotion: (v: boolean) => void;
  setSidebarCollapsed: (v: boolean) => void;
  setMobilePanel: (v: boolean) => void;
  setRightTab: (t: RightTab) => void;
  answerPrediction: (stepId: string, choice: number) => void;
  dismissPrediction: (stepId: string) => void;
  // sandbox
  sandboxAddNode: () => void;
  sandboxRemoveSelected: () => void;
  sandboxToggleOffline: (id: string) => void;
  sandboxMoveNode: (id: string, pos: Vec3) => void;
  sandboxSetLatency: (ms: number) => void;
  sandboxSend: () => void;
  sandboxReset: () => void;
}

function enterStepGuard(s: SimState, index: number, progress: number, playing: boolean): Partial<SimState> {
  const flat = s.flat[index];
  const step = flat?.step;
  let pendingPrediction: string | null = null;
  let play = playing;
  let prog = progress;
  if (step?.prediction && s.answered[step.id] === undefined) {
    pendingPrediction = step.id;
    play = false;
    prog = 0;
  }
  return {
    stepIndex: index,
    progress: prog,
    playing: play,
    pendingPrediction,
  };
}

const themeKey = 'network-unfolded:theme';

function savedDarkMode() {
  try {
    return localStorage.getItem(themeKey) === 'dark';
  } catch {
    return false;
  }
}

export const useSim = create<SimState>()((set, get) => {
  const flat0 = flatten(SCENARIOS.tor);
  return {
    protocol: 'tor',
    mode: 'guided',
    difficulty: 'intermediate',
    quality: 'medium',
    flat: flat0,
    stepIndex: 0,
    progress: 0,
    playing: false,
    speed: 1,
    selectedNode: 'you',
    viewFromNode: null,
    followPacket: false,
    viewMode: '3d',
    hideInactive: false,
    autoRotate: false,
    cameraSignal: 0,
    xrayOpen: false,
    xraySeparation: 0.35,
    https: true,
    textSize: 'normal',
    darkMode: savedDarkMode(),
    reducedMotion: false,
    sidebarCollapsed: false,
    mobilePanel: false,
    rightTab: 'explain',
    pendingPrediction: null,
    answered: {},
    sandbox: freshSandbox(),
    sandboxNote: null,

    setProtocol: (p) =>
      set(() => {
        const flat = flatten(SCENARIOS[p]);
        const firstNode = SCENARIOS[p].nodes[0]?.id ?? null;
        return {
          protocol: p,
          flat,
          stepIndex: 0,
          progress: 0,
          playing: false,
          selectedNode: firstNode,
          viewFromNode: null,
          followPacket: false,
          pendingPrediction: null,
          answered: {},
          sandbox: freshSandbox(),
          sandboxNote: null,
          xrayOpen: false,
          rightTab: 'explain',
        };
      }),
    setMode: (mode) => set((s) => ({
      mode,
      pendingPrediction: mode === 'guided' ? s.pendingPrediction : null,
      selectedNode: mode !== 'sandbox' && s.selectedNode?.startsWith('extra-') ? null : s.selectedNode,
    })),
    setDifficulty: (d) => set({ difficulty: d }),
    setQuality: (q) => set({ quality: q }),
    togglePlay: () => {
      const s = get();
      if (s.pendingPrediction) return;
      if (!s.playing && s.stepIndex >= s.flat.length - 1 && s.progress >= 1) {
        set({ stepIndex: 0, progress: 0, playing: true });
        return;
      }
      set({ playing: !s.playing });
    },
    setSpeed: (sp) => set({ speed: sp }),
    seekTo: (index) => {
      const s = get();
      const clamped = Math.max(0, Math.min(s.flat.length - 1, index));
      set({ ...enterStepGuard(s, clamped, 0, false), playing: false });
    },
    nextStep: () => {
      const s = get();
      if (s.stepIndex >= s.flat.length - 1) {
        set({ playing: false, progress: 1 });
        return;
      }
      set({ ...enterStepGuard(s, s.stepIndex + 1, 0, s.playing) });
    },
    prevStep: () => {
      const s = get();
      if (s.stepIndex <= 0) {
        set({ progress: 0 });
        return;
      }
      set({ ...enterStepGuard(s, s.stepIndex - 1, 0, false), playing: false, pendingPrediction: null });
    },
    restart: () => {
      const s = get();
      set({ ...enterStepGuard(s, 0, 0, true), answered: {}, pendingPrediction: null, playing: true });
    },
    replayCurrent: () => set({ progress: 0, playing: true, pendingPrediction: null }),
    tick: (dt) => {
      const s = get();
      // guided playback
      if (s.mode === 'guided' && s.playing && !s.pendingPrediction) {
        const step = s.flat[s.stepIndex]?.step;
        if (step) {
          const dur = (step.duration ?? 2.5) / s.speed;
          const next = s.progress + dt / dur;
          if (next >= 1) {
            if (s.stepIndex >= s.flat.length - 1) {
              set({ progress: 1, playing: false });
            } else {
              set({ ...enterStepGuard(s, s.stepIndex + 1, 0, true) });
            }
          } else {
            set({ progress: next });
          }
          return;
        }
      }
      // sandbox packet travel
      if (s.mode === 'sandbox' && s.sandbox.packet.active && !s.sandbox.packet.delivered && !s.sandbox.packet.blockedAt) {
        const path = SCENARIOS[s.protocol].primaryPath;
        const speedSegs = 1.4 * s.speed / (s.sandbox.latencyMs / 120);
        const pos = s.sandbox.packet.position + dt * speedSegs;
        // Check both ends of every traversed link, including after a long frame.
        const last = Math.min(path.length - 1, Math.floor(pos) + 1);
        for (let i = Math.floor(s.sandbox.packet.position); i <= last; i++) {
          const blockedNode = path[i];
          if (!s.sandbox.offline.includes(blockedNode)) continue;
          set({
            sandbox: {
              ...s.sandbox,
              packet: { ...s.sandbox.packet, position: Math.max(i - 1, Math.floor(s.sandbox.packet.position)), blockedAt: blockedNode },
            },
            sandboxNote: `${SCENARIOS[s.protocol].nodes.find((n) => n.id === blockedNode)?.label ?? blockedNode} is offline — the message cannot pass. Toggle it back online or remove the failure.`,
          });
          return;
        }
        if (pos >= path.length - 1) {
          set({
            sandbox: {
              ...s.sandbox,
              packet: { ...s.sandbox.packet, position: path.length - 1, delivered: true },
              sentCount: s.sandbox.sentCount + 1,
            },
            sandboxNote: `Delivered to ${SCENARIOS[s.protocol].nodes.find((n) => n.id === path[path.length - 1])?.label ?? ''} in ${path.length - 1} hop${path.length - 1 > 1 ? 's' : ''} (simulated latency ${s.sandbox.latencyMs} ms/hop).`,
          });
        } else {
          set({ sandbox: { ...s.sandbox, packet: { ...s.sandbox.packet, position: pos } } });
        }
      }
    },
    selectNode: (id) => set({ selectedNode: id, rightTab: id ? 'inspector' : get().rightTab }),
    setViewFromNode: (id) => set({ viewFromNode: id, followPacket: false }),
    setFollowPacket: (v) => set({ followPacket: v }),
    setViewMode: (v) => set({ viewMode: v }),
    setHideInactive: (v) => set({ hideInactive: v }),
    setAutoRotate: (v) => set({ autoRotate: v }),
    resetCamera: () => set((s) => ({ cameraSignal: s.cameraSignal + 1, followPacket: false })),
    setXrayOpen: (v) => set({ xrayOpen: v }),
    setXraySeparation: (v) => set({ xraySeparation: v }),
    setHttps: (v) => set({ https: v }),
    setTextSize: (v) => set({ textSize: v }),
    setDarkMode: (darkMode) => {
      set({ darkMode });
      try {
        localStorage.setItem(themeKey, darkMode ? 'dark' : 'light');
      } catch {
        // The toggle still works when browser storage is unavailable.
      }
    },
    setReducedMotion: (v) => set({ reducedMotion: v }),
    setSidebarCollapsed: (v) => set({ sidebarCollapsed: v }),
    setMobilePanel: (v) => set({ mobilePanel: v }),
    setRightTab: (t) => set({ rightTab: t }),
    answerPrediction: (stepId, choice) => {
      const s = get();
      set({
        answered: { ...s.answered, [stepId]: choice },
        pendingPrediction: null,
        playing: true,
      });
    },
    dismissPrediction: (stepId) => {
      const s = get();
      set({ answered: { ...s.answered, [stepId]: -1 }, pendingPrediction: null, playing: false });
    },
    sandboxAddNode: () => {
      const s = get();
      const n = s.sandbox.counter + 1;
      const kindMap: Record<ProtocolId, SimNode['kind']> = { tor: 'relay', i2p: 'tunnelrouter', freenet: 'peer' };
      const label =
        s.protocol === 'tor'
          ? `Relay X${n}`
          : s.protocol === 'i2p'
            ? `Router X${n}`
            : `Node X${n}`;
      // Place new nodes in an open slot on the drafting plane with clear spacing
      const scenario = SCENARIOS[s.protocol];
      const occupied: Vec3[] = [
        ...scenario.nodes
          .filter((nd) => !s.sandbox.removed.includes(nd.id))
          .map((nd) => s.sandbox.posOverrides[nd.id] ?? nd.pos),
        ...s.sandbox.extraNodes.map((nd) => s.sandbox.posOverrides[nd.id] ?? nd.pos),
      ];
      const isClear = (x: number, z: number) =>
        occupied.every((p) => Math.hypot(p[0] - x, p[2] - z) >= 3.2);
      let pos: Vec3 = [((n - 1) % 5 - 2) * 3.8, 0, 5.4 + Math.floor((n - 1) / 5) * 3.4];
      outer: for (const z of [5.4, 8.6, -10.8, 2.0]) {
        for (const x of [2.4, 6.2, -7.2, 9.8, -10.8, -1.8]) {
          if (isClear(x, z)) {
            pos = [x, 0, z];
            break outer;
          }
        }
      }
      const node: SimNode = {
        id: `extra-${n}`,
        label,
        sub: 'sandbox node (fictional)',
        kind: kindMap[s.protocol],
        pos,
        detail: 'A fictional sandbox node you added. It exists only in this simulation — real networks only contain real participants.',
      };
      set({
        sandbox: { ...s.sandbox, extraNodes: [...s.sandbox.extraNodes, node], counter: n },
        sandboxNote: `${label} added. Drag with the position sliders in the Sandbox panel, or send a message to watch routing.`,
        selectedNode: node.id,
      });
    },
    sandboxRemoveSelected: () => {
      const s = get();
      const id = s.selectedNode;
      if (!id) return;
      const scenario = SCENARIOS[s.protocol];
      if (scenario.nodes.some((n) => n.id === id)) {
        if (scenario.primaryPath.includes(id)) {
          set({ sandboxNote: `“${scenario.nodes.find((n) => n.id === id)?.label}” is on the message path — removing it would break delivery. Toggle it offline instead to simulate failure.` });
          return;
        }
        set({
          sandbox: { ...s.sandbox, removed: [...s.sandbox.removed, id] },
          sandboxNote: `${scenario.nodes.find((n) => n.id === id)?.label} removed from the sandbox topology.`,
          selectedNode: null,
        });
      } else {
        set({
          sandbox: { ...s.sandbox, extraNodes: s.sandbox.extraNodes.filter((n) => n.id !== id) },
          sandboxNote: 'Sandbox node removed.',
          selectedNode: null,
        });
      }
    },
    sandboxToggleOffline: (id) => {
      const s = get();
      const off = s.sandbox.offline.includes(id);
      set({
        sandbox: {
          ...s.sandbox,
          packet: off && s.sandbox.packet.blockedAt === id
            ? { ...s.sandbox.packet, blockedAt: null }
            : s.sandbox.packet,
          offline: off ? s.sandbox.offline.filter((x) => x !== id) : [...s.sandbox.offline, id],
        },
        sandboxNote: off ? `${id} back online.` : `${id} marked offline — messages will stall if it is on the path.`,
      });
    },
    sandboxMoveNode: (id, pos) =>
      set((s) => ({ sandbox: { ...s.sandbox, posOverrides: { ...s.sandbox.posOverrides, [id]: pos } } })),
    sandboxSetLatency: (ms) => set((s) => ({ sandbox: { ...s.sandbox, latencyMs: ms } })),
    sandboxSend: () => {
      const s = get();
      const path = SCENARIOS[s.protocol].primaryPath;
      const first = s.sandbox.offline.includes(path[0]) ? path[0] : path[1];
      if (first && s.sandbox.offline.includes(first)) {
        set({
          sandbox: { ...s.sandbox, packet: { active: true, position: 0, delivered: false, blockedAt: first } },
          sandboxNote: `Blocked immediately: the starting link (${SCENARIOS[s.protocol].nodes.find((n) => n.id === first)?.label}) is offline.`,
        });
        return;
      }
      set({
        sandbox: { ...s.sandbox, packet: { active: true, position: 0, delivered: false, blockedAt: null } },
        sandboxNote: null,
      });
    },
    sandboxReset: () => set({ sandbox: freshSandbox(), sandboxNote: null }),
  };
});

// Subscribe to segment changes without re-rendering on every animation frame.
export function currentHop(s: SimState): number {
  if (s.mode === 'sandbox') {
    const packet = s.sandbox.packet;
    return packet.active && !packet.delivered && !packet.blockedAt ? Math.floor(packet.position) : -1;
  }
  const path = s.flat[s.stepIndex]?.step.move?.path;
  return path ? Math.min(path.length - 2, Math.floor(s.progress * (path.length - 1))) : -1;
}

export const currentStep = (s: SimState) => s.flat[s.stepIndex];
export const currentScenario = (s: SimState) => SCENARIOS[s.protocol];
