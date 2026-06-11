/**
 * Assemble a StateSync message from host services.
 *
 * @param {object} deps
 * @param {number} deps.tick
 * @param {import('../docs/contracts/services.md').IGameStateService} deps.gameState
 * @param {import('../docs/contracts/services.md').IShipSystems} deps.shipSystems
 * @param {import('../docs/contracts/services.md').IRoadworkService} deps.roadwork
 * @returns {object}
 */
export function buildStateSync({ tick, gameState, shipSystems, roadwork }) {
  return {
    type: 'StateSync',
    tick,
    phase: gameState.getPhase(),
    ship: shipSystems.getSnapshot(),
    encounter: null,
    minigame: null,
    travel: roadwork.getSnapshot(),
  };
}

/**
 * @param {() => import('../core/ServiceLocator.js').ServiceLocator} getLocator
 * @param {() => number} getTickCount
 * @returns {object}
 */
export function buildStateSyncFromLocator(getLocator, getTickCount) {
  const locator = getLocator();
  return buildStateSync({
    tick: getTickCount(),
    gameState: locator.get('gameState'),
    shipSystems: locator.get('shipSystems'),
    roadwork: locator.get('roadwork'),
  });
}
