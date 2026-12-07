// 2D Optical Raycaster for Heliostat Mirrors, Beam Splitters, Umbra/Penumbra & 4 Target Types

(function (global) {
  const DEG2RAD = Math.PI / 180;
  const EPS = 0.01;

  function raySegmentIntersect(ox, oy, dx, dy, x1, y1, x2, y2) {
    const vx = x2 - x1;
    const vy = y2 - y1;
    const denom = dx * vy - dy * vx;
    if (Math.abs(denom) < 1e-7) return null;

    const qpx = x1 - ox;
    const qpy = y1 - oy;
    const t = (qpx * vy - qpy * vx) / denom;
    const u = (qpx * dy - qpy * dx) / denom;

    if (t > EPS && u >= 0 && u <= 1) {
      return {
        t,
        x: ox + dx * t,
        y: oy + dy * t,
        u
      };
    }
    return null;
  }

  function rayRectIntersect(ox, oy, dx, dy, rx, ry, rw, rh) {
    const edges = [
      [rx, ry, rx + rw, ry],
      [rx + rw, ry, rx + rw, ry + rh],
      [rx + rw, ry + rh, rx, ry + rh],
      [rx, ry + rh, rx, ry]
    ];
    let best = null;
    for (let i = 0; i < 4; i++) {
      const e = edges[i];
      const hit = raySegmentIntersect(ox, oy, dx, dy, e[0], e[1], e[2], e[3]);
      if (hit && (!best || hit.t < best.t)) {
        best = hit;
      }
    }
    return best;
  }

  function rayCircleIntersect(ox, oy, dx, dy, cx, cy, r) {
    const fx = ox - cx;
    const fy = oy - cy;
    const b = 2 * (fx * dx + fy * dy);
    const c = fx * fx + fy * fy - r * r;
    const disc = b * b - 4 * c;
    if (disc < 0) return null;
    const sqrtD = Math.sqrt(disc);
    const t1 = (-b - sqrtD) / 2;
    const t2 = (-b + sqrtD) / 2;
    const t = t1 > EPS ? t1 : t2 > EPS ? t2 : null;
    if (t === null) return null;
    return {
      t,
      x: ox + dx * t,
      y: oy + dy * t
    };
  }

  function getMirrorEndpoints(mirror) {
    const rad = mirror.angle * DEG2RAD;
    const half = (mirror.length || 58) * 0.5;
    const cx = mirror.x;
    const cy = mirror.y;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    return {
      x1: cx - cos * half,
      y1: cy - sin * half,
      x2: cx + cos * half,
      y2: cy + sin * half,
      nx: -sin,
      ny: cos
    };
  }

  function getDefaultRadius(c) {
    if (c.radius) return c.radius;
    if (c.targetType === 'solar') return 28;
    if (c.targetType === 'crystal') return 21;
    if (c.targetType === 'moving') return 24;
    if (c.targetType === 'eclipse') return 24;
    return 26;
  }

  function getMinIntensity(c) {
    if (c.minIntensity !== undefined) return c.minIntensity;
    if (c.targetType === 'crystal') return 0.70;
    return 0.42;
  }

  /**
   * Traces all light rays from active solar sources across mirrors, splitters,
   * obstacles, umbra/penumbra zones, 4 target types, and optional boss targets.
   */
  function traceLightBeams(scene) {
    const {
      sources = [],
      mirrors = [],
      blockers = [],
      umbraZones = [],
      penumbraZones = [],
      collectors = [],
      bossTarget = null,
      sunAngleOffset = 0,
      sunIntensity = 1.0,
      isEclipseWindow = false,
      maxBounces = 12,
      maxDist = 2400
  const api = { raySegmentIntersect, rayRectIntersect, rayCircleIntersect, getMirrorEndpoints };
  if (typeof module !== "undefined") module.exports = api;
})();
