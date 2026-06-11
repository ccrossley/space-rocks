# Asset Manifest Contract

Authoritative asset manifest and export requirements for Space Rocks. **Core Concepts Agent** owns this document.

Implementation: `src/render/AssetRegistry.js` (Task 7). Exports: Houdini Agent (Task 4).

Related documents:

- Travel manifest references: [`travel.md`](travel.md) (`activePathAssetId`, route graph loading)
- Render loading rules: [`docs/architecture/render-and-tick.md`](../architecture/render-and-tick.md)
- Tierduct reference pipeline: [`docs/architecture/tierduct-prototype.md`](../architecture/tierduct-prototype.md) (reference only — **not** a runtime asset path)

---

## Manifest file

| Property | Value |
|----------|-------|
| Path | `assets/manifest.json` |
| Owner (generation) | Houdini Agent |
| Owner (consumption) | `AssetRegistry` in `src/render/` |
| Format | JSON |

### Root shape

```json
{
  "version": 1,
  "assets": []
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `version` | `integer` | yes | Manifest schema version. Sprint 0 uses `1`. |
| `assets` | `AssetEntry[]` | yes | Stable-ID catalog of game-ready exports. |

### Asset entry shape

Each element of `assets`:

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | `string` | yes | Stable logical ID (dot-separated). Never embed filesystem paths in IDs. |
| `type` | `string` | yes | Asset category (see [Asset types](#asset-types)). |
| `path` | `string` | yes | Path **relative to `assets/` root** (no leading `/`). |
| `format` | `string` | yes | File format hint: `gltf`, `json`, etc. |
| `tags` | `string[]` | no | Optional filters (e.g. `sprint0`, `merchant`). |

#### JSON Schema (normative)

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://goodgriefgames.local/space-rocks/schemas/asset-manifest.json",
  "title": "AssetManifest",
  "type": "object",
  "required": ["version", "assets"],
  "additionalProperties": false,
  "properties": {
    "version": { "type": "integer", "minimum": 1 },
    "assets": {
      "type": "array",
      "items": { "$ref": "#/$defs/AssetEntry" },
      "minItems": 1
    }
  },
  "$defs": {
    "AssetEntry": {
      "type": "object",
      "required": ["id", "type", "path", "format"],
      "additionalProperties": false,
      "properties": {
        "id": { "type": "string", "minLength": 1, "pattern": "^[a-z0-9]+(\\.[a-z0-9_]+)+$" },
        "type": { "type": "string", "minLength": 1 },
        "path": { "type": "string", "minLength": 1, "pattern": "^[^/].*" },
        "format": { "type": "string", "minLength": 1 },
        "tags": {
          "type": "array",
          "items": { "type": "string", "minLength": 1 },
          "uniqueItems": true
        }
      }
    }
  }
}
```

### ID naming convention

Use dot-separated segments: `<domain>.<scope>.<variant>`.

| Segment | Examples |
|---------|----------|
| Domain | `driftway`, `ship`, `station`, `hazard` |
| Scope | `sprint0_slice_01`, `merchant`, `frontier_01` |
| Variant | `path`, `graph`, `default`, `lod0` |

IDs are stable across re-exports. When mesh content changes but the logical asset is the same, **keep the ID** and update the file at `path`.

---

## Asset types

Sprint 0 types (extend in later sprints):

| `type` | Consumer | Description |
|--------|----------|-------------|
| `driftway.path` | `TravelView`, `PathSpline` | GLTF path mesh; vertices feed spline math. |
| `driftway.graph` | `RouteGraph` | JSON edge list (`level_path_data.json`). |
| `ship.mesh` | `ShipView`, `TravelView` | GLTF ship hull for render. |

---

## Sprint 0 required assets

Export directory: **`assets/driftways/sprint0_slice_01/`** for Driftway slice assets.  
Ship exports: **`assets/ships/`**.

**Do not** export to `assets/routes/tierduct/` or other tierduct vendor paths. Tierduct is an external reference prototype per [`tierduct-prototype.md`](../architecture/tierduct-prototype.md).

### Required manifest IDs

