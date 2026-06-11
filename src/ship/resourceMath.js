/**
 * @param {number} value
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

/**
 * Apply a delta to a resource with [0, max] bounds.
 * @param {number} current
 * @param {number} amount
 * @param {number} max
 * @returns {number}
 */
export function applyBoundedDelta(current, amount, max) {
  return clamp(current + amount, 0, max);
}

/**
 * Apply a delta to a resource with minimum 0 and no upper cap.
 * @param {number} current
 * @param {number} amount
 * @returns {number}
 */
export function applyMinZeroDelta(current, amount) {
  return Math.max(0, current + amount);
}
