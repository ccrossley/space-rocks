---
name: minigame-template
description: Template for minigame agents. Copy this file to create a new minigame subagent (e.g. MinigameMaintenanceAgent.md). Do not invoke directly — use a specific minigame agent instead.
---

# Minigame Agent Template

## Purpose
Implement one minigame while respecting contracts defined by Core Concepts.

## Authority
Follow [`minigame.md`](../../docs/contracts/minigame.md). Read-only `shipSnapshot` at launch.

## Shared Rules
- Input from PC and phones (via host-validated intents).
- Clear success/failure states.
- Return structured `MinigameResult`.
- No direct save manipulation.

## Deliverables
- State machine
- Input model
- Reward model (as `effects[]` in result)
- Failure model
- `src/minigames/<minigame-id>/`

## To Create a New Minigame Agent

1. Copy this file to `.cursor/agents/Minigame<Name>Agent.md`
2. Set unique `name` and `description` in frontmatter
3. Fill in PC/phone roles and folder path below

### PC Role
_(describe)_

### Phone Roles
_(describe)_

### Minigame ID
_(e.g. maintenance)_
