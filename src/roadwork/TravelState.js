/** @typedef {import('../../docs/contracts/travel.md').TravelSnapshot} TravelSnapshot */

/**
 * @param {Partial<TravelSnapshot>} [overrides]
 * @returns {TravelSnapshot}
 */
export function createTravelState(overrides = {}) {
  return {
    routeId: overrides.routeId ?? '',
    segmentIndex: overrides.segmentIndex ?? 0,
    levelProgress: overrides.levelProgress ?? 0,
    lateralOffset: overrides.lateralOffset ?? 0,
    speed: overrides.speed ?? 0,
    heading: overrides.heading ?? 0,
    activePathAssetId: overrides.activePathAssetId ?? '',
  };
}

/**
 * @param {TravelSnapshot} state
 * @returns {TravelSnapshot}
 */
export function cloneTravelSnapshot(state) {
  return { ...state };
}

/**
 * Apply persisted world.travelState (+ route id) into a travel snapshot.
 * @param {TravelSnapshot} state
 * @param {{ currentRouteId?: string | null, travelState?: object }} world
 * @param {string} defaultRouteId
 * @param {string} defaultPathAssetId
 */
export function applyWorldTravelState(state, world, defaultRouteId, defaultPathAssetId) {
  const travel = world.travelState ?? {};
  state.routeId = world.currentRouteId ?? defaultRouteId;
  state.segmentIndex = travel.segmentIndex ?? 0;
  state.levelProgress = travel.levelProgress ?? 0;
  state.lateralOffset = travel.lateralOffset ?? 0;
  state.speed = travel.speed ?? 0;
  state.heading = travel.heading ?? 0;
  state.activePathAssetId = travel.activePathAssetId ?? defaultPathAssetId;
}

/**
 * Mirror snapshot fields back into save world.travelState.
 * @param {TravelSnapshot} snapshot
 * @param {{ currentRouteId?: string | null, travelState: object }} world
 */
export function syncWorldTravelState(snapshot, world) {
  world.currentRouteId = snapshot.routeId;
  world.travelState.segmentIndex = snapshot.segmentIndex;
  world.travelState.levelProgress = snapshot.levelProgress;
  world.travelState.lateralOffset = snapshot.lateralOffset;
  world.travelState.speed = snapshot.speed;
  world.travelState.heading = snapshot.heading;
  world.travelState.activePathAssetId = snapshot.activePathAssetId;
}
