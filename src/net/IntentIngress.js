import { ERROR_CODES, TRAVEL_INTENT_TYPES } from './constants.js';

export class IntentError extends Error {
  /**
   * @param {string} code
   * @param {string} message
   */
  constructor(code, message) {
    super(message);
    this.name = 'IntentError';
    this.code = code;
  }
}

/**
 * Validates PlayerIntent messages and routes travel intents to roadwork.
 *
 * @param {object} deps
 * @param {import('../core/EventBus.js').IEventBus} deps.eventBus
 * @param {() => import('../core/ServiceLocator.js').ServiceLocator} deps.getLocator
 */
export function createIntentIngress({ eventBus, getLocator }) {
  const travelIntents = new Set(TRAVEL_INTENT_TYPES);

  /**
   * @param {object} params
   * @param {string} params.playerId
   * @param {string} params.intentType
   * @param {object} [params.payload]
   */
  function handleIntent({ playerId, intentType, payload = {} }) {
    const locator = getLocator();
    const gameState = locator.get('gameState');

    if (gameState.getPhase() !== 'travel') {
      throw new IntentError(
        ERROR_CODES.NOT_IN_TRAVEL_PHASE,
        'Travel intents are only accepted during the travel phase',
      );
    }

    if (!travelIntents.has(intentType)) {
      throw new IntentError(
        ERROR_CODES.UNKNOWN_INTENT,
        `Unknown travel intent: ${intentType}`,
      );
    }

    eventBus.emit('net.intentReceived', {
      playerId,
      intent: { intentType, payload },
    });

    const roadwork = locator.get('roadwork');
    roadwork.applyIntent(intentType, payload);
  }

  return { handleIntent };
}
