# Sprint 0 Brief

## Goal

Bootstrap the Space Rocks host stack and deliver the **first visible Driftway travel slice**: one Houdini-exported path, serializable travel tick along a spline, PC pilot HUD, phone join/status via WebSocket, and `StateSync` carrying `phase + ship + travel`.

Sprint 0 succeeds when a developer can start the host, run `newGame()`, enter the travel phase, pilot along a single Driftway spline on PC, and have a phone client join and receive throttled state sync — with all state JSON-serializable and all boundaries respected.

**In scope:**

- Core bootstrap skeleton (service locator, event bus, phase lifecycle, tick loop shell, save envelope, `newGame` factory)
- Travel contracts (`IRoadworkService`, `TravelSnapshot`, travel intents, `StateSync.travel`)
- Thin `IShipSystems` stub (`getSnapshot`, `canAfford`/`consume` stubs, minimal tick)
- Minimal WebSocket session (handshake, join/reconnect, validated intents, throttled sync)
- Pure Driftway travel math (tierduct port steps 1–2: route graph, path spline, serializable travel tick)
- Minimum Driftway asset pack (one path GLTF, `level_path_data.json`, one merchant ship GLTF, manifest)
- Minimal render shell so travel is visible on PC
- UI shell mirroring host state (PC pilot HUD + phone join/status strip)
- Contract tests under `test/contracts/`

**Explicitly out of scope (Sprint 0):**

- Encounters
- Fuel consumption (Roadwork may wire the call site; `ShipSystems.consume` is a no-op stub)
- Minigames (including Minigame Maintenance `hullBreach` — deferred to Sprint 1+)
- Faction logic
- Full ship simulation (power routing, hull breaches, damage propagation)
- Shooting, power-ups, AI racers, laps (tierduct racing DNA)
- Package manager decision (deferred per PROJECT.md)

---

## Conflicts resolved (full list with decisions)

### 1. `travel.md` vs `roadwork-travel.json` vs `intents.md`

**Decision:** **`docs/contracts/travel.md` is the single canonical source** for all travel interfaces, snapshot shapes, serializable state fields, and travel intent catalog. The proposed `roadwork-travel.json` schema is **merged into `travel.md`** as an embedded JSON Schema block (or equivalent normative field tables) — it does not exist as a separate competing file. **No `intents.md`** — travel intents are documented in `travel.md` § Intents and referenced by `docs/contracts/ws-host-client.json` for `PlayerIntent` validation.

**Owner:** Core Concepts (`docs/contracts/`).

**Rationale:** PROJECT.md assigns contract ownership to Core Concepts. Multiple travel schema files create drift. Roadwork may propose field additions via PR; Core Concepts merges them into `travel.md` before Roadwork implements against the merged contract.

---

### 2. `IRoadwork` vs `IRoadworkService` naming

**Decision:** Use **`IRoadworkService`** in documentation and **`RoadworkService`** as the implementation class in `src/roadwork/RoadworkService.js`. Register in ServiceLocator as `'roadwork'`. **Reject bare `IRoadwork`.**

**Owner:** Core Concepts (interface in `travel.md` + `services.md`); Roadwork (implementation).

**Rationale:** PROJECT.md § Service Naming: `*Service` for registered services (`GameStateService`), `I` prefix in docs only. Aligns with existing `IEncounterService` / `EncounterService` pattern in `services.md`.

---

### 3. Dev shell ownership (Core vs API vs Integration)

**Decision:** **Core Concepts owns dev HTML entry shells** (`public/index.html`, `public/phone.html`) and **`src/core/bootstrap.js`** (orchestration, service registration, tick loop, phase lifecycle). **API owns transport** (`src/net/WsHostServer.js` — HTTP static serve + WebSocket attach). Bootstrap calls into net modules; net does not own game lifecycle or tick order. **Integration does not own runtime shells.**

**Owner:** Core Concepts (shells + bootstrap); API (`src/net/` transport).

**Rationale:** `docs/architecture/render-and-tick.md` is a Core Concepts contract; bootstrap coordinates tick order. API's boundary is networking and sync, not app entry.

---

### 4. Tierduct asset path: `assets/routes/tierduct/` vs `assets/driftways/sprint0_slice_01/`

