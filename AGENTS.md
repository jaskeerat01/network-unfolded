# Network Unfolded — Agent Guide

Single-package Vite app (`network-unfolded/`). No CI, no test suite, not a git repo. Keep changes minimal, grounded, and passing both `npm run build` and `npm run lint` with **0 errors and 0 warnings**.

## Commands (run in this folder)

- `npm run dev` — Vite dev server
- `npm run build` — `tsc -b && vite build`. **Typecheck only runs here**; always run it after edits. Expected output has **0 warnings** (`chunkSizeWarningLimit: 760` in `vite.config.ts`).
- `npm run lint` — `oxlint` (React, TypeScript, and OXC plugins; `react/rules-of-hooks` is an error, `react/only-export-components` is a warning).
- `npm run preview` — serve built `dist/`

## Stack & Build Layout

- React 19.3 · TypeScript ~7.0 · Vite 8.4 (Rolldown) · Tailwind CSS v4.3 (`@tailwindcss/vite`) · Three.js 0.187 / `@react-three/fiber` 9.8 / `@react-three/drei` 10.7 · Zustand 5.1 · `lucide-react`.
- No unused starter files or `motion` package exist anymore (`src/App.css`, `src/assets/*`, `public/icons.svg`, `.taste-skill/`, and `motion` were removed). Don't re-add them unless needed.
- `vite.config.ts` sets `target: 'es2022'`, `sourcemap: false`, and explicit `rolldownOptions.output.codeSplitting.groups`:
  - `react-vendor` (`react`, `react-dom`, `scheduler`, `zustand`)
  - `three-core` (`three`)
  - `react-three` (`@react-three`, `three-stdlib`, `troika-three-text`)
  - `ui-icons` (`lucide-react`)
- `XRayModal` is lazy-loaded via `React.lazy` + `Suspense` in `src/App.tsx` (its own chunk). **Keep `XRayModal.tsx` separate from `Overlays.tsx`** so `PredictionCard` doesn't pull a second Three.js `<Canvas>` into the initial entry chunk.
- `index.html` links Google Fonts (`Inter`, `JetBrains Mono`), sets `<meta name="theme-color" content="#efe6d8" />`, and uses the custom Warm Paper triad icon at `public/favicon.svg`.

## File Map (`src/`)

- `main.tsx` — mounts `<App />` in `StrictMode` and imports `index.css`
- `App.tsx` — shell layout, `CanvasChrome` overlays (mode readout, 3D/2D toggle, camera reset, follow packet, focus op, mobile guide drawer, fullscreen, semantic dot legend), rAF `tick(dt)` loop, reduced-motion init, `textSize` root font-size scaling, `--accent` / `--accent-soft` CSS var sync, keyboard shortcuts (`Space`, `←`/`→`, `R`, `F`, `C`, `Esc`), lazy `XRayModal`
- `store.ts` — single Zustand store (`useSim`) for guided playback, view/UI toggles, predictions, and sandbox state + actions
- `engine.ts` — `flatten()`, `chapterRange()`, `easeInOut()`, `arcPoint()`, `nodeMap()`, `knowledgeFor()`, `unknownNodeIds()`
- `types.ts` — shared exported types (`Vec3`, `ProtocolId`, `ModeId`, `Difficulty`, `Quality`, `SimNode`, `SimEdge`, `NodeView`, `Prediction`, `Step`, `Scenario`); keep internal-only helper types un-exported
- `theme.ts` — JS/WebGL/data color source of truth (`THEME`, `protocolPastel`) mirroring `src/index.css`
- `index.css` — Tailwind v4 `@theme` tokens, tactile `.ink-pill` utility, `.node-label` / `.nl-name` / `.nl-sub` / `.nl-packet` styles, scrollbar & range slider styling, `prefers-reduced-motion`
- `utils.ts` — `toggleFullscreen()`, `cx()`
- `data/index.ts` — `SCENARIOS`, `PROTOCOL_ORDER`, `COMPARE_ROWS`, `REFS`
- `data/tor.ts`, `data/i2p.ts`, `data/freenet.ts` — scenario graphs, topologies, chapters, steps (lessons are data, not components)
- `components/TopBar.tsx` — header brand, protocol switcher, mode tabs (`Guided Learning`, `Sandbox`, `Compare`), Settings popover, fullscreen toggle
- `components/Sidebar.tsx` — collapsible chapter/step nav + progress bar + `REFS` (Advanced mode); node list in Sandbox; summary card in Compare
- `components/Inspector.tsx` — right rail (`Explanation`, `Inspector`, `Event Log` tabs in Guided; `SandboxPanel` in Sandbox; `ComparePanel` in Compare)
- `components/Timeline.tsx` — bottom playback controls, step scrubber with chapter ticks, speed selector, Follow/X-Ray shortcuts; simplified footer in Sandbox/Compare
- `components/Overlays.tsx` — `PredictionCard` (inner `PredictionCardBody` is keyed by `pendingId` to reset choice cleanly without `setState` in `useEffect`)
- `components/XRayModal.tsx` — lazy-loaded modal with secondary Three.js `<Canvas>` showing exploded onion/garlic/CHK block layers
- `components/Scene.tsx` — primary WebGL surface, ink-contoured node blocks, edges, tunnel tubes, packet visual, `CompareScene`, `CameraRig`
- `components/nodeTextures.ts` — cached `256×256` `THREE.CanvasTexture` generator (`getNodeIconTexture`, `resolveRelayIcon`) for crisp top-face hardware icons and the laptop screen

