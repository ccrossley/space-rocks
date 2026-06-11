import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import Ajv from 'ajv';
import { createTravelController } from '../../src/roadwork/TravelController.js';
import { createTravelState } from '../../src/roadwork/TravelState.js';
import { createRouteGraph } from '../../src/roadwork/RouteGraph.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const assetsDir = join(__dirname, '../../assets/driftways/sprint0_slice_01');
const graphData = JSON.parse(
  readFileSync(join(assetsDir, 'level_path_data.json'), 'utf8'),
);

test('TravelController advances levelProgress with throttle', () => {
  const graph = createRouteGraph(graphData, 24);
  const controller = createTravelController();
  const state = createTravelState({
    routeId: 'driftway.sprint0_slice_01',
    activePathAssetId: 'driftway.sprint0_slice_01.path',
  });

  controller.applyIntent('accelerate', { held: true });
  controller.tick(state, 1 / 60, graph);

  assert.ok(state.levelProgress > 0, 'levelProgress should advance under throttle');
  assert.ok(state.speed > 0, 'speed should increase under throttle');
});

test('TravelController applyIntent handles all four travel intents', () => {
  const graph = createRouteGraph(graphData, 24);
  const controller = createTravelController();
  const state = createTravelState({
    routeId: 'driftway.sprint0_slice_01',
    activePathAssetId: 'driftway.sprint0_slice_01.path',
    speed: 0.01,
    heading: 0,
  });

  controller.applyIntent('accelerate', { held: true });
  controller.tick(state, 1 / 60, graph);
  const speedAfterAccel = state.speed;
  assert.ok(speedAfterAccel > 0.01);

  controller.applyIntent('accelerate', { held: false });
  controller.applyIntent('brake', { held: true });
  controller.tick(state, 1 / 60, graph);
  assert.ok(state.speed < speedAfterAccel, 'brake should reduce speed');

  const lateralBefore = state.lateralOffset;
  controller.applyIntent('brake', { held: false });
  controller.applyIntent('turnPort', { held: true });
  controller.tick(state, 1 / 30, graph);
  assert.notEqual(state.heading, 0);
  assert.notEqual(state.lateralOffset, lateralBefore);

  const headingAfterPort = state.heading;
  controller.applyIntent('turnPort', { held: false });
  controller.applyIntent('turnStarboard', { held: true });
  controller.tick(state, 1 / 30, graph);
  assert.ok(state.heading < headingAfterPort, 'starboard turn should reduce heading');
});

test('TravelController rejects unknown intents', () => {
  const controller = createTravelController();
  assert.throws(
    () => controller.applyIntent('warp'),
    /Unknown travel intent/,
  );
});
