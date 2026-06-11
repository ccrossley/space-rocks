import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import { createShipSystems, defaultShipState } from '../../src/ship/index.js';
import { newGame } from '../../src/core/save/newGame.js';
import {
  applyBoundedDelta,
  applyMinZeroDelta,
  clamp,
} from '../../src/ship/resourceMath.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const contractsDir = join(__dirname, '../../docs/contracts');

const ajv = new Ajv2020({ allErrors: true, strict: false });
addFormats(ajv);

const saveSchema = JSON.parse(
  readFileSync(join(contractsDir, 'save-game.json'), 'utf8'),
);

test('defaultShipState matches newGame ship section', () => {
  const save = newGame();
  assert.deepEqual(defaultShipState(), save.ship);
});

test('getSnapshot returns serializable ship state matching save-game schema', () => {
  const ship = createShipSystems(defaultShipState());
  const snapshot = ship.getSnapshot();

  const validate = ajv.compile(saveSchema.properties.ship);
  assert.equal(validate(snapshot), true, JSON.stringify(validate.errors, null, 2));

  const roundTrip = JSON.parse(JSON.stringify(snapshot));
  assert.deepEqual(roundTrip, snapshot);
});

test('getSnapshot returns independent copy', () => {
  const ship = createShipSystems(defaultShipState());
  const a = ship.getSnapshot();
  const b = ship.getSnapshot();

  assert.notEqual(a, b);
  a.fuel.current = 0;
  assert.equal(b.fuel.current, 100);
  assert.equal(ship.getSnapshot().fuel.current, 100);
});

test('applyDeltas clamps fuel, hull, and heat', () => {
  const ship = createShipSystems(defaultShipState());

  ship.applyDeltas([
    { resource: 'fuel', amount: -150 },
    { resource: 'hull', amount: 25 },
    { resource: 'heat', amount: 200 },
  ]);

  const snapshot = ship.getSnapshot();
  assert.equal(snapshot.fuel.current, 0);
  assert.equal(snapshot.hull.current, 100);
  assert.equal(snapshot.heat.current, 100);
});

test('applyDeltas adjusts power generation with min zero', () => {
  const ship = createShipSystems(defaultShipState());

  ship.applyDeltas([{ resource: 'power', amount: -20 }]);
  assert.equal(ship.getSnapshot().power.generation, 0);

  ship.applyDeltas([{ resource: 'power', amount: 5 }]);
  assert.equal(ship.getSnapshot().power.generation, 5);
});

test('canAfford checks fuel; other resources return true in Sprint 0', () => {
  const ship = createShipSystems(defaultShipState());

  assert.equal(ship.canAfford('fuel', 50), true);
  assert.equal(ship.canAfford('fuel', { amount: 100 }), true);
  assert.equal(ship.canAfford('fuel', 101), false);
  assert.equal(ship.canAfford('hull', 999), true);
});

test('consume is a no-op in Sprint 0', () => {
  const ship = createShipSystems(defaultShipState());

  ship.consume('fuel', 50);
  assert.equal(ship.getSnapshot().fuel.current, 100);
});

test('applyMinigameEffects is a no-op in Sprint 0', () => {
  const ship = createShipSystems(defaultShipState());
  const before = ship.getSnapshot();

  ship.applyMinigameEffects({ deltas: [{ resource: 'fuel', amount: -10 }] });
  assert.deepEqual(ship.getSnapshot(), before);
});

test('tick is minimal and does not throw', () => {
  const ship = createShipSystems(defaultShipState());
  assert.doesNotThrow(() => ship.tick(1 / 60));
});

test('resourceMath helpers clamp correctly', () => {
  assert.equal(clamp(150, 0, 100), 100);
  assert.equal(clamp(-5, 0, 100), 0);
  assert.equal(applyBoundedDelta(80, 30, 100), 100);
  assert.equal(applyBoundedDelta(10, -20, 100), 0);
  assert.equal(applyMinZeroDelta(5, -10), 0);
});
