/**
 * Minimal ship placeholder until Ship Systems Task 3.
 * @returns {import('../../../docs/contracts/services.md').IShipSystems}
 */
export function createShipSystemsStub() {
  /** @type {object} */
  const snapshot = {
    hull: { current: 100, max: 100, breaches: [] },
    fuel: { current: 100, max: 100 },
    power: { generation: 10, draw: 5, routing: {} },
    heat: { current: 0, max: 100 },
    modules: [],
  };

  return {
    tick() {},
    getSnapshot() {
      return structuredClone(snapshot);
    },
    applyDeltas() {},
    canAfford() {
      return true;
    },
    consume() {},
    applyMinigameEffects() {},
  };
}
