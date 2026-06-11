/**
 * Route graph from level_path_data.json edge list.
 * @param {{ edges: [number, number][] }} levelPathData
 * @param {number} vertexCount — guidepost vertex count for bounds checks
 */
export function createRouteGraph(levelPathData, vertexCount) {
  const edges = levelPathData.edges;

  if (!Array.isArray(edges) || edges.length === 0) {
    throw new Error('RouteGraph requires a non-empty edges array');
  }

  for (let i = 0; i < edges.length; i += 1) {
    const edge = edges[i];
    if (!Array.isArray(edge) || edge.length !== 2) {
      throw new Error(`RouteGraph edge ${i} must be a [from, to] pair`);
    }
    const [from, to] = edge;
    if (!Number.isInteger(from) || !Number.isInteger(to) || from < 0 || to < 0) {
      throw new Error(`RouteGraph edge ${i} has invalid node indices`);
    }
    if (from >= vertexCount || to >= vertexCount) {
      throw new Error(
        `RouteGraph edge ${i} references node outside vertex count (${vertexCount})`,
      );
    }
  }

  return {
    /** @returns {number} */
    getEdgeCount() {
      return edges.length;
    },

    /**
     * @param {number} index
     * @returns {[number, number]}
     */
    getEdge(index) {
      if (index < 0 || index >= edges.length) {
        throw new Error(`RouteGraph edge index out of range: ${index}`);
      }
      return edges[index];
    },
  };
}
