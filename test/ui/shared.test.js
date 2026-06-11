import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStateMirror } from '../../src/ui/shared/stateMirror.js';
import { createIntentBridge } from '../../src/ui/shared/intentBridge.js';
import { startHost, resetHostForTesting, stopTickLoop } from '../../src/core/bootstrap.js';

test('stateMirror stores frozen StateSync view-model', () => {
  const mirror = createStateMirror();
  /** @type {object | null} */
  let received = null;

  mirror.subscribe((state) => {
    received = state;
  });

  mirror.update({
    type: 'StateSync',
    tick: 3,
    phase: 'travel',
    ship: { fuel: { current: 80, max: 100 }, hull: { current: 90, max: 100 } },
    encounter: null,
    minigame: null,
    travel: {
      routeId: 'driftway.sprint0_slice_01',
      segmentIndex: 0,
      levelProgress: 0.25,
      lateralOffset: 0,
      speed: 12,
      heading: 0,
      activePathAssetId: 'driftway.sprint0_slice_01.path',
    },
  });

  assert.ok(received);
  assert.equal(received.phase, 'travel');
  assert.equal(received.travel.speed, 12);
  assert.throws(() => {
    /** @type {Record<string, unknown>} */ (received).phase = 'menu';
  });
});

test('intentBridge host mode routes travel intents to roadwork', () => {
  const { locator } = startHost({ initialPhase: 'travel' });
  stopTickLoop();

  const roadwork = locator.get('roadwork');
  const before = roadwork.getSnapshot().speed;

  const bridge = createIntentBridge({
    mode: 'host',
    getLocator: () => locator,
  });

  bridge.pressTravelIntent('accelerate');
  roadwork.tick(1 / 60);
  const after = roadwork.getSnapshot().speed;

  assert.ok(after >= before);

  resetHostForTesting();
});

test('intentBridge rejects unknown travel intents', () => {
  const { locator } = startHost({ initialPhase: 'travel' });
  stopTickLoop();

  const bridge = createIntentBridge({
    mode: 'host',
    getLocator: () => locator,
  });

  assert.throws(() => bridge.sendTravelIntent('fireLaser'), /Unknown travel intent/);

  resetHostForTesting();
});

test('intentBridge routes via wsClient when provided (remote host)', () => {
  /** @type {string[]} */
  const sent = [];

  const mockClient = {
    sendIntent(intentType, payload) {
      sent.push(intentType, payload);
    },
  };

  const bridge = createIntentBridge({
    mode: 'host',
    wsClient: mockClient,
  });

  bridge.pressTravelIntent('accelerate');
  assert.equal(sent[0], 'accelerate');
  assert.equal(sent[1].held, true);
});