**Decision:** Game exports land at **`assets/driftways/sprint0_slice_01/`** (path GLTF + `level_path_data.json`) and **`assets/ships/`** (merchant ship GLTF). Manifest at **`assets/manifest.json`** with stable IDs (e.g. `driftway.sprint0_slice_01.path`, `driftway.sprint0_slice_01.graph`, `ship.merchant.default`). **Do not use `assets/routes/tierduct/`.** Tierduct remains an external reference prototype per `docs/architecture/tierduct-prototype.md` — not a runtime asset path.

**Owner:** Houdini (`houdini/`, `assets/`); Core Concepts (`docs/contracts/assets.md`).

**Rationale:** Space Rocks uses Driftway naming. `AssetRegistry` loads via `assets/manifest.json` per `render-and-tick.md`. Vendor prototype paths must not leak into game exports.

---

### 5. `IShipSystems.consume` vs `applyDeltas` for travel costs

**Decision:** **`canAfford` + `consume`** are the authoritative API for travel resource costs; Roadwork calls these when fuel is enabled (Sprint 1+). **`applyDeltas`** remains for damage and effect application. **Sprint 0:** `consume` is a stub (no-op or dev log); Roadwork does **not** call `consume` during Sprint 0 travel tick.

**Owner:** Ship Systems (`src/ship/`); Roadwork calls APIs when scoped in.

**Rationale:** PROJECT.md § Split: Core defines interfaces; Ship Systems implements math; Roadwork decides *when* costs apply. Sprint 0 scopes fuel out to keep the slice thin.

---

### 6. PROJECT.md build order vs agent-requested parallelism

**Decision:** **PROJECT.md build order wins** for sequencing gates. After Task 1 contracts land, **Ship Systems (Task 3) and Houdini (Task 4) may run in parallel.** API (Task 5) starts after Core + Ship stub. Roadwork (Task 6) starts after contracts; hard asset dependency only for Definition of Done, not for initial fixture-based development. UI (Task 8) is last among implementers; Integration review (Task 9) follows all deliverables.

**Owner:** Integration (enforcement).

**Rationale:** Contracts-first prevents cross-module rework. Parallelism is allowed only where dependencies are satisfied.

---

### 7. Minigame Maintenance `hullBreach` contract

**Decision:** **Deferred to Sprint 1+.** Minigame Maintenance may draft the contract in a future sprint after the travel vertical slice works. Sprint 0 includes only a **`MinigameHost` stub** in `src/core/` that rejects or no-ops launches.

**Owner:** Minigame Maintenance (future); Core Concepts (stub now).

**Rationale:** PROJECT.md build order places minigames after Roadwork slice. Sprint 0 goal is visible travel, not repair gameplay.

---

### 8. Render implementation ownership for visible travel

**Decision:** **Core Concepts owns the render contract** (`docs/architecture/render-and-tick.md`) and delivers the **minimal `src/render/` shell** (Task 7: `RenderHost`, `TravelView`, `AssetRegistry` stub) required for visible travel. UI Client binds DOM/touch to snapshots; it does not construct Three.js scenes.

**Owner:** Core Concepts (`src/render/` minimal shell); UI Client (`src/ui/`).

**Rationale:** PROJECT.md ownership table: render contract defined by Core Concepts; scene graph in `src/render/`. Sprint 0 requires visible travel on PC; a minimal render shell is a Core bootstrap dependency.

---

## Task order (full table with all rows)

