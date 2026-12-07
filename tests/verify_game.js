const assert = require('assert');
const L = require('../js/levels.js');
const R = require('../js/raycaster.js');
const E = require('../js/entities.js');

// 1. Validate intelligent target placement, spacing, and grounded mirrors across all 4 levels
for (let id = 1; id <= 4; id++) {
  const lvl = L.createLevelInstance(id);
  const errs = L.validateLevelLayout(lvl);
  assert.strictEqual(errs.length, 0, `Level ${id} layout validation failed: ${errs.join('; ')}`);
}

// 2. Validate 4 target-type optical rules
const crystalDimmed = R.traceLightBeams({
  sources: [{ x: 100, y: 100, angle: 0, fixedAngle: true, intensity: 1 }],
  penumbraZones: [{ x: 150, y: 50, w: 60, h: 100 }],
  collectors: [{ id: 'ct', targetType: 'crystal', x: 300, y: 100 }]
});
assert.strictEqual(crystalDimmed.litCollectorIds.has('ct'), false, 'Crystal target must reject penumbra-dimmed beams');

const eclipseClosed = R.traceLightBeams({
  sources: [{ x: 100, y: 100, angle: 0, fixedAngle: true, intensity: 1 }],
  collectors: [{ id: 'et', targetType: 'eclipse', x: 300, y: 100 }],
  isEclipseWindow: false
});
assert.strictEqual(eclipseClosed.litCollectorIds.has('et'), false, 'Eclipse target must wait outside eclipse window');

const eclipseOpen = R.traceLightBeams({
  sources: [{ x: 100, y: 100, angle: 0, fixedAngle: true, intensity: 1 }],
  collectors: [{ id: 'et', targetType: 'eclipse', x: 300, y: 100 }],
  isEclipseWindow: true
});
assert.strictEqual(eclipseOpen.litCollectorIds.has('et'), true, 'Eclipse target must activate inside eclipse window');

// 3. Verify all 4 levels' optical puzzle chains solve cleanly
function checkOptics(lvlId, mirrorAngles, opts = {}) {
  const lvl = L.createLevelInstance(lvlId);
  for (const m of lvl.mirrors) {
    if (mirrorAngles[m.id] !== undefined) m.angle = mirrorAngles[m.id];
    if (m.hidden) m.revealed = true;
  }
  if (opts.enablePhase2) for (const c of lvl.collectors) if (c.phase === 2) c.disabled = false;
  if (opts.enablePhase4) {
    lvl.sources.push(lvl.sourcesExtraPhase4);
    for (const c of lvl.collectors) if (c.phase === 4) c.disabled = false;
  }
  return R.traceLightBeams({
    sources: lvl.sources,
    mirrors: lvl.mirrors,
    blockers: [...lvl.platforms.filter(p => p.blocksLight), ...(lvl.crystalObstacles || [])],
    umbraZones: lvl.umbraZones.filter(u => !u.disabled),
    penumbraZones: lvl.penumbraZones,
    collectors: lvl.collectors.filter(c => !c.disabled),
    isEclipseWindow: true,
    bossTarget: opts.bossTarget || null
  });
}

assert.deepStrictEqual([...checkOptics(1, { m1: 45, m2: 45, m3: 135, m4: 45, m5: 135 }).litCollectorIds].sort(), ['c1', 'c2', 'c3']);
assert.deepStrictEqual([...checkOptics(2, { m1: 45, m2: 135, m3: 135, m4: 45, m5: 135 }).litCollectorIds].sort(), ['c1', 'c2']);
assert.ok(checkOptics(2, { m1: 45, m2: 135, m3: 45 }).litCollectorIds.has('c3'));
assert.deepStrictEqual([...checkOptics(3, { m1: 45, s1_split: 135, m2: 45, m3: 45 }).litCollectorIds].sort(), ['c1', 'c2']);
assert.deepStrictEqual([...checkOptics(3, { m1: 45, s1_split: 135, m2: 135, m4: 135, m5: 135 }).litCollectorIds].sort(), ['c1', 'c3', 'c4']);
assert.ok(checkOptics(4, { m1: 45, m2: 135 }).litCollectorIds.has('c1'));
assert.deepStrictEqual([...checkOptics(4, { m1: 45, m2: 135, s1_split: 45, m3: 135 }, { enablePhase2: true }).litCollectorIds].sort(), ['c1', 'e1', 'e2']);
assert.deepStrictEqual([...checkOptics(4, { m1: 45, m2: 135, s1_split: 45, m3: 45, m4: 45 }, { enablePhase2: true }).litCollectorIds].sort(), ['c1', 'e1', 'e3']);
assert.strictEqual(checkOptics(4, { m5: 135 }, { bossTarget: { active: true, x: 1260, y: 386, radius: 46 } }).bossHitCount, 1);
assert.ok(checkOptics(4, { m_master: 135 }, { enablePhase4: true }).litCollectorIds.has('tower'));

// 4. Verify entity updates
const p = new E.Player(90, 580);
const boss = new E.EclipseGuardianBoss({ x: 1260, y: 360 });
boss.active = true;
boss.update(0.016, p, []);

console.log('All verification tests passed!');
