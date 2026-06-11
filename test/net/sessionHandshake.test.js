import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { WebSocket } from 'ws';
import { createSessionManager } from '../../src/net/SessionManager.js';
import { createSessionSync } from '../../src/net/SessionSync.js';
import { PROTOCOL_VERSION } from '../../src/net/constants.js';
import {
  startHost,
  resetHostForTesting,
  stopTickLoop,
  buildStateSyncPayload,
} from '../../src/core/bootstrap.js';

/** @typedef {import('ws').WebSocket & { sent: object[] }} MockSocket */

/**
 * @returns {MockSocket}
 */
function createMockSocket() {
  /** @type {MockSocket} */
  const ws = /** @type {MockSocket} */ (/** @type {unknown} */ ({
    readyState: WebSocket.OPEN,
    sent: [],
    close() {},
    send(data) {
      this.sent.push(JSON.parse(String(data)));
    },
  }));
  return ws;
}

afterEach(() => {
  resetHostForTesting();
});

test('SessionManager assigns player on handshake and supports reconnect', () => {
  const manager = createSessionManager();
  const ws1 = createMockSocket();

  const first = manager.handleHandshake(
    {
      protocolVersion: PROTOCOL_VERSION,
      role: 'phone',
      clientId: 'phone-a',
    },
    ws1,
  );

  assert.equal(first.reconnected, false);
  assert.equal(first.ack.type, 'HandshakeAck');
  assert.ok(first.ack.playerId);
  assert.ok(first.ack.reconnectToken);

  const ws2 = createMockSocket();
  const second = manager.handleHandshake(
    {
      protocolVersion: PROTOCOL_VERSION,
      role: 'phone',
      clientId: 'phone-a',
      reconnectToken: first.ack.reconnectToken,
    },
    ws2,
  );

  assert.equal(second.reconnected, true);
  assert.equal(second.ack.playerId, first.ack.playerId);
  assert.equal(second.player.ws, ws2);
});

test('SessionSync handshake returns HandshakeAck and rejects invalid JSON', () => {
  const { locator } = startHost({ initialPhase: 'travel' });
  stopTickLoop();

  const sessionSync = createSessionSync({
    getLocator: () => locator,
    getTickCount: () => 0,
  });

  const ws = createMockSocket();
  sessionSync._handleMessageForTest(ws, '{not-json');

  assert.equal(ws.sent.length, 1);
  assert.equal(ws.sent[0].type, 'Error');
  assert.equal(ws.sent[0].code, 'INVALID_MESSAGE');
});

test('SessionSync routes travel intent to roadwork after handshake', () => {
  const { locator } = startHost({ initialPhase: 'travel' });
  stopTickLoop();

  const roadwork = locator.get('roadwork');
  let appliedIntent = null;
  const originalApply = roadwork.applyIntent.bind(roadwork);
  roadwork.applyIntent = (intentType, payload) => {
    appliedIntent = { intentType, payload };
    originalApply(intentType, payload);
  };

  let busIntent = null;
  locator.get('eventBus').on('net.intentReceived', (payload) => {
    busIntent = payload;
  });

  const sessionSync = createSessionSync({
    getLocator: () => locator,
    getTickCount: () => 1,
  });

  const ws = createMockSocket();
  sessionSync._handleMessageForTest(ws, JSON.stringify({
    type: 'Handshake',
    protocolVersion: PROTOCOL_VERSION,
    role: 'phone',
    clientId: 'crew-1',
  }));

  const ack = ws.sent.find((message) => message.type === 'HandshakeAck');
  assert.ok(ack);

  sessionSync._handleMessageForTest(ws, JSON.stringify({
    type: 'PlayerIntent',
    playerId: ack.playerId,
    intentType: 'turnPort',
    payload: { held: true },
  }));

  assert.deepEqual(appliedIntent, { intentType: 'turnPort', payload: { held: true } });
  assert.deepEqual(busIntent, {
    playerId: ack.playerId,
    intent: { intentType: 'turnPort', payload: { held: true } },
  });
});

test('SessionSync rejects unknown travel intent with typed Error', () => {
  const { locator } = startHost({ initialPhase: 'travel' });
  stopTickLoop();

  const sessionSync = createSessionSync({
    getLocator: () => locator,
    getTickCount: () => 0,
  });

  const ws = createMockSocket();
  sessionSync._handleMessageForTest(ws, JSON.stringify({
    type: 'Handshake',
    protocolVersion: PROTOCOL_VERSION,
    role: 'phone',
    clientId: 'crew-2',
  }));

  const ack = ws.sent.find((message) => message.type === 'HandshakeAck');
  assert.ok(ack);

  sessionSync._handleMessageForTest(ws, JSON.stringify({
    type: 'PlayerIntent',
    playerId: ack.playerId,
    intentType: 'fireLaser',
    payload: {},
  }));

  const error = ws.sent.at(-1);
  assert.equal(error.type, 'Error');
  assert.equal(error.code, 'UNKNOWN_INTENT');
  assert.equal(error.relatedMessageType, 'PlayerIntent');
});

test('SessionSync broadcastState sends validated StateSync', () => {
  const { locator } = startHost({ initialPhase: 'travel' });
  stopTickLoop();

  const sessionSync = createSessionSync({
    getLocator: () => locator,
    getTickCount: () => 3,
  });

  const ws = createMockSocket();
  sessionSync._handleMessageForTest(ws, JSON.stringify({
    type: 'Handshake',
    protocolVersion: PROTOCOL_VERSION,
    role: 'phone',
    clientId: 'crew-3',
  }));

  sessionSync.broadcastState(buildStateSyncPayload());

  assert.equal(ws.sent.length, 3);
  assert.equal(ws.sent[0].type, 'HandshakeAck');
  assert.equal(ws.sent[1].type, 'StateSync');
  const stateSync = ws.sent[2];
  assert.equal(stateSync.type, 'StateSync');
  assert.equal(stateSync.phase, 'travel');
  assert.equal(stateSync.encounter, null);
  assert.ok(stateSync.travel);
});

test('SessionSync responds to Ping with Pong', () => {
  const { locator } = startHost({ initialPhase: 'travel' });
  stopTickLoop();

  const sessionSync = createSessionSync({
    getLocator: () => locator,
    getTickCount: () => 0,
  });

  const ws = createMockSocket();
  sessionSync._handleMessageForTest(ws, JSON.stringify({ type: 'Ping' }));

  assert.deepEqual(ws.sent[0], { type: 'Pong' });
});
