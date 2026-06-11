# Encounter Contract

Roadwork Agent owns encounter *generation and flow*. Core Concepts owns this contract shape.

## EncounterDefinition

```typescript
interface EncounterDefinition {
  id: string;
  type: string;           // e.g. 'distress', 'hazard', 'trade', 'combat'
  title: string;
  summary: string;
  requirements: EncounterRequirement[];
  choices: EncounterChoice[];
  outcomes: Record<string, EncounterOutcome>;  // keyed by choiceId or 'auto'
  seed: number;
  metadata?: Record<string, unknown>;
}

interface EncounterRequirement {
  type: 'resource' | 'module' | 'crew' | 'flag';
  key: string;
  operator: 'gte' | 'lte' | 'eq' | 'has';
  value: number | string | boolean;
  failureMessage?: string;
}

interface EncounterChoice {
  id: string;
  label: string;
  description?: string;
  disabledReason?: string;
}

interface EncounterOutcome {
  consequences: EncounterConsequence[];
}

interface EncounterConsequence {
  type: 'resourceDelta' | 'launchMinigame' | 'flag' | 'loot' | 'narrative';
  payload: unknown;       // typed per type; see below
}
```

## Consequence Payloads

### `resourceDelta`

```json
{ "deltas": [{ "resource": "fuel", "amount": -10, "reason": "detour" }] }
```

Applied by host through `ShipSystems.applyDeltas`.

### `launchMinigame`

```json
{
  "minigameId": "maintenance",
  "config": { "faultType": "hullBreach", "difficulty": 1 },
  "participants": { "pc": "captain", "phones": ["engineer", "engineer"] }
}
```

### `flag`

```json
{ "key": "metDerelictStation", "value": true }
```

Stored in progression section of save.

## Event Exposure (Roadwork rule)

Every encounter presented to the player must expose:

- **Requirements** — what the ship/crew needs
- **Choices** — what the player can do
- **Outcomes** — what each choice causes
- **Consequences** — structured effects (not prose-only)
