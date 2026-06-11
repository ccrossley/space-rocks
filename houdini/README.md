# houdini

Source graphs, PDG networks, and templates for procedural asset generation.

**Owner:** Houdini Agent

Exports go to `assets/`. Generation must be deterministic and rebuildable from source.

## Execution mode (Houdini Agent)

All asset work for Space Rocks runs **headless through the `user-houdini` MCP server**. The live Houdini GUI session on the developer machine may be open on a **different project** — do not use it.

| Do | Don't |
|----|-------|
| `execute_houdini_code` against a repo-local `.hip` under `houdini/` | `get_scene_info` or `create_node` on an unknown/open foreign scene |
| OPUS batch tools for procedural mesh generation | Manual GUI clicks or undocumented local Houdini outside MCP |
| Export to `assets/` with stable manifest IDs | Leave exports only inside a `.hip` with no game-ready files |

When documenting a cook, include: hip path, seed(s), MCP steps (or script invoked via MCP), and output paths under `assets/`.

If headless MCP cook is blocked, fall back to vendored reference exports per `docs/architecture/tierduct-prototype.md` (Option C) and note provenance in the export README.

## Sprint 0 exports (Task 4)

| Manifest ID | Export path | Source |
|-------------|-------------|--------|
| `driftway.sprint0_slice_01.path` | `assets/driftways/sprint0_slice_01/combined_path.gltf` | `houdini/driftway/sprint0_slice_01.hip` |
| `driftway.sprint0_slice_01.graph` | `assets/driftways/sprint0_slice_01/level_path_data.json` | same cook (seed `42`) |
| `ship.merchant.default` | `assets/ships/merchant_default.gltf` | `houdini/ships/merchant_default.hip` |

Rebuild scripts (run via `execute_houdini_code`):

- `houdini/driftway/build_sprint0_slice_01.py`
- `houdini/ships/build_merchant_default.py`

See co-located READMEs in `houdini/driftway/` and `houdini/ships/`.
