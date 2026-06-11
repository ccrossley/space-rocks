import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv from 'ajv';
import addFormats from 'ajv-formats';

const __dirname = dirname(fileURLToPath(import.meta.url));
const schemaPath = join(__dirname, '../../docs/contracts/ws-host-client.json');

const ajv = new Ajv({ allErrors: true, strict: false });
addFormats(ajv);

/** @type {import('ajv').AnySchema} */
const wsSchema = JSON.parse(readFileSync(schemaPath, 'utf8'));

/** @type {Map<string, import('ajv').ValidateFunction>} */
const validatorsByType = new Map();

for (const defName of Object.keys(wsSchema.$defs)) {
  const def = wsSchema.$defs[defName];
  if (def.properties?.type?.const) {
    validatorsByType.set(def.properties.type.const, ajv.compile({
      ...def,
      $defs: wsSchema.$defs,
    }));
  }
}

/**
 * @param {unknown} message
 * @returns {{ valid: true, message: object, messageType: string } | { valid: false, errors: import('ajv').ErrorObject[] | null | undefined, messageType?: string }}
 */
export function validateMessage(message) {
  if (!message || typeof message !== 'object') {
    return { valid: false, errors: null, messageType: undefined };
  }

  const messageType = /** @type {{ type?: string }} */ (message).type;
  if (!messageType || !validatorsByType.has(messageType)) {
    return { valid: false, errors: null, messageType };
  }

  const validateType = validatorsByType.get(messageType);
  if (!validateType || !validateType(message)) {
    return { valid: false, errors: validateType?.errors ?? null, messageType };
  }

  return {
    valid: true,
    message: /** @type {object} */ (message),
    messageType,
  };
}

/**
 * @param {object} message
 * @returns {boolean}
 */
export function validateOutboundMessage(message) {
  return validateMessage(message).valid;
}

export { wsSchema };
