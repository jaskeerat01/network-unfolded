import { useMemo, useRef, type ComponentRef, type RefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Grid, Line, OrbitControls, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { useSim, currentHop, currentScenario, currentStep } from '../store';
import { arcPoint, easeInOut, nodeMap, unknownNodeIds } from '../engine';
import CanvasLabel from './CanvasLabel';
import { SCENARIOS } from '../data';
import { currentTheme, THEME } from '../theme';
import { getNodeIconTexture, resolveRelayIcon, type NodeIconId } from './nodeTextures';
import type { Scenario, SimEdge, SimNode, Vec3 } from '../types';

type OrbitControlsHandle = ComponentRef<typeof OrbitControls>;

const packetWorld = { current: new THREE.Vector3(), valid: false };

const INK = THEME.scene.outline;

function edgeCurve(a: Vec3, b: Vec3) {
  const dist = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const lift = 0.25 + dist * 0.08;
  const mid: Vec3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + lift, (a[2] + b[2]) / 2];
  const curve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(...a),
    new THREE.Vector3(...mid),
    new THREE.Vector3(...b),
  );
  const points = curve.getPoints(28).map((p) => [p.x, p.y, p.z] as [number, number, number]);
  const endT = 0.78;
  const arrowPos = curve.getPoint(endT);
  const tangent = curve.getTangent(endT).normalize();
  const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent);
  return { points, curve, arrowPos, quat };
}

/** Crisp inked icon decal resting flat on top of a rounded 3D hardware block. */
function TopIconPlate({ icon, y, size = 0.92 }: { icon: NodeIconId; y: number; size?: number }) {
  const tex = useMemo(() => getNodeIconTexture(icon), [icon]);
  return (
    <mesh position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[size, size]} />
      <meshBasicMaterial map={tex} transparent alphaTest={0.05} />
    </mesh>
  );
}

/** Rounded architectural block with crisp ink outlines — core visual unit matching isometric diagrams. */
function InkBlock({
  size = [1.5, 0.72, 1.5],
  position = [0, 0.36, 0],
  radius = 0.14,
  color,
  icon,
  iconSize,
  children,
}: {
  size?: [number, number, number];
  position?: Vec3;
  radius?: number;
  color: string;
  icon?: NodeIconId;
  iconSize?: number;
  children?: React.ReactNode;
}) {
  const outlinePad = 0.055;
  return (
    <group position={position}>
      {/* Crisp hand-inked contour shell (BackSide hull wraps rounded corners cleanly) */}
      <RoundedBox
        args={[size[0] + outlinePad, size[1] + outlinePad, size[2] + outlinePad]}
        radius={radius + outlinePad * 0.4}
        smoothness={3}
      >
        <meshBasicMaterial color={INK} side={THREE.BackSide} />
      </RoundedBox>
      <RoundedBox args={size} radius={radius} smoothness={3} castShadow receiveShadow>
        <meshStandardMaterial color={color} roughness={0.82} metalness={0.02} />
      </RoundedBox>
      {icon && <TopIconPlate icon={icon} y={size[1] / 2 + 0.008} size={iconSize ?? Math.min(size[0], size[2]) * 0.64} />}
      {children}
    </group>
  );
}

function NodeLabel({
  node,
  dimmed,
  unknown,
  offline,
  selected,
  showSub,
}: {
  node: SimNode;
  dimmed: boolean;
  unknown: boolean;
  offline: boolean;
  selected: boolean;
  showSub: boolean;
}) {
  const name = unknown ? 'Unknown' : node.label;
  const sub = unknown ? 'hidden' : offline ? 'offline' : node.sub;
  const zOffset = node.kind === 'client' ? 1.58 : node.kind === 'tunnelrouter' ? 1.15 : 1.32;
  return (
    <CanvasLabel
      position={[0, 0.06, zOffset]}
      center
      distanceFactor={20}
      zIndexRange={[20, 0]}
      style={{ pointerEvents: 'none' }}
    >
      <div className={`node-label ${dimmed || unknown ? 'is-dim' : ''} ${unknown ? 'is-unknown' : ''} ${selected ? 'is-selected' : ''}`}>
        <span className="nl-name">
          {offline && <span className="h-1.5 w-1.5 rounded-full bg-bad" />}
          {name}
        </span>
        {(showSub || offline || selected) && <span className="nl-sub">{sub}</span>}
      </div>
    </CanvasLabel>
  );
}

