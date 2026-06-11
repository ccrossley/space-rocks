import { ERROR_CODES, STATE_SYNC_INTERVAL_MS } from './constants.js';
import { createIntentIngress } from './IntentIngress.js';
import { validateMessage, validateOutboundMessage } from './MessageValidator.js';
import { createSessionManager, SessionError } from './SessionManager.js';
import { buildStateSyncFromLocator } from './StateSyncBuilder.js';
import { createWsHostServer } from './WsHostServer.js';

/**
 * @param {object} deps
 * @param {() => import('../core/ServiceLocator.js').ServiceLocator} deps.getLocator
 * @param {() => number} deps.getTickCount
 */
export function createSessionSync({ getLocator, getTickCount }) {
  const sessionManager = createSessionManager();
  const intentIngress = createIntentIngress({
    eventBus: getLocator().get('eventBus'),
    getLocator,
  });

  /** @type {ReturnType<typeof createWsHostServer> | null} */
  let hostServer = null;
  let lastBroadcastAt = 0;
  /** @type {object | null} */
  let pendingState = null;

  /**
   * @param {string} code
   * @param {string} message
   * @param {string} [relatedMessageType]
   * @returns {object}
   */
  function buildError(code, message, relatedMessageType) {
    return {
      type: 'Error',
      code,
      message,
      ...(relatedMessageType ? { relatedMessageType } : {}),
    };
  }

  /**
   * @param {import('ws').WebSocket} ws
   * @param {object} errorMessage
   */
  function sendError(ws, errorMessage) {
    if (validateOutboundMessage(errorMessage)) {
      sessionManager.sendToSocket(ws, errorMessage);
    }
  }

  /**
   * @param {import('ws').WebSocket} ws
   * @param {unknown} raw
   */
  function handleMessage(ws, raw) {
    let parsed;
    try {
      parsed = JSON.parse(String(raw));
    } catch {
      sendError(ws, buildError(ERROR_CODES.INVALID_MESSAGE, 'Message must be valid JSON', undefined));
      return;
    }

    const result = validateMessage(parsed);
    if (!result.valid) {
      sendError(
        ws,
        buildError(ERROR_CODES.INVALID_MESSAGE, 'Message failed schema validation', result.messageType),
      );
      return;
    }

    const message = result.message;

    switch (message.type) {
      case 'Handshake':
        handleHandshake(ws, message);
        break;
      case 'PlayerIntent':
        handlePlayerIntent(ws, message);
        break;
      case 'Ping':
        sessionManager.sendToSocket(ws, { type: 'Pong' });
        break;
      default:
        sendError(
          ws,
          buildError(ERROR_CODES.INVALID_MESSAGE, `Unsupported client message type: ${message.type}`, message.type),
        );
    }
  }

  /**
   * @param {import('ws').WebSocket} ws
   * @param {object} handshake
   */
  function handleHandshake(ws, handshake) {
    try {
      const { ack, player, reconnected } = sessionManager.handleHandshake(handshake, ws);
      if (!validateOutboundMessage(ack)) {
        sendError(ws, buildError(ERROR_CODES.INVALID_MESSAGE, 'Internal HandshakeAck validation failed', 'Handshake'));
        return;
      }
      sessionManager.sendToSocket(ws, ack);

      const initialSync = buildStateSyncFromLocator(getLocator, getTickCount);
      if (validateOutboundMessage(initialSync)) {
        sessionManager.sendToSocket(ws, initialSync);
      }

      const eventBus = getLocator().get('eventBus');
      if (!reconnected) {
        eventBus.emit('net.clientJoined', { playerId: player.playerId, role: player.role });
      }
    } catch (err) {
      const code = err instanceof SessionError ? err.code : ERROR_CODES.INVALID_HANDSHAKE;
      const message = err instanceof Error ? err.message : 'Handshake failed';
      sendError(ws, buildError(code, message, 'Handshake'));
    }
  }

  /**
   * @param {import('ws').WebSocket} ws
   * @param {object} intentMessage
   */
  function handlePlayerIntent(ws, intentMessage) {
    const player = sessionManager.getPlayerBySocket(ws);
    if (!player) {
      sendError(ws, buildError(ERROR_CODES.UNAUTHENTICATED, 'Complete Handshake before sending intents', 'PlayerIntent'));
      return;
    }

    if (intentMessage.playerId !== player.playerId) {
      sendError(
        ws,
        buildError(ERROR_CODES.PLAYER_MISMATCH, 'playerId does not match authenticated session', 'PlayerIntent'),
      );
      return;
    }

    try {
      intentIngress.handleIntent({
        playerId: intentMessage.playerId,
        intentType: intentMessage.intentType,
        payload: intentMessage.payload ?? {},
      });
    } catch (err) {
      const code = err instanceof Error && 'code' in err ? /** @type {{ code: string }} */ (err).code : ERROR_CODES.UNKNOWN_INTENT;
      const message = err instanceof Error ? err.message : 'Intent rejected';
      sendError(ws, buildError(code, message, 'PlayerIntent'));
    }
  }

  /**
   * @param {import('ws').WebSocket} ws
   */
  function handleClose(ws) {
    const player = sessionManager.removeSocket(ws);
    if (player) {
      getLocator().get('eventBus').emit('net.clientLeft', { playerId: player.playerId });
    }
  }

  return {
    /**
     * @param {object} [options]
     * @param {number} [options.port]
     * @param {string} [options.publicDir]
     */
    async startHost(options = {}) {
      if (hostServer) {
        return hostServer;
      }

      hostServer = createWsHostServer({
        port: options.port ?? 3000,
        publicDir: options.publicDir,
        onConnection(ws) {
          ws.on('message', (raw) => handleMessage(ws, raw));
          ws.on('close', () => handleClose(ws));
        },
      });

      await hostServer.start();
      return hostServer;
    },

    async joinAsClient() {
      throw new Error('joinAsClient is browser-only — use WsClient');
    },

    /**
     * Host-only throttled broadcast. Pass a pre-built StateSync or omit to build from locator.
     * @param {object} [state]
     */
    broadcastState(state) {
      const payload = state ?? buildStateSyncFromLocator(getLocator, getTickCount);
      if (!validateOutboundMessage(payload)) {
        return;
      }

      pendingState = payload;
      const now = Date.now();
      if (now - lastBroadcastAt < STATE_SYNC_INTERVAL_MS) {
        return;
      }

      lastBroadcastAt = now;
      sessionManager.broadcast(pendingState);
      pendingState = null;
    },

    /**
     * Flush any throttled state waiting to broadcast (used at end of tick).
     */
    flushBroadcast() {
      if (!pendingState) {
        return;
      }
      if (!validateOutboundMessage(pendingState)) {
        pendingState = null;
        return;
      }
      lastBroadcastAt = Date.now();
      sessionManager.broadcast(pendingState);
      pendingState = null;
    },

    sendIntent() {
      throw new Error('sendIntent is client-only — use WsClient');
    },

    /** @internal */
    _sessionManager: sessionManager,
    /** @internal */
    _handleMessageForTest: handleMessage,
  };
}

/**
 * Register SessionSync on the service locator.
 *
 * @param {import('../core/ServiceLocator.js').ServiceLocator} locator
 * @param {() => number} getTickCount
 */
export function wireSessionSync(locator, getTickCount) {
  const sessionSync = createSessionSync({
    getLocator: () => locator,
    getTickCount,
  });
  locator.register('sessionSync', sessionSync);
  return sessionSync;
}