## State & Data Wiring

- **Always subscribe with selectors during render**, e.g. `useSim((s) => s.protocol)` and `const scenario = SCENARIOS[protocol]`. Reading `useSim.getState()` during render compiles but goes **stale after seeks**. Use `getState()` only inside event handlers, `useFrame`, and the rAF `tick` loop (`currentScenario` / `currentStep` exist for `useFrame` in `Scene.tsx`).
- **Lessons are pure data.** Each `Step` in `src/data/*.ts` drives visibility (`showNodes`, `dimNodes`, `highlight`, `activeEdges`, `failedNodes`, `storedBlocks`, `tunnelHighlight`), motion (`move` / `restAt` + `duration`), encryption layers (`layersTotal`, `layersLeft`, `layerNames`, `httpsNote`), camera `focus`, `op`/`simple`/`technical` copy, `log` line, optional `prediction`, and optional authored `views`.
- `knowledgeFor()` prefers authored `step.views[nodeId]`; otherwise it derives a truthful local view from graph adjacency + packet state.
- **Predictions** pause playback via `pendingPrediction` (`enterStepGuard` in `store.ts`). Answering resumes playback; dismissing sets `answered[stepId] = -1`; seeking onto an unanswered prediction re-arms it.
- **Sandbox** packets travel `Scenario.primaryPath` only and stall at offline hops by design. Sandbox state resets on protocol switch.
- `sandboxAddNode` scans open `y = 0` candidate slots and requires `>= 3.2` XZ clearance from existing and added nodes before falling back to a spaced row grid.
- **Known minor quirk:** adding/selecting a sandbox extra node (`extra-N`) and switching back to Guided Learning keeps `extra-N` as `selectedNode` (the Inspector CTA shows `View from extra-N`).

## Theme & Color System ("Warm Paper Blueprint")

