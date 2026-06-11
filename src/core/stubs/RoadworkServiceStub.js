/** @typedef {import('../../../docs/contracts/travel.md').TravelSnapshot} TravelSnapshot */

const DEFAULT_ROUTE_ID = 'driftway.sprint0_slice_01';
const DEFAULT_PATH_ASSET_ID = 'driftway.sprint0_slice_01.path';

/**
 * No-op IRoadworkService until Roadwork Task 6.
 * @returns {import('../../../docs/contracts/services.md').IRoadworkService}
 */
export function createRoadworkServiceStub() {
  /** @type {TravelSnapshot} */
  const snapshot = {
    routeId: DEFAULT_ROUTE_ID,
    segmentIndex: 0,
    levelProgress: 0,
    lateralOffset: 0,
    speed: 0,
    heading: 0,
    activePathAssetId: DEFAULT_PATH_ASSET_ID,
  };

  return {
    tick() {},
    getSnapshot() {
      return { ...snapshot };
    },
    startRoute(routeId, _seed) {
      snapshot.routeId = routeId;
    },
    applyIntent(_intentType, _payload) {},
  };
}
