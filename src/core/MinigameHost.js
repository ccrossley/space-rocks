/** @typedef {import('../../docs/contracts/services.md').IMinigameHost} IMinigameHost */

/**
 * Stub minigame host — rejects launches until minigame slice (Sprint 1+).
 * @returns {IMinigameHost}
 */
export function createMinigameHost() {
  return {
    async launch() {
      throw new Error('MinigameHost: no minigames available in Sprint 0');
    },
    abort() {},
    isActive() {
      return false;
    },
  };
}
