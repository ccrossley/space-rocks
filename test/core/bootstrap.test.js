import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  startHost,
  stopTickLoop,
  tick,
  buildStateSyncPayload,
  newGame,
  resetHostForTesting,
} from '../../src/core/bootstrap.js';

afterEach(() => {
  resetHostForTesting();
});

test('startHost registers core services', () => {
  const { locator } = startHost({ initialPhase: 'travel' });
  stopTickLoop();

  assert.ok(locator.has('eventBus'));
  assert.ok(locator.has('gameState'));
  assert.ok(locator.has('shipSystems'));
  assert.ok(locator.has('roadwork'));
  assert.ok(locator.has('minigameHost'));
  assert.equal(locator.get('gameState').getPhase(), 'travel');
});

test('tick produces valid StateSync-shaped payload', () => {
  startHost({ save: newGame(), initialPhase: 'travel' });
  stopTickLoop();

  tick(1 / 60);
  const payload = buildStateSyncPayload();

  assert.equal(payload.type, 'StateSync');
  assert.equal(payload.phase, 'travel');
  assert.ok(payload.travel);
  assert.equal(payload.travel.routeId, 'driftway.sprint0_slice_01');
  assert.equal(payload.encounter, null);
});
