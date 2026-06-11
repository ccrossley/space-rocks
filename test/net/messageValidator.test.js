import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateMessage } from '../../src/net/MessageValidator.js';
import { ERROR_CODES, PROTOCOL_VERSION } from '../../src/net/constants.js';

test('validateMessage accepts Handshake', () => {
  const result = validateMessage({
    type: 'Handshake',
    protocolVersion: PROTOCOL_VERSION,
    role: 'phone',
    clientId: 'phone-1',
  });

  assert.equal(result.valid, true);
  assert.equal(result.messageType, 'Handshake');
});

test('validateMessage accepts StateSync with travel snapshot', () => {
  const result = validateMessage({
    type: 'StateSync',
    tick: 1,
    phase: 'travel',
    ship: { hull: { current: 100, max: 100 }, fuel: { current: 50, max: 100 } },
    encounter: null,
    travel: {
      routeId: 'driftway.sprint0_slice_01',
      segmentIndex: 0,
      levelProgress: 0,
      lateralOffset: 0,
      speed: 0,
      heading: 0,
      activePathAssetId: 'driftway.sprint0_slice_01.path',
    },
  });

  assert.equal(result.valid, true, JSON.stringify(result.errors));
});

test('validateMessage rejects PlayerIntent with unknown extra fields', () => {
  const result = validateMessage({
    type: 'PlayerIntent',
    playerId: 'p1',
    intentType: 'accelerate',
    payload: { held: true },
    extra: true,
  });

  assert.equal(result.valid, false);
});

test('validateMessage rejects invalid travel intent payload', () => {
  const result = validateMessage({
    type: 'PlayerIntent',
    playerId: 'p1',
    intentType: 'accelerate',
    payload: { held: 'yes' },
  });

  assert.equal(result.valid, false);
});

test('validateMessage rejects unsupported protocol version', () => {
  const result = validateMessage({
    type: 'Handshake',
    protocolVersion: 99,
    role: 'phone',
    clientId: 'phone-1',
  });

  assert.equal(result.valid, false);
});

test('validateMessage rejects malformed Error messages', () => {
  const result = validateMessage({
    type: 'Error',
    code: ERROR_CODES.INVALID_MESSAGE,
  });

  assert.equal(result.valid, false);
});
