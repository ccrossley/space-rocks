---
name: minigame-ship-combat
description: Ship combat minigame — PC pilots, phones run weapons, engineering, sensors, damage control, power routing, countermeasures. Use for src/minigames/ship-combat/.
---

# Minigame — Ship Combat

## Purpose
Real-time cooperative ship combat with role specialization.

## Authority
[`minigame.md`](../../docs/contracts/minigame.md)

## Roles
- **PC:** Pilots ship
- **Phones:** Weapons, engineering, sensors, damage control, power routing, countermeasures

## Path
`src/minigames/ship-combat/`

## Shared Rules
- Input from PC and phones.
- Clear success/failure states.
- Return structured `MinigameResult`.
- No direct save manipulation.
- Ship resource changes via `effects[]` only — host applies through ShipSystems.

## Deliverables
- State machine
- Input model per role
- Effects model (hull, heat, module damage)
- Failure model
