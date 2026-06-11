import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import Ajv from 'ajv';
import { createRoadworkService } from '../../src/roadwork/index.js';
import { newGame } from '../../src/core/save/newGame.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const projectRoot = join(__dirname, '../..');
const sliceDir = join(projectRoot, 'assets/driftways/sprint0_slice_01');
const contractsDir = join(projectRoot, 'docs/contracts');

const wsSchema = JSON.parse(
  readFileSync(join(contractsDir, 'ws-host-client.json'), 'utf8'),
);
const ajv = new Ajv({ allErrors: true, strict: false });
const travelSnapshotSchema = wsSchema.$defs.TravelSnapshot;
const validateSnapshot = ajv.compile(travelSnapshotSchema);

const ROUTE_ID = 'driftway.sprint0_slice_01';
const PATH_ASSET_ID = 'driftway.sprint0_slice_01.path';

/**
 * @param {object} [save]
 */
function createService(save = newGame()) {
  return createRoadworkService({
    graphPath: join(sliceDir, 'level_path_data.json'),
    pathGltfPath: join(sliceDir, 'combined_path.gltf'),
    routeId: ROUTE_ID,
    pathAssetId: PATH_ASSET_ID,
    getSaveWorld: () => save.world,
  });
}

test('RoadworkService getSnapshot validates against TravelSnapshot schema', () => {
  const service = createService();
  const snapshot = service.getSnapshot();

  assert.equal(validateSnapshot(snapshot), true, JSON.stringify(validateSnapshot.errors));
  assert.equal(snapshot.routeId, ROUTE_ID);
  assert.equal(snapshot.activePathAssetId, PATH_ASSET_ID);
});

test('RoadworkService tick advances levelProgress with accelerate intent', () => {
  const service = createService();
  service.startRoute(ROUTE_ID);

  const before = service.getSnapshot().levelProgress;
  service.applyIntent('accelerate', { held: true });
  service.tick(1 / 60);
  const after = service.getSnapshot().levelProgress;

  assert.ok(after > before, 'levelProgress should advance when throttle is held');
});

test('RoadworkService applyIntent handles all four travel intents', () => {
  const service = createService();
  service.startRoute(ROUTE_ID);

  service.applyIntent('accelerate', { held: true });
  service.tick(1 / 60);
  assert.ok(service.getSnapshot().speed > 0);

  service.applyIntent('accelerate', { held: false });
  service.applyIntent('brake', { held: true });
  const speedBeforeBrake = service.getSnapshot().speed;
  service.tick(1 / 60);
  assert.ok(service.getSnapshot().speed < speedBeforeBrake);

  service.applyIntent('brake', { held: false });
  service.applyIntent('turnPort', { held: true });
  service.tick(1 / 30);
  const headingAfterPort = service.getSnapshot().heading;
  assert.notEqual(headingAfterPort, 0);

  service.applyIntent('turnPort', { held: false });
  service.applyIntent('turnStarboard', { held: true });
  service.tick(1 / 30);
  assert.ok(service.getSnapshot().heading < headingAfterPort);
});

test('RoadworkService aligns with save world travel fields on init', () => {
  const save = newGame();
  save.world.travelState.levelProgress = 0.25;
  save.world.travelState.speed = 0.0005;
  save.world.travelState.heading = 0.5;
  save.world.travelState.segmentIndex = 2;

  const service = createService(save);
  const snapshot = service.getSnapshot();

  assert.equal(snapshot.levelProgress, 0.25);
  assert.equal(snapshot.speed, 0.0005);
  assert.equal(snapshot.heading, 0.5);
  assert.equal(snapshot.segmentIndex, 2);
});

test('RoadworkService syncs tick updates back into save world', () => {
  const save = newGame();
  const service = createService(save);

  service.applyIntent('accelerate', { held: true });
  service.tick(1 / 60);

  assert.ok(save.world.travelState.levelProgress > 0);
  assert.equal(save.world.travelState.levelProgress, service.getSnapshot().levelProgress);
});

test('RoadworkService loads guidepost vertices from sprint0 GLTF', () => {
  const service = createService();
  const vertices = service.getPathVertices();

  assert.equal(vertices.length, 24);
  assert.ok(Array.isArray(vertices[0]) && vertices[0].length === 3);
});

test('RoadworkService samples spline along active segment', () => {
  const service = createService();
  const segment = service.getSegmentAt(0);
  const start = segment.getPointAt(0);
  const mid = segment.getPointAt(0.5);
  const tangent = segment.getTangentAt(0.25);

  assert.notDeepEqual(start, mid);
  assert.equal(tangent.length, 3);
  assert.ok(Math.abs(Math.hypot(tangent[0], tangent[1], tangent[2]) - 1) < 1e-5);
});
