# Driftway — Sprint 0 Slice 01

Procedural non-linear Driftway path for Sprint 0 travel slice.

## Source

| File | Purpose |
|------|---------|
| `sprint0_slice_01.hip` | Houdini scene (track visual + guidepost path) |
| `build_sprint0_slice_01.py` | Headless rebuild script (invoke via MCP) |

## Seed

`SEED = 42` — deterministic guidepost layout (24 nodes).

## Graph

`level_path_data.json` edge list:

- Spine: `0→1→…→23→0` (closed loop)
- Branches: `[3,8]`, `[7,14]`, `[11,18]`, `[5,16]`, `[0,12]`, `[9,20]`

Node indices align with `guidepost_path` mesh vertices (0–23) in export order.

## GLTF structure

`combined_path.gltf` contains two objects (tierduct-compatible):

1. `track_visual` — polywire track mesh for rendering
2. `guidepost_path` — 24-vertex path mesh (last child; spline source)

Roadwork `PathSpline` should read positions from `guidepost_path` (pop last child per tierduct convention). `RouteGraph` loads edges via manifest ID `driftway.sprint0_slice_01.graph`.

## Rebuild (headless MCP)

```text
1. user-houdini → execute_houdini_code
2. Run houdini/driftway/build_sprint0_slice_01.py contents
3. Outputs:
   - assets/driftways/sprint0_slice_01/combined_path.gltf
   - assets/driftways/sprint0_slice_01/combined_path_data.bin
   - assets/driftways/sprint0_slice_01/level_path_data.json
4. Save hip: houdini/driftway/sprint0_slice_01.hip
```

Houdini version used: **21.0.671**. GLTF ROP: `/out/export_path` (`gltf` driver).

## Fallback (Option C)

If MCP headless cook fails, vendor tierduct reference exports from [github.com/ccrossley/tierduct](https://github.com/ccrossley/tierduct):

- `houdini/export/combined_non_linear_path_looped.gltf` → rename to `combined_path.gltf`
- `houdini/export/level_path_data.json` → copy as-is

Document provenance in this README. Sprint 0 used **procedural MCP export** (not vendored).
