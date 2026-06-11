/**
 * Pure JS Catmull-Rom spline sampling (no Three.js).
 * @typedef {[number, number, number]} Vec3
 */

/**
 * @param {Vec3} p0
 * @param {Vec3} p1
 * @param {Vec3} p2
 * @param {Vec3} p3
 * @param {number} t — 0–1 between p1 and p2
 * @returns {Vec3}
 */
export function catmullRomPoint(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;

  return [
    0.5
      * ((2 * p1[0])
        + (-p0[0] + p2[0]) * t
        + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2
        + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5
      * ((2 * p1[1])
        + (-p0[1] + p2[1]) * t
        + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2
        + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
    0.5
      * ((2 * p1[2])
        + (-p0[2] + p2[2]) * t
        + (2 * p0[2] - 5 * p1[2] + 4 * p2[2] - p3[2]) * t2
        + (-p0[2] + 3 * p1[2] - 3 * p2[2] + p3[2]) * t3),
  ];
}

/**
 * @param {Vec3} p0
 * @param {Vec3} p1
 * @param {Vec3} p2
 * @param {Vec3} p3
 * @param {number} t
 * @returns {Vec3}
 */
export function catmullRomTangent(p0, p1, p2, p3, t) {
  const epsilon = 1e-4;
  const t0 = Math.max(0, t - epsilon);
  const t1 = Math.min(1, t + epsilon);
  const a = catmullRomPoint(p0, p1, p2, p3, t0);
  const b = catmullRomPoint(p0, p1, p2, p3, t1);
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const dz = b[2] - a[2];
  const len = Math.hypot(dx, dy, dz) || 1;
  return [dx / len, dy / len, dz / len];
}

/**
 * Spline segment between graph nodes `from` and `to`.
 * @param {Vec3[]} vertices — ordered guidepost positions
 * @param {number} from
 * @param {number} to
 */
export function createPathSegment(vertices, from, to) {
  const count = vertices.length;

  const wrap = (index) => {
    if (count === 0) {
      return 0;
    }
    return ((index % count) + count) % count;
  };

  const p0 = vertices[wrap(from - 1)];
  const p1 = vertices[from];
  const p2 = vertices[to];
  const p3 = vertices[wrap(to + 1)];

  return {
    /**
     * @param {number} levelProgress — 0–1 along this segment
     * @returns {Vec3}
     */
    getPointAt(levelProgress) {
      const t = Math.max(0, Math.min(1, levelProgress));
      return catmullRomPoint(p0, p1, p2, p3, t);
    },

    /**
     * @param {number} levelProgress
     * @returns {Vec3}
     */
    getTangentAt(levelProgress) {
      const t = Math.max(0, Math.min(1, levelProgress));
      return catmullRomTangent(p0, p1, p2, p3, t);
    },
  };
}
