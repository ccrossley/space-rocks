import { randomUUID } from 'node:crypto';
import { MAX_PHONE_CLIENTS, PROTOCOL_VERSION } from './constants.js';

/**
 * @typedef {Object} PlayerRecord
 * @property {string} playerId
 * @property {string} clientId
 * @property {string} role
 * @property {string} assignedRole
 * @property {string} reconnectToken
 * @property {import('ws').WebSocket | null} ws
 */

/**
 * Manages a single host session, player slots, and reconnect tokens.
 */
export function createSessionManager() {
  const sessionId = randomUUID();
  /** @type {Map<string, PlayerRecord>} */
  const playersById = new Map();
  /** @type {Map<string, string>} reconnectToken -> playerId */
  const tokensByPlayer = new Map();

  /**
   * @param {import('ws').WebSocket} ws
   * @returns {PlayerRecord | null}
   */
  function getPlayerBySocket(ws) {
    for (const player of playersById.values()) {
      if (player.ws === ws) {
        return player;
      }
    }
    return null;
  }

  /**
   * @param {object} handshake
   * @param {number} handshake.protocolVersion
   * @param {'host'|'phone'} handshake.role
   * @param {string} handshake.clientId
   * @param {string} [handshake.displayName]
   * @param {string} [handshake.reconnectToken]
   * @param {import('ws').WebSocket} ws
   * @returns {{ ack: object, player: PlayerRecord, reconnected: boolean }}
   */
  function handleHandshake(handshake, ws) {
    if (handshake.protocolVersion !== PROTOCOL_VERSION) {
      throw new SessionError('PROTOCOL_VERSION_MISMATCH', 'Unsupported protocol version');
    }

    if (handshake.reconnectToken) {
      const player = reconnect(handshake.reconnectToken, ws);
      if (!player) {
        throw new SessionError('RECONNECT_FAILED', 'Invalid or expired reconnect token');
      }
      return {
        ack: buildHandshakeAck(player),
        player,
        reconnected: true,
      };
    }

    if (handshake.role === 'phone') {
      const phoneCount = [...playersById.values()].filter((p) => p.role === 'phone').length;
      if (phoneCount >= MAX_PHONE_CLIENTS) {
        throw new SessionError('SESSION_FULL', 'No phone slots available');
      }
    }

    const player = createPlayer(handshake, ws);
    return {
      ack: buildHandshakeAck(player),
      player,
      reconnected: false,
    };
  }

  /**
   * @param {object} handshake
   * @param {import('ws').WebSocket} ws
   * @returns {PlayerRecord}
   */
  function createPlayer(handshake, ws) {
    const playerId = `player_${randomUUID()}`;
    const reconnectToken = randomUUID();
    const assignedRole = handshake.role === 'phone' ? 'crew' : 'pilot';

    /** @type {PlayerRecord} */
    const player = {
      playerId,
      clientId: handshake.clientId,
      role: handshake.role,
      assignedRole,
      reconnectToken,
      ws,
    };

    playersById.set(playerId, player);
    tokensByPlayer.set(reconnectToken, playerId);
    return player;
  }

  /**
   * @param {string} reconnectToken
   * @param {import('ws').WebSocket} ws
   * @returns {PlayerRecord | null}
   */
  function reconnect(reconnectToken, ws) {
    const playerId = tokensByPlayer.get(reconnectToken);
    if (!playerId) {
      return null;
    }

    const player = playersById.get(playerId);
    if (!player) {
      tokensByPlayer.delete(reconnectToken);
      return null;
    }

    if (player.ws && player.ws !== ws) {
      try {
        player.ws.close(4000, 'Replaced by reconnect');
      } catch {
        // ignore close errors on stale socket
      }
    }

    player.ws = ws;
    return player;
  }

  /**
   * @param {PlayerRecord} player
   * @returns {object}
   */
  function buildHandshakeAck(player) {
    return {
      type: 'HandshakeAck',
      sessionId,
      playerId: player.playerId,
      assignedRole: player.assignedRole,
      reconnectToken: player.reconnectToken,
    };
  }

  /**
   * @param {import('ws').WebSocket} ws
   */
  function removeSocket(ws) {
    const player = getPlayerBySocket(ws);
    if (!player) {
      return null;
    }
    player.ws = null;
    return player;
  }

  /**
   * @param {string} playerId
   * @returns {PlayerRecord | undefined}
   */
  function getPlayer(playerId) {
    return playersById.get(playerId);
  }

  /**
   * @param {object} message
   */
  function broadcast(message) {
    const payload = JSON.stringify(message);
    for (const player of playersById.values()) {
      if (player.ws && player.ws.readyState === 1) {
        player.ws.send(payload);
      }
    }
  }

  /**
   * @param {import('ws').WebSocket} ws
   * @param {object} message
   */
  function sendToSocket(ws, message) {
    if (ws.readyState === 1) {
      ws.send(JSON.stringify(message));
    }
  }

  return {
    sessionId,
    handleHandshake,
    getPlayerBySocket,
    getPlayer,
    removeSocket,
    broadcast,
    sendToSocket,
  };
}

export class SessionError extends Error {
  /**
   * @param {string} code
   * @param {string} message
   */
  constructor(code, message) {
    super(message);
    this.name = 'SessionError';
    this.code = code;
  }
}
