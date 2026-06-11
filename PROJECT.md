# Space Rocks — Project Constitution

This document is the single source of truth for cross-cutting decisions. All agents and contributors must follow it. Technical schemas live in [`docs/contracts/`](docs/contracts/). Agent role briefs live in [`.cursor/agents/`](.cursor/agents/).

> **Note:** If this document conflicts with an agent brief, `PROJECT.md` wins. Integration Agent resolves ambiguity.

---

## Game Vision

**Setting:** [*Shattered Earth*](docs/world/shattered-earth.md) — frontier life among the ruins of a dead planet. Players cross **Driftways** between **Shards** of Earth (Oregon Trail through the corpse of Earth, not galactic exploration). Tone: Fallout, Firefly, The Expanse, age-of-sail.

**Full vision:** [`docs/vision.md`](docs/vision.md) · **World bible:** [`docs/world/shattered-earth.md`](docs/world/shattered-earth.md)

**Space Rocks** (working title) is a cooperative crew-survival game. The **PC player is the ship's AI** (*Murderbot*-style): hosts, pilots, and makes strategic decisions. **Phone players are human crew** at stations — fast, role-specific actions during travel and minigames.

**Travel prototype:** Driftway movement is based on [tierduct](https://github.com/ccrossley/tierduct) — see [`docs/architecture/tierduct-prototype.md`](docs/architecture/tierduct-prototype.md).

### Core Loop

1. **Travel** — Fly shifting Driftways between shard settlements; consume ship resources; surface hazards and discoveries.
2. **Encounter** — Faction, environmental, and breakdown events with requirements, choices, and consequences (Roadwork).
3. **Resolve** — Maintenance, boarding, or ship combat minigames; or direct outcomes.
4. **Persist** — Ship, crew, cargo, charts, and progression survive between sessions.

### Design Pillars

- **Frontier among ruins** — Scavenged optimism; the dead Earth is always visible.
- **Cooperative asymmetry** — Ship AI (PC) and crew (phones) have different roles; host is authoritative.
- **Ship as home** — Power, hull, heat, fuel, cargo, crew, and modules are central to every system.
- **Shifting routes** — Driftways change; no route is safe forever (tierduct + Roadwork).
- **Procedural world** — Houdini PDG generates ships, stations, hazards, props; rebuildable from source.
- **Contracts over coupling** — Features integrate through defined interfaces, not shared globals.

### Planned Minigames

| Minigame | PC role | Phone roles |
|----------|---------|-------------|
| Maintenance (`maintenance`) | Ship AI oversees | Crew: cooperative repairs |
| Boarding (`boarding`) | Combat droid (FPS) | Crew: drones — recon, hacking, repairs, ammo |
| Ship Combat (`ship-combat`) | Ship AI pilots | Crew: weapons, engineering, sensors, damage control, power, countermeasures |

### Ecosystem Context

Space Rocks is developed alongside other Good Grief Games projects (e.g. GriefFrontIO, Greckon, Houdini tooling). Reuse patterns where sensible; do not import gameplay code across repos without an explicit integration decision.

---

## Technology Stack

| Layer | Choice | Notes |
|-------|--------|-------|
| Language | Vanilla JavaScript (ES modules) | No framework unless Integration approves |
| Rendering | Three.js | Scene graph owned by `src/render/` |
| Host | Node.js HTTP + WebSocket server on PC | Authoritative simulation |
| Clients | Mobile browsers | Touch-first UI |
| Assets | Houdini PDG → game-ready exports | Deterministic, rebuildable |
| Schemas | JSON Schema in `docs/contracts/` | Versioned message and save formats |
| Package manager | **Deferred** | Choose once core stack is bootstrapped; sibling repos use pnpm but no rush to decide |

---

## Repository Layout

```
space-rocks/
  PROJECT.md                 ← this file
  docs/
    contracts/               ← JSON schemas & interface specs (Core Concepts owns)
    architecture/            ← scene graph, tick order, authority model
  src/
    core/                    ← service locator, event bus, game flow
    ship/                    ← ship simulation (Ship Systems Agent)
    net/                     ← WebSocket host/client, sync (API Agent)
    roadwork/                ← travel, routes, encounters
    minigames/
      maintenance/
      boarding/
      ship-combat/
    ui/
      pc/
      phone/
      shared/
    render/                  ← Three.js scene, loaders, render loop
  assets/                    ← exported game assets (from Houdini)
  houdini/                   ← source graphs, PDG, templates
  schemas/                   ← optional JSON Schema copies for codegen
  .cursor/
    agents/
    rules/
```

Agents must only edit paths they own (see [Agent Ownership](#agent-ownership-boundaries)).

---

## Coding Standards

### Modules

- ES modules (`import` / `export`).
- One primary concern per file; file name matches default export in `camelCase` or `PascalCase` for classes.
- No circular dependencies between `src/core`, `src/ship`, `src/net`, `src/roadwork`, `src/minigames`, `src/ui`, `src/render`.

### Services

- Register services through the **Service Locator** (`src/core/`).
- Services are plain objects or classes with an explicit interface documented in `docs/contracts/services.md`.
- Prefer composition over inheritance.
- No singletons outside the locator.

### State

- All persistent game state must be **JSON-serializable** (no functions, DOM refs, or Three.js objects in save payloads).
- Simulation state lives in services; UI holds view-model snapshots only.
- Minigames return structured results; they never write save data directly.

### Events

- Use the **Event Bus** for in-process pub/sub (`src/core/`).
- Event names: `domain.action` in `lowerCamelCase` (e.g. `ship.hullDamaged`, `encounter.started`).
- Payloads are plain objects; shapes defined in `docs/contracts/events.md`.

### Errors

- Fail fast on contract violations in development.
- Network layer rejects invalid messages with a typed error response; never apply partial state from bad input.

### Testing

- Unit tests colocated as `*.test.js` or under `test/` mirroring `src/`.
- Contract tests validate message and save schemas.

---

## Service Naming Conventions

| Pattern | Example | Owner |
|---------|---------|-------|
| `*Service` | `GameStateService` | `src/core/` |
| `*Systems` | `ShipSystems` | `src/ship/` |
| `*Manager` | `SessionManager` | `src/net/` |
| `*Controller` | `EncounterController` | domain agent folder |

Interface names use an `I` prefix in documentation only (e.g. `IShipSystems`); implementation files omit the prefix.

---

## Message Schema Conventions

### WebSocket (host ↔ clients)

- JSON messages with required `type` string (PascalCase, e.g. `StateSync`, `PlayerIntent`).
- Schemas in `docs/contracts/ws-host-client.json`.
- Protocol version in handshake (`protocolVersion: 1`).
- `additionalProperties: false` on all message objects.
- Clients send **intents**; host sends **state** and **events**.

### Event Bus (in-process)

- String channel + JSON-serializable payload.
- Documented in `docs/contracts/events.md`.
- No WebSocket types on the bus; API Agent translates at the boundary.

### Encounters & Minigames

- **Encounter contract** — requirements, choices, outcomes, consequences (`docs/contracts/encounter.md`).
- **Minigame launch** — `MinigameLaunch` with `minigameId`, `seed`, `config`, `participants`.
- **Minigame result** — `MinigameResult` with `success`, `summary`, `effects[]` (`docs/contracts/minigame.md`).

---

## Agent Ownership Boundaries

| Concern | Owner | Path | Readers |
|---------|-------|------|---------|
| Architecture, contracts, save envelope, game flow | Core Concepts | `src/core/`, `docs/contracts/` | All |
| Ship simulation (power, hull, fuel, cargo, crew, damage) | Ship Systems | `src/ship/` | Roadwork, minigames, UI, API |
| Networking, sessions, sync | API | `src/net/` | UI |
| Travel, routes, encounters | Roadwork | `src/roadwork/` | Core, Ship Systems |
| Individual minigames | Minigame agents | `src/minigames/<name>/` | Core, Ship Systems |
| PC and phone UI | UI Client | `src/ui/` | — |
| Three.js scene and loaders | Render (Core Concepts defines contract) | `src/render/` | UI Client |
| Procedural assets | Houdini | `houdini/`, `assets/` | Render |
| Boundary enforcement | Integration | reviews only | — |

### Split: Core Concepts vs Ship Systems

- **Core Concepts** defines *interfaces and schemas* for ship-related state in save files and services.
- **Ship Systems** implements *simulation* — tick updates, damage propagation, resource consumption math, module behavior.
- **Roadwork** decides *when* travel consumes resources and *what* encounters fire; it calls `ShipSystems` APIs.
- **Minigames** produce `MinigameResult.effects`; host applies effects through `ShipSystems`, not by mutating save data.

---

## Three.js Scene Architecture

- **Single render loop** in `src/render/RenderHost.js`.
- **Scene graph** owned by `src/render/`; UI Client binds DOM/touch to state, does not construct scenes.
- **Asset loading** via `AssetRegistry` (paths from `assets/` manifest).
- **Tick order** (each frame): `ShipSystems.tick` → `Roadwork.tick` → active minigame → `RenderHost.syncFromState` → draw.
- Three.js objects never appear in save payloads; `RenderHost` maps serializable state to meshes.

Details: [`docs/architecture/render-and-tick.md`](docs/architecture/render-and-tick.md).

---

## Save Game Format

- Single JSON document, versioned (`saveVersion`).
- Top-level sections: `meta`, `progression`, `ship`, `crew`, `cargo`, `world`, `session`.
- Schema: `docs/contracts/save-game.json`.
- Migration functions live in `src/core/save/`.

---

## When in Doubt

1. **PC host is authoritative** — phones send intents, never gameplay truth.
2. **One owner per concern** — if two agents could implement it, check the table above; ask Integration.
3. **Define the contract first** — interface in `docs/contracts/` before implementation.
4. **Prefer adaptation over rewrite** — especially Roadwork prototype behavior.
5. **Serializable state wins** — if it cannot be saved, it does not belong in game state.
6. **UI reflects state** — UI never owns simulation state.
7. **Minigames return results** — no direct save manipulation.
8. **Keep vertical slices thin** — ship + one route + one encounter + one minigame before expanding.

---

## Build Order (Recommended)

1. Core Concepts skeleton (`src/core/`, contracts, save envelope).
2. Ship Systems stub (`src/ship/` against contracts).
3. API minimal session (join + one state field sync).
4. Roadwork slice (one route, one encounter type).
5. One minigame (Maintenance recommended).
6. UI for that slice (PC nav + one phone role).
7. Houdini assets for visible content.
8. Integration review before next slice.

---

## External Design Sources

Primary design conversation: [ChatGPT — Shattered Worlds in Media](https://chatgpt.com/share/6a292669-ffe4-83e8-a994-1825dbdd6881) (imported into `docs/world/` and `docs/vision.md`).

When sources conflict:

1. **`PROJECT.md` + `docs/contracts/` win** for implementation unless you explicitly update them.
2. Paste conflicting excerpts into an **Integration Agent** review.
3. Promote accepted decisions from `docs/vision.md` into `PROJECT.md` / contracts.

---

## References

- Vision: [`docs/vision.md`](docs/vision.md)
- World bible: [`docs/world/shattered-earth.md`](docs/world/shattered-earth.md)
- Tierduct prototype: [`docs/architecture/tierduct-prototype.md`](docs/architecture/tierduct-prototype.md)
- Agent briefs: [`.cursor/agents/`](.cursor/agents/)
- Contracts: [`docs/contracts/`](docs/contracts/)
- Architecture: [`docs/architecture/`](docs/architecture/)
