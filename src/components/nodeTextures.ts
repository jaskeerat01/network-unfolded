import * as THREE from 'three';
import { THEME } from '../theme';

export type NodeIconId =
  | 'relay'
  | 'relay-guard'
  | 'relay-middle'
  | 'relay-exit'
  | 'router'
  | 'tunnelrouter'
  | 'peer'
  | 'server'
  | 'service'
  | 'intro'
  | 'rendezvous'
  | 'client-screen'
  | 'isp';

const cache = new Map<string, THREE.CanvasTexture>();

function setupCtx(size = 256): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);
  ctx.strokeStyle = THEME.scene.outline;
  ctx.fillStyle = THEME.scene.outline;
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  return [c, ctx];
}

function drawIcon(ctx: CanvasRenderingContext2D, id: NodeIconId) {
  const cx = 128;
  const cy = 128;

  switch (id) {
    case 'relay-guard': {
      // Entry shield + inner dot showing "first hop guards your identity"
      ctx.beginPath();
      ctx.moveTo(cx, 54);
      ctx.lineTo(186, 78);
      ctx.lineTo(180, 140);
      ctx.quadraticCurveTo(170, 182, cx, 204);
      ctx.quadraticCurveTo(86, 182, 76, 140);
      ctx.lineTo(70, 78);
      ctx.closePath();
      ctx.fillStyle = '#fffdf9';
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(98, 128);
      ctx.lineTo(154, 128);
      ctx.moveTo(136, 108);
      ctx.lineTo(158, 128);
      ctx.lineTo(136, 148);
      ctx.stroke();
      break;
    }
    case 'relay-middle': {
      // Bidirectional passing arrows showing blind relay forwarding
      ctx.fillStyle = '#fffdf9';
      ctx.beginPath();
      ctx.roundRect(54, 72, 148, 112, 22);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(86, 110);
      ctx.lineTo(166, 110);
      ctx.moveTo(148, 92);
      ctx.lineTo(168, 110);
      ctx.lineTo(148, 128);
      ctx.moveTo(170, 146);
      ctx.lineTo(90, 146);
      ctx.moveTo(108, 128);
      ctx.lineTo(88, 146);
      ctx.lineTo(108, 164);
      ctx.stroke();
      break;
    }
    case 'relay-exit': {
      // Doorway + outgoing arrow showing traffic exiting into the open internet
      ctx.fillStyle = '#fffdf9';
      ctx.beginPath();
      ctx.roundRect(58, 66, 92, 124, 14);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(116, 128);
      ctx.lineTo(196, 128);
      ctx.moveTo(172, 102);
      ctx.lineTo(198, 128);
      ctx.lineTo(172, 154);
      ctx.stroke();
      break;
    }
    case 'relay': {
      // Concentric onion layers + forward chevron
      ctx.fillStyle = '#fffdf9';
      ctx.beginPath();
      ctx.arc(cx, cy, 70, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, 42, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, 14, 0, Math.PI * 2);
      ctx.fillStyle = THEME.scene.outline;
      ctx.fill();
      break;
    }
    case 'router': {
      // 4-way peer router hub (diamond of arrows)
      ctx.beginPath();
      ctx.moveTo(74, cy);
      ctx.lineTo(182, cy);
      ctx.moveTo(cx, 74);
      ctx.lineTo(cx, 182);
      ctx.stroke();
      // Arrowheads
      const heads = [
        [182, cy, 166, 114, 166, 142],
        [74, cy, 90, 114, 90, 142],
        [cx, 74, 114, 90, 142, 90],
        [cx, 182, 114, 166, 142, 166],
      ];
      for (const [x1, y1, x2, y2, x3, y3] of heads) {
        ctx.beginPath();
        ctx.moveTo(x2, y2);
        ctx.lineTo(x1, y1);
        ctx.lineTo(x3, y3);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(cx, cy, 20, 0, Math.PI * 2);
      ctx.fillStyle = '#fffdf9';
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'tunnelrouter': {
      // One-way tunnel lane arrow
      ctx.beginPath();
      ctx.moveTo(64, 92);
      ctx.lineTo(192, 92);
      ctx.moveTo(64, 164);
      ctx.lineTo(192, 164);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(86, cy);
      ctx.lineTo(166, cy);
      ctx.moveTo(146, 108);
      ctx.lineTo(170, cy);
      ctx.lineTo(146, 148);
      ctx.stroke();
      break;
    }
    case 'peer': {
      // Storage / archive block icon (encrypted chunk drawer)
      ctx.fillStyle = '#fffdf9';
      ctx.beginPath();
      ctx.roundRect(62, 62, 132, 132, 18);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(62, 128);
      ctx.lineTo(194, 128);
      ctx.moveTo(108, 96);
      ctx.lineTo(148, 96);
      ctx.moveTo(108, 160);
      ctx.lineTo(148, 160);
      ctx.stroke();
      break;
    }
    case 'server': {
      // Classic 2-bay server rack icon matching system-design diagrams
      for (const y of [70, 138]) {
        ctx.fillStyle = '#fffdf9';
        ctx.beginPath();
        ctx.roundRect(56, y, 144, 50, 12);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(84, y + 25, 7, 0, Math.PI * 2);
        ctx.fillStyle = THEME.scene.outline;
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(116, y + 25);
        ctx.lineTo(174, y + 25);
        ctx.stroke();
      }
      break;
    }
    case 'service': {
      // Padlock representing an encrypted .onion service
      ctx.beginPath();
      ctx.arc(cx, 102, 30, Math.PI, 0);
      ctx.lineTo(158, 124);
      ctx.moveTo(98, 102);
      ctx.lineTo(98, 124);
      ctx.stroke();
      ctx.fillStyle = '#fffdf9';
      ctx.beginPath();
      ctx.roundRect(72, 118, 112, 80, 14);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, 152, 10, 0, Math.PI * 2);
      ctx.fillStyle = THEME.scene.outline;
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx, 160);
      ctx.lineTo(cx, 176);
      ctx.stroke();
      break;
    }
    case 'intro': {
      // Envelope icon for introduction point
      ctx.fillStyle = '#fffdf9';
      ctx.beginPath();
      ctx.roundRect(54, 78, 148, 100, 14);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(58, 86);
      ctx.lineTo(cx, 136);
      ctx.lineTo(198, 86);
      ctx.stroke();
      break;
    }
    case 'rendezvous': {
      // Two opposing arrows meeting at a center junction ring
      ctx.beginPath();
      ctx.moveTo(48, cy);
      ctx.lineTo(94, cy);
      ctx.moveTo(78, 110);
      ctx.lineTo(96, cy);
      ctx.lineTo(78, 146);
      ctx.moveTo(208, cy);
      ctx.lineTo(162, cy);
      ctx.moveTo(178, 110);
      ctx.lineTo(160, cy);
      ctx.lineTo(178, 146);
      ctx.stroke();
      ctx.fillStyle = '#fffdf9';
      ctx.beginPath();
      ctx.arc(cx, cy, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'isp': {
      // Signal tower / internet gateway icon
      ctx.beginPath();
      ctx.moveTo(cx, 116);
      ctx.lineTo(cx, 194);
      ctx.moveTo(98, 194);
      ctx.lineTo(158, 194);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, 102, 12, 0, Math.PI * 2);
      ctx.fillStyle = THEME.scene.outline;
      ctx.fill();
      for (const r of [34, 58]) {
        ctx.beginPath();
        ctx.arc(cx, 102, r, -Math.PI * 0.82, -Math.PI * 0.18);
        ctx.stroke();
      }
      break;
    }
    case 'client-screen': {
      // Minimalist browser window inside laptop display
      ctx.fillStyle = THEME.scene.screenBg;
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = THEME.pastel.stone;
      ctx.fillRect(0, 0, 256, 44);
      ctx.strokeStyle = THEME.scene.outline;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(0, 44);
      ctx.lineTo(256, 44);
      ctx.stroke();
      // Window dots
      for (const [i, col] of ['#d97b6c', '#e0b04e', '#5ca676'].entries()) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(24 + i * 22, 22, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      // Hero strip + skeleton content bars
      ctx.fillStyle = THEME.pastel.db;
      ctx.beginPath();
      ctx.roundRect(22, 66, 212, 68, 10);
      ctx.fill();
      ctx.fillStyle = THEME.scene.screenLine;
      for (const [y, w] of [[156, 150], [182, 200], [208, 118]] as const) {
        ctx.beginPath();
        ctx.roundRect(22, y, w, 14, 7);
        ctx.fill();
      }
      break;
    }
  }
}

export function getNodeIconTexture(id: NodeIconId): THREE.CanvasTexture {
  const existing = cache.get(id);
  if (existing) return existing;
  const [canvas, ctx] = setupCtx(256);
  drawIcon(ctx, id);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  cache.set(id, tex);
  return tex;
}

export function resolveRelayIcon(nodeId: string, label: string): NodeIconId {
  const s = `${nodeId} ${label}`.toLowerCase();
  if (s.includes('guard')) return 'relay-guard';
  if (s.includes('middle') || s.includes('service middle')) return 'relay-middle';
  if (s.includes('exit')) return 'relay-exit';
  return 'relay';
}
