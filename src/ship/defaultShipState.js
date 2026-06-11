/**
 * Serializable default ship section matching save-game.json.
 * @returns {object}
 */
export function defaultShipState() {
  return {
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
  };
}

/**
 * Serializable default crew section matching save-game.json.
 * @returns {object}
 */
export function defaultCrewState() {
  return {
    members: [{ id: 'crew-1', name: 'Pilot', role: 'pilot', status: 'healthy' }],
    assignments: { helm: 'crew-1' },
  };
}

/**
 * Serializable default cargo section matching save-game.json.
 * @returns {object}
 */
export function defaultCargoState() {
  return {
    capacity: 50,
    items: [],
  };
}
