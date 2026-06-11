import { SAVE_VERSION } from './saveVersion.js';
import { migrateSave } from './migrations/index.js';

/**
 * @param {object} save
 * @returns {object}
 */
export function validateSaveShape(save) {
  if (save.saveVersion !== SAVE_VERSION) {
    throw new Error(
      `Save version mismatch: expected ${SAVE_VERSION}, got ${save.saveVersion}`,
    );
  }
  const required = ['meta', 'progression', 'ship', 'crew', 'cargo', 'world'];
  for (const key of required) {
    if (!(key in save)) {
      throw new Error(`Save missing required section: ${key}`);
    }
  }
  return save;
}

/**
 * @param {object} save
 * @returns {object}
 */
export function loadSave(save) {
  const migrated = migrateSave(save);
  return validateSaveShape(migrated);
}

/**
 * @param {object} save
 * @returns {string}
 */
export function serializeSave(save) {
  validateSaveShape(save);
  return JSON.stringify(save);
}

/**
 * @param {string} json
 * @returns {object}
 */
export function deserializeSave(json) {
  return loadSave(JSON.parse(json));
}