- Styled after clean isometric system-design diagrams: warm cream drafting paper, ivory cards, crisp charcoal ink borders (`1.5px solid #1f1d19`), tactile `.ink-pill` offset shadows, and soft pastel 3D blocks paired with high-contrast text/wire accents.
- Core tokens live in `src/index.css` (`@theme`) and are mirrored in `src/theme.ts`. **Do not scatter raw hex colors in components or data files**; add tokens in both files if needed and keep unused tokens pruned.
- Palette:
  - Surfaces: stage `#f4ede2` (`bg-bg`), rails `#efe6d8` (`bg-bg2`), cards `#fbf8f3` (`bg-panel`), active/hover `#e9dfd0` (`bg-panel2`), hairline `#d6cab8` (`border-line`), ink outline `#1f1d19` (`border-ink` / `border-line2`)
  - Inks: `#1f1d19` (`ink`), `#4d473e` (`ink2`), `#6c655a` (`ink3`)
  - Protocols (**rich accent** for text/wires vs **pastel fill** for 3D blocks/active pills with dark ink text):
    - Tor: `#c25e1e` / `#f5cda6`
    - I2P: `#2563a8` / `#bad3f0`
    - Freenet: `#1e7a4a` / `#bfe3cb`
    - Direct baseline: `#5c564c` / `#e6dfd3`
  - Database cylinders: `#d9cef0` body / `#ede6fa` top
  - Semantic: live `#186e77` (`#cae6e8` soft), ok `#227545` (`#d5eedc` soft), warn `#9a650e`, bad `#ae3434`
- `App.tsx` updates `--accent` and `--accent-soft` on `document.documentElement.style` whenever `protocol` changes; active selection pills, scroll/range thumbs, and `:focus-visible` outlines read from them.

## 3D Scene Conventions & Gotchas (`Scene.tsx` + `nodeTextures.ts`)

- **Meaningful ink-contoured hardware blocks, never abstract crystals/donuts.** Use `InkBlock` (`RoundedBox` + slightly larger `THREE.BackSide` `#1f1d19` contour hull) and crisp top-face icon decals via `getNodeIconTexture`. Database cylinders (`directory`/`netdb`/`hsdir`) use a `BackSide` cylinder shell + torus rim rings.
- **Avoid drei `<Edges>` on `<RoundedBox>`.** Smooth curved normals suppress edges above `threshold={25}` and noisy bevel triangles appear at lower thresholds; `BackSide` contour shells render cleanly from every angle.
- **Relay icons** are chosen by `resolveRelayIcon(node.id, node.label)` (`guard` → shield, `middle` → bidirectional arrows, `exit` → exit doorway, fallback → onion rings). If renaming a Tor relay node, keep those keywords or update `resolveRelayIcon`.
- **Decluttering rules:**
  - `node.background` nodes (`relayb`, `relayc`, `r5`, `r6`) are hidden in `guided` mode unless `difficulty === 'advanced'` (always visible in Sandbox).
  - Inactive dashed `info` edges are hidden in `guided` mode unless listed in `step.activeEdges`.
  - Node label pills sit **below** each node (`zOffset`: `client` `1.58`, `tunnelrouter` `1.15`, others `1.32`). Monospace `nl-sub` renders only when highlighted & not dim, `offline`, or `selected`.
  - Packet label pills sit **above** the packet bead (`y = 0.85`, `distanceFactor={18}`) so they don't collide with node labels below.
- **React 19 + `@react-three/drei@10.7.9` `<Html>` first-portal bug:** the very first `<Html>` mounted inside `<Canvas>` can commit an empty inner root on initial load (which silently hid the `You` label). `Scene.tsx` renders a hidden sentinel `<Html position={[0, -100, 0]} style={{ display: 'none' }} aria-hidden="true" />` before `<NodeField />`. **Do not remove it** without verifying the `You` pill renders on fresh load.
- **Drei `<Html>` `distanceFactor`:** main scene uses `20` for nodes and `18` for packets; the close-range `XRayModal` canvas uses `8` so labels don't balloon.
- **`CameraRig` & `OrbitControls`:**
  - `OrbitControls` is controlled via `controlsRef` (`ComponentRef<typeof OrbitControls>`) with declarative `enableRotate` and `autoRotate` props. **Do not mutate `useThree((s) => s.controls)` inside `useFrame`** — it triggers `oxlint` `react(immutability)`.
  - `CameraRig` owns all camera placement (`overviewPos`, `overviewTarget`, `fitDist`, `cameraSignal`, `viewMode`, `followPacket` via module-private `packetWorld`). Don't move the camera elsewhere; call `store.resetCamera()`.
  - Keep `maxDistance` `>= 90` (currently `90`) and `fog` `[48, 120]` so portrait mobile (`390px`) framing and the 4-row Tor Sandbox don't clamp or wash out.
  - `TunnelTube` uses a plain string `geomKey` in `useMemo` dependencies (avoid spread arrays — triggers `oxlint` `react(use-memo)`).
