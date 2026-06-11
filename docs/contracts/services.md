# Service Contracts

Interfaces below are authoritative. Implementations live in the paths listed. Core Concepts Agent owns this document.

## ServiceLocator

```javascript
/**
 * @typedef {Object} ServiceLocator
 * @property {function(string): unknown} get
 * @property {function(string, unknown): void} register
 * @property {function(string): boolean} has
 */
```

Registration happens once at bootstrap in `src/core/bootstrap.js`.

## IEventBus

```javascript
/**
 * @typedef {Object} IEventBus
 * @property {function(string, function(Object): void): function(): void} on
 * @property {function(string, Object=): void} emit
 * @property {function(string, function(Object): void): void} off
 */
```

Event names and payloads: [`events.md`](events.md).

## IGameStateService

Owns run lifecycle: `menu`, `travel`, `encounter`, `minigame`, `paused`.

```javascript
/**
 * @typedef {'menu'|'travel'|'encounter'|'minigame'|'paused'} GamePhase
 *
 * @typedef {Object} IGameStateService
 * @property {function(): GamePhase} getPhase
 * @property {function(GamePhase): void} setPhase
 * @property {function(): Object} getSnapshot — serializable view for UI/sync
 */
```

## IShipSystems

Implementation: `src/ship/ShipSystems.js`. Simulation owner for all ship resources.

```javascript
/**
 * @typedef {Object} ResourceDelta
 * @property {string} resource — e.g. 'fuel', 'hull', 'power'
 * @property {number} amount — negative = consumption/damage
 * @property {string} [reason]
 *
 * @typedef {Object} IShipSystems
 * @property {function(number): void} tick — delta time in seconds
 * @property {function(): Object} getSnapshot — serializable ship state
 * @property {function(ResourceDelta[]): void} applyDeltas
 * @property {function(string, Object): boolean} canAfford — check before travel/combat costs
 * @property {function(string, Object): void} consume — authoritative spend (Roadwork calls this)
 * @property {function(Object): void} applyMinigameEffects — from MinigameResult.effects
 */
```

## IEncounterService

Implementation: `src/roadwork/EncounterService.js`.

```javascript
/**
 * @typedef {Object} IEncounterService
 * @property {function(Object): void} startEncounter — EncounterDefinition
 * @property {function(string): void} resolveChoice — choiceId
 * @property {function(): Object|null} getActiveEncounter
 */
```

## IMinigameHost

Implementation: `src/core/MinigameHost.js` orchestrates; each minigame registers a factory.

```javascript
/**
 * @typedef {Object} IMinigameHost
 * @property {function(string, Object): Promise<import('./minigame.md').MinigameResult>} launch
 * @property {function(): void} abort
 * @property {function(): boolean} isActive
 */
```

## ISessionSync

Implementation: `src/net/SessionSync.js`.

```javascript
/**
 * @typedef {Object} ISessionSync
 * @property {function(): Promise<void>} startHost
 * @property {function(string): Promise<void>} joinAsClient
 * @property {function(Object): void} broadcastState — host only
 * @property {function(Object): void} sendIntent — client only
 */
```

## IRoadworkService

Implementation: `src/roadwork/RoadworkService.js`. Travel contract: [`travel.md`](travel.md).

```javascript
/**
 * @typedef {import('./travel.md').TravelSnapshot} TravelSnapshot
 *
 * @typedef {Object} IRoadworkService
 * @property {function(number): void} tick — delta time in seconds
 * @property {function(): TravelSnapshot} getSnapshot
 * @property {function(string, number=): void} startRoute — routeId, optional seed
 * @property {function(string, Object=): void} applyIntent — intentType + payload
 */
```

Registered in ServiceLocator as `'roadwork'`.
