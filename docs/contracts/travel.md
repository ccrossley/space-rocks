# Travel Contract

Authoritative Driftway travel interfaces for Space Rocks. **Core Concepts Agent** owns this document.

Implementation: `src/roadwork/RoadworkService.js` (Task 6). Bootstrap stub: `src/core/stubs/RoadworkServiceStub.js` (Task 1).

Related schemas:

- WebSocket `StateSync.travel`: [`ws-host-client.json`](ws-host-client.json) `$defs/TravelSnapshot`
- Save persistence: [`save-game.json`](save-game.json) `world.travelState`
- Service interface: [`services.md`](services.md) `IRoadworkService`
- Events: [`events.md`](events.md) `travel.*`

---

## IRoadworkService

Registered in ServiceLocator as `'roadwork'`.

```javascript
/**
 * @typedef {Object} IRoadworkService
 * @property {function(number): void} tick — delta time in seconds
 * @property {function(): TravelSnapshot} getSnapshot
 * @property {function(string, number=): void} startRoute — routeId, optional seed
 * @property {function(string, Object=): void} applyIntent — intentType + payload
 */
```

| Method | Description |
|--------|-------------|
| `tick(dt)` | Advance travel simulation when `phase === 'travel'`. |
| `getSnapshot()` | Return current `TravelSnapshot` for UI, sync, and render. |
| `startRoute(routeId, seed?)` | Begin or resume travel on a Driftway route. Emits `travel.routeStarted`. |
| `applyIntent(intentType, payload?)` | Apply a host-authoritative travel intent (from PC UI or validated `PlayerIntent`). |

---

## TravelSnapshot

Serializable runtime view of Driftway travel. Used by `StateSync.travel`, render, and UI. **Not** a Three.js object.

| Field | Type | Description |
|-------|------|-------------|
| `routeId` | `string` | Active route identifier (e.g. `driftway.sprint0_slice_01`). |
| `segmentIndex` | `integer` ≥ 0 | Current graph segment index. |
| `levelProgress` | `number` 0–1 | Progress along the active spline segment. |
| `lateralOffset` | `number` | Lateral lane offset (tierduct orbit model). |
| `speed` | `number` ≥ 0 | Current travel speed. |
| `heading` | `number` | Facing / turn state (radians or tierduct-equivalent). |
| `activePathAssetId` | `string` | Manifest ID for path mesh (e.g. `driftway.sprint0_slice_01.path`). |

### JSON Schema (normative)

Used by contract tests and `ws-host-client.json`:

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://goodgriefgames.local/space-rocks/schemas/travel-snapshot.json",
  "title": "TravelSnapshot",
  "type": "object",
  "required": [
    "routeId",
    "segmentIndex",
    "levelProgress",
    "lateralOffset",
    "speed",
    "heading",
    "activePathAssetId"
  ],
  "additionalProperties": false,
  "properties": {
    "routeId": { "type": "string", "minLength": 1 },
    "segmentIndex": { "type": "integer", "minimum": 0 },
    "levelProgress": { "type": "number", "minimum": 0, "maximum": 1 },
    "lateralOffset": { "type": "number" },
    "speed": { "type": "number", "minimum": 0 },
    "heading": { "type": "number" },
    "activePathAssetId": { "type": "string", "minLength": 1 }
  }
}
```

---

## Serializable travel state (save vs session)

| Field | Save (`world`) | Session / runtime | Notes |
|-------|----------------|-------------------|-------|
| `routeSeed` | `world.routeSeed` | — | Persistence seed for procedural routes. |
| `currentRouteId` | `world.currentRouteId` | mirrored in `TravelSnapshot.routeId` | `null` when not traveling. |
| `segmentIndex` | `world.travelState.segmentIndex` | `TravelSnapshot.segmentIndex` | Saved on checkpoint; live tick updates snapshot. |
| `levelProgress` | `world.travelState.levelProgress` | `TravelSnapshot.levelProgress` | |
| `lateralOffset` | `world.travelState.lateralOffset` | `TravelSnapshot.lateralOffset` | |
| `speed` | `world.travelState.speed` | `TravelSnapshot.speed` | |
| `heading` | `world.travelState.heading` | `TravelSnapshot.heading` | |
| `activePathAssetId` | `world.travelState.activePathAssetId` | `TravelSnapshot.activePathAssetId` | |
| `discovered` | `world.discovered[]` | — | Chart / discovery persistence. |

Ephemeral session fields (`session.phase`, active encounter/minigame) live in save `session` block and are optional on persistence per [`save-game.json`](save-game.json).

Route graph data (`level_path_data.json`) is loaded from assets via manifest ID `driftway.sprint0_slice_01.graph` — not embedded in save payloads.

---

## Travel intent catalog

Clients send intents via `PlayerIntent` when host validates and routes to `IRoadworkService.applyIntent`. Intent types for Sprint 0 travel phase:

| `intentType` | Payload | Description |
|--------------|---------|-------------|
| `accelerate` | `{ held?: boolean }` or `{}` | Increase throttle while held or pulse. |
| `brake` | `{ held?: boolean }` or `{}` | Reduce speed / reverse thrust. |
| `turnPort` | `{ held?: boolean }` or `{}` | Turn to port (left). |
| `turnStarboard` | `{ held?: boolean }` or `{}` | Turn to starboard (right). |

Payload schema (`TravelIntentPayload`):

```json
{
  "type": "object",
  "additionalProperties": false,
  "properties": {
    "held": { "type": "boolean" }
  }
}
```

Unknown `intentType` values during `phase === 'travel'` must be rejected by the host with typed `Error` (API agent, Task 5).

---

## Events

See [`events.md`](events.md):

| Event | When |
|-------|------|
| `travel.routeStarted` | `startRoute()` succeeds |
| `travel.progressUpdated` | Optional; significant progress changes |
| `travel.segmentCompleted` | Deferred to Sprint 1+ (encounters) |

---

## Sprint 0 constraints

- No fuel consumption during travel tick (`ShipSystems.consume` not called).
- No encounters on segment completion.
- Authoritative simulation runs on the Node host (`npm run start:host`); PC browser is a WebSocket client.
