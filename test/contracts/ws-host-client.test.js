import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import Ajv from 'ajv';
import addFormats from 'ajv-formats';

const __dirname = dirname(fileURLToPath(import.meta.url));
const contractsDir = join(__dirname, '../../docs/contracts');

const ajv = new Ajv({ allErrors: true, strict: false });
addFormats(ajv);

function loadSchema(filename) {
  const raw = readFileSync(join(contractsDir, filename), 'utf8');
  return JSON.parse(raw);
}

const wsSchema = loadSchema('ws-host-client.json');
const saveSchema = loadSchema('save-game.json');

const travelSnapshotSchema = wsSchema.$defs.TravelSnapshot;

test('StateSync validates with travel snapshot', () => {
  const validate = ajv.compile({
    ...wsSchema.$defs.StateSync,
    $defs: wsSchema.$defs,
  });

  const message = {
    type: 'StateSync',
    tick: 0,
    phase: 'travel',
    ship: { hull: { current: 100, max: 100 }, fuel: { current: 50, max: 100 } },
    encounter: null,
    travel: {
      routeId: 'driftway.sprint0_slice_01',
      segmentIndex: 0,
      levelProgress: 0,
      lateralOffset: 0,
      speed: 0,
      heading: 0,
      activePathAssetId: 'driftway.sprint0_slice_01.path',
    },
  };

  assert.equal(validate(message), true, JSON.stringify(validate.errors));
});

test('TravelSnapshot schema rejects missing fields', () => {
  const validate = ajv.compile(travelSnapshotSchema);
  assert.equal(validate({ routeId: 'x' }), false);
});

test('PlayerIntent with travel payload validates', () => {
  const validate = ajv.compile({
    ...wsSchema.$defs.PlayerIntent,
    $defs: wsSchema.$defs,
  });

  const message = {
    type: 'PlayerIntent',
    playerId: 'p1',
    intentType: 'accelerate',
    payload: { held: true },
  };

  assert.equal(validate(message), true, JSON.stringify(validate.errors));
});
