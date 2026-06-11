import { SAVE_VERSION } from './saveVersion.js';

/**
 * @param {{ routeSeed?: number }} [options]
 * @returns {object}
 */
export function newGame(options = {}) {
  const now = new Date().toISOString();
  const routeSeed = options.routeSeed ?? 1;

  return {
    saveVersion: SAVE_VERSION,
    meta: {
      createdAt: now,
      updatedAt: now,
      playTimeSeconds: 0,
    },
    progression: {
      flags: {},
      unlocks: [],
    },
    ship: {
      hull: { current: 100, max: 100, breaches: [] },
      fuel: { current: 100, max: 100 },
      power: { generation: 10, draw: 5, routing: {} },
      heat: { current: 0, max: 100 },
      modules: [
        {
          id: 'reactor-1',
          type: 'reactor',
          health: 1,
          enabled: true,
          compartmentId: 'engineering',
        },
      ],
    },
    crew: {
      members: [
        { id: 'crew-1', name: 'Pilot', role: 'pilot', status: 'healthy' },
      ],
      assignments: { helm: 'crew-1' },
    },
    cargo: {
      capacity: 50,
      items: [],
    },
    world: {
      routeSeed,
      currentRouteId: 'driftway.sprint0_slice_01',
      discovered: [],
      travelState: {
        segmentIndex: 0,
        levelProgress: 0,
        lateralOffset: 0,
        speed: 0,
        heading: 0,
        activePathAssetId: 'driftway.sprint0_slice_01.path',
      },
    },
  };
}
