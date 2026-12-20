import { useState } from 'react';
import {
  Activity, ArrowRight, CornerUpLeft, History, Mail,
  AlertTriangle, Check, ChevronDown, Crosshair, Eye, EyeOff, Layers, Lock, Plus, Power, RotateCcw,
  Send, Trash2, X, FlaskConical,
} from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { currentHop, useSim, type RightTab } from '../store';
import { knowledgeFor, nodeMap } from '../engine';
import { COMPARE_ROWS, PROTOCOL_ORDER, REFS, SCENARIOS } from '../data';
import { currentTheme } from '../theme';
import { cx } from '../utils';
import type { Scenario, SimNode } from '../types';

function labelOf(scenario: Scenario, id: string | undefined): string {
  if (!id) return '—';
  return scenario.nodes.find((n) => n.id === id)?.label ?? id;
}

function neighboursOf(scenario: Scenario, nodeId: string): string[] {
  const ids = new Set<string>();
  for (const e of scenario.edges) {
    if (e.from === nodeId) ids.add(e.to);
    if (e.to === nodeId) ids.add(e.from);
  }
  return [...ids];
}

/* ------------------------------- Explanation tab ------------------------------- */

function ExplanationTab() {
  const protocol = useSim((s) => s.protocol);
  const theme = useSim(currentTheme);
  const scenario = SCENARIOS[protocol];
  const cur = useSim((s) => s.flat[s.stepIndex]);
  const step = cur?.step;
  const chapterTitle = cur?.chapterTitle;
  const difficulty = useSim((s) => s.difficulty);
  const https = useSim((s) => s.https);
  const setHttps = useSim((s) => s.setHttps);
  const setXrayOpen = useSim((s) => s.setXrayOpen);
  const follow = useSim((s) => s.followPacket);
  const setFollow = useSim((s) => s.setFollowPacket);
  const selectedNode = useSim((s) => s.selectedNode);
  const viewFrom = useSim((s) => s.viewFromNode);
  const setViewFrom = useSim((s) => s.setViewFromNode);
  const answered = useSim((s) => s.answered);
  const [showTech, setShowTech] = useState(false);

  if (!step) return <p className="text-sm text-ink2">No step loaded.</p>;

  const removedCount = Math.max(0, (step.layersTotal ?? 0) - (step.layersLeft ?? 0));
  const predictionAnswer = step.prediction ? answered[step.id] : undefined;

  return (
    <div className="space-y-4">
      <div>
        <div className="text-[11px] font-medium uppercase tracking-wide" style={{ color: theme.protocol[protocol] }}>{chapterTitle}</div>
        <h2 className="mt-0.5 text-[17px] font-semibold leading-snug text-ink">{step.title}</h2>
        <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-md border border-line bg-panel px-2 py-1 font-mono text-[11px] text-ink2">
          <span className="pulse-dot h-1.5 w-1.5 rounded-full" style={{ background: theme.protocol[protocol] }} />
          {step.op}
        </div>
      </div>

      <p className="text-[13.5px] leading-relaxed text-ink2">{step.simple}</p>

      {difficulty === 'beginner' && !showTech ? (
        <button onClick={() => setShowTech(true)} className="flex items-center gap-1 text-[12px] font-medium text-live hover:underline">
          Show technical detail <ChevronDown size={13} />
        </button>
      ) : (
        <div className="rounded-lg border border-line bg-panel p-3">
          <div className="mb-1 text-[11px] font-medium uppercase tracking-wide text-ink3">Technical</div>
          <p className="text-[12.5px] leading-relaxed text-ink2">{step.technical}</p>
          {difficulty === 'beginner' && (
            <button onClick={() => setShowTech(false)} className="mt-1 text-[11px] text-ink3 hover:text-ink">Hide technical detail</button>
          )}
        </div>
      )}

      {step.prediction && predictionAnswer !== undefined && predictionAnswer >= 0 && (
        <div className={cx('rounded-lg border p-3', predictionAnswer === step.prediction.correct ? 'border-ok/40 bg-ok/10' : 'border-warn/40 bg-warn/10')}>
          <div className="flex items-center gap-1.5 text-[12px] font-semibold" style={{ color: predictionAnswer === step.prediction.correct ? theme.semantic.ok : theme.semantic.warn }}>
            {predictionAnswer === step.prediction.correct ? <Check size={14} /> : <AlertTriangle size={14} />}
            {predictionAnswer === step.prediction.correct ? 'Correct' : `Not quite — answer: ${step.prediction.options[step.prediction.correct]}`}
          </div>
          <p className="mt-1 text-[12.5px] leading-relaxed text-ink2">{step.prediction.explanation}</p>
        </div>
      )}

      {step.httpsNote && scenario.id === 'tor' && (
        <div className="rounded-lg border border-line bg-panel p-3">
          <div className="mb-2 flex items-center gap-1.5 text-[12px] font-medium text-ink">
            <Lock size={13} className="text-live" /> Simulated connection type
          </div>
          <div className="flex gap-1 rounded-lg border border-line bg-bg2 p-0.5" role="tablist" aria-label="Connection type">
            <button role="tab" aria-selected={!https} onClick={() => setHttps(false)} className={cx('flex-1 rounded-md px-2 py-1.5 text-xs font-medium', !https ? 'bg-panel2 text-ink' : 'text-ink2 hover:text-ink')}>HTTP (plain)</button>
            <button role="tab" aria-selected={https} onClick={() => setHttps(true)} className={cx('flex-1 rounded-md px-2 py-1.5 text-xs font-medium', https ? 'bg-panel2 text-ink' : 'text-ink2 hover:text-ink')}>HTTPS (TLS)</button>
          </div>
          <p className="mt-1.5 text-[11.5px] leading-snug text-ink3">
            {https
              ? 'The page content stays encrypted end-to-end. Tor layers come and go; the TLS lock remains.'
              : 'Without TLS, anyone past the exit relay can read the request — Tor does not fix plain HTTP.'}
          </p>
        </div>
      )}

      {(step.layersTotal ?? 0) > 0 && (
        <div className="rounded-lg border border-line bg-panel p-3">
          <div className="mb-2 text-[12px] font-medium text-ink">Encryption state</div>
          <ul className="space-y-1.5">
            {(step.layerNames ?? Array.from({ length: step.layersTotal ?? 0 }, (_, i) => `Encryption layer ${i + 1}`)).map((name, i) => {
              const removed = i < removedCount;
              return (
                <li key={name} className={cx('flex items-center justify-between gap-2 rounded-md border px-2 py-1.5 text-[12px]', removed ? 'border-line/60 text-ink3' : 'border-line text-ink2')}>
                  <span className={cx('flex items-center gap-1.5', removed && 'line-through opacity-70')}>
                    <Layers size={12} style={{ color: removed ? theme.ink3 : theme.protocol[protocol] }} /> {name}
                  </span>
                  <span className="font-mono text-[10px]">{removed ? 'removed' : 'intact'}</span>
                </li>
              );
            })}
            {step.httpsNote && (
              <li className="flex items-center justify-between gap-2 rounded-md border border-line px-2 py-1.5 text-[12px] text-ink2">
                <span className="flex items-center gap-1.5"><Lock size={12} className="text-live" /> {https ? 'HTTPS/TLS inside' : 'Plain HTTP inside'}</span>
                <span className="font-mono text-[10px]">{https ? 'sealed' : 'readable'}</span>
              </li>
            )}
          </ul>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2">
        <button
          onClick={() => setXrayOpen(true)}
          className="flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-line bg-panel px-2 py-2 text-[11.5px] font-medium text-ink transition-colors hover:bg-panel2"
        >
          <Layers size={14} style={{ color: theme.protocol[protocol] }} /> Encryption X-Ray
        </button>
        <button
          onClick={() => setFollow(!follow)}
          aria-pressed={follow}
          className={cx('flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border px-2 py-2 text-[11.5px] font-medium transition-colors', follow ? 'border-live bg-live/15 text-live' : 'border-line bg-panel text-ink hover:bg-panel2')}
        >
          <Crosshair size={14} /> {follow ? 'Following packet' : 'Follow packet'}
        </button>
      </div>

      <div className="rounded-lg border p-3" style={{ borderColor: viewFrom ? theme.line2 : theme.line, background: viewFrom ? theme.pastel[protocol] : theme.panel }}>
        <div className="flex items-center gap-1.5 text-[12.5px] font-semibold text-ink">
          {viewFrom ? <EyeOff size={14} style={{ color: theme.protocol[protocol] }} /> : <Eye size={14} style={{ color: theme.protocol[protocol] }} />}
          What can this node see?
        </div>
        <p className="mt-1 text-[12px] leading-snug text-ink2">
          {viewFrom
            ? `You are seeing the world through ${labelOf(scenario, viewFrom)}. Everything else is hidden or dimmed — its knowledge only.`
            : selectedNode
              ? `Select a node, then switch to its local view to see only what ${labelOf(scenario, selectedNode)} knows.`
              : 'Select any node in the scene, then switch to its local view.'}
        </p>
        <button
          disabled={!selectedNode && !viewFrom}
          onClick={() => setViewFrom(viewFrom ? null : selectedNode)}
          className="ink-pill mt-2 w-full rounded-lg px-3 py-2 text-[12.5px] font-semibold text-ink transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          style={{ background: theme.pastel[protocol] }}
        >
          {viewFrom ? 'Back to global view' : selectedNode ? `View from ${labelOf(scenario, selectedNode)}` : 'Select a node first'}
        </button>
      </div>

      {difficulty === 'advanced' && (
        <div>
          <div className="mb-1 text-[11px] font-medium uppercase tracking-wide text-ink3">Go deeper</div>
          <ul className="space-y-1">
            {REFS[scenario.id].map((r) => (
              <li key={r.url}><a href={r.url} target="_blank" rel="noreferrer" className="text-[12px] text-live hover:underline">{r.label}</a></li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/* ------------------------------- Inspector tab ------------------------------- */

function InspectorTab() {
  const protocol = useSim((s) => s.protocol);
  const theme = useSim(currentTheme);
  const scenario = SCENARIOS[protocol];
  const step = useSim((s) => s.flat[s.stepIndex]?.step);
  const selected = useSim((s) => s.selectedNode);
  const selectNode = useSim((s) => s.selectNode);
  const viewFrom = useSim((s) => s.viewFromNode);
  const setViewFrom = useSim((s) => s.setViewFromNode);
  const https = useSim((s) => s.https);

  const hop = useSim(currentHop);
  const node: SimNode | undefined = scenario.nodes.find((n) => n.id === selected);

  const viewNodeId = viewFrom ?? selected;
  const view = viewNodeId && step ? knowledgeFor(scenario, step, viewNodeId, hop) : null;

  return (
    <div className="space-y-4">
      {viewFrom && view && (
        <div className="rounded-lg border border-ink p-3" style={{ background: theme.pastel[protocol] }}>
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-semibold text-ink">Node’s-eye view</span>
            <button onClick={() => setViewFrom(null)} className="flex items-center gap-1 rounded-md px-1.5 py-1 text-[11px] text-ink2 hover:bg-panel2 hover:text-ink">
              <X size={12} /> Global view
            </button>
          </div>
          <div className="mt-1 text-[13px] font-medium" style={{ color: theme.protocol[protocol] }}>{labelOf(scenario, viewFrom)}</div>
          <div className="mt-2.5 space-y-2.5 text-[12px] leading-snug">
            <div>
              <div className="mb-0.5 font-medium text-ok">Knows</div>
              <ul className="space-y-0.5 text-ink2">{view.knows.map((k) => <li key={k} className="flex gap-1.5"><Check size={12} className="mt-0.5 shrink-0 text-ok" />{k}</li>)}</ul>
            </div>
            <div>
              <div className="mb-0.5 font-medium text-bad">Does not know</div>
              <ul className="space-y-0.5 text-ink2">{view.unknown.map((k) => <li key={k} className="flex gap-1.5"><EyeOff size={12} className="mt-0.5 shrink-0 text-bad" />{k}</li>)}</ul>
            </div>
            {view.encrypted && (
              <div>
                <div className="mb-0.5 font-medium text-live">Encrypted / opaque</div>
                <p className="flex gap-1.5 text-ink2"><Lock size={12} className="mt-0.5 shrink-0 text-live" />{view.encrypted}</p>
              </div>
            )}
            <div>
              <div className="mb-0.5 font-medium text-ink2">Responsibility now</div>
              <p className="text-ink2">{view.responsibility}</p>
            </div>
          </div>
        </div>
      )}

      {node ? (
        <div className="rounded-lg border border-line bg-panel p-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-[15px] font-semibold text-ink">{node.label}</div>
              <div className="font-mono text-[11px] text-ink3">{node.sub} · {node.kind}</div>
            </div>
            <span className="rounded-full border border-ink px-2 py-0.5 text-[10px] font-semibold text-ink" style={{ background: theme.pastel[protocol] }}>{scenario.name}</span>
          </div>
          <p className="mt-2 text-[12.5px] leading-relaxed text-ink2">{node.detail}</p>
          <div className="mt-2.5">
            <div className="mb-1 text-[11px] font-medium uppercase tracking-wide text-ink3">Connected to</div>
            <div className="flex flex-wrap gap-1.5">
              {neighboursOf(scenario, node.id).map((nid) => (
                <button key={nid} onClick={() => selectNode(nid)} className="rounded-full border border-line bg-bg2 px-2 py-1 text-[11px] text-ink2 transition-colors hover:border-line2 hover:text-ink">
                  {labelOf(scenario, nid)}
                </button>
              ))}
              {neighboursOf(scenario, node.id).length === 0 && <span className="text-[11px] text-ink3">No fixed links in this view</span>}
            </div>
          </div>
          <button
            onClick={() => setViewFrom(viewFrom === node.id ? null : node.id)}
            aria-pressed={viewFrom === node.id}
            className={cx('mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg border px-2 py-2 text-[12px] font-medium transition-colors', viewFrom === node.id ? 'border-live bg-live/15 text-live' : 'border-line bg-bg2 text-ink hover:bg-panel2')}
          >
            <Eye size={14} /> {viewFrom === node.id ? 'Exit node’s-eye view' : `See through ${node.label}’s eyes`}
          </button>
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-line2 bg-panel p-3 text-[12.5px] leading-snug text-ink2">
          Click any node in the 3D scene to inspect it. Try the <b className="text-ink">guard relay</b> during “Sending a Request” — it knows you, but not your destination.
        </div>
      )}

      {step && (
        <div className="rounded-lg border border-line bg-panel p-3">
          <div className="mb-2 text-[12px] font-semibold text-ink">Packet at this step</div>
          <dl className="space-y-1.5 text-[12px]">
            <div className="flex justify-between gap-2"><dt className="text-ink3">Carrying</dt><dd className="text-right font-medium text-ink">{step.packetLabel ?? '—'}</dd></div>
            {step.move && (
              <>
                <div className="flex justify-between gap-2"><dt className="text-ink3">From</dt><dd className="text-right text-ink2">{labelOf(scenario, step.move.path[0])}</dd></div>
                <div className="flex justify-between gap-2"><dt className="text-ink3">To</dt><dd className="text-right text-ink2">{labelOf(scenario, step.move.path.at(-1))}</dd></div>
                <div className="flex justify-between gap-2"><dt className="text-ink3">Previous hop</dt><dd className="text-right text-ink2">{labelOf(scenario, step.move.path[hop])}</dd></div>
                <div className="flex justify-between gap-2"><dt className="text-ink3">Next hop</dt><dd className="text-right text-ink2">{labelOf(scenario, step.move.path[hop + 1])}</dd></div>
              </>
            )}
            {step.restAt && <div className="flex justify-between gap-2"><dt className="text-ink3">Held by</dt><dd className="text-right text-ink2">{labelOf(scenario, step.restAt)}</dd></div>}
            <div className="flex justify-between gap-2"><dt className="text-ink3">Encryption layers left</dt><dd className="font-mono text-right text-ink">{step.layersLeft ?? 0} / {step.layersTotal ?? 0}</dd></div>
            {step.httpsNote && <div className="flex justify-between gap-2"><dt className="text-ink3">Inner lock</dt><dd className="text-right text-ink2">{https ? 'HTTPS sealed' : 'Plain HTTP'}</dd></div>}
            <div className="flex justify-between gap-2"><dt className="text-ink3">Operation</dt><dd className="text-right text-ink2">{step.op}</dd></div>
          </dl>
          <p className="mt-2 border-t border-line pt-2 text-[11px] leading-snug text-ink3">
            Protocol: {protocol} · values in this simulation are conceptual, not wire measurements.
          </p>
        </div>
      )}
    </div>
  );
}

/* --------------------------------- Log tab --------------------------------- */

function eventText(log: string) {
  return log.replace(/^[├└]──\s*/, '');
}

function LogTab() {
  const flat = useSim((s) => s.flat);
  const stepIndex = useSim((s) => s.stepIndex);
  const seekTo = useSim((s) => s.seekTo);
  const scenario = SCENARIOS[useSim((s) => s.protocol)];
  const hop = useSim(currentHop);
  const { step } = flat[stepIndex];
  const path = step.move?.path;
  const history = flat.slice(0, stepIndex).reverse();

  return (
    <div className="flex h-full min-h-0 flex-col">
      <section className="ink-pill shrink-0 rounded-xl bg-panel p-3" aria-label="Current event">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-md bg-(--accent-soft) px-2 py-1 text-[11px] font-semibold text-ink">
            <Activity size={13} aria-hidden="true" /> Current event
          </span>
          <span className="font-mono text-[11px] text-ink3">Step {stepIndex + 1} / {flat.length}</span>
        </div>
        <div aria-live="polite" aria-atomic="true">
          <h3 className="mt-2.5 text-[15px] font-semibold leading-snug text-ink">{step.title}</h3>
          <p className="mt-1 text-[12px] leading-relaxed text-ink2">{eventText(step.log)}</p>
        </div>
        {path && path.length > 2 ? (
          <div className="mt-2.5 flex items-center gap-2 border-t border-line pt-2.5 text-[12px] font-medium">
            <span className="mr-auto font-mono text-[10px] text-ink3">Hop {hop + 1}/{path.length - 1}</span>
            {labelOf(scenario, path[hop])}
            <ArrowRight size={15} className="shrink-0 text-(--accent)" aria-label="to" />
            {labelOf(scenario, path[hop + 1])}
          </div>
        ) : step.packetLabel && (
          <div className="mt-2.5 flex items-center gap-2 border-t border-line pt-2.5 text-[12px] font-medium text-ink2">
            <Mail size={14} className="shrink-0 text-(--accent)" aria-hidden="true" />
            {step.packetLabel}
          </div>
        )}
      </section>

      <div className="mb-2 mt-5 flex items-center gap-2 text-ink2">
        <History size={14} aria-hidden="true" />
        <h3 className="text-[12px] font-semibold">Earlier events</h3>
        <span className="h-px flex-1 bg-line" />
        <span className="font-mono text-[11px] text-ink3">{history.length}</span>
      </div>
      {history.length === 0 ? (
        <p className="text-[12px] leading-relaxed text-ink3">Play the simulation to build the log. Select an earlier event to revisit that step.</p>
      ) : (
        <ol className="min-h-0 flex-1 overflow-y-auto pr-1" aria-label="Earlier events, newest first">
          {history.map(({ step: event, globalIndex }) => (
            <li key={event.id} className="relative before:absolute before:top-5 before:bottom-0 before:left-[19px] before:border-l before:border-line last:before:hidden">
              <button
                onClick={() => seekTo(globalIndex)}
                title={`Go to step ${globalIndex + 1}`}
                className="group relative flex w-full items-start gap-2.5 rounded-lg px-1.5 py-2.5 text-left transition-colors hover:bg-panel focus-visible:-outline-offset-2"
              >
                <span className="grid size-[27px] shrink-0 place-items-center rounded-full border border-line bg-panel font-mono text-[11px] font-medium text-ink2 group-hover:border-ink group-hover:bg-(--accent-soft)">
                  {String(globalIndex + 1).padStart(2, '0')}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-1 text-[12.5px] font-semibold leading-snug text-ink">
                    {event.title}
                    <CornerUpLeft size={13} className="shrink-0 text-ink3 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100" aria-hidden="true" />
                  </span>
                  <span className="mt-0.5 block text-[12px] leading-relaxed text-ink2">{eventText(event.log)}</span>
                </span>
              </button>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

/* ------------------------------- Sandbox panel ------------------------------- */

function SandboxPanel() {
  const protocol = useSim((s) => s.protocol);
  const theme = useSim(currentTheme);
  const scenario = SCENARIOS[protocol];
  const sandbox = useSim(useShallow(({ sandbox: { posOverrides, extraNodes, removed, offline, latencyMs, sentCount } }) =>
    ({ posOverrides, extraNodes, removed, offline, latencyMs, sentCount })));
  const addNode = useSim((s) => s.sandboxAddNode);
  const removeSelected = useSim((s) => s.sandboxRemoveSelected);
  const toggleOffline = useSim((s) => s.sandboxToggleOffline);
  const moveNode = useSim((s) => s.sandboxMoveNode);
  const setLatency = useSim((s) => s.sandboxSetLatency);
  const send = useSim((s) => s.sandboxSend);
  const reset = useSim((s) => s.sandboxReset);
  const selected = useSim((s) => s.selectedNode);
  const selectNode = useSim((s) => s.selectNode);
  const note = useSim((s) => s.sandboxNote);

  const nodes = nodeMap(scenario, sandbox.posOverrides, sandbox.extraNodes);
  const allNodes = [...nodes.values()].filter((n) => !sandbox.removed.includes(n.id));
  const selNode = allNodes.find((n) => n.id === selected);
  const pathBroken = scenario.primaryPath.some((id) => sandbox.offline.includes(id) || sandbox.removed.includes(id));

  const slider = (label: string, get: () => number, set: (v: number) => void, min: number, max: number, step = 0.1) => (
    <label className="block">
      <span className="mb-0.5 flex justify-between text-[11px] text-ink3"><span>{label}</span><span className="font-mono text-ink2">{get().toFixed(1)}</span></span>
      <input type="range" min={min} max={max} step={step} value={get()} onChange={(e) => set(Number(e.target.value))} className="w-full" aria-label={label} />
    </label>
  );

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-2 rounded-lg border border-line bg-panel p-3 text-[12.5px] leading-snug text-ink2">
        <FlaskConical size={15} className="mt-0.5 shrink-0" style={{ color: theme.protocol[protocol] }} />
        <span>
          Experiment with <b className="text-ink">{scenario.name}</b> rules. Add fictional nodes, move them, set latency, break links — then send a message and watch. Latency values are simulated for teaching, not measurements.
        </span>
      </div>

      {note && (
        <div className="flex gap-2 rounded-lg border border-warn/40 bg-warn/10 p-3 text-[12px] leading-snug text-ink2" role="status">
          <AlertTriangle size={14} className="mt-0.5 shrink-0 text-warn" />
          <span>{note}</span>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2">
        <button onClick={send} className="ink-pill col-span-2 flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-[13px] font-semibold text-ink transition-opacity hover:opacity-90" style={{ background: theme.pastel[protocol] }}>
          <Send size={15} /> Send message along path
        </button>
        <button onClick={addNode} className="flex items-center justify-center gap-1.5 rounded-lg border border-line bg-panel px-2 py-2 text-[12px] font-medium text-ink hover:bg-panel2">
          <Plus size={14} /> Add node
        </button>
        <button onClick={removeSelected} disabled={!selected} className="flex items-center justify-center gap-1.5 rounded-lg border border-line bg-panel px-2 py-2 text-[12px] font-medium text-ink transition-colors hover:bg-panel2 disabled:cursor-not-allowed disabled:opacity-40">
          <Trash2 size={14} /> Remove selected
        </button>
        <button onClick={reset} className="col-span-2 flex items-center justify-center gap-1.5 rounded-lg border border-line bg-panel px-2 py-2 text-[12px] font-medium text-ink2 hover:bg-panel2 hover:text-ink">
          <RotateCcw size={14} /> Reset topology
        </button>
      </div>

      <div className="rounded-lg border border-line bg-panel p-3">
        <label className="block">
          <span className="mb-0.5 flex justify-between text-[11px] text-ink3">
            <span>Simulated latency per hop</span><span className="font-mono text-ink2">{sandbox.latencyMs} ms</span>
          </span>
          <input type="range" min={40} max={600} step={10} value={sandbox.latencyMs} onChange={(e) => setLatency(Number(e.target.value))} className="w-full" aria-label="Simulated latency per hop" />
        </label>
        <div className="mt-2.5 text-[11px] text-ink3">Message path</div>
        <div className="mt-1 flex flex-wrap items-center gap-1">
          {scenario.primaryPath.map((id, i) => {
            const off = sandbox.offline.includes(id);
            return (
              <span key={id} className="flex items-center gap-1">
                <span className={cx('rounded-full border px-2 py-0.5 text-[11px]', off ? 'border-bad/50 bg-bad/10 text-bad' : 'border-line bg-bg2 text-ink2')}>
                  {labelOf(scenario, id)}{off ? ' · offline' : ''}
                </span>
                {i < scenario.primaryPath.length - 1 && <span className="text-ink3">→</span>}
              </span>
            );
          })}
        </div>
        {pathBroken && (
          <p className="mt-2 flex items-center gap-1.5 text-[11.5px] text-warn"><AlertTriangle size={12} /> Path is broken — a hop is offline. The packet will stall; that is the lesson.</p>
        )}
      </div>

      {selNode && (
        <div className="rounded-lg border border-line bg-panel p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[13px] font-semibold text-ink">{selNode.label}</span>
            <button
              onClick={() => toggleOffline(selNode.id)}
              aria-pressed={sandbox.offline.includes(selNode.id)}
              className={cx('flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-medium', sandbox.offline.includes(selNode.id) ? 'border-bad/50 bg-bad/10 text-bad' : 'border-line bg-bg2 text-ink2 hover:text-ink')}
            >
              <Power size={12} /> {sandbox.offline.includes(selNode.id) ? 'Offline — bring online' : 'Online — take offline'}
            </button>
          </div>
          <div className="space-y-2">
            {slider('Move along X', () => selNode.pos[0], (v) => moveNode(selNode.id, [v, selNode.pos[1], selNode.pos[2]]), -12, 12)}
            {slider('Move up Y', () => selNode.pos[1], (v) => moveNode(selNode.id, [selNode.pos[0], v, selNode.pos[2]]), 0, 3.5)}
            {slider('Move along Z', () => selNode.pos[2], (v) => moveNode(selNode.id, [selNode.pos[0], selNode.pos[1], v]), -9, 9)}
          </div>
        </div>
      )}

      <div>
        <div className="mb-1.5 text-[11px] font-medium uppercase tracking-wide text-ink3">All nodes ({allNodes.length}) · sent {sandbox.sentCount}</div>
        <div className="space-y-1">
          {allNodes.map((n) => {
            const off = sandbox.offline.includes(n.id);
            return (
              <div key={n.id} className={cx('flex items-center gap-2 rounded-lg border px-2.5 py-1.5', selected === n.id ? 'border-line2 bg-panel2' : 'border-line bg-panel')}>
                <button onClick={() => selectNode(n.id)} className="min-w-0 flex-1 text-left">
                  <span className={cx('block truncate text-[12.5px] font-medium', off ? 'text-bad' : 'text-ink')}>{n.label}{off ? ' · offline' : ''}</span>
                  <span className="block truncate font-mono text-[10px] text-ink3">{n.sub}</span>
                </button>
                <button onClick={() => toggleOffline(n.id)} aria-label={`${off ? 'Bring' : 'Take'} ${n.label} ${off ? 'online' : 'offline'}`} className={cx('rounded-md border p-1.5', off ? 'border-bad/50 text-bad' : 'border-line text-ink2 hover:text-ink')}>
                  <Power size={13} />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------- Compare panel ------------------------------- */

function ComparePanel() {
  const protocol = useSim((s) => s.protocol);
  const theme = useSim(currentTheme);
  const cols: { id: string; name: string; color: string }[] = [
    { id: 'direct', name: 'Direct internet', color: theme.protocol.direct },
    ...PROTOCOL_ORDER.map((p) => ({ id: p, name: SCENARIOS[p].name, color: theme.protocol[p] })),
  ];

  return (
    <div className="space-y-3">
      <p className="text-[12.5px] leading-relaxed text-ink2">
        Same question — “how does data get there?” — four different answers. Remember: <b className="text-ink">Freenet is a storage network</b>, so its journey is inserting and retrieving blocks, not browsing a live site.
      </p>
      {COMPARE_ROWS.map((row) => (
        <div key={row.label} className="rounded-lg border border-line bg-panel p-3">
          <div className="mb-2 text-[12px] font-semibold text-ink">{row.label}</div>
          <div className="space-y-1.5">
            {cols.map((c) => {
              const active = c.id === protocol;
              return (
                <div key={c.id} className={cx('rounded-md px-2 py-1.5', active ? 'bg-panel2' : '')} style={active ? { boxShadow: `inset 2px 0 0 ${c.color}` } : undefined}>
                  <span className="flex items-center gap-1.5 text-[11px] font-semibold" style={{ color: c.color }}>
                    <span className="h-1.5 w-1.5 rounded-full" style={{ background: c.color }} />
                    {c.name}
                  </span>
                  <span className="mt-0.5 block text-[12px] leading-snug text-ink2">{row.values[c.id]}</span>
                </div>
              );
            })}
          </div>
        </div>
      ))}
      <p className="text-[11px] leading-snug text-ink3">
        Conceptual summary for learners. Each module explains its protocol in depth with official references in Advanced mode.
      </p>
    </div>
  );
}

/* --------------------------------- Wrapper --------------------------------- */

const TABS: { id: RightTab; label: string }[] = [
  { id: 'explain', label: 'Explanation' },
  { id: 'inspector', label: 'Inspector' },
  { id: 'log', label: 'Event Log' },
];

export default function Inspector() {
  const mode = useSim((s) => s.mode);
  const tab = useSim((s) => s.rightTab);
  const setTab = useSim((s) => s.setRightTab);
  const protocol = useSim((s) => s.protocol);
  const theme = useSim(currentTheme);

  return (
    <aside className="flex w-[min(322px,92vw)] shrink-0 flex-col border-l border-line bg-bg2" aria-label="Information panel">
      {mode === 'guided' ? (
        <>
          <div className="flex shrink-0 items-center gap-1 border-b border-line px-3 py-2" role="tablist" aria-label="Panel tabs">
            {TABS.map((t) => (
              <button
                key={t.id}
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={cx('rounded-md px-2.5 py-1.5 text-[12px] font-medium transition-colors', tab === t.id ? 'bg-panel font-semibold text-ink' : 'text-ink3 hover:text-ink2')}
                style={tab === t.id ? { boxShadow: `inset 0 -2px 0 ${theme.protocol[protocol]}` } : undefined}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-3.5">
            {tab === 'explain' && <ExplanationTab />}
            {tab === 'inspector' && <InspectorTab />}
            {tab === 'log' && <LogTab />}
          </div>
        </>
      ) : (
        <>
          <div className="flex shrink-0 items-center gap-2 border-b border-line px-3.5 py-2.5">
            <span className="text-[12.5px] font-semibold text-ink">{mode === 'sandbox' ? 'Sandbox controls' : 'Compare networks'}</span>
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: theme.protocol[protocol] }} />
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-3.5">
            {mode === 'sandbox' ? <SandboxPanel /> : <ComparePanel />}
          </div>
        </>
      )}
    </aside>
  );
}
