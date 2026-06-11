/**
 * Browser-safe guidepost vertex loader (presentation / client-side spline only).
 * Authoritative travel math stays on the Node host.
 *
 * @param {string} gltfUrl — URL to combined path GLTF
 * @returns {Promise<[number, number, number][]>}
 */
export async function loadPathVerticesFromGltfUrl(gltfUrl) {
  const gltfResponse = await fetch(gltfUrl);
  if (!gltfResponse.ok) {
    throw new Error(`Failed to fetch GLTF: ${gltfUrl} (${gltfResponse.status})`);
  }

  const gltf = await gltfResponse.json();
  const baseUrl = gltfUrl.slice(0, gltfUrl.lastIndexOf('/') + 1);

  const guidepostNode = gltf.nodes?.find((node) => node.name === 'guidepost_path');
  if (!guidepostNode || guidepostNode.mesh === undefined) {
    throw new Error(`GLTF missing guidepost_path node: ${gltfUrl}`);
  }

  const mesh = gltf.meshes[guidepostNode.mesh];
  const positionAccessorIndex = mesh?.primitives?.[0]?.attributes?.POSITION;
  if (positionAccessorIndex === undefined) {
    throw new Error(`GLTF guidepost_path mesh missing POSITION accessor: ${gltfUrl}`);
  }

  const accessor = gltf.accessors[positionAccessorIndex];
  const bufferView = gltf.bufferViews[accessor.bufferView];
  const bufferMeta = gltf.buffers[bufferView.buffer];
  const binUrl = bufferMeta.uri.startsWith('http')
    ? bufferMeta.uri
    : `${baseUrl}${bufferMeta.uri}`;

  const binResponse = await fetch(binUrl);
  if (!binResponse.ok) {
    throw new Error(`Failed to fetch GLTF buffer: ${binUrl} (${binResponse.status})`);
  }

  const bin = new DataView(await binResponse.arrayBuffer());
  const offset = (bufferView.byteOffset ?? 0) + (accessor.byteOffset ?? 0);
  const stride = 12;
  /** @type {[number, number, number][]} */
  const vertices = [];

  for (let i = 0; i < accessor.count; i += 1) {
    const base = offset + i * stride;
    vertices.push([
      bin.getFloat32(base, true),
      bin.getFloat32(base + 4, true),
      bin.getFloat32(base + 8, true),
    ]);
  }

  return vertices;
}
