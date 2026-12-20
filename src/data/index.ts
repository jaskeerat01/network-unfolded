import type { ProtocolId, Scenario } from '../types';
import { TOR } from './tor';
import { I2P } from './i2p';
import { FREENET } from './freenet';

export const SCENARIOS: Record<ProtocolId, Scenario> = { tor: TOR, i2p: I2P, freenet: FREENET };

export const PROTOCOL_ORDER: ProtocolId[] = ['tor', 'i2p', 'freenet'];

interface CompareRow {
  label: string;
  values: Record<string, string>;
}

export const COMPARE_ROWS: CompareRow[] = [
  { label: 'Primary purpose', values: { direct: 'Everyday browsing', tor: 'Anonymous web access & .onion services', i2p: 'Anonymous messaging & internal services', freenet: 'Censorship-resistant content storage' } },
  { label: 'Routing architecture', values: { direct: 'Shortest path via ISPs', tor: 'Fixed 3-relay circuit (Guard→Middle→Exit)', i2p: 'Unidirectional tunnels (inbound + outbound)', freenet: 'Greedy key-space routing with backtracking' } },
  { label: 'Direction of communication', values: { direct: 'Bidirectional connection', tor: 'Bidirectional stream over one circuit', i2p: 'One-way tunnels; replies use a different tunnel pair', freenet: 'Request out, data back along the same path' } },
  { label: 'Encryption model', values: { direct: 'TLS end-to-end (if HTTPS)', tor: '3 onion layers + optional TLS inside', i2p: 'Garlic bundle end-to-end + tunnel session keys', freenet: 'Per-block encryption verified by content key' } },
  { label: 'Infrastructure', values: { direct: 'ISPs & DNS hierarchy', tor: '~7,000 volunteer relays + directory authorities', i2p: 'All routers equal; replicated netDb', freenet: 'Peer datastores in a keyspace (opennet / darknet)' } },
  { label: 'Data storage', values: { direct: 'Servers hold the content', tor: 'None — forwards streams only', i2p: 'None — forwards messages only', freenet: 'The network itself is the storage' } },
  { label: 'Network participants', values: { direct: 'Clients and servers', tor: 'Clients, relays, exits, onion services', i2p: 'Routers hosting destinations; no exits', freenet: 'Every node stores & forwards blocks' } },
  { label: 'Who can link sender ↔ receiver?', values: { direct: 'ISP and destination both can', tor: 'Neither guard nor exit alone; collusion needed', i2p: 'No single router sees both sides', freenet: 'Inserters/readers stay anonymous to holders' } },
  { label: 'Key limitation', values: { direct: 'Metadata visible to ISP & server', tor: 'Exit sees destination; traffic-correlation attacks', i2p: 'Slower setup; tunnel churn; smaller ecosystem', freenet: 'Content fades if unpopular; not built for live browsing' } },
];

export const REFS: Record<ProtocolId, { label: string; url: string }[]> = {
  tor: [
    { label: 'Tor Project — How Tor Works', url: 'https://www.torproject.org/about/how-tor-works/' },
    { label: 'Tor Protocol Specification (tor-spec)', url: 'https://spec.torproject.org/tor-spec' },
    { label: 'Onion Service Protocol', url: 'https://spec.torproject.org/hsdesign' },
  ],
  i2p: [
    { label: 'I2P — An anonymous network layer', url: 'https://geti2p.net/en/about/intro' },
    { label: 'I2P Tunnel & Garlic specs', url: 'https://geti2p.net/en/docs/spec' },
    { label: 'Network Database (netDb)', url: 'https://geti2p.net/en/docs/how/network-db' },
  ],
  freenet: [
    { label: 'Hyphanet / Freenet project', url: 'https://www.freenetproject.org/' },
    { label: 'Freenet routing & keyspace concepts', url: 'https://www.freenetproject.org/pages/documentation.html' },
  ],
};