| ID | `type` | `format` | Export `path` | Purpose |
|----|--------|----------|---------------|---------|
| `driftway.sprint0_slice_01.path` | `driftway.path` | `gltf` | `driftways/sprint0_slice_01/combined_path.gltf` | Path mesh for render + spline vertices |
| `driftway.sprint0_slice_01.graph` | `driftway.graph` | `json` | `driftways/sprint0_slice_01/level_path_data.json` | Route graph edge list for `RouteGraph` |
| `ship.merchant.default` | `ship.mesh` | `gltf` | `ships/merchant_default.gltf` | Default merchant player ship mesh |

Filename variants (e.g. `combined_non_linear_path_looped.gltf`) are allowed **only** if `manifest.json` `path` is updated accordingly. Consumers resolve files **only** through manifest IDs.

### Example Sprint 0 manifest

```json
{
  "version": 1,
  "assets": [
    {
      "id": "driftway.sprint0_slice_01.path",
      "type": "driftway.path",
      "path": "driftways/sprint0_slice_01/combined_path.gltf",
      "format": "gltf",
      "tags": ["sprint0", "driftway"]
    },
    {
      "id": "driftway.sprint0_slice_01.graph",
      "type": "driftway.graph",
      "path": "driftways/sprint0_slice_01/level_path_data.json",
      "format": "json",
      "tags": ["sprint0", "driftway"]
    },
    {
      "id": "ship.merchant.default",
      "type": "ship.mesh",
      "path": "ships/merchant_default.gltf",
      "format": "gltf",
      "tags": ["merchant", "player"]
    }
  ]
}
```

### Cross-module references

| Consumer | Manifest ID usage |
|----------|-------------------|
| `TravelSnapshot.activePathAssetId` | `driftway.sprint0_slice_01.path` when on Sprint 0 slice ([`travel.md`](travel.md)) |
| `IRoadworkService.startRoute('driftway.sprint0_slice_01')` | Loads `.path` + `.graph` for that route scope |
| `TravelView` / `RenderHost` | `loadById(activePathAssetId)` for path mesh; ship mesh via `ship.merchant.default` (Sprint 0) |
| `RouteGraph` | `loadById('driftway.sprint0_slice_01.graph')` — never hardcode `level_path_data.json` paths |

Route graph data is **not** embedded in save payloads; it is loaded from assets at runtime via manifest ID.

---

## Houdini source directories

| Directory | Contents |
|-----------|----------|
| `houdini/driftway/` | Source graphs for Driftway path meshes and `level_path_data.json` export |
| `houdini/ships/` | Source graphs for ship hull exports |

Exports must be **deterministic and rebuildable** from source (see `houdini/README.md`). Document seeds and cook steps when exporting.

### Driftway path GLTF (`driftway.path`)

Requirements for Houdini export and Roadwork/Render consumption:

1. **Guidepost vertices** — Path mesh includes ordered guidepost/control vertices usable by `PathSpline` (tierduct: mesh vertices → `CatmullRomCurve3`).
2. **Non-linear network** — Sprint 0 slice may be a single primary route; graph edges define branching for `RouteGraph`.
3. **Combined mesh** — One GLTF per slice (e.g. `combined_path.gltf`) is sufficient for Sprint 0; separate LODs deferred.
4. **Coordinate space** — Export in world-consistent units; Roadwork and render share the same axis convention as tierduct (Y-up, forward along path tangent).

### Ship GLTF (`ship.mesh`)

1. Single root hull mesh suitable for `GLTFLoader` in `TravelView`.
2. Origin near ship centroid or logical attach point; consistent scale across ships.
3. No gameplay state in the file — purely visual.

---

## `level_path_data.json` (route graph)

Loaded via manifest ID `driftway.sprint0_slice_01.graph`. Consumed by `src/roadwork/RouteGraph.js`.

Adapted from tierduct reference format; Roadwork owns graph traversal logic.

### File shape