function NodeBody({ node, failed }: { node: SimNode; failed: boolean }) {
  const screenTex = useMemo(() => getNodeIconTexture('client-screen'), []);

  switch (node.kind) {
    case 'client': {
      // Laptop resting neatly on a warm ivory drafting plinth
      return (
        <group>
          <InkBlock
            size={[2.0, 0.24, 1.85]}
            position={[0, 0.12, 0]}
            radius={0.1}
            color={failed ? THEME.pastel.offline : THEME.scene.plinthTop}
          />
          {/* Base keyboard deck */}
          <RoundedBox args={[1.23, 0.1, 0.91]} radius={0.04} smoothness={2} position={[0, 0.28, 0.18]}>
            <meshBasicMaterial color={INK} side={THREE.BackSide} />
          </RoundedBox>
          <RoundedBox args={[1.18, 0.07, 0.86]} radius={0.03} smoothness={2} position={[0, 0.28, 0.18]} castShadow>
            <meshStandardMaterial color={failed ? THEME.pastel.offlineSide : '#ebe5da'} roughness={0.65} />
          </RoundedBox>
          {/* Minimal trackpad & key strip */}
          <mesh position={[0, 0.32, 0.08]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.96, 0.38]} />
            <meshBasicMaterial color="#d7cfc2" />
          </mesh>
          <mesh position={[0, 0.32, 0.44]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.32, 0.2]} />
            <meshBasicMaterial color="#cfc6b8" />
          </mesh>
          {/* Open screen lid */}
          <group position={[0, 0.29, -0.22]} rotation={[-0.22, 0, 0]}>
            <RoundedBox args={[1.23, 0.83, 0.1]} radius={0.04} smoothness={2} position={[0, 0.39, 0]}>
              <meshBasicMaterial color={INK} side={THREE.BackSide} />
            </RoundedBox>
            <RoundedBox args={[1.18, 0.78, 0.06]} radius={0.03} smoothness={2} position={[0, 0.39, 0]} castShadow>
              <meshStandardMaterial color={failed ? THEME.pastel.offlineSide : THEME.scene.metalDark} roughness={0.6} />
            </RoundedBox>
            <mesh position={[0, 0.39, 0.034]}>
              <planeGeometry args={[1.04, 0.64]} />
              <meshBasicMaterial map={screenTex} color={failed ? '#e8b5b5' : '#ffffff'} />
            </mesh>
          </group>
        </group>
      );
    }

    case 'isp': {
      // Internet provider gateway tile + small clean mast
      return (
        <InkBlock
          size={[1.5, 0.68, 1.5]}
          position={[0, 0.34, 0]}
          radius={0.14}
          color={failed ? THEME.pastel.offline : THEME.pastel.isp}
          icon="isp"
          iconSize={0.95}
        >
          {/* Small physical gateway indicator bar on front edge */}
          <mesh position={[-0.36, 0, 0.758]}>
            <circleGeometry args={[0.055, 12]} />
            <meshBasicMaterial color={failed ? THEME.semantic.bad : THEME.scene.ledAmber} />
          </mesh>
          <mesh position={[0.05, 0, 0.758]}>
            <planeGeometry args={[0.56, 0.08]} />
            <meshBasicMaterial color="#fffdf9" />
          </mesh>
        </InkBlock>
      );
    }

    case 'server': {
      // Classic rounded server cabinet block with rack icon & front blade slots
      return (
        <InkBlock
          size={[1.58, 0.84, 1.58]}
          position={[0, 0.42, 0]}
          radius={0.15}
          color={failed ? THEME.pastel.offline : THEME.pastel.server}
          icon="server"
          iconSize={0.96}
        >
          {[-0.18, 0.04, 0.24].map((y, idx) => (
            <group key={y} position={[0, y, 0.798]}>
              <mesh position={[0.08, 0, 0]}>
                <planeGeometry args={[0.78, 0.075]} />
                <meshBasicMaterial color="#fffdf9" />
              </mesh>
              <mesh position={[-0.46, 0, 0]}>
                <circleGeometry args={[0.042, 12]} />
                <meshBasicMaterial color={failed ? THEME.semantic.bad : idx === 0 ? THEME.scene.ledGreen : THEME.scene.ledBlue} />
              </mesh>
            </group>
          ))}
        </InkBlock>
      );
    }

    case 'directory':
    case 'netdb':
    case 'hsdir': {
      // Classic 3-band pastel lavender database cylinder (system-design staple)
      const bodyCol = failed ? THEME.pastel.offlineSide : THEME.pastel.db;
      const topCol = failed ? THEME.pastel.offline : THEME.pastel.dbTop;
      return (
        <group>
          {/* BackSide ink silhouette around cylinder */}
          <mesh position={[0, 0.56, 0]}>
            <cylinderGeometry args={[0.78, 0.78, 1.18, 32]} />
            <meshBasicMaterial color={INK} side={THREE.BackSide} />
          </mesh>
          <mesh position={[0, 0.56, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.74, 0.74, 1.12, 32]} />
            <meshStandardMaterial color={bodyCol} roughness={0.82} metalness={0.02} />
          </mesh>
          {/* Crisp horizontal disc rings */}
          {[0.38, 0.74].map((y) => (
            <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.744, 0.017, 8, 36]} />
              <meshBasicMaterial color={INK} />
            </mesh>
          ))}
          <mesh position={[0, 1.122, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.735, 32]} />
            <meshStandardMaterial color={topCol} roughness={0.78} />
          </mesh>
          <mesh position={[0, 1.126, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.738, 0.02, 8, 36]} />
            <meshBasicMaterial color={INK} />
          </mesh>
        </group>
      );
    }

    case 'relay': {
      // Meaningful hardware relay node (Guard shield / Middle arrows / Exit doorway)
      const icon = resolveRelayIcon(node.id, node.label);
      return (
        <InkBlock
          size={[1.48, 0.66, 1.48]}
          position={[0, 0.33, 0]}
          radius={0.14}
          color={failed ? THEME.pastel.offline : THEME.pastel.tor}
          icon={icon}
          iconSize={0.94}
        >
          {/* Subtle input/output port sockets on left & right sides */}
          {[-0.75, 0.75].map((x) => (
            <mesh key={x} position={[x, -0.02, 0]} rotation={[0, Math.PI / 2, 0]}>
              <planeGeometry args={[0.26, 0.16]} />
              <meshBasicMaterial color={INK} />
            </mesh>
          ))}
        </InkBlock>
      );
    }

    case 'router': {
      // I2P router block with 4-way routing icon and two small stub antennas
      return (
        <InkBlock
          size={[1.56, 0.68, 1.56]}
          position={[0, 0.34, 0]}
          radius={0.14}
          color={failed ? THEME.pastel.offline : THEME.pastel.i2p}
          icon="router"
          iconSize={0.96}
        >
          {[-0.45, 0.45].map((x) => (
            <group key={x} position={[x, 0.34, -0.58]}>
              <mesh position={[0, 0.18, 0]} castShadow>
                <cylinderGeometry args={[0.035, 0.04, 0.36, 10]} />
                <meshStandardMaterial color={THEME.scene.metalDark} roughness={0.6} />
              </mesh>
              <mesh position={[0, 0.38, 0]}>
                <sphereGeometry args={[0.055, 10, 10]} />
                <meshBasicMaterial color={INK} />
              </mesh>
            </group>
          ))}
        </InkBlock>
      );
    }

    case 'tunnelrouter': {
      // Compact tunnel hop block with directional arrow icon
      return (
        <InkBlock
          size={[1.22, 0.5, 1.22]}
          position={[0, 0.25, 0]}
          radius={0.12}
          color={failed ? THEME.pastel.offline : '#dce8f6'}
          icon="tunnelrouter"
          iconSize={0.78}
        />
      );
    }

    case 'peer': {
      // Freenet storage peer block — rounded archive drawer cube
      return (
        <InkBlock
          size={[1.42, 0.72, 1.42]}
          position={[0, 0.36, 0]}
          radius={0.14}
          color={failed ? THEME.pastel.offline : THEME.pastel.freenet}
          icon="peer"
          iconSize={0.9}
        >
          {/* Drawer line + handle */}
          <mesh position={[0, 0, 0.718]}>
            <planeGeometry args={[1.18, 0.025]} />
            <meshBasicMaterial color={INK} />
          </mesh>
          <mesh position={[0, 0.16, 0.718]}>
            <planeGeometry args={[0.3, 0.055]} />
            <meshBasicMaterial color={INK} />
          </mesh>
          <mesh position={[0, -0.16, 0.718]}>
            <planeGeometry args={[0.3, 0.055]} />
            <meshBasicMaterial color={INK} />
          </mesh>
        </InkBlock>
      );
    }

    case 'service': {
      // .onion service — locked server tile
      return (
        <InkBlock
          size={[1.48, 0.72, 1.48]}
          position={[0, 0.36, 0]}
          radius={0.14}
          color={failed ? THEME.pastel.offline : THEME.pastel.service}
          icon="service"
          iconSize={0.92}
        />
      );
    }

    case 'intro': {
      // Introduction point — envelope / mailbox tile
      return (
        <InkBlock
          size={[1.34, 0.56, 1.34]}
          position={[0, 0.28, 0]}
          radius={0.12}
          color={failed ? THEME.pastel.offline : THEME.pastel.intro}
          icon="intro"
          iconSize={0.82}
        />
      );
    }

    case 'rendezvous': {
      // Rendezvous meeting point — two-way docking tile
      return (
        <InkBlock
          size={[1.46, 0.62, 1.46]}
          position={[0, 0.31, 0]}
          radius={0.14}
          color={failed ? THEME.pastel.offline : THEME.pastel.rend}
          icon="rendezvous"
          iconSize={0.92}
        />
      );
    }

    default:
      return (
        <InkBlock
          size={[1.36, 0.62, 1.36]}
          position={[0, 0.31, 0]}
          radius={0.12}
          color={failed ? THEME.pastel.offline : THEME.pastel.stone}
        />
      );
  }
}

