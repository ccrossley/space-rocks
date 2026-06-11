# Event Bus Catalog

In-process events use `domain.action` naming. All payloads must be JSON-serializable.

## Core

| Event | Payload | Emitter | Listeners |
|-------|---------|---------|-----------|
| `game.phaseChanged` | `{ from, to }` | GameStateService | UI, net |
| `save.requested` | `{ slotId }` | UI | GameStateService |
| `save.completed` | `{ slotId, saveVersion }` | GameStateService | UI |

## Ship

| Event | Payload | Emitter | Listeners |
|-------|---------|---------|-----------|
| `ship.snapshotUpdated` | `{ snapshot }` | ShipSystems | render, UI, net |
| `ship.hullDamaged` | `{ amount, source, compartmentId? }` | ShipSystems | UI, roadwork |
| `ship.resourceDepleted` | `{ resource }` | ShipSystems | roadwork, UI |
| `ship.moduleFailed` | `{ moduleId, moduleType }` | ShipSystems | encounter, UI |

## Travel / Encounters

| Event | Payload | Emitter | Listeners |
|-------|---------|---------|-----------|
| `travel.routeStarted` | `{ routeId, seed, waypoints? }` | Roadwork | UI, ship |
| `travel.progressUpdated` | `{ levelProgress, segmentIndex }` | Roadwork | UI, net |
| `travel.segmentCompleted` | `{ segmentIndex, hazards[] }` | Roadwork | encounter |
| `encounter.started` | `{ encounterId, definition }` | EncounterService | UI |
| `encounter.choiceMade` | `{ encounterId, choiceId }` | EncounterService | roadwork |
| `encounter.resolved` | `{ encounterId, outcome }` | EncounterService | ship, minigame host |
| `encounter.minigameRequested` | `{ minigameId, launchConfig }` | EncounterService | MinigameHost |

## Minigames

| Event | Payload | Emitter | Listeners |
|-------|---------|---------|-----------|
| `minigame.launched` | `{ minigameId, sessionId }` | MinigameHost | UI, net |
| `minigame.completed` | `{ sessionId, result }` | MinigameHost | ship, encounter |
| `minigame.aborted` | `{ sessionId, reason }` | MinigameHost | encounter |

## Network (internal; API translates to WS)

| Event | Payload | Emitter | Listeners |
|-------|---------|---------|-----------|
| `net.clientJoined` | `{ playerId, role }` | SessionSync | UI |
| `net.clientLeft` | `{ playerId }` | SessionSync | UI |
| `net.intentReceived` | `{ playerId, intent }` | SessionSync | minigame, game |
