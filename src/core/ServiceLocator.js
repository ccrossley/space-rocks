/** @typedef {import('../../docs/contracts/services.md').ServiceLocator} ServiceLocator */

/**
 * @returns {ServiceLocator}
 */
export function createServiceLocator() {
  /** @type {Map<string, unknown>} */
  const services = new Map();

  return {
    get(name) {
      if (!services.has(name)) {
        throw new Error(`Service not registered: ${name}`);
      }
      return services.get(name);
    },
    register(name, service) {
      if (services.has(name)) {
        throw new Error(`Service already registered: ${name}`);
      }
      services.set(name, service);
    },
    has(name) {
      return services.has(name);
    },
  };
}