| # | Task | Owner | Paths | Depends on |
|---|------|-------|-------|------------|
| **1** | Close travel contract gap and land core bootstrap skeleton: `IRoadworkService`, `TravelSnapshot`, travel intents, `StateSync.travel`; service locator, event bus, `GameStateService`, phase lifecycle, tick loop shell, save envelope, `newGame` factory, `MinigameHost` stub, contract tests | **Core Concepts** | `docs/contracts/travel.md` (includes merged serializable travel state schema from former `roadwork-travel.json`), `docs/contracts/services.md`, `docs/contracts/events.md`, `docs/contracts/ws-host-client.json`, `docs/contracts/save-game.json`, `src/core/ServiceLocator.js`, `src/core/EventBus.js`, `src/core/GameStateService.js`, `src/core/bootstrap.js`, `src/core/save/`, `src/core/MinigameHost.js`, `test/contracts/` | — |
| **2** | Asset manifest contract: stable asset IDs, manifest shape, Driftway export requirements | **Core Concepts** | `docs/contracts/assets.md` | 1 |
| **3** | Thin `IShipSystems` stub: `getSnapshot`, `canAfford`/`consume` (no-op), `applyDeltas`, minimal `tick`, `applyMinigameEffects` stub | **Ship Systems** | `src/ship/ShipSystems.js`, `src/ship/defaultShipState.js`, `src/ship/resourceMath.js`, `src/ship/index.js`, `src/ship/*.test.js` | 1 |
| **4** | Sprint 0 Driftway asset pack: one path GLTF, `level_path_data.json`, one merchant ship GLTF, `assets/manifest.json` | **Houdini** | `houdini/driftway/`, `houdini/ships/`, `assets/driftways/sprint0_slice_01/`, `assets/ships/`, `assets/manifest.json` | 2 |
| **5** | Minimal WebSocket session: handshake, join/reconnect, validated travel intents, throttled `StateSync` with `phase + ship + travel` | **API** | `src/net/MessageValidator.js`, `src/net/SessionManager.js`, `src/net/SessionSync.js`, `src/net/WsHostServer.js`, `src/net/WsClient.js`, `src/net/IntentIngress.js`, `src/net/StateSyncBuilder.js`, `src/net/*.test.js` | 1, 3 |
| **6** | Pure Driftway travel math (tierduct port steps 1–2): route graph, path spline, serializable travel tick, `RoadworkService` implementing `IRoadworkService` — no encounters, no fuel calls | **Roadwork** | `src/roadwork/RouteGraph.js`, `src/roadwork/PathSpline.js`, `src/roadwork/TravelState.js`, `src/roadwork/TravelController.js`, `src/roadwork/RoadworkService.js`, `src/roadwork/index.js`, `src/roadwork/*.test.js` | 1, 4 (fixture OK until 4 lands; DoD requires real assets) |
| **7** | Minimal render shell for visible travel: `RenderHost`, `TravelView`, `AssetRegistry` stub; wire tick order in `bootstrap.js` | **Core Concepts** | `src/render/RenderHost.js`, `src/render/TravelView.js`, `src/render/AssetRegistry.js`, `public/index.html`, `public/phone.html`, updates to `src/core/bootstrap.js` | 1, 4, 6 |
| **8** | UI shell mirroring host state: PC pilot HUD (travel intents) + phone join/status strip | **UI Client** | `src/ui/shared/`, `src/ui/pc/travel/`, `src/ui/phone/` | 5, 6, 7 |
| **9** | Integration review and contract verification: boundary checklist, tick order, message flow, no ownership violations | **Integration** | Review only — no feature implementation | 1–8 |

**Parallel lanes (after dependencies met):**

- Tasks **3** (Ship Systems) and **4** (Houdini) may run in parallel once Task **2** is complete.
- Task **5** (API) may proceed once Tasks **1** and **3** are complete; it does not block Roadwork development.
- Task **6** (Roadwork) may begin after Task **1** using test fixtures; Definition of Done requires Task **4** assets integrated.

**Deferred (not Sprint 0):**

- Minigame Maintenance: `hullBreach` contract definition and module scaffold → **Sprint 1+**, after travel vertical slice works.

---

## Definition of done

Sprint 0 is complete when **all** of the following are true:

### Contracts

- [ ] `docs/contracts/travel.md` is canonical: defines `IRoadworkService`, `TravelSnapshot`, serializable travel state fields (merged from former `roadwork-travel.json`), and travel intent catalog (`accelerate`, `brake`, `turnPort`, `turnStarboard`).
- [ ] `docs/contracts/services.md` includes `IRoadworkService` with method signatures matching `travel.md`.
- [ ] `docs/contracts/events.md` documents all `travel.*` events emitted this slice.
- [ ] `docs/contracts/ws-host-client.json` `StateSync` requires `travel` object; `PlayerIntent` travel payloads validate against shapes defined in `travel.md`.
- [ ] `docs/contracts/save-game.json` `world` section includes active travel fields consistent with `travel.md`.
- [ ] `docs/contracts/assets.md` defines manifest IDs and Driftway export requirements for `assets/driftways/sprint0_slice_01/`.
- [ ] `test/contracts/` passes for `ws-host-client.json`, `save-game.json`, and travel schema validation derived from `travel.md`.

### Core bootstrap

- [ ] `src/core/bootstrap.js` registers services via `ServiceLocator`: `eventBus`, `gameState`, `ship`, `roadwork`, `minigameHost` (and net when API lands).
- [ ] Phase lifecycle works: `menu` → `travel`; `newGame()` starts in `travel` phase for Sprint 0 dev flow.
- [ ] Tick loop shell runs per `docs/architecture/render-and-tick.md` (stubs acceptable until downstream agents land).
- [ ] `newGame()` produces a valid, JSON-serializable save envelope; save load round-trips `ship` and `world` travel fields.
- [ ] `MinigameHost` stub exists; does not write save data; rejects or no-ops launches.

