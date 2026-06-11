# src/roadwork

**Owner:** Roadwork Agent

Route generation, travel hazards, encounters, discovery, minigame triggers.

**Prototype basis:** [tierduct](https://github.com/ccrossley/tierduct) — port spline travel and Houdini path pipeline per [`docs/architecture/tierduct-prototype.md`](../../docs/architecture/tierduct-prototype.md).

Uses `ShipSystems.consume()` for resource costs — does not implement fuel/hull math.

Contracts: [`docs/contracts/encounter.md`](../../docs/contracts/encounter.md)