```json
{
  "edges": [
    [0, 37],
    [0, 33],
    [1, 5]
  ]
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `edges` | `[integer, integer][]` | yes | Directed edges between **node indices**. |

### Edge semantics

- Each edge is a two-element array: `[fromNodeIndex, toNodeIndex]`.
- Indices are **non-negative integers** referencing guidepost vertices on the path mesh (same ordering `PathSpline` uses for spline construction).
- Graph is **directed**: `[a, b]` allows travel from node `a` to node `b`; reverse edges must be listed explicitly if bidirectional.
- Multiple edges from the same `fromNodeIndex` represent **branches** (player/route selection in later sprints; Sprint 0 may use a single primary chain).
- `RouteGraph` validates: indices within vertex count, no negative values, `edges` non-empty for active routes.

### Node index ↔ path mesh

```
Path GLTF mesh vertices (ordered)  →  node indices 0 … N-1
level_path_data.json edges         →  RouteGraph adjacency
PathSpline                         →  CatmullRomCurve3 along active segment
TravelSnapshot.segmentIndex        →  current edge / segment in graph
TravelSnapshot.levelProgress       →  0–1 along spline for active segment
```

Houdini export must keep **index alignment** between graph nodes and path mesh guidepost vertex order. If vertex order changes, re-export both `.path` and `.graph` together.

### JSON Schema (normative)

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://goodgriefgames.local/space-rocks/schemas/level-path-data.json",
  "title": "LevelPathData",
  "type": "object",
  "required": ["edges"],
  "additionalProperties": false,
  "properties": {
    "edges": {
      "type": "array",
      "minItems": 1,
      "items": {
        "type": "array",
        "minItems": 2,
        "maxItems": 2,
        "items": { "type": "integer", "minimum": 0 }
      }
    }
  }
}
```

---

## IAssetRegistry

Implementation: `src/render/AssetRegistry.js` (Task 7). Registered in ServiceLocator as `'assetRegistry'` (optional) or constructed by `RenderHost`.

```javascript
/**
 * @typedef {Object} AssetEntry
 * @property {string} id
 * @property {string} type
 * @property {string} path — relative to assets/ root in manifest
 * @property {string} format
 * @property {string[]} [tags]
 *
 * @typedef {Object} IAssetRegistry
 * @property {function(string): string} loadById — manifest id → resolved URL/path for fetch / GLTFLoader
 * @property {function(string): AssetEntry|null} getEntry — optional; raw manifest entry
 * @property {function(): Promise<void>} loadManifest — load and parse assets/manifest.json
 */
```

### Resolution rules

1. **`loadById(id)`** looks up `id` in `assets/manifest.json` and returns a **resolved URL or absolute fetch path** suitable for `fetch()` / `GLTFLoader.load()`.
2. Manifest `path` values are relative to the `assets/` directory (e.g. `driftways/sprint0_slice_01/combined_path.gltf`).
3. Resolved path prefix is host-configured (e.g. `/assets/` when the HTTP server maps `assets/` statically). The registry applies the prefix; callers pass only manifest IDs.
4. Unknown `id` throws or returns a rejected promise — **no silent fallback paths**.
5. **`RenderHost`**, **`TravelView`**, and **`ShipView`** must not hardcode filesystem paths or manifest-relative paths. Use IDs from snapshots or documented defaults (`ship.merchant.default` for Sprint 0).
6. **Roadwork** may load JSON graph data via the same manifest (Task 6); if loaded outside `AssetRegistry`, still resolve path **only** through manifest ID `driftway.sprint0_slice_01.graph`, not a hardcoded string.

### Sprint 0 loading flow

```
bootstrap / RenderHost
  → AssetRegistry.loadManifest()
  → TravelView: loadById(travelSnapshot.activePathAssetId)   // path GLTF
  → TravelView: loadById('ship.merchant.default')            // ship GLTF
RoadworkService / RouteGraph
  → load graph via driftway.sprint0_slice_01.graph manifest ID
```

---

## Sprint 0 constraints

- Exactly **three** manifest entries required for Definition of Done (see [`sprint-0-brief.md`](../sprint-0-brief.md)).
- No encounters, stations, hazards, or LOD assets in manifest yet.
- Tierduct prototype paths stay external; Space Rocks exports use `assets/driftways/` and `assets/ships/` only.

---

## Out of scope (this document)

| Item | Owner / task |
|------|----------------|
| Actual Houdini exports | Houdini Agent, Task 4 |
| `AssetRegistry` implementation | Core Concepts, Task 7 |
| `RouteGraph` / `PathSpline` implementation | Roadwork Agent, Task 6 |