### Ship Systems

- [ ] `ShipSystems.getSnapshot()` returns serializable stub ship state.
- [ ] `canAfford` / `consume` exist; `consume` is no-op for Sprint 0.
- [ ] No ship resource simulation logic outside `src/ship/`.

### Assets

- [ ] `assets/driftways/sprint0_slice_01/` contains path GLTF and `level_path_data.json`.
- [ ] `assets/ships/` contains merchant ship GLTF.
- [ ] `assets/manifest.json` references stable IDs loadable by `AssetRegistry`.

### Roadwork

- [ ] `RoadworkService` implements `IRoadworkService` from `travel.md`.
- [ ] Travel tick advances `levelProgress` and lateral lane offset along spline derived from Houdini path mesh vertices.
- [ ] `RouteGraph` loads edge list from `level_path_data.json`.
- [ ] `getSnapshot()` returns `TravelSnapshot` matching contract.
- [ ] No encounters fired; no `ShipSystems.consume` calls during travel tick.

### Networking

- [ ] Host starts via `WsHostServer`; PC and phone clients complete handshake.
- [ ] Join and reconnect with `reconnectToken` work.
- [ ] Travel intents from PC are validated and routed to `RoadworkService.applyIntent`.
- [ ] Host broadcasts throttled `StateSync` containing `tick`, `phase`, `ship`, `travel` (and `encounter: null`).
- [ ] Invalid messages rejected with typed `Error` response; no partial state applied.

### Render

- [ ] `RenderHost.syncFromState()` reads roadwork + ship snapshots; idempotent per frame.
- [ ] `TravelView` renders ship mesh on Driftway path; movement visible on PC.
- [ ] `AssetRegistry` resolves paths from `assets/manifest.json`; no hardcoded filesystem paths in `RenderHost`.

### UI

- [ ] `public/index.html` loads PC pilot HUD; displays phase, ship summary, travel progress.
- [ ] PC sends travel intents (accelerate, brake, turn) via host intent path.
- [ ] `public/phone.html` loads phone join/status strip; shows connection state and synced phase/ship/travel.
- [ ] UI holds view-model snapshots only; does not own simulation state.

### Boundaries (Integration checklist)

- [ ] Changes stay within owning agent paths.
- [ ] New events/messages documented in contracts.
- [ ] No ship resource logic outside `src/ship/`.
- [ ] UI does not own state.
- [ ] Minigames do not write save data directly.
- [ ] WS messages validate against schema.
- [ ] Serializable state only in save payload; no Three.js objects in save.
- [ ] Integration review (Task 9) signed off.

---

## Starter agent + reason

**Starter agent: Core Concepts**

**Reason:** Sprint 0 is blocked on the travel contract gap and core bootstrap skeleton. Every downstream agent — Ship Systems, Houdini, API, Roadwork, Render, UI — depends on `travel.md`, updated `services.md`, `ws-host-client.json`, and `bootstrap.js`. PROJECT.md recommended build order step 1 is Core Concepts. No parallel implementation is contract-safe until Task 1 lands. Task 1 also unblocks Task 2 (assets contract) which gates Houdini Task 4.

---

## Handoff prompts

### Task 1 — Core Concepts: Travel contract + bootstrap skeleton

