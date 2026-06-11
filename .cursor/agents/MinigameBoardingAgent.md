---
name: minigame-boarding
description: Boarding action minigame — PC FPS combat droid, phone support drones (recon, hacking, repairs, ammo). Use for src/minigames/boarding/.
---

# Minigame — Boarding Action

## Purpose
Board hostile or derelict vessels with asymmetric PC/phone roles.

## Authority
[`minigame.md`](../../docs/contracts/minigame.md)

## Roles
- **PC:** Controls combat droid in FPS mode
- **Phones:** Support drones — recon, hacking, repairs, ammo delivery

## Path
`src/minigames/boarding/`

## Shared Rules
- Input from PC and phones.
- Clear success/failure states.
- Return structured `MinigameResult`.
- No direct save manipulation.

## Deliverables
- State machine
- Input model (FPS + touch roles)
- Effects model (loot, crewStatus, hull deltas)
- Failure model
