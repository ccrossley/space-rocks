import { createTravelView } from './TravelView.js';

/**
 * @param {object} options
 * @param {HTMLElement} options.container
 * @param {import('../../docs/contracts/assets.md').IAssetRegistry} options.assetRegistry
 * @param {() => object} options.getSnapshots
 * @param {() => import('../../docs/contracts/services.md').IRoadworkService | null} [options.getRoadwork]
 */
export function createRenderHost({ container, assetRegistry, getSnapshots, getRoadwork }) {
  /** @type {import('three').WebGLRenderer | null} */
  let renderer = null;
  /** @type {import('three').PerspectiveCamera | null} */
  let camera = null;
  /** @type {import('three').Scene | null} */
  let scene = null;
  /** @type {ReturnType<typeof createTravelView> | null} */
  let travelView = null;
  /** @type {boolean} */
  let initialized = false;

  async function ensureInitialized() {
    if (initialized) {
      return;
    }

    const THREE = await import('three');

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0e14);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 5000);
    camera.position.set(0, 40, 120);
    camera.lookAt(0, 0, 0);

    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const ambient = new THREE.AmbientLight(0xffffff, 0.45);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, 0.85);
    keyLight.position.set(40, 80, 30);
    scene.add(keyLight);

    travelView = createTravelView({ scene, assetRegistry, getRoadwork });

    const onResize = () => {
      if (!renderer || !camera) {
        return;
      }
      const nextWidth = container.clientWidth || window.innerWidth;
      const nextHeight = container.clientHeight || window.innerHeight;
      camera.aspect = nextWidth / nextHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(nextWidth, nextHeight);
    };

    window.addEventListener('resize', onResize);

    initialized = true;
  }

  return {
    async preloadAssets() {
      if (typeof window === 'undefined' || typeof document === 'undefined') {
        return;
      }
      await ensureInitialized();
      const snapshots = getSnapshots();
      if (travelView) {
        await travelView.syncFromState(snapshots);
      }
    },

    /**
     * Idempotent per-frame sync from serializable snapshots.
     * @param {object} [snapshots]
     */
    syncFromState(snapshots = getSnapshots()) {
      if (typeof window === 'undefined' || typeof document === 'undefined') {
        return;
      }

      if (!initialized) {
        ensureInitialized()
          .then(() => travelView?.syncFromState(snapshots))
          .catch((err) => {
            console.error('[RenderHost] syncFromState failed', err);
          });
        return;
      }

      const result = travelView?.syncFromState(snapshots);
      if (result && typeof result.catch === 'function') {
        result.catch((err) => {
          console.error('[RenderHost] syncFromState failed', err);
        });
      }
    },

    render() {
      if (typeof window === 'undefined' || typeof document === 'undefined') {
        return;
      }
      if (!renderer || !scene || !camera) {
        return;
      }
      renderer.render(scene, camera);
    },

    /** @internal */
    _getScene() {
      return scene;
    },
  };
}