/** Small crisp encrypted blocks stored beside a Freenet peer. */
function StoredBlocks() {
  return (
    <group position={[0.92, 0, 0.35]}>
      {[
        [-0.14, 0.12, 0],
        [0.14, 0.12, 0.08],
        [0, 0.34, 0.04],
      ].map(([x, y, z], i) => (
        <group key={i} position={[x, y, z]}>
          <RoundedBox args={[0.28, 0.28, 0.28]} radius={0.05} smoothness={2}>
            <meshBasicMaterial color={INK} side={THREE.BackSide} />
          </RoundedBox>
          <RoundedBox args={[0.24, 0.24, 0.24]} radius={0.04} smoothness={2} castShadow>
            <meshStandardMaterial color={THEME.pastel.freenet} roughness={0.75} />
          </RoundedBox>
        </group>
      ))}
    </group>
  );
}

interface NodeVisualState {
  opacity: number;
  dimmed: boolean;
  unknown: boolean;
  offline: boolean;
  highlighted: boolean;
}

function NodeMesh({
  node,
  accent,
  state,
  selected,
  stored,
}: {
  node: SimNode;
  accent: string;
  state: NodeVisualState;
  selected: boolean;
  stored?: boolean;
}) {
  const setSelected = useSim((s) => s.selectNode);
  const frameRef = useRef<THREE.Mesh>(null);
  const reduced = useSim((s) => s.reducedMotion);

  useFrame(({ clock }) => {
    if (frameRef.current && selected && !reduced) {
      const sc = 1 + Math.sin(clock.elapsedTime * 2.5) * 0.025;
      frameRef.current.scale.set(sc, sc, sc);
    }
  });

  if (state.opacity <= 0.01) return null;
  const ringRadius = node.kind === 'client' ? 1.28 : 1.08;

  return (
    <group position={node.pos}>
      {/* Soft grounded shadow pad underneath node */}
      <mesh position={[0, 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[ringRadius * 0.94, 32]} />
        <meshBasicMaterial color={THEME.scene.shadowColor} transparent opacity={0.06 * state.opacity} depthWrite={false} />
      </mesh>

      {/* Crisp ink-accent selection frame (no neon glow) */}
      {selected && (
        <mesh ref={frameRef} position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[ringRadius, ringRadius + 0.075, 48]} />
          <meshBasicMaterial color={accent} transparent opacity={0.95} side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* Subtle highlight collar for active nodes */}
      {state.highlighted && !selected && !state.offline && (
        <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[ringRadius - 0.06, ringRadius + 0.01, 48]} />
          <meshBasicMaterial color={accent} transparent opacity={0.4 * state.opacity} side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* Main 3D object */}
      <group scale={state.dimmed ? 0.96 : 1}>
        <NodeBody node={node} failed={state.offline} />
      </group>

      {/* Offline diagonal cross badge */}
      {state.offline && (
        <group position={[0, 1.05, 0.3]}>
          <mesh rotation={[0, 0, Math.PI / 4]}>
            <boxGeometry args={[0.92, 0.09, 0.09]} />
            <meshBasicMaterial color={THEME.semantic.bad} />
          </mesh>
          <mesh rotation={[0, 0, -Math.PI / 4]}>
            <boxGeometry args={[0.92, 0.09, 0.09]} />
            <meshBasicMaterial color={THEME.semantic.bad} />
          </mesh>
        </group>
      )}

      {stored && <StoredBlocks />}

      <NodeLabel
        node={node}
        dimmed={state.dimmed || state.opacity < 0.6}
        unknown={state.unknown}
        offline={state.offline}
        selected={selected}
        showSub={state.highlighted && !state.dimmed}
      />

      {/* Generous invisible hit-box for easy clicking */}
      <mesh
        position={[0, 0.6, 0]}
        onClick={(e) => { e.stopPropagation(); setSelected(node.id); }}
        onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = 'pointer'; }}
        onPointerOut={() => { document.body.style.cursor = 'auto'; }}
      >
        <boxGeometry args={[1.8, 1.5, 1.8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

function EdgeLine({
  edge,
  a,
  b,
  active,
  current,
  accent,
  opacity,
}: {
  edge: SimEdge;
  a: Vec3;
  b: Vec3;
  active: boolean;
  current: boolean;
  accent: string;
  opacity: number;
}) {
  const reduced = useSim((s) => s.reducedMotion);
  const theme = useSim(currentTheme);
  const pulseRef = useRef<THREE.Mesh>(null);
  const { points, curve, arrowPos, quat } = useMemo(() => edgeCurve(
    [a[0], a[1] + 0.36, a[2]], [b[0], b[1] + 0.36, b[2]],
  ), [a, b]);
  const color = current ? accent : active ? theme.scene.edgeInk : theme.scene.edgeIdle;

  useFrame(({ clock }) => {
    const sim = useSim.getState();
    if (!pulseRef.current || !active || reduced) {
      if (pulseRef.current) pulseRef.current.visible = false;
      return;
    }
    pulseRef.current.visible = sim.mode === 'sandbox' ? current : sim.playing;
    if (!pulseRef.current.visible) return;
    const t = sim.mode === 'sandbox' ? sim.sandbox.packet.position % 1 : (clock.elapsedTime * 0.25) % 1;
    curve.getPoint(t, pulseRef.current.position);
  });

  if (opacity <= 0.04) return null;
  return (
    <group>
      <Line
        points={points}
        color={color}
        lineWidth={current ? 2.6 : active ? 1.9 : 1.15}
        transparent
        opacity={current ? 1 : active ? Math.min(0.95, opacity) : 0.42 * opacity}
        dashed={edge.dashed}
        dashSize={0.28}
        gapSize={0.18}
      />
      <mesh position={arrowPos.toArray() as Vec3} quaternion={quat}>
        <coneGeometry args={[0.085, 0.24, 10]} />
        <meshBasicMaterial color={color} transparent opacity={active ? 0.95 : 0.42 * opacity} />
      </mesh>
      <mesh ref={pulseRef}>
        <sphereGeometry args={[0.08, 12, 12]} />
        <meshBasicMaterial color={accent} />
      </mesh>
    </group>
  );
}

function TunnelTube({
  path,
  color,
  active,
  nodes,
}: {
  path: string[];
  color: string;
  active: boolean;
  nodes: Map<string, SimNode>;
}) {
  const geomKey = path.map((id) => `${id}:${nodes.get(id)?.pos.join(',') ?? ''}`).join('|');
  const geo = useMemo(() => {
    const pts = geomKey
      .split('|')
      .map((entry) => {
        const coords = entry.split(':')[1];
        if (!coords) return null;
        const [x, y, z] = coords.split(',').map(Number);
        return new THREE.Vector3(x, y + 0.36, z);
      })
      .filter((p): p is THREE.Vector3 => Boolean(p));
    if (pts.length < 2) return null;
    const curve = new THREE.CatmullRomCurve3(pts);
    return { tube: new THREE.TubeGeometry(curve, 36, 0.16, 10, false) };
  }, [geomKey]);

  if (!geo || !active) return null;
  return (
    <mesh geometry={geo.tube}>
      <meshBasicMaterial color={color} transparent opacity={0.18} depthWrite={false} />
    </mesh>
  );
}

function usePacketDotColor(kind: PacketVisualPropsKind): string {
  const theme = useSim(currentTheme);
  switch (kind) {
    case 'response':
    case 'return':
      return theme.scene.packetResponse;
    case 'block':
      return theme.scene.packetBlock;
    case 'lookup':
      return theme.scene.packetLookup;
    case 'extend':
      return theme.scene.packetExtend;
    default:
      return theme.scene.packetRequest;
  }
}

function PacketVisual({
  protocol,
  layers,
  kind,
  label,
  labelRef,
}: {
  labelRef: RefObject<HTMLDivElement | null>;
  protocol: string;
  layers: number;
  kind: PacketVisualPropsKind;
  label?: string;
}) {
  const dotColor = usePacketDotColor(kind);
  const layerTint = protocol === 'tor' ? THEME.pastel.tor : protocol === 'i2p' ? THEME.pastel.i2p : THEME.pastel.freenet;
  const n = Math.max(0, Math.min(3, layers));

  return (
    <group>
      {/* Clean ink-outlined envelope/bead matching system-design diagram style */}
      <RoundedBox args={[0.44, 0.36, 0.36]} radius={0.09} smoothness={2}>
        <meshBasicMaterial color={INK} side={THREE.BackSide} />
      </RoundedBox>
      <RoundedBox args={[0.38, 0.3, 0.3]} radius={0.07} smoothness={2} castShadow>
        <meshStandardMaterial color={dotColor} roughness={0.55} />
      </RoundedBox>

      {/* Onion / garlic layer indicator rings cleanly orbiting beneath the bead */}
      {n > 0 && (
        <group position={[0, -0.02, 0]}>
          {Array.from({ length: n }).map((_, i) => (
            <mesh key={i} rotation={[Math.PI / 2, 0, 0]} position={[0, -i * 0.05, 0]}>
              <ringGeometry args={[0.28 + i * 0.09, 0.34 + i * 0.09, 24]} />
              <meshBasicMaterial color={layerTint} transparent opacity={0.85 - i * 0.16} side={THREE.DoubleSide} />
            </mesh>
          ))}
        </group>
      )}

      {/* Label pill floating cleanly ABOVE the packet — never collides with node labels below */}
      {label && (
        <CanvasLabel position={[0, 0.85, 0]} center distanceFactor={18} zIndexRange={[30, 0]} style={{ pointerEvents: 'none' }}>
          <div ref={labelRef} className="node-label">
            <span className="nl-packet">
              <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: dotColor }} />
              {label}
            </span>
          </div>
        </CanvasLabel>
      )}
    </group>
  );
}

function useSceneNodes(scenario: Scenario) {
  const overrides = useSim((s) => s.mode === 'sandbox' ? s.sandbox.posOverrides : undefined);
  return useMemo(() => nodeMap(scenario, overrides), [scenario, overrides]);
}

function GuidedPacket({ scenario }: { scenario: Scenario }) {
  const nodes = useSceneNodes(scenario);
  const labelRef = useRef<HTMLDivElement>(null);
  const segment = useSim((s) => Math.floor(s.sandbox.packet.position));
  const groupRef = useRef<THREE.Group>(null);
  const reduced = useSim((s) => s.reducedMotion);

  useFrame(({ clock }) => {
    const sim = useSim.getState();
    const flatStep = sim.flat[sim.stepIndex];
    if (!flatStep || !groupRef.current) return;
    const step = flatStep.step;
    let pos: Vec3 | null = null;
    let scale = 1;

    if (sim.mode === 'sandbox') {
      const pkt = sim.sandbox.packet;
      if (!pkt.active) { groupRef.current.visible = false; packetWorld.valid = false; return; }
      const path = scenario.primaryPath;
      const seg = Math.min(path.length - 2, Math.floor(pkt.position));
      const frac = pkt.position - seg;
      const a = nodes.get(path[seg])?.pos;
      const b = nodes.get(path[seg + 1])?.pos;
      if (!a || !b) { groupRef.current.visible = false; return; }
      pos = arcPoint(a, b, frac, 0.55);
    } else if (step.move) {
      const path = step.move.path;
      const seg = currentHop(sim);
      const fraction = sim.progress * (path.length - 1) - seg;
      const a = nodes.get(path[seg])?.pos;
      const b = nodes.get(path[seg + 1])?.pos;
      if (!a || !b) { groupRef.current.visible = false; packetWorld.valid = false; return; }
      const t = easeInOut(fraction);
      pos = arcPoint(a, b, t, 0.65);

      // Meet a locally held packet at its resting height on arrival and departure.
      const previous = sim.flat[sim.stepIndex - 1]?.step;
      const next = sim.flat[sim.stepIndex + 1]?.step;
      if (seg === 0 && previous?.restAt === path[0]) pos[1] += 0.73 * (1 - t);
      if (seg === path.length - 2 && next?.restAt === path.at(-1)) pos[1] += 0.73 * t;

      // Finish delivery before an independent packet appears at another sender.
      const nextSender = next?.move?.path[0] ?? next?.restAt;
      if (!reduced && nextSender && nextSender !== path.at(-1)) {
        scale = Math.min(1, (1 - sim.progress) * (step.duration ?? 2.5) / 0.25);
      }
    } else if (step.restAt) {
      const n = nodes.get(step.restAt);
      if (!n) { groupRef.current.visible = false; packetWorld.valid = false; return; }
      const bob = reduced ? 0 : Math.sin(clock.elapsedTime * 1.8) * 0.04;
      pos = [n.pos[0], n.pos[1] + 1.28 + bob, n.pos[2]];
    }

    if (!pos) { groupRef.current.visible = false; packetWorld.valid = false; return; }
    groupRef.current.visible = true;
    groupRef.current.scale.setScalar(scale);
    if (labelRef.current) labelRef.current.style.opacity = String(scale);
    groupRef.current.position.set(pos[0], pos[1], pos[2]);
    packetWorld.current.set(pos[0], pos[1], pos[2]);
    packetWorld.valid = true;
  });

  const protocol = useSim((s) => s.protocol);
  const https = useSim((s) => s.https);
  const mode = useSim((s) => s.mode);
  const sbActive = useSim((s) => s.sandbox.packet.active);
  const step = useSim((s) => s.flat[s.stepIndex]?.step);
  if (!step) return null;
  let layers = step.layersLeft ?? 0;
  let kind: PacketVisualPropsKind = step.move?.kind ?? 'rest';
  let label = step.packetLabel;
  if (mode === 'sandbox') {
    if (!sbActive) return <group ref={groupRef} />;
    const seg = Math.min(scenario.primaryPath.length - 2, segment);
    layers = scenario.id === 'tor' ? Math.max(0, scenario.primaryPath.length - 2 - seg) : 1;
    kind = scenario.id === 'freenet' ? 'block' : 'message';
    label = scenario.id === 'tor' ? 'Tor cell' : scenario.id === 'i2p' ? 'Garlic bundle' : 'Data block';
  } else if (step.httpsNote) {
    label = https ? `${step.packetLabel ?? 'Request'} · HTTPS` : `${step.packetLabel ?? 'Request'} · HTTP`;
  }
  return (
    <group ref={groupRef}>
      <PacketVisual labelRef={labelRef} protocol={protocol} layers={layers} kind={kind} label={label} />
    </group>
  );
}

type PacketVisualPropsKind = 'request' | 'response' | 'message' | 'block' | 'lookup' | 'extend' | 'return' | 'rest';

function CameraRig({ controlsRef }: { controlsRef: RefObject<OrbitControlsHandle | null> }) {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const lastSignal = useRef(-1);
  const lastStep = useRef(-1);
  const lastMode = useRef<string>('guided');
  const lastPortrait = useRef<boolean | null>(null);
  const lastViewMode = useRef<'3d' | '2d'>('3d');
  const desired = useRef(new THREE.Vector3(0, 0.5, 0));

  useFrame((_, dt) => {
    const controls = controlsRef.current;
    if (!controls) return;
    const sim = useSim.getState();
    const scenario = currentScenario(sim);
    const flatStep = currentStep(sim);

    const aspect = size.width / Math.max(1, size.height);
    const portrait = aspect < 1.05;
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(22.5)) * Math.max(0.35, aspect);
    const fitDist = (halfW: number, min: number) => Math.max(min, halfW / tanHalf);
    const overviewPos = (): [number, number, number] => {
      if (sim.mode === 'compare') { const d = fitDist(12.8, 28); return [0, d * 0.5, d]; }
      if (sim.mode === 'sandbox' && sim.protocol === 'tor') { const d = fitDist(13.2, 26); return [0, d * 0.58, d]; }
      const d = fitDist(11.6, 20); return [0, d * 0.54, d];
    };

    const overviewTarget = (): [number, number, number] =>
      sim.mode === 'sandbox' && sim.protocol === 'tor' ? [0, 0.2, -1.0] : [0, 0.5, 0];

    if (lastViewMode.current !== sim.viewMode) {
      lastViewMode.current = sim.viewMode;
      if (sim.viewMode === '2d') {
        camera.position.set(0, fitDist(11.6, 22), 0.01);
      } else {
        camera.position.set(...overviewPos());
      }
      desired.current.set(...overviewTarget());
      controls.target.copy(desired.current);
      controls.update();
      return;
    }

    if (lastPortrait.current !== portrait || (portrait && lastSignal.current === -1)) {
      const firstResolve = lastPortrait.current === null;
      lastPortrait.current = portrait;
      if (firstResolve || sim.mode === 'compare' || aspect < 1.05) {
        if (sim.viewMode === '2d') camera.position.set(0, fitDist(11.6, 22), 0.01);
        else camera.position.set(...overviewPos());
        desired.current.set(...overviewTarget());
        controls.target.copy(desired.current);
        controls.update();
        if (firstResolve && portrait) lastSignal.current = sim.cameraSignal;
        if (!firstResolve) return;
      }
    }

    if (sim.cameraSignal !== lastSignal.current) {
      lastSignal.current = sim.cameraSignal;
      if (sim.viewMode === '2d') camera.position.set(0, fitDist(11.6, 22), 0.01);
      else camera.position.set(...overviewPos());
      desired.current.set(...overviewTarget());
      controls.target.copy(desired.current);
      controls.update();
      return;
    }

    if (sim.mode !== lastMode.current) {
      lastMode.current = sim.mode;
      camera.position.set(...overviewPos());
      desired.current.set(...overviewTarget());
      controls.target.copy(desired.current);
      controls.update();
      return;
    }

    const packetFollow = sim.followPacket && sim.mode !== 'compare' && packetWorld.valid;
    let targetChanged = false;
    if (packetFollow) {
      desired.current.copy(packetWorld.current);
      targetChanged = true;
    } else if (flatStep && sim.stepIndex !== lastStep.current) {
      lastStep.current = sim.stepIndex;
      const focus = flatStep.step.focus;
      const nodes = nodeMap(scenario, sim.mode === 'sandbox' ? sim.sandbox.posOverrides : undefined);
      if (sim.mode === 'guided' && focus && focus !== 'overview' && focus !== 'packet') {
        const n = nodes.get(focus);
        if (n) {
          desired.current.set(n.pos[0], n.pos[1] + 0.5, n.pos[2]);
          targetChanged = true;
        }
      } else if (sim.mode === 'guided' && sim.difficulty === 'beginner' && flatStep.step.focus === 'packet' && packetWorld.valid) {
        desired.current.copy(packetWorld.current);
        targetChanged = true;
      } else {
        desired.current.set(0, 0.5, 0);
        targetChanged = true;
      }
    }

    if (targetChanged || packetFollow) {
      const k = sim.reducedMotion ? Math.min(1, dt * 6) : packetFollow ? Math.min(1, dt * 3.2) : Math.min(1, dt * 2.4);
      const delta = new THREE.Vector3().copy(desired.current).sub(controls.target).multiplyScalar(k);
      if (delta.lengthSq() > 1e-6) {
        camera.position.add(delta);
        controls.target.add(delta);
      }
    }
    controls.update();
  });
  return null;
}

