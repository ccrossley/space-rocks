/** Protocol version for Sprint 0 WebSocket messages. */
export const PROTOCOL_VERSION = 1;

/** Minimum interval between StateSync broadcasts (~10 Hz). */
export const STATE_SYNC_INTERVAL_MS = 100;

/** Maximum phone clients per session (Sprint 0). */
export const MAX_PHONE_CLIENTS = 8;

/** Typed Error codes sent to clients (ws-host-client.json Error.code). */
export const ERROR_CODES = {
  PROTOCOL_VERSION_MISMATCH: 'PROTOCOL_VERSION_MISMATCH',
  INVALID_MESSAGE: 'INVALID_MESSAGE',
  INVALID_HANDSHAKE: 'INVALID_HANDSHAKE',
  RECONNECT_FAILED: 'RECONNECT_FAILED',
  SESSION_FULL: 'SESSION_FULL',
  PLAYER_NOT_FOUND: 'PLAYER_NOT_FOUND',
  UNAUTHENTICATED: 'UNAUTHENTICATED',
  UNKNOWN_INTENT: 'UNKNOWN_INTENT',
  NOT_IN_TRAVEL_PHASE: 'NOT_IN_TRAVEL_PHASE',
  PLAYER_MISMATCH: 'PLAYER_MISMATCH',
};

/** Travel intents accepted during phase === 'travel'. */
export const TRAVEL_INTENT_TYPES = Object.freeze([
  'accelerate',
  'brake',
  'turnPort',
  'turnStarboard',
]);
