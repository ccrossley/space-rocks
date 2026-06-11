/** @typedef {import('../../docs/contracts/travel.md').TravelSnapshot} TravelSnapshot */

/** Tierduct-equivalent tuning at 60 Hz reference. */
const FRAME_RATE = 60;
const ACCEL_RATE = 0.00001;
const BRAKE_RATE = 0.00001;
const SPEED_DECAY = 0.999;
const TURN_RATE = 0.1;
const TURN_LERP = 0.1;
const MAX_SPEED = 1;
const ORBIT_RADIUS = 5;

/**
 * @param {number} value
 * @param {number} min
 * @param {number} max
 */
function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

/**
 * @param {number} value
 */
function clamp01(value) {
  return clamp(value, 0, 1);
}

/**
 * @param {number} a
 * @param {number} b
 * @param {number} alpha
 */
function lerp(a, b, alpha) {
  return a + (b - a) * alpha;
}

/**
 * @param {object} [options]
 * @param {number} [options.orbitRadius]
 */
export function createTravelController(options = {}) {
  const orbitRadius = options.orbitRadius ?? ORBIT_RADIUS;

  /** @type {{ accelerate: boolean, brake: boolean, turnPort: boolean, turnStarboard: boolean }} */
  const heldIntents = {
    accelerate: false,
    brake: false,
    turnPort: false,
    turnStarboard: false,
  };

  /** @type {number} */
  let targetHeading = 0;

  /**
   * @param {string} intentType
   * @param {{ held?: boolean } | undefined} payload
   */
  function applyIntent(intentType, payload = {}) {
    const held = payload.held !== false;

    switch (intentType) {
      case 'accelerate':
        heldIntents.accelerate = held;
        break;
      case 'brake':
        heldIntents.brake = held;
        break;
      case 'turnPort':
        heldIntents.turnPort = held;
        break;
      case 'turnStarboard':
        heldIntents.turnStarboard = held;
        break;
      default:
        throw new Error(`Unknown travel intent: ${intentType}`);
    }
  }

  /**
   * @param {TravelSnapshot} state
   * @param {number} dt — seconds
   * @param {{ getEdgeCount(): number }} graph
   */
  function tick(state, dt, graph) {
    const frameScale = dt * FRAME_RATE;

    if (heldIntents.turnPort) {
      targetHeading += TURN_RATE * frameScale;
    }
    if (heldIntents.turnStarboard) {
      targetHeading -= TURN_RATE * frameScale;
    }

    const turnLerpAlpha = 1 - (1 - TURN_LERP) ** frameScale;
    state.heading = lerp(state.heading, targetHeading, turnLerpAlpha);
    state.lateralOffset = orbitRadius * Math.sin(state.heading);

    if (heldIntents.accelerate) {
      state.speed = clamp01(state.speed + ACCEL_RATE * frameScale);
    } else if (heldIntents.brake) {
      state.speed = clamp01(state.speed - BRAKE_RATE * frameScale);
    } else {
      state.speed = clamp01(state.speed * SPEED_DECAY ** frameScale);
    }

    if (state.speed <= 0) {
      return;
    }

    state.levelProgress += state.speed * frameScale;

    while (state.levelProgress >= 1) {
      state.levelProgress -= 1;
      state.segmentIndex += 1;
      if (state.segmentIndex >= graph.getEdgeCount()) {
        state.segmentIndex = 0;
      }
    }
  }

  /**
   * @param {TravelSnapshot} state
   */
  function resetIntentTargets(state) {
    targetHeading = state.heading;
    heldIntents.accelerate = false;
    heldIntents.brake = false;
    heldIntents.turnPort = false;
    heldIntents.turnStarboard = false;
  }

  return {
    applyIntent,
    tick,
    resetIntentTargets,
  };
}

export {
  ACCEL_RATE,
  BRAKE_RATE,
  FRAME_RATE,
  MAX_SPEED,
  ORBIT_RADIUS,
  SPEED_DECAY,
  TURN_LERP,
  TURN_RATE,
};
