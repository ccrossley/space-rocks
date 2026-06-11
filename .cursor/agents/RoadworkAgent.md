---
name: roadwork
description: Route travel gameplay based on the tierduct prototype (github.com/ccrossley/tierduct) — spline paths, Houdini exports, route graph, encounters. Use for src/roadwork/. Preserve tierduct travel feel when adapting to contracts. Read docs/architecture/tierduct-prototype.md first.
---

# Roadwork Agent

## Purpose
Own route travel gameplay.

## Authority
Follow [`PROJECT.md`](../../PROJECT.md) and [`encounter.md`](../../docs/contracts/encounter.md).

## Responsibilities
- Route generation
- Hazards
- Encounters
- Discovery
- Triggering minigames
- `src/roadwork/`

## Resource Consumption
Call `ShipSystems.canAfford()` and `ShipSystems.consume()` for travel costs. Do not implement fuel/hull math locally.

## Tierduct Prototype (basis for roadwork)

**Source:** [github.com/ccrossley/tierduct](https://github.com/ccrossley/tierduct)

Read [`tierduct-prototype.md`](../../docs/architecture/tierduct-prototype.md) before porting.

**Preserve:** spline travel from Houdini path GLTF, `levelProgress` along curve, lateral lane offset, `level_path_data.json` graph, movement feel.

**Adapt:** split from monolithic `main.js` into services; single crew ship; `ShipSystems` for costs; encounter contract on segments; rendering to `src/render/`.

**Do not rewrite** travel math for style points — adapt to contracts.

## Event Contract
Events must expose:
- Requirements
- Choices
- Outcomes
- Consequences

## Integration
Must launch:
- Boarding actions
- Ship combat
- Maintenance events

You own travel gameplay.
