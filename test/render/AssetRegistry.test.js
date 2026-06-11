import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createAssetRegistry } from '../../src/render/AssetRegistry.js';

test('AssetRegistry loadById resolves manifest paths under assets base URL', async () => {
  const registry = createAssetRegistry({ assetsBaseUrl: '/assets/' });
  await registry.loadManifest();

  assert.equal(
    registry.loadById('driftway.sprint0_slice_01.path'),
    '/assets/driftways/sprint0_slice_01/combined_path.gltf',
  );
  assert.equal(
    registry.loadById('ship.merchant.default'),
    '/assets/ships/merchant_default.gltf',
  );
  assert.equal(registry.getEntry('driftway.sprint0_slice_01.graph')?.format, 'json');
});

test('AssetRegistry throws for unknown ids', async () => {
  const registry = createAssetRegistry();
  await registry.loadManifest();
  assert.throws(() => registry.loadById('missing.asset.id'), /Unknown asset id/);
});
