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
    } = scene;

    const segments = [];
    const litCollectorIds = new Set();
    const litMirrorIds = new Set();
    const impacts = [];
    let bossHitCount = 0;

    for (const c of collectors) {
      c.lit = false;
      c.litIntensity = 0;
      c.feedback = null;
    }

    if (sunIntensity <= 0.05) {
      return { segments, litCollectorIds, litMirrorIds, impacts, bossHitCount };
    }

    const queue = [];
    for (const src of sources) {
      if (src.active === false) continue;
      const baseAngle = src.fixedAngle ? src.angle : src.angle + sunAngleOffset;
      const rad = baseAngle * DEG2RAD;
      queue.push({
        ox: src.x,
        oy: src.y,
        dx: Math.cos(rad),
        dy: Math.sin(rad),
        intensity: (src.intensity || 1.0) * sunIntensity,
        depth: 0,
        lastMirrorId: null,
        color: src.color || '#ffd166'
      });
    }

    let safety = 0;
    while (queue.length > 0 && safety < 96) {
      safety++;
      const ray = queue.shift();
      if (ray.depth > maxBounces || ray.intensity < 0.15) continue;

      let bestHit = null;

      // 1. Mirrors & Splitters
      for (const m of mirrors) {
        if (m.hidden && !m.revealed) continue;
        if (m.id === ray.lastMirrorId) continue;
        const ep = getMirrorEndpoints(m);
        const hit = raySegmentIntersect(ray.ox, ray.oy, ray.dx, ray.dy, ep.x1, ep.y1, ep.x2, ep.y2);
        if (hit && (!bestHit || hit.t < bestHit.t)) {
          bestHit = { kind: 'mirror', t: hit.t, x: hit.x, y: hit.y, obj: m, ep };
        }
      }

      // 2. Solid blockers (walls, opaque platforms, moving crystal obstacles)
      for (const b of blockers) {
        if (b.blocksLight === false || b.disabled) continue;
        const hit = rayRectIntersect(ray.ox, ray.oy, ray.dx, ray.dy, b.x, b.y, b.w, b.h);
        if (hit && (!bestHit || hit.t < bestHit.t)) {
          bestHit = { kind: 'blocker', t: hit.t, x: hit.x, y: hit.y, obj: b };
        }
      }

      // 3. Umbra zones (complete beam block)
      for (const u of umbraZones) {
        if (u.disabled) continue;
        const hit = rayRectIntersect(ray.ox, ray.oy, ray.dx, ray.dy, u.x, u.y, u.w, u.h);
        if (hit && (!bestHit || hit.t < bestHit.t)) {
          bestHit = { kind: 'umbra', t: hit.t, x: hit.x, y: hit.y, obj: u };
        }
      }

      // 4. Collectors / Targets
      for (const c of collectors) {
        if (c.disabled) continue;
        const hit = rayCircleIntersect(ray.ox, ray.oy, ray.dx, ray.dy, c.x, c.y, getDefaultRadius(c));
        if (hit && (!bestHit || hit.t < bestHit.t)) {
          bestHit = { kind: 'collector', t: hit.t, x: hit.x, y: hit.y, obj: c };
        }
      }

      // 5. Boss Target
      if (bossTarget && bossTarget.active) {
        const hit = rayCircleIntersect(
          ray.ox, ray.oy, ray.dx, ray.dy,
          bossTarget.x, bossTarget.y, bossTarget.radius || 38
        );
        if (hit && (!bestHit || hit.t < bestHit.t)) {
          bestHit = { kind: 'boss', t: hit.t, x: hit.x, y: hit.y, obj: bossTarget };
        }
      }

      const endX = bestHit ? bestHit.x : ray.ox + ray.dx * maxDist;
      const endY = bestHit ? bestHit.y : ray.oy + ray.dy * maxDist;
      const segDist = bestHit ? bestHit.t : maxDist;

      // Penumbra attenuation (50% reduction)
      let segIntensity = ray.intensity;
      let inPenumbra = false;
      for (const p of penumbraZones) {
        if (p.disabled) continue;
        const phit = rayRectIntersect(ray.ox, ray.oy, ray.dx, ray.dy, p.x, p.y, p.w, p.h);
        if (phit && phit.t < segDist) {
          segIntensity *= 0.5;
          inPenumbra = true;
        }
      }

      segments.push({
        x1: ray.ox,
        y1: ray.oy,
        x2: endX,
        y2: endY,
        intensity: segIntensity,
        inPenumbra,
        color: inPenumbra ? '#e59f4b' : ray.color,
        depth: ray.depth
      });

      if (!bestHit) continue;

      if (bestHit.kind === 'mirror') {
        const m = bestHit.obj;
        litMirrorIds.add(m.id);
        let nx = bestHit.ep.nx;
        let ny = bestHit.ep.ny;
        const dot = ray.dx * nx + ray.dy * ny;
        if (dot > 0) {
          nx = -nx;
          ny = -ny;
        }
        const dDotN = ray.dx * nx + ray.dy * ny;
        const rx = ray.dx - 2 * dDotN * nx;
        const ry = ray.dy - 2 * dDotN * ny;
        const len = Math.hypot(rx, ry) || 1;

        queue.push({
          ox: bestHit.x + (rx / len) * 0.5,
          oy: bestHit.y + (ry / len) * 0.5,
          dx: rx / len,
          dy: ry / len,
          intensity: segIntensity * 0.96,
          depth: ray.depth + 1,
          lastMirrorId: m.id,
          color: ray.color
        });

        if (m.type === 'splitter') {
          queue.push({
            ox: bestHit.x + ray.dx * 1.5,
            oy: bestHit.y + ray.dy * 1.5,
            dx: ray.dx,
            dy: ray.dy,
            intensity: segIntensity * 0.90,
            depth: ray.depth + 1,
            lastMirrorId: m.id,
            color: '#9bf6ff'
          });
        }
      } else if (bestHit.kind === 'umbra' || bestHit.kind === 'blocker') {
        if (ray.depth >= 1) {
          impacts.push({ x: bestHit.x, y: bestHit.y, kind: 'blocked' });
        }
      } else if (bestHit.kind === 'collector') {
        const c = bestHit.obj;
        const minReq = getMinIntensity(c);
        c.litIntensity = Math.max(c.litIntensity || 0, segIntensity);

        if (c.targetType === 'eclipse' && !isEclipseWindow) {
          c.feedback = 'wait_window';
          impacts.push({ x: bestHit.x, y: bestHit.y, kind: 'wait_window' });
        } else if (segIntensity < minReq) {
          c.feedback = 'dimmed';
          impacts.push({ x: bestHit.x, y: bestHit.y, kind: 'dimmed' });
        } else {
          c.lit = true;
          c.feedback = 'charged';
          litCollectorIds.add(c.id);
          impacts.push({ x: bestHit.x, y: bestHit.y, kind: 'lit' });
        }
      } else if (bestHit.kind === 'boss') {
        if (segIntensity >= 0.45 && ray.depth >= 1) {
          bossHitCount++;
          impacts.push({ x: bestHit.x, y: bestHit.y, kind: 'lit' });
        }
      }
    }

    return { segments, litCollectorIds, litMirrorIds, impacts, bossHitCount };
  }

  const api = {
    raySegmentIntersect,
    rayRectIntersect,
    rayCircleIntersect,
    getMirrorEndpoints,
    getDefaultRadius,
    traceLightBeams
  };

  if (typeof window !== 'undefined') {
    window.Raycaster = api;
  }
  if (typeof module !== 'undefined') {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
