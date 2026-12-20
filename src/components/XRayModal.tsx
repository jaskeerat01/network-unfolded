import { Canvas } from '@react-three/fiber';
import { Edges, OrbitControls, RoundedBox } from '@react-three/drei';
import { Lock, X } from 'lucide-react';
import { useSim } from '../store';
import CanvasLabel from './CanvasLabel';
import { SCENARIOS } from '../data';
import { currentTheme, THEME } from '../theme';
import { cx } from '../utils';

function ExplodedPacket() {
  const protocol = useSim((s) => s.protocol);
  const scenario = SCENARIOS[protocol];
  const step = useSim((s) => s.flat[s.stepIndex]?.step);
  const separation = useSim((s) => s.xraySeparation);
  const https = useSim((s) => s.https);
  const reduced = useSim((s) => s.reducedMotion);

  const soft = THEME.pastel[protocol];
  const total = Math.max(1, step?.layersTotal ?? 1);
  const left = Math.max(0, Math.min(total, step?.layersLeft ?? total));
  const removed = total - left;
  const names = step?.layerNames ?? (scenario.id === 'tor' ? ['Guard layer', 'Middle layer', 'Exit layer'] : scenario.id === 'i2p' ? ['Garlic wrapper'] : ['Block encryption']);
  const spacing = 0.85 + separation * 2.1;

  if (scenario.id === 'i2p') {
    return (
      <group rotation={[0, reduced ? 0 : 0.45, 0]}>
        <RoundedBox args={[1.5, 1.5, 1.5]} radius={0.14} smoothness={2} position={[-spacing, 0, 0]}>
          <meshStandardMaterial color={soft} transparent opacity={0.45} roughness={0.65} depthWrite={false} />
          <Edges threshold={26} color={THEME.scene.outline} lineWidth={1.3} />
        </RoundedBox>
        <CanvasLabel position={[-spacing, 1.1, 0]} center distanceFactor={8} style={{ pointerEvents: 'none' }}>
          <div className="node-label"><span className="nl-packet">Garlic wrapper</span></div>
        </CanvasLabel>
        {[0, 1, 2].map((i) => (
          <group key={i} position={[(i - 1) * (0.4 + separation * 0.9), (i % 2 === 0 ? 0.2 : -0.25), (i - 1) * 0.15]}>
            <RoundedBox args={[0.62, 0.62, 0.62]} radius={0.08} smoothness={2} rotation={[i * 0.3, i * 0.4, 0]}>
              <meshStandardMaterial color={THEME.pastel.i2p} roughness={0.65} />
              <Edges threshold={26} color={THEME.scene.outline} lineWidth={1.3} />
            </RoundedBox>
            <CanvasLabel position={[0, 0.58, 0]} center distanceFactor={8} style={{ pointerEvents: 'none' }}>
              <div className="node-label"><span className="nl-packet" style={{ fontSize: 10 }}>{['Chat clove', 'Delivery tag', 'Ack request'][i]}</span></div>
            </CanvasLabel>
          </group>
        ))}
      </group>
    );
  }

  if (scenario.id === 'freenet') {
    return (
      <group rotation={[0, reduced ? 0 : 0.45, 0]}>
        {[0, 1, 2].map((i) => (
          <group key={i} position={[(i - 1) * (0.9 + separation * 1.4), 0, 0]}>
            <RoundedBox args={[0.8, 0.8, 0.8]} radius={0.1} smoothness={2} rotation={[0.2 * i, 0.35 * i, 0]}>
              <meshStandardMaterial color={THEME.pastel.freenet} roughness={0.68} />
              <Edges threshold={26} color={THEME.scene.outline} lineWidth={1.3} />
            </RoundedBox>
            <CanvasLabel position={[0, 0.78, 0]} center distanceFactor={8} style={{ pointerEvents: 'none' }}>
              <div className="node-label"><span className="nl-packet" style={{ fontSize: 10 }}>Block {i + 1}</span></div>
            </CanvasLabel>
          </group>
        ))}
        <CanvasLabel position={[0, -1.05, 0]} center distanceFactor={8} style={{ pointerEvents: 'none' }}>
          <div className="node-label"><span className="nl-packet" style={{ fontSize: 10 }}>CHK content key verifies each block</span></div>
        </CanvasLabel>
      </group>
    );
  }

  const rowSpacing = 0.65 + separation * 1.3;
  const count = total + 1;
  const startX = -((count - 1) / 2) * rowSpacing;
  return (
    <group rotation={[0, reduced ? 0 : 0.45, 0]}>
      {names.slice(0, total).map((name, i) => {
        const gone = i < removed;
        const size = 1.3 - i * 0.24;
        return (
          <group key={name} position={[startX + i * rowSpacing, 0, 0]}>
            <RoundedBox args={[size, size, size]} radius={0.1} smoothness={2} rotation={[0.12 + i * 0.08, 0.3 + i * 0.16, 0]}>
              <meshStandardMaterial color={gone ? THEME.pastel.stone : soft} transparent opacity={gone ? 0.24 : 0.62} roughness={0.65} depthWrite={false} />
              <Edges threshold={26} color={THEME.scene.outline} lineWidth={gone ? 0.8 : 1.3} />
            </RoundedBox>
            <CanvasLabel position={[0, size / 2 + 0.4 + (i % 2) * 0.5, 0]} center distanceFactor={8} style={{ pointerEvents: 'none' }}>
              <div className={`node-label ${gone ? 'is-dim' : ''}`}><span className="nl-packet" style={{ fontSize: 10 }}>{name}{gone ? ' · removed' : ''}</span></div>
            </CanvasLabel>
          </group>
        );
      })}
      <group position={[startX + total * rowSpacing, 0, 0]}>
        <RoundedBox args={[0.56, 0.56, 0.56]} radius={0.08} smoothness={2} rotation={[0.25, 0.45, 0]}>
          <meshStandardMaterial color={THEME.semantic.liveTint} roughness={0.6} />
          <Edges threshold={26} color={THEME.scene.outline} lineWidth={1.35} />
        </RoundedBox>
        <CanvasLabel position={[0, 0.68, 0]} center distanceFactor={8} style={{ pointerEvents: 'none' }}>
          <div className="node-label"><span className="nl-packet" style={{ fontSize: 10 }}>{step?.httpsNote ? (https ? 'HTTPS stream inside' : 'Plain HTTP inside') : 'Application data'}</span></div>
        </CanvasLabel>
      </group>
    </group>
  );
}

