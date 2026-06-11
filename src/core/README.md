# src/core

**Owner:** Core Concepts Agent

Service locator, event bus, game phase state, save/load, minigame host orchestration, bootstrap.

## Key modules

| File | Purpose |
|------|---------|
| `ServiceLocator.js` | Service registration |
| `EventBus.js` | In-process pub/sub |
| `GameStateService.js` | Phase lifecycle |
| `bootstrap.js` | Host entry, tick loop shell, `startHost()` |
| `MinigameHost.js` | Minigame orchestration stub |
| `save/` | Save envelope, `newGame()`, migrations |
| `stubs/` | Sprint 0 placeholders until domain agents land |

Contracts: [`docs/contracts/services.md`](../../docs/contracts/services.md), [`docs/contracts/travel.md`](../../docs/contracts/travel.md)

Dev shells: [`public/index.html`](../../public/index.html), [`public/phone.html`](../../public/phone.html)
