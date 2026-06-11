import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import Ajv from 'ajv';
import { createRoadworkServiceStub } from '../../src/core/stubs/RoadworkServiceStub.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const contractsDir = join(__dirname, '../../docs/contracts');

const wsSchema = JSON.parse(
  readFileSync(join(contractsDir, 'ws-host-client.json'), 'utf8'),
);

const ajv = new Ajv({ allErrors: true, strict: false });
const travelSnapshotSchema = wsSchema.$defs.TravelSnapshot;

test('RoadworkServiceStub snapshot matches TravelSnapshot schema', () => {
  const validate = ajv.compile(travelSnapshotSchema);
  const snapshot = createRoadworkServiceStub().getSnapshot();

  assert.equal(validate(snapshot), true, JSON.stringify(validate.errors));
  assert.equal(snapshot.routeId, 'driftway.sprint0_slice_01');
});
