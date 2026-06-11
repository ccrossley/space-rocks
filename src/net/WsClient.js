import { PROTOCOL_VERSION } from './constants.js';

/**
 * Browser WebSocket client helper for phone / secondary clients.
 */
export function createWsClient() {
  /** @type {WebSocket | null} */
  let socket = null;
  /** @type {string | null} */
  let playerId = null;
  /** @type {string | null} */
  let reconnectToken = null;
  /** @type {string | null} */
  let sessionId = null;

  /** @type {((state: object) => void) | null} */
  let onStateSync = null;
  /** @type {((error: object) => void) | null} */
  let onError = null;
  /** @type {((ack: object) => void) | null} */
  let onHandshakeAck = null;
  /** @type {((event: Event) => void) | null} */
  let onClose = null;

  /**
   * @param {string} url
   * @returns {Promise<void>}
   */
  function connect(url) {
    return new Promise((resolve, reject) => {
      socket = new WebSocket(url);

      socket.addEventListener('open', () => resolve());
      socket.addEventListener('error', () => reject(new Error('WebSocket connection failed')));

      socket.addEventListener('message', (event) => {
        let message;
        try {
          message = JSON.parse(String(event.data));
        } catch {
          onError?.({ type: 'Error', code: 'INVALID_MESSAGE', message: 'Invalid JSON from host' });
          return;
        }

        switch (message.type) {
          case 'HandshakeAck':
            playerId = message.playerId;
            reconnectToken = message.reconnectToken;
            sessionId = message.sessionId;
            onHandshakeAck?.(message);
            break;
          case 'StateSync':
            onStateSync?.(message);
            break;
          case 'Error':
            onError?.(message);
            break;
          case 'Pong':
            break;
          default:
            break;
        }
      });

      socket.addEventListener('close', (event) => {
        onClose?.(event);
      });
    });
  }

  /**
   * @param {object} options
   * @param {'host'|'phone'} options.role
   * @param {string} options.clientId
   * @param {string} [options.displayName]
   * @param {boolean} [options.useReconnectToken]
   */
  function sendHandshake({ role, clientId, displayName, useReconnectToken = false }) {
    if (!socket || socket.readyState !== WebSocket.OPEN) {
      throw new Error('WebSocket is not connected');
    }

    /** @type {Record<string, unknown>} */
    const handshake = {
      type: 'Handshake',
      protocolVersion: PROTOCOL_VERSION,
      role,
      clientId,
    };

    if (displayName) {
      handshake.displayName = displayName;
    }

    if (useReconnectToken && reconnectToken) {
      handshake.reconnectToken = reconnectToken;
    }

    socket.send(JSON.stringify(handshake));
  }

  /**
   * @param {string} intentType
   * @param {object} [payload]
   * @param {number} [tick]
   */
  function sendIntent(intentType, payload = {}, tick) {
    if (!socket || socket.readyState !== WebSocket.OPEN) {
      throw new Error('WebSocket is not connected');
    }
    if (!playerId) {
      throw new Error('Complete handshake before sending intents');
    }

    /** @type {Record<string, unknown>} */
    const message = {
      type: 'PlayerIntent',
      playerId,
      intentType,
      payload,
    };

    if (typeof tick === 'number') {
      message.tick = tick;
    }

    socket.send(JSON.stringify(message));
  }

  function sendPing() {
    if (!socket || socket.readyState !== WebSocket.OPEN) {
      return;
    }
    socket.send(JSON.stringify({ type: 'Ping' }));
  }

  function disconnect() {
    socket?.close();
    socket = null;
  }

  function getConnectionState() {
    return {
      connected: socket?.readyState === WebSocket.OPEN,
      playerId,
      sessionId,
      reconnectToken,
    };
  }

  return {
    connect,
    sendHandshake,
    sendIntent,
    sendPing,
    disconnect,
    getConnectionState,
    set onStateSync(handler) {
      onStateSync = handler;
    },
    set onError(handler) {
      onError = handler;
    },
    set onHandshakeAck(handler) {
      onHandshakeAck = handler;
    },
    set onClose(handler) {
      onClose = handler;
    },
  };
}
