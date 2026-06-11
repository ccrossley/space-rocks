import { SAVE_VERSION } from '../saveVersion.js';

/**
 * @param {object} save
 * @returns {object}
 */
export function migrateSave(save) {
  const version = save.saveVersion ?? 0;
  if (version === SAVE_VERSION) {
    return save;
  }
  if (version > SAVE_VERSION) {
    throw new Error(`Save version ${version} is newer than supported ${SAVE_VERSION}`);
  }
  throw new Error(`No migration from save version ${version} to ${SAVE_VERSION}`);
}
