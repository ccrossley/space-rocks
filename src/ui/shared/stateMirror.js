/**
 * Read-only view-model mirror of the latest StateSync payload.
 * UI subscribes here; never mutates simulation state.
 */

/** @typedef {import('../../../docs/contracts/ws-host-client.json')} WsContract */

/**
 * @typedef {Object} StateSyncViewModel
 * @property {number} tick
 * @property {'menu'|'travel'|'encounter'|'minigame'|'paused'} phase
 * @property {object} ship
 * @property {object | null} encounter
 * @property {object | null} minigame
 * @property {object} travel
 */

/**
 * @returns {{
 *   update: (sync: object) => void,
 *   getSnapshot: () => StateSyncViewModel | null,
 *   subscribe: (listener: (state: StateSyncViewModel) => void) => () => void,
 * }}
 */
export function createStateMirror() {
  /** @type {StateSyncViewModel | null} */
  let snapshot = null;

  /** @type {Set<(state: StateSyncViewModel) => void>} */
  const listeners = new Set();

  /**
   * @param {object} sync — StateSync-shaped payload
   */
  function update(sync) {
    if (!sync || sync.type !== 'StateSync') {
      return;
    }

    snapshot = Object.freeze({
      tick: sync.tick,
      phase: sync.phase,
      ship: Object.freeze(structuredClone(sync.ship)),
      encounter: sync.encounter == null ? null : Object.freeze(structuredClone(sync.encounter)),
      minigame: sync.minigame == null ? null : Object.freeze(structuredClone(sync.minigame)),
      travel: Object.freeze(structuredClone(sync.travel)),
    });

    for (const listener of listeners) {
      listener(snapshot);
    }
  }

  function getSnapshot() {
    return snapshot;
  }

  /**
   * @param {(state: StateSyncViewModel) => void} listener
   * @returns {() => void}
   */
  function subscribe(listener) {
    listeners.add(listener);
    if (snapshot) {
      listener(snapshot);
    }
    return () => listeners.delete(listener);
  }

  return { update, getSnapshot, subscribe };
}