```
You are the Core Concepts agent for Space Rocks. Execute Sprint 0 Task 1.

Read first:
- PROJECT.md
- docs/architecture/render-and-tick.md
- docs/contracts/services.md
- docs/contracts/events.md
- docs/contracts/ws-host-client.json
- docs/contracts/save-game.json
- docs/architecture/tierduct-prototype.md (reference only — do not vendor tierduct paths)

## Sprint 0 scope (Task 1 only)
Close the travel contract gap and land the core bootstrap skeleton.
Do NOT implement Roadwork math, Ship simulation, networking transport, full render, or UI.

## Conflicts already resolved (do not reopen)
- Canonical travel contract: docs/contracts/travel.md (Core Concepts owns).
  The proposed roadwork-travel.json is MERGED INTO travel.md as normative field tables
  and/or an embedded JSON Schema block. No separate roadwork-travel.json. No intents.md.
- Interface naming: IRoadworkService / RoadworkService (not IRoadwork).
- Dev shells: public/index.html + public/phone.html owned by Core (minimal stubs in Task 1 OK).
  src/core/bootstrap.js orchestrates; API owns WsHostServer later (Task 5).
- Asset paths: assets/driftways/sprint0_slice_01/ (not assets/routes/tierduct/).
- Minigame Maintenance hullBreach: deferred Sprint 1+. MinigameHost stub only.
- Sprint 0 travel: no encounters, no fuel consumption, no minigames.

## Deliverables

### Contracts
1. docs/contracts/travel.md — NEW, canonical travel contract:
   - IRoadworkService interface:
     - tick(dt: number): void
     - getSnapshot(): TravelSnapshot
     - startRoute(routeId: string, seed?: number): void
     - applyIntent(intentType: string, payload: object): void
   - TravelSnapshot shape (serializable, for UI/sync/render):
     - routeId, segmentIndex, levelProgress (0–1), lateralOffset, speed, heading
     - activePathAssetId (manifest reference)
   - Serializable travel state fields (merged from roadwork-travel.json):
     - Same fields as TravelSnapshot plus any persistence-only fields (e.g. routeSeed)
     - Document save vs ephemeral session fields
   - Travel intent catalog:
     - accelerate — payload: { held: boolean } or empty object
     - brake — payload: { held: boolean } or empty object
     - turnPort — payload: { held: boolean } or empty object
     - turnStarboard — payload: { held: boolean } or empty object
   - Note: RoadworkService implementation comes in Task 6 (Roadwork agent)

2. docs/contracts/services.md — ADD IRoadworkService section referencing travel.md

3. docs/contracts/events.md — ADD/confirm travel events:
   - travel.routeStarted — { routeId, seed, waypoints? }
   - travel.progressUpdated — { levelProgress, segmentIndex } (if emitted this slice)
   - travel.segmentCompleted — defer payload details; stub entry OK if not emitted in Sprint 0

4. docs/contracts/ws-host-client.json — UPDATE StateSync:
   - Add required "travel" field (object, nullable or required object per travel.md)
   - Keep existing required fields: type, tick, phase, ship, encounter
   - Document travel intent payload shapes for PlayerIntent (intentType strings match travel.md)

5. docs/contracts/save-game.json — UPDATE world section:
   - Add travel persistence fields consistent with travel.md serializable state
   - e.g. currentRouteId, routeSeed, travelState object or inline fields

### Core implementation
6. src/core/ServiceLocator.js — get, register, has

7. src/core/EventBus.js — on, emit, off (per services.md IEventBus)

8. src/core/GameStateService.js — getPhase, setPhase, getSnapshot (per services.md)

9. src/core/bootstrap.js:
   - Register services: eventBus, gameState, ship (import stub or placeholder), roadwork (no-op stub), minigameHost
   - newGame() factory returning valid save envelope
   - Phase default: travel (for Sprint 0 dev)
   - Tick loop shell per render-and-tick.md (call stubs until downstream agents land)
   - Export startHost() or main() entry for dev shell

10. src/core/save/ — save envelope helpers, load/save stubs, saveVersion constant

11. src/core/MinigameHost.js — stub:
    - launch() → rejects or returns empty MinigameResult
    - abort(), isActive() → false
    - Does NOT write save data

12. public/index.html — minimal dev shell stub (script tag pointing to bootstrap; full UI in Task 8)

13. public/phone.html — minimal dev shell stub

### Tests
14. test/contracts/ — schema validation tests:
    - ws-host-client.json (including new travel field on StateSync)
    - save-game.json (updated world travel fields)
    - travel schema derived from travel.md (inline JSON Schema or exported fixture)

## IRoadworkService stub (bootstrap only)
Register a no-op roadwork stub in bootstrap until Roadwork Task 6:
- tick() — no-op
- getSnapshot() — return zeroed TravelSnapshot with routeId: 'driftway.sprint0_slice_01'
- startRoute() — no-op
- applyIntent() — no-op or queue for later

## Bootstrap tick order (shell only — stubs OK)
Per render-and-tick.md:
1. Input collection (stub)
2. ShipSystems.tick(dt) — stub
3. Roadwork.tick(dt) — stub
4. GameStateService.syncSnapshot() — if method exists, or getSnapshot
5. SessionSync.broadcastState() — skip until API Task 5
6. RenderHost.syncFromState() — skip until Task 7
7. RenderHost.render() — skip until Task 7

## Out of scope (other agents, later tasks)
- src/roadwork/ implementation → Roadwork, Task 6
- src/ship/ full implementation → Ship Systems, Task 3
- docs/contracts/assets.md → Core Concepts, Task 2
- src/net/ → API, Task 5
- src/render/ full implementation → Core Concepts, Task 7
- src/ui/ → UI Client, Task 8
- houdini/, assets/ exports → Houdini, Task 4
- Fuel consumption, encounters, minigames, factions

## Definition of done (Task 1)
- travel.md is canonical and complete for Sprint 0 slice
- services.md, events.md, ws-host-client.json, save-game.json are consistent with travel.md
- test/contracts/ passes
- bootstrap.js runs without throw
- ServiceLocator + EventBus + GameStateService + save envelope + newGame() exist
- MinigameHost stub exists
- public/index.html and public/phone.html exist as minimal stubs
- No ship math outside src/ship/ (stub import only)
- No travel math outside src/roadwork/ (no-op stub only)
- Hand off: Task 2 (assets.md) then parallel Tasks 3 (Ship) + 4 (Houdini)
```

