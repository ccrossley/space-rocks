import { createRouteGraph } from '../roadwork/RouteGraph.js';
import { createPathSegment } from '../roadwork/PathSpline.js';
import { loadPathVerticesFromGltfUrl } from '../roadwork/gltfPathLoader.js';

/**
 * Read-only spline for client render (not authoritative simulation).
 *
 * @param {object} options
 * @param {string} options.graphUrl
 * @param {string} options.pathGltfUrl
 * @returns {Promise<{ getSegmentAt: (segmentIndex: number) => ReturnType<typeof createPathSegment> }>}
 */
export async function createPresentationSpline({ graphUrl, pathGltfUrl }) {
  const [graphData, vertices] = await Promise.all([
    fetch(graphUrl).then((response) => {
      if (!response.ok) {
        throw new Error(`Failed to fetch route graph: ${graphUrl}`);
      }
      return response.json();
    }),
    loadPathVerticesFromGltfUrl(pathGltfUrl),
  ]);

  const graph = createRouteGraph(graphData, vertices.length);

  return {
    getSegmentAt(segmentIndex) {
      const [from, to] = graph.getEdge(segmentIndex);
      return createPathSegment(vertices, from, to);
    },
  };
}