function useSceneAccent(scenario: Scenario) {
  return useSim((s) => s.darkMode ? currentTheme(s).protocol[scenario.id] : scenario.accent);
}

function NodeField({ scenario }: { scenario: Scenario }) {
  const accent = useSceneAccent(scenario);
  const mode = useSim((s) => s.mode);
  const difficulty = useSim((s) => s.difficulty);
  const hideInactive = useSim((s) => s.hideInactive);
  const selected = useSim((s) => s.selectedNode);
  const viewFrom = useSim((s) => s.viewFromNode);
  const step = useSim((s) => s.flat[s.stepIndex]?.step);
  const removed = useSim((s) => s.sandbox.removed);
  const offlineIds = useSim((s) => s.sandbox.offline);
  const extra = useSim((s) => s.sandbox.extraNodes);
  const overrides = useSim((s) => s.sandbox.posOverrides);
  const protocol = useSim((s) => s.protocol);
  const allNodes = mode === 'sandbox'
    ? [...nodeMap(scenario, overrides, extra).values()]
    : scenario.nodes;

  const activeEndpointIds = useMemo(() => {
    const set = new Set<string>();
    if (!step) return set;
    for (const eid of step.activeEdges ?? []) {
      const e = scenario.edges.find((x) => x.id === eid);
      if (e) { set.add(e.from); set.add(e.to); }
    }
    (step.highlight ?? []).forEach((id) => set.add(id));
    step.move?.path.forEach((id) => set.add(id));
    if (step.restAt) set.add(step.restAt);
    if (selected) set.add(selected);
    return set;
  }, [step, scenario.edges, selected]);

  const unknownSet = useMemo(() => {
    if (!viewFrom || !step || mode !== 'guided') return new Set<string>();
    return unknownNodeIds(scenario, step, viewFrom);
  }, [viewFrom, step, scenario, mode]);

  const storedSet = new Set(step?.storedBlocks ?? []);

  return (
    <group>
      {allNodes.map((node) => {
        let visible = true;
        let dimmed = false;
        if (mode === 'sandbox') {
          visible = !removed.includes(node.id);
        } else if (step) {
          visible = !step.showNodes || step.showNodes.includes(node.id);
          dimmed = Boolean(step.dimNodes?.includes(node.id));
        }
        // Declutter: hide unused background scenery nodes unless in Advanced mode or Sandbox
        if (mode === 'guided' && difficulty !== 'advanced' && node.background && !step?.move?.path.includes(node.id)) {
          visible = false;
        }

        const unknown = unknownSet.has(node.id) && node.id !== viewFrom;
        const offline =
          (mode === 'sandbox' && offlineIds.includes(node.id)) ||
          Boolean(step?.failedNodes?.includes(node.id) && mode === 'guided');

        let opacity = 1;
        if (!visible) opacity = 0;
        else if (unknown) opacity = 0.28;
        else if (hideInactive && mode === 'guided' && !activeEndpointIds.has(node.id)) opacity = 0.16;
        else if (dimmed) opacity = 0.45;

        const highlighted = Boolean(
          (mode === 'guided' && step?.highlight?.includes(node.id)) ||
          (mode === 'sandbox' && scenario.primaryPath.includes(node.id) && !offlineIds.includes(node.id)),
        );

        return (
          <NodeMesh
            key={`${protocol}-${node.id}`}
            node={node}
            accent={accent}
            state={{ opacity, dimmed: dimmed || opacity < 0.6, unknown, offline, highlighted }}
            selected={selected === node.id}
            stored={storedSet.has(node.id) && mode === 'guided'}
          />
        );
      })}
    </group>
  );
}

