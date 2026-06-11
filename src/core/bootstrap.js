import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServiceLocator } from './ServiceLocator.js';
import { createEventBus } from './EventBus.js';
import { createGameStateService } from './GameStateService.js';
import { createMinigameHost } from './MinigameHost.js';
import { createRoadworkService } from '../roadwork/index.js';
import { createShipSystems } from '../ship/index.js';
import { buildStateSync } from '../net/StateSyncBuilder.js';
import { newGame } from './save/newGame.js';
import { loadSave } from './save/SaveService.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const sprint0SliceDir = join(__dirname, '../../assets/driftways/sprint0_slice_01');
const SPRINT0_ROUTE_ID = 'driftway.sprint0_slice_01';
const SPRINT0_PATH_ASSET_ID = 'driftway.sprint0_slice_01.path';

/** @typedef {import('../../docs/contracts/services.md').GamePhase} GamePhase */

/** @type {ReturnType<typeof createServiceLocator> | null} */
let locator = null;

/** @type {object | null} */
let activeSave = null;

/** @type {number} */
let tickCount = 0;

/** @type {number | null} */
let animationFrameId = null;

/** @type {number} */
let lastFrameTime = 0;

/**
 * @returns {ReturnType<typeof createServiceLocator>}
 */
export function getLocator() {
  if (!locator) {
    throw new Error('Host not started — call startHost() first');
  }
  return locator;
}

/**
 * @returns {object}
 */
export function getActiveSave() {
  if (!activeSave) {
    throw new Error('No active save — call startHost() first');
  }
  return activeSave;
}

/**
 * @param {object} [options]
 * @param {object} [options.save]
 * @param {GamePhase} [options.initialPhase]
 * @returns {{ locator: ReturnType<typeof createServiceLocator>, save: object }}
 */
export function startHost(options = {}) {
  if (locator) {
    return { locator, save: activeSave };
  }

  activeSave = options.save ? loadSave(options.save) : newGame();
  locator = createServiceLocator();

  const eventBus = createEventBus();
  const gameState = createGameStateService({ eventBus });
  const shipSystems = createShipSystems(activeSave.ship);
  const roadwork = createRoadworkService({
    graphPath: join(sprint0SliceDir, 'level_path_data.json'),
    pathGltfPath: join(sprint0SliceDir, 'combined_path.gltf'),
    routeId: SPRINT0_ROUTE_ID,
    pathAssetId: SPRINT0_PATH_ASSET_ID,
    eventBus,
    getSaveWorld: () => activeSave.world,
  });
  roadwork.initFromSave(activeSave.world);
  const minigameHost = createMinigameHost();

  locator.register('eventBus', eventBus);
  locator.register('gameState', gameState);
  locator.register('shipSystems', shipSystems);
  locator.register('roadwork', roadwork);
  locator.register('minigameHost', minigameHost);

  gameState.setPhase(options.initialPhase ?? 'travel');

  return { locator, save: activeSave };
}

/**
 * @param {number} dt — delta time in seconds
 */
export function tick(dt) {
  const loc = getLocator();
  const gameState = loc.get('gameState');
  const shipSystems = loc.get('shipSystems');
  const roadwork = loc.get('roadwork');

  // 1. Input collection — stub (UI/API later)

  // 2. ShipSystems.tick
  shipSystems.tick(dt);

  // 3. Roadwork.tick — only when traveling
  if (gameState.getPhase() === 'travel') {
    roadwork.tick(dt);
  }

  // 4–5. Minigame / encounter — Sprint 0 stubs skip

  // 6. GameStateService.syncSnapshot
  gameState.syncSnapshot();

  // 7. SessionSync.broadcastState — throttled ~10 Hz when net is wired
  if (loc.has('sessionSync')) {
    const sessionSync = loc.get('sessionSync');
    sessionSync.broadcastState(buildStateSyncPayload());
  }

  // 8–9. RenderHost — browser only
  if (typeof window !== 'undefined' && typeof document !== 'undefined' && loc.has('renderHost')) {
    const renderHost = loc.get('renderHost');
    renderHost.syncFromState({
      phase: gameState.getPhase(),
      ship: shipSystems.getSnapshot(),
      travel: roadwork.getSnapshot(),
    });
    renderHost.render();
  }

  tickCount += 1;
}

/**
 * @param {number} timestamp — DOMHighResTimeStamp from rAF
 */
function frameLoop(timestamp) {
  if (lastFrameTime === 0) {
    lastFrameTime = timestamp;
  }
  const dt = Math.min((timestamp - lastFrameTime) / 1000, 0.1);
  lastFrameTime = timestamp;
  tick(dt);
  animationFrameId = requestAnimationFrame(frameLoop);
}

export function startTickLoop() {
  if (animationFrameId !== null) {
    return;
  }
  lastFrameTime = 0;
  animationFrameId = requestAnimationFrame(frameLoop);
}

export function stopTickLoop() {
  if (animationFrameId !== null) {
    cancelAnimationFrame(animationFrameId);
    animationFrameId = null;
    lastFrameTime = 0;
  }
}

/** @internal Test helper — clears host singleton state. */
export function resetHostForTesting() {
  stopTickLoop();
  locator = null;
  activeSave = null;
  tickCount = 0;
}

/**
 * Build a StateSync-shaped snapshot for dev / future API Task 5.
 * @returns {object}
 */
export function getTickCount() {
  return tickCount;
}

export function buildStateSyncPayload() {
  const loc = getLocator();
  return buildStateSync({
    tick: tickCount,
    gameState: loc.get('gameState'),
    shipSystems: loc.get('shipSystems'),
    roadwork: loc.get('roadwork'),
  });
}

/**
 * Initialize browser render shell and register renderHost on the locator.
 * No-op in Node (tests).
 *
 * @param {HTMLElement} container
 * @param {object} [options]
 * @param {string} [options.assetsBaseUrl='/assets/']
 * @returns {Promise<object | null>}
 */
export async function initRenderShell(container, options = {}) {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return null;
  }

  const loc = getLocator();
  if (loc.has('renderHost')) {
    return loc.get('renderHost');
  }

  const { createAssetRegistry, createRenderHost } = await import('../render/index.js');
  const assetRegistry = createAssetRegistry({
    assetsBaseUrl: options.assetsBaseUrl ?? '/assets/',
  });
  await assetRegistry.loadManifest();

  const renderHost = createRenderHost({
    container,
    assetRegistry,
    getSnapshots: () => {
      const locatorRef = getLocator();
      return {
        phase: locatorRef.get('gameState').getPhase(),
        ship: locatorRef.get('shipSystems').getSnapshot(),
        travel: locatorRef.get('roadwork').getSnapshot(),
      };
    },
    getRoadwork: () => getLocator().get('roadwork'),
  });

  await renderHost.preloadAssets();
  loc.register('renderHost', renderHost);
  loc.register('assetRegistry', assetRegistry);
  return renderHost;
}

export { newGame };
