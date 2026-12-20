import type { NodeView, Scenario, SimNode, Step, Vec3 } from './types';

export interface FlatStep {
  step: Step;
  chapterId: string;
  chapterTitle: string;
  indexInChapter: number;
  globalIndex: number;
}

export function flatten(scenario: Scenario): FlatStep[] {
  const out: FlatStep[] = [];
  let gi = 0;
  for (const ch of scenario.chapters) {
    ch.steps.forEach((step, i) => {
      out.push({ step, chapterId: ch.id, chapterTitle: ch.title, indexInChapter: i, globalIndex: gi });
      gi++;
    });
  }
  return out;
}

export function chapterRange(flat: FlatStep[], chapterId: string): { start: number; end: number } {
  const idxs = flat.filter((f) => f.chapterId === chapterId).map((f) => f.globalIndex);
  return { start: idxs[0] ?? 0, end: idxs[idxs.length - 1] ?? 0 };
}

export const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

function lerpVec(a: Vec3, b: Vec3, t: number): Vec3 {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

/** Quadratic arc height between two points (for packet travel). */
export function arcPoint(a: Vec3, b: Vec3, t: number, height = 0.9): Vec3 {
  const p = lerpVec(a, b, t);
  const lift = Math.sin(Math.PI * Math.min(1, Math.max(0, t))) * height;
  return [p[0], p[1] + lift + 0.55, p[2]];
}

export function nodeMap(scenario: Scenario, overrides?: Record<string, Vec3>, extra?: SimNode[]): Map<string, SimNode> {
  const m = new Map<string, SimNode>();
  for (const n of extra?.length ? [...scenario.nodes, ...extra] : scenario.nodes) {
    m.set(n.id, overrides?.[n.id] ? { ...n, pos: overrides[n.id] } : n);
  }
  return m;
}

/**
 * What a given node can “see” at the current step.
 * Explicit authored views win; otherwise we generate a truthful local view
 * from the node's adjacency and the active packet state.
 */
export function knowledgeFor(scenario: Scenario, step: Step, nodeId: string, hop = 0): NodeView {
  const authored = step.views?.[nodeId];
  if (authored) return authored;

  const node = scenario.nodes.find((n) => n.id === nodeId);
  const labelOf = (id: string) => scenario.nodes.find((n) => n.id === id)?.label ?? id;
  const neighbours = scenario.edges
    .filter((e) => e.from === nodeId || e.to === nodeId)
    .map((e) => labelOf(e.from === nodeId ? e.to : e.from));

  const knows: string[] = [`Own identity: ${node?.label ?? nodeId}`];
  if (neighbours.length) knows.push(`Adjacent nodes: ${[...new Set(neighbours)].slice(0, 4).join(', ')}`);

  const move = step.move;
  if (move) {
    const from = move.path[hop];
    const to = move.path[hop + 1];
    if (from === nodeId) knows.push(`Sending to ${labelOf(to)}`);
    if (to === nodeId) knows.push(`Received from ${labelOf(from)}`);
  }

  const unknown: string[] = [];
  for (const n of scenario.nodes) {
    if (n.id === nodeId) continue;
    if (!neighbours.includes(n.label)) unknown.push(n.label);
  }

  const encrypted =
    step.layersLeft !== undefined && step.layersLeft > 0
      ? `${step.layersLeft} encryption layer${step.layersLeft > 1 ? 's' : ''} still on the packet`
      : move
        ? 'Payload in transit'
        : undefined;

  return {
    knows,
    unknown: unknown.slice(0, 5),
    encrypted,
    responsibility: `${node?.detail.split('.')[0] ?? 'Participates in the protocol'}.`,
  };
}

/** Node ids whose labels should be redacted when viewing from `fromNodeId`. */
export function unknownNodeIds(scenario: Scenario, step: Step, fromNodeId: string): Set<string> {
  const view = knowledgeFor(scenario, step, fromNodeId);
  const out = new Set<string>();
  // A node is “unknown” to the viewer if its label appears in the unknown list
  // and it is not adjacent, or if the authored view hides it.
  const adjacent = new Set(
    scenario.edges
      .filter((e) => e.from === fromNodeId || e.to === fromNodeId)
      .flatMap((e) => [e.from, e.to]),
  );
  for (const n of scenario.nodes) {
    if (n.id === fromNodeId) continue;
    const mentionedUnknown = view.unknown.some((u) => u.includes(n.label));
    if (mentionedUnknown && !adjacent.has(n.id)) out.add(n.id);
    else if (!adjacent.has(n.id) && step.views?.[fromNodeId]) out.add(n.id);
  }
  return out;
}