---

### Task 2 — Core Concepts: Asset manifest contract

```
You are the Core Concepts agent for Space Rocks. Execute Sprint 0 Task 2.

Prerequisite: Task 1 complete (travel.md, bootstrap skeleton exist).

Read: docs/contracts/travel.md, docs/architecture/render-and-tick.md, docs/architecture/tierduct-prototype.md.

## Deliverable
docs/contracts/assets.md — authoritative asset manifest contract:

- Manifest file: assets/manifest.json
- Asset entry shape: { id, type, path, format, tags? }
- Sprint 0 required IDs:
  - driftway.sprint0_slice_01.path — GLTF path mesh
  - driftway.sprint0_slice_01.graph — level_path_data.json (edge list)
  - ship.merchant.default — merchant ship GLTF
- Export directory: assets/driftways/sprint0_slice_01/ (NOT assets/routes/tierduct/)
- Houdini source: houdini/driftway/, houdini/ships/
- AssetRegistry contract: loadById(id) → resolved URL/path; no hardcoded paths in render

## Out of scope
- Actual Houdini exports (Houdini Task 4)
- AssetRegistry implementation (Core Task 7)

## DoD
- assets.md complete; Houdini agent can export against it without ambiguity
- Hand off to Houdini Task 4 (parallel with Ship Task 3)
```

---

### Task 3 — Ship Systems: Thin IShipSystems stub

```
You are the Ship Systems agent for Space Rocks. Execute Sprint 0 Task 3.

Prerequisite: Task 1 complete (services.md IShipSystems contract).

Read: docs/contracts/services.md, docs/contracts/save-game.json.

## Deliverables
- src/ship/ShipSystems.js — implements IShipSystems
- src/ship/defaultShipState.js — serializable default matching save-game.json ship section
- src/ship/resourceMath.js — clamp helpers only; no travel consumption math yet
- src/ship/index.js
- src/ship/*.test.js

## Methods (Sprint 0)
- tick(dt) — minimal (e.g. playTime tracking or no-op)
- getSnapshot() — full serializable ship state
- canAfford(resource, cost) — fuel check stub; return true for Sprint 0
- consume(resource, cost) — NO-OP (log in dev only); Roadwork will call in Sprint 1+
- applyDeltas(deltas[]) — apply numeric deltas to hull/fuel with clamping
- applyMinigameEffects(effects) — stub/no-op

## Rules
- ALL ship resource logic stays in src/ship/
- Do not import from roadwork, ui, net, render
- Register via bootstrap or export factory for ServiceLocator

## Out of scope
- Power routing simulation, hull breaches, module failures, damage propagation

## DoD
- getSnapshot() matches save-game.json ship shape
- Tests pass; bootstrap can register real ShipSystems replacing stub
- Hand off to API Task 5
```

---

### Task 4 — Houdini: Sprint 0 Driftway asset pack

