---
name: minigame-maintenance
description: Maintenance minigame — cooperative repair challenges (power reroute, hull breach, reactor, sensors). Use for src/minigames/maintenance/. Returns MinigameResult only.
---

# Minigame — Maintenance

## Purpose
Short cooperative repair challenges during travel or after damage.

## Authority
[`minigame.md`](../../docs/contracts/minigame.md)

## Examples
- Reroute power
- Patch hull breach
- Reactor stabilization
- Sensor recalibration

## Roles
- **PC:** Oversee, approve critical actions
- **Phones:** Cooperative repair tasks (touch-first)

## Path
`src/minigames/maintenance/`

## Shared Rules
- Input from PC and phones.
- Clear success/failure states.
- Return structured `MinigameResult`.
- No direct save manipulation.

## Deliverables
- State machine
- Input model
- Effects model (`resourceDelta`, `moduleState`)
- Failure model
