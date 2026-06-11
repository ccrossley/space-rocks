import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createRouteGraph } from './RouteGraph.js';
import { createPathSegment } from './PathSpline.js';
import {
  applyWorldTravelState,
  cloneTravelSnapshot,
  createTravelState,
  syncWorldTravelState,
} from './TravelState.js';
import { createTravelController } from './TravelController.js';

/** @typedef {import('../../docs/contracts/travel.md').TravelSnapshot} TravelSnapshot */

/**
 * Load guidepost_path vertex positions from a GLTF JSON + binary sidecar.
 * @param {string} gltfPath — absolute or relative filesystem path
 * @returns {[number, number, number][]}
 */
export function loadPathVerticesFromGltf(gltfPath) {
  const gltfDir = dirname(gltfPath);
  const gltf = JSON.parse(readFileSync(gltfPath, 'utf8'));

  const guidepostNode = gltf.nodes?.find((node) => node.name === 'guidepost_path');
  if (!guidepostNode || guidepostNode.mesh === undefined) {
    throw new Error(`GLTF missing guidepost_path node: ${gltfPath}`);
  }

  const mesh = gltf.meshes[guidepostNode.mesh];
  const positionAccessorIndex = mesh?.primitives?.[0]?.attributes?.POSITION;
  if (positionAccessorIndex === undefined) {
    throw new Error(`GLTF guidepost_path mesh missing POSITION accessor: ${gltfPath}`);
  }

  const accessor = gltf.accessors[positionAccessorIndex];
  const bufferView = gltf.bufferViews[accessor.bufferView];
  const bufferMeta = gltf.buffers[bufferView.buffer];
  const binPath = join(gltfDir, bufferMeta.uri);
  const bin = readFileSync(binPath);

  const offset = (bufferView.byteOffset ?? 0) + (accessor.byteOffset ?? 0);
  const stride = 12;
  const vertices = [];

  for (let i = 0; i < accessor.count; i += 1) {
    const base = offset + i * stride;
    vertices.push([
      bin.readFloatLE(base),
      bin.readFloatLE(base + 4),
      bin.readFloatLE(base + 8),
    ]);
  }

  return vertices;
}

/**
 * @param {string} graphPath
 * @param {[number, number, number][]} vertices
 */
export function loadRouteGraphFromFile(graphPath, vertices) {
  const levelPathData = JSON.parse(readFileSync(graphPath, 'utf8'));
  return createRouteGraph(levelPathData, vertices.length);
}

/**
 * @param {object} options
 * @param {string} [options.graphPath]
 * @param {string} [options.pathGltfPath]
 * @param {string} options.routeId
 * @param {string} options.pathAssetId
 * @param {import('../core/EventBus.js').EventBus} [options.eventBus]
 * @param {() => object | null} [options.getSaveWorld]
 * @param {[number, number, number][]} [options.vertices] — test injection
 * @param {ReturnType<typeof createRouteGraph>} [options.graph] — test injection
 * @returns {import('../../docs/contracts/services.md').IRoadworkService}
 */
export function createRoadworkService(options) {
  const {
    graphPath,
    pathGltfPath,
    routeId,
    pathAssetId,
    eventBus,
    getSaveWorld,
    vertices: injectedVertices,
    graph: injectedGraph,
  } = options;

  /** @type {[number, number, number][] | null} */
  let vertices = injectedVertices ?? null;

  /** @type {ReturnType<typeof createRouteGraph> | null} */
  let graph = injectedGraph ?? null;

  if (!vertices && pathGltfPath) {
    vertices = loadPathVerticesFromGltf(pathGltfPath);
  }
  if (!graph && graphPath && vertices) {
    graph = loadRouteGraphFromFile(graphPath, vertices);
  }

  if (!vertices || !graph) {
    throw new Error('RoadworkService requires path assets or injected vertices/graph');
  }

  const controller = createTravelController();
  /** @type {TravelSnapshot} */
  const state = createTravelState({
    routeId,
    activePathAssetId: pathAssetId,
  });

  /**
   * @param {{ currentRouteId?: string | null, travelState?: object } | null | undefined} world
   */
  function alignFromSave(world) {
    if (!world) {
      return;
    }
    applyWorldTravelState(state, world, routeId, pathAssetId);
    controller.resetIntentTargets(state);
  }

  alignFromSave(getSaveWorld?.());

  /**
   * @param {number} segmentIndex
   */
  function getSegment(segmentIndex) {
    const [from, to] = graph.getEdge(segmentIndex);
    return createPathSegment(vertices, from, to);
  }

  return {
    tick(dt) {
      if (!state.routeId) {
        return;
      }
      controller.tick(state, dt, graph);
      const world = getSaveWorld?.();
      if (world?.travelState) {
        syncWorldTravelState(state, world);
      }
    },

    getSnapshot() {
      return cloneTravelSnapshot(state);
    },

    startRoute(nextRouteId, seed) {
      if (nextRouteId !== routeId) {
        throw new Error(`Unknown route: ${nextRouteId}`);
      }

      alignFromSave(getSaveWorld?.());

      state.routeId = nextRouteId;
      state.activePathAssetId = pathAssetId;

      eventBus?.emit('travel.routeStarted', {
        routeId: nextRouteId,
        seed: seed ?? getSaveWorld?.()?.routeSeed,
      });
    },

    applyIntent(intentType, payload) {
      controller.applyIntent(intentType, payload);
    },

    /** @internal — sample helpers for render/tests */
    getSegmentAt(segmentIndex) {
      return getSegment(segmentIndex);
    },

    /** @internal */
    getPathVertices() {
      return vertices;
    },

    /** @internal */
    initFromSave(world) {
      alignFromSave(world);
    },
  };
}
