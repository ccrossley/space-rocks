/** @typedef {import('../../docs/contracts/services.md').IEventBus} IEventBus */

/**
 * @returns {IEventBus}
 */
export function createEventBus() {
  /** @type {Map<string, Set<(payload: object) => void>>} */
  const listeners = new Map();

  return {
    on(eventName, handler) {
      if (!listeners.has(eventName)) {
        listeners.set(eventName, new Set());
      }
      listeners.get(eventName).add(handler);
      return () => {
        listeners.get(eventName)?.delete(handler);
      };
    },
    emit(eventName, payload = {}) {
      const handlers = listeners.get(eventName);
      if (!handlers) {
        return;
      }
      for (const handler of handlers) {
        handler(payload);
      }
    },
    off(eventName, handler) {
      listeners.get(eventName)?.delete(handler);
    },
  };
}
