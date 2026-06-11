# Contracts

Authoritative interfaces and schemas. **Core Concepts Agent** owns this folder.

| File | Purpose |
|------|---------|
| [services.md](services.md) | Service interfaces |
| [travel.md](travel.md) | Driftway travel contract (IRoadworkService, TravelSnapshot, intents) |
| [assets.md](assets.md) | Asset manifest, stable IDs, Driftway export requirements |
| [events.md](events.md) | Event bus catalog |
| [encounter.md](encounter.md) | Encounter shape |
| [minigame.md](minigame.md) | Launch + result contracts |
| [ws-host-client.json](ws-host-client.json) | WebSocket protocol v1 |
| [save-game.json](save-game.json) | Save file schema |

Update contracts before cross-module implementation. Integration Agent reviews changes.