```
You are the Houdini agent for Space Rocks. Execute Sprint 0 Task 4.

Prerequisite: Task 2 complete (docs/contracts/assets.md).

Read: docs/contracts/assets.md, docs/architecture/tierduct-prototype.md, .cursor/agents/HoudiniAgent.md, houdini/README.md.

## Execution mode (mandatory)
- Use the user-houdini MCP server exclusively for all Houdini work.
- Do NOT rely on the live Houdini GUI session — it may be open on a different project on this machine.
- Work headless: create or open a repo-local .hip (e.g. houdini/driftway/sprint0_slice_01.hip) via execute_houdini_code before any scene inspection or node creation.
- Do not call get_scene_info or create_node unless you just opened the Space Rocks hip in the same MCP session.
- Prefer execute_houdini_code and OPUS batch tools (opus_create_model, opus_import_model_url) for build, cook, and export.
- Document seeds and MCP cook steps in houdini/README.md or a co-located README.
- If headless MCP cook fails, document the blocker and fall back to vendored tierduct reference exports (Option C in tierduct-prototype.md) rather than blocking the sprint.

## Deliverables
- houdini/driftway/ — source graph for one non-linear Driftway path
- houdini/ships/ — source graph for merchant ship
- assets/driftways/sprint0_slice_01/combined_path.gltf (or equivalent)
- assets/driftways/sprint0_slice_01/level_path_data.json — edge list (node indices)
- assets/ships/merchant_default.gltf
- assets/manifest.json — IDs per assets.md:
  - driftway.sprint0_slice_01.path
  - driftway.sprint0_slice_01.graph
  - ship.merchant.default

## Rules
- Export to assets/driftways/sprint0_slice_01/ (NOT assets/routes/tierduct/)
- Path mesh vertices must be usable for CatmullRomCurve3 spline (per tierduct-prototype.md)
- level_path_data.json edge list format documented in assets.md or inline README
- Deterministic/rebuildable from houdini/ source

## Out of scope
- Multiple routes, encounters, hazards, stations, LOD

## DoD
- manifest.json loads all three IDs
- Roadwork Task 6 can load graph + spline from these exports
- Hand off to Roadwork Task 6 and Core Task 7
```

---

### Task 5 — API: Minimal WebSocket session

```
You are the API agent for Space Rocks. Execute Sprint 0 Task 5.

Prerequisites: Task 1 (travel.md, ws-host-client.json travel field), Task 3 (ShipSystems.getSnapshot).

Read: docs/contracts/ws-host-client.json, docs/contracts/travel.md, docs/contracts/services.md.

## Deliverables
- src/net/MessageValidator.js — validate against ws-host-client.json
- src/net/SessionManager.js — sessions, player slots, reconnect tokens
- src/net/SessionSync.js — implements ISessionSync
- src/net/WsHostServer.js — HTTP static (public/) + WS attach; Core bootstrap calls startHost
- src/net/WsClient.js — browser client helper
- src/net/IntentIngress.js — route PlayerIntent to RoadworkService.applyIntent
- src/net/StateSyncBuilder.js — assemble { tick, phase, ship, travel, encounter: null }
- src/net/*.test.js

## Protocol (Sprint 0)
- Handshake / HandshakeAck with protocolVersion: 1
- Join + reconnect via reconnectToken
- PlayerIntent: travel intents only (accelerate, brake, turnPort, turnStarboard)
- StateSync: throttled broadcast with phase + ship + travel
- Invalid messages → Error response; never apply partial state

## Rules
- Clients send intents only; host is authoritative
- Translate bus events at boundary; no WS types on EventBus
- Do not own game lifecycle (bootstrap does)

## Out of scope
- EncounterUpdate, MinigameUpdate payloads with real data
- Encryption, auth beyond reconnectToken

## DoD
- PC + phone clients handshake, join, reconnect
- Travel intents reach RoadworkService when Task 6 wired
- StateSync validates against schema including travel field
- Hand off to UI Task 8
```

---

### Task 6 — Roadwork: Pure Driftway travel math

```
You are the Roadwork agent for Space Rocks. Execute Sprint 0 Task 6.

Prerequisites: Task 1 (travel.md / IRoadworkService), Task 4 (assets — fixtures OK until landed).

Read: docs/contracts/travel.md, docs/architecture/tierduct-prototype.md, docs/contracts/assets.md.

## Deliverables
- src/roadwork/RouteGraph.js — load level_path_data.json edge list
- src/roadwork/PathSpline.js — vertices → CatmullRomCurve3; levelProgress sampling
- src/roadwork/TravelState.js — serializable state matching travel.md
- src/roadwork/TravelController.js — speed, turn, lateral offset, acceleration decay (tierduct feel)
- src/roadwork/RoadworkService.js — implements IRoadworkService
- src/roadwork/index.js
- src/roadwork/*.test.js

## Preserve from tierduct (adapt, don't rewrite)
- levelProgress 0→1 along spline
- Lateral lane: orbitRadius + rotation model
- Graph-backed routes from level_path_data.json
- Speed/turn/acceleration feel

## Sprint 0 constraints
- NO encounters on segment completion
- NO ShipSystems.consume() calls
- ONE player ship (no AI racers)
- Pure serializable logic — no Three.js in roadwork

## Rules
- Implement IRoadworkService exactly as travel.md defines
- getSnapshot() returns TravelSnapshot for StateSync.travel and RenderHost
- Register as 'roadwork' in ServiceLocator; replace bootstrap stub

## DoD
- Ship progresses along driftway.sprint0_slice_01 path in tests
- applyIntent handles all four travel intents
- Snapshot validates against travel.md schema
- Hand off to Core Task 7 and UI Task 8
```

