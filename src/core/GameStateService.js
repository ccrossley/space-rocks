/** @typedef {import('../../docs/contracts/services.md').GamePhase} GamePhase */
/** @typedef {import('../../docs/contracts/services.md').IGameStateService} IGameStateService */

/**
 * @param {{ eventBus: import('./EventBus.js').IEventBus }} deps
 * @returns {IGameStateService & { syncSnapshot(): object }}
 */
export function createGameStateService({ eventBus }) {
  /** @type {GamePhase} */
  let phase = 'menu';

  return {
    getPhase() {
      return phase;
    },
    setPhase(nextPhase) {
      if (phase === nextPhase) {
        return;
      }
      const from = phase;
      phase = nextPhase;
      eventBus.emit('game.phaseChanged', { from, to: nextPhase });
    },
    getSnapshot() {
      return { phase };
    },
    syncSnapshot() {
      return this.getSnapshot();
    },
  };
}
