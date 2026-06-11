import { createAssetRegistry } from './AssetRegistry.js';
import { createRenderHost } from './RenderHost.js';
import { createPresentationSpline } from './presentationSpline.js';

const DEFAULT_GRAPH_ID = 'driftway.sprint0_slice_01.graph';
const DEFAULT_PATH_ID = 'driftway.sprint0_slice_01.path';

/**
 * Browser-only render shell driven by StateSync snapshots (no local simulation).
 *
 * @param {HTMLElement} container
 * @param {object} options
 * @param {() => { phase?: string, ship?: object, travel?: object }} options.getSnapshots
 * @param {string} [options.assetsBaseUrl='/assets/']
 * @returns {Promise<ReturnType<typeof createRenderHost>>}
 */
export async function initClientRenderShell(container, options = {}) {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    throw new Error('initClientRenderShell requires a browser environment');
  }

  const getSnapshots = options.getSnapshots;
  const assetsBaseUrl = options.assetsBaseUrl ?? '/assets/';

  const assetRegistry = createAssetRegistry({ assetsBaseUrl });
  await assetRegistry.loadManifest();

  const presentationSpline = await createPresentationSpline({
    graphUrl: assetRegistry.loadById(DEFAULT_GRAPH_ID),
    pathGltfUrl: assetRegistry.loadById(DEFAULT_PATH_ID),
  });

  const renderHost = createRenderHost({
    container,
    assetRegistry,
    getSnapshots,
    getRoadwork: () => presentationSpline,
  });

  await renderHost.preloadAssets();

  let rafId = 0;

  function frame() {
    renderHost.syncFromState(getSnapshots());
    renderHost.render();
    rafId = requestAnimationFrame(frame);
  }

  rafId = requestAnimationFrame(frame);

  return Object.assign(renderHost, {
    destroy() {
      cancelAnimationFrame(rafId);
    },
  });
}
