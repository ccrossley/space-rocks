import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import { newGame } from '../../src/core/save/newGame.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const contractsDir = join(__dirname, '../../docs/contracts');

const ajv = new Ajv2020({ allErrors: true, strict: false });
addFormats(ajv);

const saveSchema = JSON.parse(
  readFileSync(join(contractsDir, 'save-game.json'), 'utf8'),
);

test('newGame() output validates against save-game.json', () => {
  const validate = ajv.compile(saveSchema);
  const save = newGame();

  assert.equal(validate(save), true, JSON.stringify(validate.errors, null, 2));
  assert.equal(save.world.currentRouteId, 'driftway.sprint0_slice_01');
  assert.ok(save.world.travelState);
  assert.equal(save.world.travelState.activePathAssetId, 'driftway.sprint0_slice_01.path');
});

test('newGame() is JSON-serializable', () => {
  const save = newGame();
  const roundTrip = JSON.parse(JSON.stringify(save));
  assert.deepEqual(roundTrip, save);
});