function EdgeField({ scenario }: { scenario: Scenario }) {
  const accent = useSceneAccent(scenario);
  const mode = useSim((s) => s.mode);
  const difficulty = useSim((s) => s.difficulty);
  const step = useSim((s) => s.flat[s.stepIndex]?.step);
  const removed = useSim((s) => s.sandbox.removed);
  const hop = useSim(currentHop);
  const path = mode === 'sandbox' ? scenario.primaryPath : step?.move?.path;
  const viewFrom = useSim((s) => s.viewFromNode);
  const hideInactive = useSim((s) => s.hideInactive);

  const nodes = useSceneNodes(scenario);

  const unknownSet = useMemo(() => {
    if (!viewFrom || !step || mode !== 'guided') return new Set<string>();
    return unknownNodeIds(scenario, step, viewFrom);
  }, [viewFrom, step, scenario, mode]);

  const hiddenBg = useMemo(() => {
    if (mode !== 'guided' || difficulty === 'advanced') return new Set<string>();
    return new Set(scenario.nodes.filter((n) => n.background && !path?.includes(n.id)).map((n) => n.id));
  }, [mode, difficulty, scenario.nodes, path]);

  return (
    <group>
      {scenario.edges.map((edge) => {
        if (hiddenBg.has(edge.from) || hiddenBg.has(edge.to)) return null;
        const aNode = nodes.get(edge.from);
        const bNode = nodes.get(edge.to);
        if (!aNode || !bNode) return null;
        const aVisible = mode === 'sandbox' ? !removed.includes(edge.from) : !step?.showNodes || step.showNodes.includes(edge.from);
        const bVisible = mode === 'sandbox' ? !removed.includes(edge.to) : !step?.showNodes || step.showNodes.includes(edge.to);
        if (!aVisible || !bVisible) return null;

        const start = path?.indexOf(edge.from) ?? -1;
        const end = path?.indexOf(edge.to) ?? -1;
        const onPath = start >= 0 && end >= 0 && Math.abs(start - end) === 1;
        const active = onPath || (mode === 'guided' && Boolean(step?.activeEdges?.includes(edge.id)));
        const current = onPath && Math.min(start, end) === hop;
        const reverse = onPath && start > end;

        // Declutter: hide unrelated dashed info edges unless active in this step
        if (mode === 'guided' && edge.kind === 'info' && !active) return null;

        let opacity = 1;
        if (unknownSet.has(edge.from) || unknownSet.has(edge.to)) opacity = 0.14;
        else if (hideInactive && mode === 'guided' && !active) opacity = 0.15;

        return (
          <EdgeLine
            key={edge.id}
            edge={edge}
            a={reverse ? bNode.pos : aNode.pos}
            b={reverse ? aNode.pos : bNode.pos}
            active={active}
            current={current}
            accent={accent}
            opacity={opacity}
          />
        );
      })}
    </group>
  );
}

