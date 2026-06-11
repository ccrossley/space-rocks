# Game Vision

**Status:** Direction locked from design conversation; details still refining.

- **World bible:** [`docs/world/shattered-earth.md`](world/shattered-earth.md)
- **Technical constitution:** [`PROJECT.md`](../PROJECT.md)
- **Design source:** [ChatGPT — Shattered Worlds in Media](https://chatgpt.com/share/6a292669-ffe4-83e8-a994-1825dbdd6881)

---

## One-Line Pitch

Cooperative frontier survival aboard a merchant vessel crossing **Driftways** between the **Shards** of dead Earth — Oregon Trail through the corpse of a planet, not galactic exploration.

---

## Player Model (Decided)

| Role | Device | Identity |
|------|--------|----------|
| **Ship AI** | PC (host) | Player embodies the vessel's AI — *Murderbot*-style: pilots, decides, interfaces with the ship. PC is authoritative server. |
| **Crew** | Phones (clients) | Human crew at stations — engineering, weapons, sensors, repairs, drones, etc. Fast touch-first actions during travel and minigames. |

Cooperative **asymmetry**: different roles, same crew. Host is authoritative for all gameplay outcomes.

---

## Core Loop

1. **Travel** — Plot and fly Driftways between shard settlements (Roadwork / tierduct mechanics).
2. **Encounter** — Hazards, factions, salvage, breakdowns — requirements, choices, consequences.
3. **Resolve** — Maintenance repairs, boarding action, or ship combat minigames; or direct outcomes.
4. **Persist** — Ship, crew, cargo, charts, and discoveries carry forward.

---

## Minigames (Decided)

| ID | Trigger | PC (Ship AI) | Phones (Crew) |
|----|---------|--------------|----------------|
| `maintenance` | Ship events — something broke | Oversee / assist | Cooperative repairs (power, hull, reactor, sensors) |
| `boarding` | City graves, salvage, hostile vessels | Combat droid (FPS) | Support drones — recon, hacking, repairs, ammo |
| `ship-combat` | Combat encounters | Pilots the ship | Switch between weapons, engineering, sensors, damage control, power, countermeasures |

---

## Tone & Setting (Decided)

See full bible in [`shattered-earth.md`](world/shattered-earth.md).

- Frontier among ruins, not space opera
- Fallout + Firefly + Expanse + age-of-sail
- Ships are homes; crews are families; Driftways are lifelines
- Earth always visible — grief and scavenged optimism

---

## Technical Direction (Decided)

- **Vanilla JavaScript** + **Three.js**
- **Service-oriented** architecture (not ECS)
- **PC host** + **phone WebSocket clients**
- **Houdini PDG** pipeline for procedural assets
- **tierduct** prototype as basis for Driftway travel mechanics

---

## Still Open

- Progression fantasy (campaign arc vs run-based)
- How factions appear in gameplay vs lore
- Competitive elements in tierduct racing DNA vs purely cooperative travel
- Single-session vs long-running campaign save shape
- Package manager (deferred until bootstrap)

When these resolve, promote answers into `PROJECT.md` and contracts.