- **Isometric grid:** rotated `Math.PI / 4` with soft cream-sand colors (`#dfd4c2` minor, `#cbbeaa` major).
- **Node grounding & spacing:** keep nodes grounded at `y = 0` with `>= 3.2`–`3.6` XZ spacing between neighbors so blocks and pill labels never overlap.
  - **Tor (`src/data/tor.ts`)** sits on 4 grounded rows: front `isp` (`z = 5.2`), main circuit (`z = 1.0..1.6`, `x = -9.6..9.6`), onion service row (`z = -3.0`, `x = -9.6..9.6`), back row (`z = -7.2`, `x = -7.2..7.2`). Tor Sandbox camera target is `[0, 0.2, -1.0]` with `fitDist(13.2, 26)`.
  - **I2P (`src/data/i2p.ts`)** separates outbound (`Out hop 1/2`, front `z = 2.7..3.1`) and reply (`Reply hop 1/2`, back `z = -0.7..-1.1`) lanes at `y = 0`.
  - **Freenet (`src/data/freenet.ts`)** grounds all 8 archive peers at `y = 0` with `Node D` (`[4.2, 0, 3.2]`) separated from `A reader` (`[8.0, 0, 0.8]`).
  - **Inspector Sandbox sliders** allow `X: -12..12`, `Y: 0..3.5`, `Z: -9..9`. If a scenario grows past those bounds, widen the sliders and update `overviewPos` / `overviewTarget`.

## TypeScript, Lint & Responsive Gotchas

- `tsconfig.app.json` is strict: `noUnusedLocals`, `noUnusedParameters`, `erasableSyntaxOnly`, `noFallthroughCasesInSwitch`, and `verbatimModuleSyntax` (`import type` required).
- `oxlint` enforces `react/only-export-components` — keep non-component helpers/refs private or in non-component modules (`engine.ts`, `theme.ts`, `nodeTextures.ts`).
- `textSize` setting writes `document.documentElement.style.fontSize` (`normal: 16px`, `large: 17.5px`, `xl: 19px`), scaling rem-based Tailwind utilities automatically.
- Mobile (`390px`): TopBar uses compact spacing, hides labels below `sm:`/`xl:`/`min-[1560px]:`, hides fullscreen below `sm:`. Timeline wraps the range slider onto a full-width row (`order-3 w-full sm:order-none sm:flex-1`).
- Keep `src/` free of dead exports and unused theme tokens; after refactors, double-check that everything exported is imported elsewhere.

## Visual Verification in This Environment

- `design-taste-frontend` `look.mjs` fails here because it omits `--no-sandbox`.
- Working recipe:
  1. Serve `dist/` (`npx vite preview --port 4188 --strictPort`).
  2. Launch `/home/ubuntu/.cache/ms-playwright/chromium-1223/chrome-linux/chrome` with `--headless=new --no-sandbox --disable-dev-shm-usage --use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader --remote-debugging-port=9335`.
  3. Drive via a Node 22 script using global `WebSocket` + CDP:
     - Call `Emulation.setDeviceMetricsOverride` for true `390×844` mobile shots (Linux headless `--window-size=390,844` otherwise clamps width to `500px`).
     - Wait ~2–3s plus two `requestAnimationFrame` ticks after navigation or state changes so SwiftShader compiles shaders and `<Html>` portals commit.
     - Click buttons by `aria-label`/`title` or specific text (note `"Guide"` matches `"Guided Learning"` first).
     - Capture with `Page.captureScreenshot`.
  4. Kill background servers cleanly by PID (or use the bracket trick with `pkill -f '[v]ite preview'`).

## Content Conventions

- All latency, timing, and encryption-diagram counts are simulated teaching aids — keep UI copy clearly labeled as simulated/conceptual.
- Official references per protocol live in `REFS` (`src/data/index.ts`) and appear in Advanced mode.
