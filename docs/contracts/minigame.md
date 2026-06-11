# Minigame Contract

## MinigameLaunch

Host → minigame when an encounter or system requests a minigame.

```typescript
interface MinigameLaunch {
  sessionId: string;
  minigameId: 'maintenance' | 'boarding' | 'ship-combat' | string;
  seed: number;
  config: Record<string, unknown>;
  participants: {
    pc: { playerId: string; role: string };
    phones: Array<{ playerId: string; role: string }>;
  };
  shipSnapshot: object;   // read-only copy from ShipSystems.getSnapshot()
}
```

## PlayerIntent (client → host during minigame)

```typescript
interface PlayerIntent {
  type: string;           // minigame-specific, e.g. 'routePower', 'fireWeapon'
  playerId: string;
  payload: Record<string, unknown>;
  tick?: number;
}
```

## MinigameResult

Minigame → host on completion. **Minigames must not write save data directly.**

```typescript
interface MinigameResult {
  sessionId: string;
  minigameId: string;
  success: boolean;
  summary: string;
  effects: MinigameEffect[];
  telemetry?: Record<string, unknown>;
}

interface MinigameEffect {
  type: 'resourceDelta' | 'moduleState' | 'flag' | 'loot' | 'crewStatus';
  payload: unknown;
}
```

### Effect application

Host calls `ShipSystems.applyMinigameEffects(result.effects)` then resolves the parent encounter.

## Shared Minigame Rules

- Input accepted from PC and phones; host validates all intents.
- Clear success and failure terminal states.
- No direct save/load access from minigame code.
- Minigame-local state is discarded after `MinigameResult` is emitted.

## Per-Minigame IDs

| ID | Folder | PC | Phones |
|----|--------|-----|--------|
| `maintenance` | `src/minigames/maintenance/` | Oversee | Cooperative repairs |
| `boarding` | `src/minigames/boarding/` | FPS droid | Drones, recon, hack, repair, ammo |
| `ship-combat` | `src/minigames/ship-combat/` | Pilot | Weapons, engineering, sensors, damage control |
