# Tierduct Prototype → Roadwork

**Source:** [github.com/ccrossley/tierduct](https://github.com/ccrossley/tierduct)

Tierduct is the **travel-mechanics prototype** for Space Rocks **Driftways** (shifting routes between Shards). It is not the final game — it is the reference implementation for spline-based route travel, Houdini path exports, and lane movement along a course.

Roadwork Agent owns adapting tierduct into `src/roadwork/` while preserving feel and pipeline behavior.

---

## What Tierduct Is Today

| Aspect | Implementation |
|--------|----------------|
| Stack | Vanilla JS, Three.js (import map + GLTFLoader) |
| Route geometry | Houdini-exported GLTF (`combined_non_linear_path_looped.gltf`) |
| Path math | Vertices from path mesh → `CatmullRomCurve3` (closed loop) |
| Movement | `levelProgress` 0→1 along spline; `lookAt` next point on curve |
| Lane offset | `orbitRadius` + `movementGroup.rotation.z` (lateral position on track) |
| Player input | Arrow keys: turn, accelerate, brake |
| AI | Simple random turn timer on non-player racers |
| Route graph | `level_path_data.json` — edge list (node indices) for non-linear network |
| Ships | Per-racer GLTF from `houdini/export/ships/` |
| Planned (todo.md) | Laps, synchronized start, input manager, shooting, power-ups |

Single-file prototype: `js/main.js` (~280 lines). Rendering, input, and simulation are coupled.

---

## Preserve (adapt, do not rewrite blindly)

When porting to Space Rocks, **keep behavior and data flow** unless a contract forces a change:

1. **Spline from Houdini path mesh** — guidepost vertices → `CatmullRomCurve3`.
2. **`levelProgress` as primary travel coordinate** — normalized position along active route segment.
3. **Lateral lane model** — orbital offset + turn angle (`orbitRadius`, `movementGroup` rotation).
4. **Houdini export contract** — combined track GLTF + optional `level_path_data.json` graph.
5. **Player speed/turn feel** — acceleration decay, turn lerp, clamped speed (tune, don’t discard).
6. **Graph-backed routes** — edge list supports branching/non-linear paths beyond a single loop.

---

## Adapt (required for Space Rocks)

| Tierduct | Space Rocks |
|----------|-------------|
| Monolithic `main.js` | `src/roadwork/` + `src/render/` + `src/core/` services |
| 35 AI racers | Player crew travel; bots/NPCs only if encounters require |
| Local keyboard only | PC intents + phone roles via host (API Agent) |
| Inline Three.js scene | `RenderHost` reads roadwork snapshot |
| No resources | Fuel/time costs via `ShipSystems.consume()` |
| No events | Encounters per [`encounter.md`](../contracts/encounter.md) on segments |
| Racing/laps | Travel segments; laps → route legs or sector completion (TBD in vision) |

---

## Defer / Rehome (not Roadwork core)

Tierduct `todo.md` items may become other agents’ work:

| Tierduct idea | Likely owner |
|---------------|--------------|
| Shooting, charge shot, missiles | Ship combat minigame or encounter types |
| Power-up collection | Encounter outcomes / cargo |
| Synchronized start | Session flow (Core Concepts / API) |
| Key manager / input timings | `src/core/` input + minigame hosts |

Do not block roadwork port on these.

---

## Suggested Port Order

1. Extract **path loading + spline** into roadwork module (no rendering).
2. Extract **travel tick** (progress, lateral position, speed) as pure logic with serializable state.
3. Wire **one player** ship to `RenderHost` (replace 35-racer loop).
4. Load **graph edges** for route selection (branching).
5. Hook **segment completion** → encounter contract.
6. Hook **travel tick** → `ShipSystems.consume()` for fuel.

Integration Agent reviews each step for boundary violations.

---

## Repo Relationship

Tierduct stays an **external reference** until Integration approves vendoring:

- **Option A (default):** Document + port code into `src/roadwork/`; link upstream in commits.
- **Option B:** Git submodule at `vendor/tierduct/` for diff during port.
- **Option C:** Copy Houdini exports only into `assets/` once pipeline is unified under Houdini Agent.

Do not submodule without an explicit decision — avoids duplicate `houdini/` trees.

---

## Key Files to Read When Porting

```
tierduct/
  js/main.js                              # all travel logic today
  houdini/export/combined_non_linear_path_looped.gltf
  houdini/export/level_path_data.json
  todo.md                                 # future features, not port blockers
```