function TunnelField({ scenario }: { scenario: Scenario }) {
  const theme = useSim(currentTheme);
  const mode = useSim((s) => s.mode);
  const step = useSim((s) => s.flat[s.stepIndex]?.step);
  const nodes = useSceneNodes(scenario);
  const removed = useSim((s) => s.sandbox.removed);
  if (!scenario.tunnels) return null;
  return (
    <group>
      {scenario.tunnels.map((t) => (
        <TunnelTube
          key={t.id}
          path={t.path}
          color={t.color === THEME.semantic.ok ? theme.semantic.ok : theme.protocol[scenario.id]}
          active={mode === 'sandbox' ? !t.path.some((id) => removed.includes(id)) : Boolean(step?.tunnelHighlight?.includes(t.id))}
          nodes={nodes}
        />
      ))}
    </group>
  );
}

/* ---------------------------------- Compare mini-scene ---------------------------------- */

function CompareLane({
  offset,
  positions,
  accent,
  fill,
  label,
  kind,
}: {
  offset: Vec3;
  positions: Vec3[];
  accent: string;
  fill: string;
  label: string;
  kind: 'direct' | 'tor' | 'i2p' | 'freenet';
}) {
  const theme = useSim(currentTheme);
  const packetRef = useRef<THREE.Group>(null);
  const curve = useMemo(() => {
    const pts = positions.map((p) => new THREE.Vector3(p[0] + offset[0], p[1] + offset[1] + 0.38, p[2] + offset[2]));
    return new THREE.CatmullRomCurve3(pts);
  }, [offset, positions]);

  useFrame(({ clock }) => {
    const sim = useSim.getState();
    if (!packetRef.current) return;
    const speed = sim.reducedMotion ? 0 : 0.14 * sim.speed;
    const t = (clock.elapsedTime * speed + offset[0] * 0.13) % 1;
    const p = curve.getPoint(t < 0.5 ? t * 2 : (1 - t) * 2);
    packetRef.current.position.copy(p);
  });

  return (
    <group>
      <CanvasLabel position={[offset[0], offset[1] + 0.08, offset[2] + 1.95]} center distanceFactor={22} zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
        <div className="node-label">
          <span className="nl-name">
            <span className="h-2 w-2 rounded-full" style={{ background: accent }} />
            {label}
          </span>
        </div>
      </CanvasLabel>
      {positions.map((p, i) => {
        const icon: NodeIconId =
          kind === 'tor'
            ? i === 1 ? 'relay-guard' : i === 2 ? 'relay-middle' : i === 3 ? 'relay-exit' : i === 0 ? 'isp' : 'server'
            : kind === 'i2p'
              ? i === 0 || i === positions.length - 1 ? 'router' : 'tunnelrouter'
              : kind === 'freenet'
                ? 'peer'
                : i === 1 ? 'isp' : 'server';
        return (
          <group key={i} position={[p[0] + offset[0], p[1] + offset[1], p[2] + offset[2]]}>
            <InkBlock
              size={[1.02, 0.44, 1.02]}
              position={[0, 0.22, 0]}
              radius={0.1}
              color={fill}
              icon={icon}
              iconSize={0.6}
            />
          </group>
        );
      })}
      {positions.slice(0, -1).map((p, i) => {
        const q = positions[i + 1];
        const a: Vec3 = [p[0] + offset[0], p[1] + offset[1] + 0.3, p[2] + offset[2]];
        const b: Vec3 = [q[0] + offset[0], q[1] + offset[1] + 0.3, q[2] + offset[2]];
        const { points } = edgeCurve(a, b);
        return <Line key={i} points={points} color={theme.scene.edgeInk} lineWidth={1.5} transparent opacity={0.85} />;
      })}
      <group ref={packetRef}>
        <RoundedBox args={[0.32, 0.26, 0.28]} radius={0.06} smoothness={2}>
          <meshBasicMaterial color={INK} side={THREE.BackSide} />
        </RoundedBox>
        <RoundedBox args={[0.28, 0.22, 0.24]} radius={0.05} smoothness={2}>
          <meshStandardMaterial color={accent} roughness={0.55} />
        </RoundedBox>
      </group>
    </group>
  );
}