export default function XRayModal() {
  const theme = useSim(currentTheme);
  const open = useSim((s) => s.xrayOpen);
  const setOpen = useSim((s) => s.setXrayOpen);
  const separation = useSim((s) => s.xraySeparation);
  const setSeparation = useSim((s) => s.setXraySeparation);
  const protocol = useSim((s) => s.protocol);
  const scenario = SCENARIOS[protocol];
  const step = useSim((s) => s.flat[s.stepIndex]?.step);
  const https = useSim((s) => s.https);

  if (!open) return null;

  const total = Math.max(1, step?.layersTotal ?? 1);
  const left = Math.max(0, Math.min(total, step?.layersLeft ?? total));
  const removed = total - left;
  const names = step?.layerNames ?? ['Layer'];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1f1d19]/40 p-4 backdrop-blur-[2px]" onClick={(e) => { if (e.target === e.currentTarget) setOpen(false); }} role="dialog" aria-label="Encryption X-Ray">
      <div className="ink-pill flex max-h-[92vh] w-[min(900px,100%)] flex-col overflow-hidden rounded-2xl bg-panel">
        <div className="flex items-center justify-between border-b border-line bg-bg2 px-4 py-3">
          <div>
            <div className="text-[15px] font-bold text-ink">Encryption X-Ray</div>
            <div className="font-mono text-[11px] text-ink3">{scenario.name} · {step?.packetLabel ?? 'packet'} · step: {step?.title}</div>
          </div>
          <button onClick={() => setOpen(false)} className="rounded-lg border border-line bg-panel p-2 text-ink2 hover:border-ink hover:text-ink" aria-label="Close X-Ray (Esc)">
            <X size={16} />
          </button>
        </div>

        <div className="grid min-h-0 flex-1 md:grid-cols-[1.35fr_1fr]">
          <div className="relative h-[300px] border-b border-line bg-bg md:h-auto md:min-h-[360px] md:border-b-0 md:border-r">
            <Canvas dpr={[1, 1.75]} camera={{ position: [0, 1.9, 8.2], fov: 42 }} gl={{ antialias: true }}>
              <color attach="background" args={[theme.scene.stage]} />
              <hemisphereLight args={[THEME.scene.hemiSky, THEME.scene.hemiGround, 1.15]} />
              <directionalLight position={[4, 6, 4]} intensity={1.0} color={THEME.scene.keyLight} />
              <directionalLight position={[-4, 2, -4]} intensity={0.35} color={THEME.scene.rimLight} />
              <ExplodedPacket />
              <OrbitControls enablePan={false} />
            </Canvas>
            <div className="absolute inset-x-4 bottom-3">
              <label className="block rounded-xl border border-line bg-panel/92 px-3 py-2 backdrop-blur">
                <span className="mb-1 flex justify-between text-[11px] font-medium text-ink2"><span>Separate layers</span><span className="font-mono">{Math.round(separation * 100)}%</span></span>
                <input type="range" min={0} max={100} value={Math.round(separation * 100)} onChange={(e) => setSeparation(Number(e.target.value) / 100)} className="w-full" aria-label="Separate encryption layers" />
              </label>
            </div>
          </div>

          <div className="overflow-y-auto p-4">
            <div className="mb-2 text-[12px] font-semibold text-ink">Inside the packet right now</div>
            {scenario.id === 'i2p' ? (
              <ul className="space-y-1.5 text-[12.5px] leading-snug text-ink2">
                <li className="rounded-lg border border-line bg-bg2 px-3 py-2"><b className="text-ink">Garlic wrapper</b> — encrypted to Bob’s destination. Tunnel peers never open it.</li>
                <li className="rounded-lg border border-line bg-bg2 px-3 py-2"><b className="text-ink">Clove 1 · chat</b> — the actual message.</li>
                <li className="rounded-lg border border-line bg-bg2 px-3 py-2"><b className="text-ink">Clove 2 · delivery tag</b> — tells Bob which tunnel combinations to use for replies.</li>
                <li className="rounded-lg border border-line bg-bg2 px-3 py-2"><b className="text-ink">Clove 3 · ack request</b> — asks for a confirmation clove back.</li>
              </ul>
            ) : scenario.id === 'freenet' ? (
              <ul className="space-y-1.5 text-[12.5px] leading-snug text-ink2">
                <li className="rounded-lg border border-line bg-bg2 px-3 py-2"><b className="text-ink">Three blocks</b> — the file, chopped and independently encrypted.</li>
                <li className="rounded-lg border border-line bg-bg2 px-3 py-2"><b className="text-ink">Content key (CHK)</b> — anyone can verify a block hashes to its name; nobody can forge one.</li>
                <li className="rounded-lg border border-line bg-bg2 px-3 py-2">Holders store blocks <b className="text-ink">without knowing the filename or contents</b>.</li>
              </ul>
            ) : (
              <ul className="space-y-1.5">
                {names.slice(0, total).map((name, i) => {
                  const gone = i < removed;
                  return (
                    <li key={name} className={cx('flex items-center justify-between rounded-lg border px-3 py-2 text-[12.5px]', gone ? 'border-line/70 text-ink3' : 'border-line bg-bg2 text-ink2')}>
                      <span className={cx(gone && 'line-through')}>{name}</span>
                      <span className="font-mono text-[10px]">{gone ? 'peeled off' : 'still wrapped'}</span>
                    </li>
                  );
                })}
                <li className="flex items-center justify-between rounded-lg border border-line bg-bg2 px-3 py-2 text-[12.5px] text-ink2">
                  <span className="flex items-center gap-1.5"><Lock size={13} className="text-live" /> {step?.httpsNote ? (https ? 'HTTPS stream' : 'Plain HTTP') : 'Application data'}</span>
                  <span className="font-mono text-[10px]">{step?.httpsNote && https ? 'separately sealed' : 'core'}</span>
                </li>
              </ul>
            )}
            <p className="mt-3 rounded-lg border border-dashed border-line p-3 text-[11.5px] leading-snug text-ink3">
              Conceptual teaching diagram — sizes and counts are illustrative, not the wire format. Drag to rotate; the separation slider mirrors the current simulation step ({left} of {total} layers remaining).
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
