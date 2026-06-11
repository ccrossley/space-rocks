import { applyBoundedDelta, applyMinZeroDelta } from './resourceMath.js';

/**
 * @param {object} shipState — save-game.json ship section
 * @returns {import('../../docs/contracts/services.md').IShipSystems}
 */
export function createShipSystems(shipState) {
  /** @type {object} */
  const state = structuredClone(shipState);

  /**
   * @param {import('../../docs/contracts/services.md').ResourceDelta} delta
   */
  function applyDelta(delta) {
    const { resource, amount } = delta;

    switch (resource) {
      case 'fuel':
        state.fuel.current = applyBoundedDelta(
          state.fuel.current,
          amount,
          state.fuel.max,
        );
        break;
      case 'hull':
        state.hull.current = applyBoundedDelta(
          state.hull.current,
          amount,
          state.hull.max,
        );
        break;
      case 'heat':
        state.heat.current = applyBoundedDelta(
          state.heat.current,
          amount,
          state.heat.max,
        );
        break;
      case 'power':
        state.power.generation = applyMinZeroDelta(
          state.power.generation,
          amount,
        );
        break;
      default:
        break;
    }
  }

  /**
   * @param {string} resource
   * @param {number | object} cost
   * @returns {number}
   */
  function resolveCostAmount(cost) {
    if (typeof cost === 'number') {
      return cost;
    }
    if (cost && typeof cost === 'object' && typeof cost.amount === 'number') {
      return cost.amount;
    }
    return 0;
  }

  return {
    tick(_dt) {},

    getSnapshot() {
      return structuredClone(state);
    },

    applyDeltas(deltas) {
      for (const delta of deltas) {
        applyDelta(delta);
      }
    },

    canAfford(resource, cost) {
      if (resource === 'fuel') {
        return state.fuel.current >= resolveCostAmount(cost);
      }
      return true;
    },

    consume(_resource, _cost) {},

    applyMinigameEffects(_effects) {},
  };
}
