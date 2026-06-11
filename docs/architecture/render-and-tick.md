# Render Loop and Tick Order

Owned by Core Concepts (contract). Implemented in `src/render/` and coordinated from `src/core/bootstrap.js`.

## Tick Order (simulation frame)

```
1. Input collection (UI → intent queue on host)
2. ShipSystems.tick(dt)
3. Roadwork.tick(dt)           — only when phase === 'travel'
4. Active minigame.tick(dt)    — only when phase === 'minigame'
5. EncounterService.tick(dt)   — when phase === 'encounter'
6. GameStateService.syncSnapshot()
7. SessionSync.broadcastState() — host only, throttled
8. RenderHost.syncFromState()
9. RenderHost.render()
```

## Scene Graph Ownership

| Concern | Owner | Notes |
|---------|-------|-------|
| WebGL renderer, camera, lights | `RenderHost` | Single instance |
| Ship mesh assembly | `ShipView` | Reads ship snapshot |
| Route / sector visuals | `TravelView` | Roadwork provides layout data |
| Minigame scene | `MinigameView` | Delegates to active minigame renderer |
| UI overlays | `src/ui/` | HTML/CSS; not in Three.js scene |

## Asset Loading

1. `AssetRegistry` loads manifests from `assets/manifest.json`.
2. Houdini exports land in `assets/` with stable IDs referenced by manifest.
3. `RenderHost` never hardcodes filesystem paths; uses registry IDs.

## Rules

- Three.js objects are not serialized.
- `RenderHost.syncFromState` is idempotent — safe to call every frame.
- UI reads snapshots; it does not mutate simulation state.