---

### Task 7 — Core Concepts: Minimal render shell

```
You are the Core Concepts agent for Space Rocks. Execute Sprint 0 Task 7.

Prerequisites: Task 1 (bootstrap), Task 4 (assets/manifest), Task 6 (RoadworkService.getSnapshot).

Read: docs/architecture/render-and-tick.md, docs/contracts/assets.md, docs/contracts/travel.md.

## Deliverables
- src/render/AssetRegistry.js — loadById from assets/manifest.json
- src/render/RenderHost.js — single renderer, camera, lights, syncFromState, render
- src/render/TravelView.js — path mesh + ship mesh from snapshots; levelProgress position
- Update src/core/bootstrap.js — wire full tick order steps 6–9 (render sync + draw)
- Flesh out public/index.html — load Three.js + bootstrap + render loop

## Rules
- Three.js objects NEVER in save payloads
- syncFromState is idempotent every frame
- No hardcoded asset paths; use AssetRegistry IDs
- UI does not construct scenes (src/ui/ binds DOM only)

## Out of scope
- ShipView detail (hull breaches, modules), EncounterView, MinigameView
- Full input manager (PC intents via UI Task 8)

## DoD
- PC browser shows Driftway path and ship moving along spline
- Tick order matches render-and-tick.md with real Roadwork + ShipSystems
- Hand off to UI Task 8
```

---

### Task 8 — UI Client: PC pilot HUD + phone join strip

```
You are the UI Client agent for Space Rocks. Execute Sprint 0 Task 8.

Prerequisites: Task 5 (WS session), Task 6 (travel snapshots), Task 7 (render shell).

Read: docs/contracts/travel.md, docs/contracts/ws-host-client.json, public/index.html, public/phone.html.

## Deliverables
- src/ui/shared/ — connection state helper, snapshot types, intent sender
- src/ui/pc/travel/ — pilot HUD: phase, speed, levelProgress, intent buttons/keys
- src/ui/phone/ — join flow, connection status, phase/ship/travel summary strip
- Wire into public/index.html (PC) and public/phone.html (phone)

## Travel intents (PC → host)
- accelerate, brake, turnPort, turnStarboard per travel.md
- Send via PlayerIntent through WsClient / host intent queue

## Rules
- UI reflects state only; holds view-model snapshots, never owns simulation
- Do not construct Three.js scenes
- Do not write save data

## Out of scope
- Full station role panels, encounter UI, minigame UI, crew assignment

## DoD
- PC HUD displays live StateSync fields and sends travel intents
- Phone joins session, shows connection + synced state
- End-to-end: pilot visible on PC, phone sees state updates
- Hand off to Integration Task 9
```

---

### Task 9 — Integration: Review and sign-off

```
You are the Integration agent for Space Rocks. Execute Sprint 0 Task 9.

Review all Tasks 1–8 against PROJECT.md and docs/contracts/.

## Checklist
- [ ] All changes within owning agent paths
- [ ] travel.md canonical; no orphan roadwork-travel.json or intents.md
- [ ] IRoadworkService / RoadworkService naming consistent
- [ ] Dev shells in public/ owned by Core; WsHostServer in src/net/
- [ ] Assets under assets/driftways/sprint0_slice_01/
- [ ] No ship resource logic outside src/ship/
- [ ] UI does not own simulation state
- [ ] MinigameHost stub only; no save writes from minigames
- [ ] WS messages validate against ws-host-client.json
- [ ] Save payload JSON-serializable; no Three.js in save
- [ ] Tick order matches render-and-tick.md
- [ ] No encounters, fuel consumption, or minigames active in Sprint 0 slice
- [ ] test/contracts/ passes
- [ ] Sprint 0 Definition of Done (brief) all items checked

## Output
- Pass/fail per checklist item
- Boundary violations with file:line and recommended owner fix
- Sprint 1 recommended next slice (fuel on travel, first encounter, or hullBreach minigame)
```