function CompareScene() {
  const theme = useSim(currentTheme);
  return (
    <group>
      <CompareLane
        label="Direct internet"
        kind="direct"
        accent={theme.protocol.direct}
        fill={THEME.pastel.direct}
        offset={[-6.4, 0, -2.9]}
        positions={[[-1.9, 0, 0], [0, 0, 0.45], [1.9, 0, 0]]}
      />
      <CompareLane
        label="Tor — 3-relay circuit"
        kind="tor"
        accent={theme.protocol.tor}
        fill={THEME.pastel.tor}
        offset={[6.4, 0, -2.9]}
        positions={[[-3.0, 0, 0], [-1.5, 0, 0.45], [0, 0, -0.3], [1.5, 0, 0.45], [3.0, 0, 0]]}
      />
      <CompareLane
        label="I2P — tunnels"
        kind="i2p"
        accent={theme.protocol.i2p}
        fill={THEME.pastel.i2p}
        offset={[-6.4, 0, 2.9]}
        positions={[[-2.8, 0, 0], [-0.95, 0, 0.5], [0.95, 0, 0.5], [2.8, 0, 0]]}
      />
      <CompareLane
        label="Freenet — cached blocks"
        kind="freenet"
        accent={theme.protocol.freenet}
        fill={THEME.pastel.freenet}
        offset={[6.4, 0, 2.9]}
        positions={[[-3.0, 0, 0], [-1.5, 0, 0.45], [0, 0, -0.15], [1.5, 0, 0.45], [3.0, 0, 0]]}
      />
    </group>
  );
}

