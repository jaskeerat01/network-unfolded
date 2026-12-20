export type Vec3 = [number, number, number];

export type ProtocolId = 'tor' | 'i2p' | 'freenet';
export type ModeId = 'guided' | 'sandbox' | 'compare';
export type Difficulty = 'beginner' | 'intermediate' | 'advanced';
export type Quality = 'low' | 'medium' | 'high';

type NodeKind =
  | 'client'
  | 'isp'
  | 'server'
  | 'relay'
  | 'directory'
  | 'router'
  | 'tunnelrouter'
  | 'netdb'
  | 'peer'
  | 'service'
  | 'intro'
  | 'rendezvous'
  | 'hsdir';

export interface SimNode {
  id: string;
  label: string;
  sub: string;
  kind: NodeKind;
  pos: Vec3;
  /** short inspector description */
  detail: string;
  /** hidden in Beginner mode (progressive complexity) */
  background?: boolean;
}

export interface SimEdge {
  id: string;
  from: string;
  to: string;
  kind: 'direct' | 'circuit' | 'tunnel' | 'peer' | 'info';
  dashed?: boolean;
}

interface SimTunnel {
  id: string;
  label: string;
  path: string[];
  color: string;
}

export interface NodeView {
  knows: string[];
  unknown: string[];
  encrypted?: string;
  responsibility: string;
}

export interface Prediction {
  question: string;
  options: string[];
  correct: number;
  explanation: string;
}

interface PacketMove {
  path: [string, string, ...string[]];
  kind: 'request' | 'response' | 'message' | 'block' | 'lookup' | 'extend' | 'return';
}

export interface Step {
  id: string;
  title: string;
  /** short name of the operation happening now */
  op: string;
  simple: string;
  technical: string;
  duration?: number;
  move?: PacketMove;
  /** when there is no move, the packet rests here */
  restAt?: string;
  packetLabel?: string;
  /** encryption layers total / remaining after this step */
  layersTotal?: number;
  layersLeft?: number;
  layerNames?: string[];
  activeEdges?: string[];
  showNodes?: string[];
  dimNodes?: string[];
  highlight?: string[];
  focus?: string;
  log: string;
  prediction?: Prediction;
  views?: Record<string, NodeView>;
  /** Tor chapter 1: packet label follows the HTTP/HTTPS toggle */
  httpsNote?: boolean;
  storedBlocks?: string[];
  failedNodes?: string[];
  tunnelHighlight?: string[];
}

interface Chapter {
  id: string;
  title: string;
  steps: Step[];
}

export interface Scenario {
  id: ProtocolId;
  name: string;
  tagline: string;
  accent: string;
  nodes: SimNode[];
  edges: SimEdge[];
  tunnels?: SimTunnel[];
  chapters: Chapter[];
  /** ordered primary path used by Sandbox mode */
  primaryPath: string[];
}
