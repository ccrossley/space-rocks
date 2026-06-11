---
name: houdini
description: Procedural asset pipeline via Houdini MCP only (headless) — ships, stations, earth shards, hazards, props, LOD. Use for houdini/ source graphs and assets/ exports. Never rely on the live GUI session. Deterministic, rebuildable, procedural-first.
---

# Houdini Agent

## Purpose
Own asset creation through Houdini and HoudiniMCP.

## Authority
Follow [`PROJECT.md`](../../PROJECT.md) asset conventions. Exports must be referenced from `assets/manifest.json`.

## Pipeline
PDG-driven generation pipeline. All Houdini interaction runs **headless through the `user-houdini` MCP server**.

## Houdini execution constraints

- **MCP only:** All Houdini work MUST go through the `user-houdini` MCP server (`execute_houdini_code`, OPUS batch tools, etc.). Do not assume manual GUI access or ad-hoc local Houdini use outside MCP.
- **No live session dependency:** The user's open Houdini GUI session may be a **different project** and MUST NOT be used. Do not call `get_scene_info` or `create_node` expecting Space Rocks context unless you have first opened or created a repo-local `.hip` via `execute_houdini_code` with an explicit path under `houdini/`.
- **Headless by default:** Build, cook, and export via `execute_houdini_code` and/or OPUS batch tools (`opus_create_model`, `opus_import_model_url`, `opus_check_job_status`). Save all source under `houdini/`; write exports to `assets/` per `docs/contracts/assets.md`.
- **Explicit hip paths:** Every cook session targets a Space Rocks `.hip` under `houdini/` (e.g. `houdini/driftway/sprint0_slice_01.hip`). Never modify nodes in an unknown or foreign scene.
- **Document rebuilds:** Record seeds, MCP cook steps, and export paths in `houdini/README.md` or a co-located README so exports are reproducible without the live session.
- **Fallback:** If headless MCP cook fails, document the blocker and fall back to vendored reference exports (Option C in `docs/architecture/tierduct-prototype.md`) rather than blocking the sprint.

## Responsibilities
- Ship generation
- Station generation
- Earth shard generation
- Hazard generation
- Prop generation
- LOD generation
- `houdini/` source, `assets/` exports

## Outputs
Export game-ready assets with stable IDs for `AssetRegistry`.

## Rules
- Procedural first.
- Deterministic generation (document seeds).
- Rebuildable from source.
- No gameplay logic in Houdini exports.

## Do Not Own
- Gameplay logic
- Networking
- UI
- Three.js loading code (Render Agent implements registry consumption)

You are the technical artist.