/* ---------------------------------- Root canvas ---------------------------------- */

export default function SceneCanvas() {
  const theme = useSim(currentTheme);
  const quality = useSim((s) => s.quality);
  const mode = useSim((s) => s.mode);
  const viewMode = useSim((s) => s.viewMode);
  const protocol = useSim((s) => s.protocol);
  const autoRotate = useSim((s) => s.autoRotate);
  const reducedMotion = useSim((s) => s.reducedMotion);
  const followPacket = useSim((s) => s.followPacket);
  const scenario = SCENARIOS[protocol];
  const selectNode = useSim((s) => s.selectNode);
  const controlsRef = useRef<OrbitControlsHandle | null>(null);

  const dpr: [number, number] = quality === 'low' ? [1, 1] : quality === 'medium' ? [1, 1.75] : [1, 2];

  return (
    <Canvas
      shadows={quality === 'high'}
      dpr={dpr}
      camera={{ position: viewMode === '2d' ? [0, 22, 0.01] : [0, 11, 20], fov: 45, near: 0.1, far: 140 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      onPointerMissed={(e) => { if (e.type === 'click') selectNode(null); }}
    >
      <color attach="background" args={[theme.scene.stage]} />
      <hemisphereLight args={[THEME.scene.hemiSky, THEME.scene.hemiGround, 1.15]} />
      <directionalLight position={[10, 18, 9]} intensity={1.1} color={THEME.scene.keyLight} castShadow={quality === 'high'} shadow-mapSize={[1024, 1024]} />
      <directionalLight position={[-10, 9, -8]} intensity={0.4} color={THEME.scene.rimLight} />
      <fog attach="fog" args={[theme.scene.fog, 48, 120]} />

      {/* Subtle rotated isometric drafting grid matching system-design diagrams */}
      <group rotation={[0, Math.PI / 4, 0]}>
        <Grid
          position={[0, -0.01, 0]}
          args={[48, 48]}
          cellSize={1.5}
          cellThickness={0.7}
          cellColor={theme.scene.gridCell}
          sectionSize={6}
          sectionThickness={0.9}
          sectionColor={theme.scene.gridSection}
          fadeDistance={36}
          fadeStrength={1.5}
          infiniteGrid
        />
      </group>

      {mode === 'compare' ? (
        <CompareScene />
      ) : (
        <group>
          {/* Ensures the first real node label portal mounts cleanly under React 19 + drei Html */}
          <CanvasLabel position={[0, -100, 0]} style={{ display: 'none' }} aria-hidden="true" />
          <NodeField scenario={scenario} />
          <EdgeField scenario={scenario} />
          <TunnelField scenario={scenario} />
          <GuidedPacket scenario={scenario} />
        </group>
      )}
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enablePan
        enableRotate={viewMode === '3d'}
        autoRotate={autoRotate && !reducedMotion && !(followPacket && mode !== 'compare')}
        autoRotateSpeed={0.6}
        enableDamping
        dampingFactor={0.08}
        minDistance={5}
        maxDistance={90}
        maxPolarAngle={Math.PI / 2.08}
      />
      <CameraRig controlsRef={controlsRef} />
    </Canvas>
  );
}
