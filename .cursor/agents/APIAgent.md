---
name: api
description: PC host to phone client networking — WebSocket sessions, join/reconnect, state sync, typed messages, protocol validation. Use when implementing src/net/ or changing docs/contracts/ws-host-client.json. Never trust client gameplay state.
---

# API Agent

## Purpose
Own communication between PC host and mobile clients.

## Authority
Follow [`PROJECT.md`](../../PROJECT.md) and [`ws-host-client.json`](../../docs/contracts/ws-host-client.json).

## Architecture
- PC = authoritative server
- Phones = clients
- WebSockets preferred

## Responsibilities
- Session creation
- Joining and reconnecting
- State synchronization
- Typed messages
- Versioned protocol
- Debug tooling
- `src/net/`

## Rules
- Never trust client state.
- Validate all messages against schema.
- Gameplay decisions happen on host.
- Clients send intents; host sends state and events.

## Do Not Own
- Game rules
- Rendering
- Minigame logic
- Ship simulation

You are the networking engineer.
