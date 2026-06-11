/** Sprint 0 default player ship mesh — manifest ID only, never a filesystem path. */
export const DEFAULT_SHIP_ASSET_ID = 'ship.merchant.default';

/**
 * @param {[number, number, number]} a
 * @param {[number, number, number]} b
 * @returns {[number, number, number]}
 */
function cross(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

/**
 * @param {[number, number, number]} v
 * @returns {[number, number, number]}
 */
function normalize(v) {
  const len = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / len, v[1] / len, v[2] / len];
}

/**
 * @param {object} options
 * @param {import('three').Scene} options.scene
 * @param {import('../../docs/contracts/assets.md').IAssetRegistry} options.assetRegistry
 * @param {() => import('../../docs/contracts/services.md').IRoadworkService | null} [options.getRoadwork]
 */
export function createTravelView({ scene, assetRegistry, getRoadwork }) {
  /** @type {import('three').Object3D | null} */
  let pathRoot = null;
  /** @type {import('three').Object3D | null} */
  let shipRoot = null;
  /** @type {string | null} */
  let loadedPathAssetId = null;
  /** @type {Promise<void> | null} */
  let loadPromise = null;
  /** @type {string} */
  let lastTransformKey = '';

  /** @type {typeof import('three') | null} */
  let THREE = null;

  async function ensureThree() {
    if (!THREE) {
      THREE = await import('three');
    }
    return THREE;
  }

  /**
   * @param {string} url
   * @returns {Promise<import('three').Object3D>}
   */
  async function loadGltfScene(url) {
    await ensureThree();
    const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
    const loader = new GLTFLoader();
    return new Promise((resolve, reject) => {
      loader.load(url, (gltf) => resolve(gltf.scene), undefined, reject);
    });
  }

  /**
   * @param {import('../../docs/contracts/travel.md').TravelSnapshot} travel
   */
  async function ensureMeshes(travel) {
    if (!travel?.activePathAssetId) {
      return;
    }

    if (loadedPathAssetId !== travel.activePathAssetId) {
      if (pathRoot) {
        scene.remove(pathRoot);
        pathRoot = null;
      }
      const pathUrl = assetRegistry.loadById(travel.activePathAssetId);
      pathRoot = await loadGltfScene(pathUrl);
      scene.add(pathRoot);
      loadedPathAssetId = travel.activePathAssetId;
    }

    if (!shipRoot) {
      const shipUrl = assetRegistry.loadById(DEFAULT_SHIP_ASSET_ID);
      shipRoot = await loadGltfScene(shipUrl);
      scene.add(shipRoot);
    }
  }

  /**
   * @param {import('../../docs/contracts/travel.md').TravelSnapshot} travel
   */
  function updateShipTransform(travel) {
    if (!shipRoot || !travel) {
      return;
    }

    const transformKey = [
      travel.segmentIndex,
      travel.levelProgress,
      travel.lateralOffset,
      travel.heading,
    ].join('|');

    if (transformKey === lastTransformKey) {
      return;
    }
    lastTransformKey = transformKey;

    const roadwork = getRoadwork?.();
    if (!roadwork?.getSegmentAt) {
      return;
    }

    const segment = roadwork.getSegmentAt(travel.segmentIndex);
    const point = segment.getPointAt(travel.levelProgress);
    const tangent = normalize(segment.getTangentAt(travel.levelProgress));
    const up = [0, 1, 0];
    const right = normalize(cross(tangent, up));
    const offset = travel.lateralOffset ?? 0;

    const x = point[0] + right[0] * offset;
    const y = point[1] + right[1] * offset;
    const z = point[2] + right[2] * offset;

    shipRoot.position.set(x, y, z);
    shipRoot.lookAt(x + tangent[0], y + tangent[1], z + tangent[2]);
  }

  return {
    /**
     * Load GLTF assets when path id changes; update ship transform from roadwork spline.
     * @param {{ phase?: string, travel?: import('../../docs/contracts/travel.md').TravelSnapshot }} snapshots
     */
    async syncFromState(snapshots) {
      const travel = snapshots.travel;
      if (!travel || snapshots.phase !== 'travel') {
        return;
      }

      if (!loadPromise) {
        loadPromise = ensureMeshes(travel).then(() => {
          updateShipTransform(travel);
        }).catch((err) => {
          loadPromise = null;
          throw err;
        });
        return loadPromise;
      }

      await loadPromise;
      updateShipTransform(travel);
    },
  };
}
