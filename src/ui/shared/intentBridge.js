import { TRAVEL_INTENT_TYPES } from '../../net/constants.js';

/** @typedef {'host' | 'phone'} IntentBridgeMode */

/**
 * Send travel intents to the authoritative host.
 * Host mode applies directly to roadwork; phone mode uses WsClient.
 *
 * @param {object} options
 * @param {IntentBridgeMode} options.mode
 * @param {() => import('../../core/ServiceLocator.js').ServiceLocator} [options.getLocator]
 * @param {ReturnType<import('../../net/WsClient.js').createWsClient>} [options.wsClient]
 */
export function createIntentBridge({ mode, getLocator, wsClient }) {
  const travelIntents = new Set(TRAVEL_INTENT_TYPES);

  /**
   * @param {string} intentType
   * @param {{ held?: boolean }} [payload]
   */
  function sendTravelIntent(intentType, payload = {}) {
    if (!travelIntents.has(intentType)) {
      throw new Error(`Unknown travel intent: ${intentType}`);
    }

    const normalized = { held: payload.held !== false };

    if (wsClient) {
      wsClient.sendIntent(intentType, normalized);
      return;
    }

    if (mode === 'host') {
      if (!getLocator) {
        throw new Error('getLocator required for local host intent bridge');
      }
      getLocator().get('roadwork').applyIntent(intentType, normalized);
      return;
    }

    throw new Error('wsClient required for remote intent bridge');
  }

  /**
   * @param {string} intentType
   */
  function pressTravelIntent(intentType) {
    sendTravelIntent(intentType, { held: true });
  }

  /**
   * @param {string} intentType
   */
  function releaseTravelIntent(intentType) {
    sendTravelIntent(intentType, { held: false });
  }

  return {
    sendTravelIntent,
    pressTravelIntent,
    releaseTravelIntent,
  };
}
