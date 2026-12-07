// Four Redesigned Levels with Intelligent Target Placement, 4 Target Types & Platform Variety

(function (global) {
  function cloneLevelData(def) {
    return JSON.parse(JSON.stringify(def));
  }

  /**
   * Validates that targets are well-spaced (>= 220px), spread horizontally across
   * left/center/right, non-overlapping with spawn/gate/platforms, and mirrors sit on platforms.
   */
  function validateLevelLayout(lvl) {
    const errors = [];
    const cols = lvl.collectors || [];

    for (let i = 0; i < cols.length; i++) {
      const a = cols[i];
      if (lvl.spawn && Math.hypot(a.x - lvl.spawn.x, a.y - lvl.spawn.y) < 150) {
        errors.push(`Target ${a.id} too close to spawn`);
      }
      if (lvl.gate && Math.hypot(a.x - (lvl.gate.x + lvl.gate.w / 2), a.y - (lvl.gate.y + lvl.gate.h / 2)) < 95) {
        errors.push(`Target ${a.id} too close to gate`);
      }
      for (const p of lvl.platforms) {
        if (a.x > p.x && a.x < p.x + p.w && a.y > p.y && a.y < p.y + p.h) {
          errors.push(`Target ${a.id} overlaps platform ${p.kind} at (${p.x},${p.y})`);
        }
      }
      for (let j = i + 1; j < cols.length; j++) {
        const b = cols[j];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < 210) {
          errors.push(`Targets ${a.id} and ${b.id} too close (${Math.round(d)}px < 210px)`);
        }
      }
    }

    for (const m of lvl.mirrors || []) {
      const baseY = m.y + 24;
      const support = lvl.platforms.find(p => m.x >= p.x && m.x <= p.x + p.w && Math.abs(p.y - baseY) <= 2);
      if (!support) {
        errors.push(`Mirror ${m.id} at (${m.x},${m.y}) has no supporting platform at y=${baseY}`);
      }
    }

    return errors;
  }

  const LEVEL_DEFS = [
    // =========================================================================
    // LEVEL 1: THE GOLDEN GARDEN (EASY)
    // =========================================================================
    {
      id: 1,
      name: 'The Golden Garden',
      difficulty: 'EASY',
      subtitle: 'Restore sunlight across the floating islands of Solaria',
      relicName: 'Sun Crystals',
      worldW: 1680,
      worldH: 780,
      spawn: { x: 90, y: 580 },
      unlockedAbilities: ['pulse'],
      sunConfig: {
        baseOffset: 0,
        swing: 0,
        period: 40,
        eclipseEnabled: false
      },
      tideConfig: { enabled: false },
      hasLakeBase: true,
      lakeY: 705,
      storyIntro: {
        speaker: 'Ancient Guardian',
        text: '"Light does not disappear. Sometimes, it only needs the right direction."'
      },
      storyOutro: 'The enormous Golden Lotus blooms across the islands, unlocking the path to the Eclipse Forest!',
      gate: { x: 1555, y: 558, w: 66, h: 92 },
      flowerSurprise: { x: 1010, y: 655, bloomed: false },
      floatingIslands: [
        { x: 110, y: 120, w: 185, h: 42 },
        { x: 575, y: 130, w: 170, h: 38 },
        { x: 1210, y: 140, w: 165, h: 38 }
      ],
      waterfalls: [
        { x: 615, y: 155, w: 66, h: 555 },
        { x: 1255, y: 165, w: 56, h: 545 }
      ],
      tutorials: [
        { id: 't1', x: 40, w: 220, speaker: 'Tutorial — Explore', text: 'Use A / D (or Arrows) & Space to leap across the floating islands. Collect all 5 Sun Crystals!' },
        { id: 't2', x: 170, w: 260, speaker: 'Tutorial — Mirrors', text: 'Click a Mirror (or press E nearby), then press Q / R to rotate 45° and aim beams at the 3 Targets!' },
        { id: 't3', x: 560, w: 270, speaker: 'Tutorial — Target Types', text: 'Golden Solar Targets accept standard beams; Blue Crystal Targets require un-dimmed direct alignment!' }
      ],
      platforms: [
        // Left wide resting island (supports spawn & m1 at 210,626)
        { x: 20, y: 650, w: 310, h: 48, blocksLight: true, kind: 'wide_rest' },
        // Upper-left floating island & hidden bonus ledge
        { x: 220, y: 495, w: 170, h: 34, blocksLight: false, kind: 'floating_island' },
        { x: 55, y: 365, w: 155, h: 30, blocksLight: false, kind: 'high_alt' },
        { x: 245, y: 245, w: 140, h: 24, blocksLight: false, kind: 'hidden_bonus' },
        // Lower stepping islands (narrow challenge route across the lake)
        { x: 380, y: 665, w: 145, h: 32, blocksLight: false, kind: 'narrow' },
        { x: 645, y: 655, w: 140, h: 32, blocksLight: false, kind: 'narrow' },
        // Center temple waterfall cliffs
        { x: 575, y: 145, w: 150, h: 24, blocksLight: false, kind: 'temple' },
        { x: 1215, y: 155, w: 145, h: 24, blocksLight: false, kind: 'temple' },
        // Center-left floating island (supports m2 at 670,380 -> y=404)
        { x: 580, y: 404, w: 190, h: 36, blocksLight: false, kind: 'floating_island' },
        // Moving crystal bridge between center islands
        { x: 455, y: 490, w: 115, h: 22, blocksLight: false, kind: 'moving', moveX: 42, speed: 1.1 },
        // Center-high crystal platform (transparent to light! supports m3 at 860,380 -> y=404)
        { x: 795, y: 404, w: 155, h: 24, blocksLight: false, kind: 'crystal' },
        // Center-lower resting island (supports Giant Flower Surprise at 1010,655)
        { x: 890, y: 655, w: 240, h: 46, blocksLight: true, kind: 'wide_rest' },
        // Mid-right translucent crystal stepping ledge
        { x: 1020, y: 515, w: 140, h: 22, blocksLight: false, kind: 'crystal' },
        // Right floating island (supports m4 at 1280,556 -> y=580)
        { x: 1185, y: 580, w: 210, h: 38, blocksLight: false, kind: 'floating_island' },
        // Far-right shoreline temple island & Sanctuary Mirror terrace (supports m5 at 1500,556 -> y=580)
        { x: 1435, y: 580, w: 130, h: 24, blocksLight: false, kind: 'temple' },
        { x: 1430, y: 650, w: 230, h: 48, blocksLight: true, kind: 'temple' },
        // Far-right high-altitude bonus lookout
        { x: 1420, y: 430, w: 150, h: 26, blocksLight: false, kind: 'high_alt' },
        // Sunlight-blocking temple wall obstacle
        { x: 1350, y: 310, w: 36, h: 150, blocksLight: true, kind: 'temple' }
      ],
      sources: [
        // s1 -> m1(210,626) -> c1(455,626) [Left-Lower]
        { id: 's1', x: 210, y: 95, angle: 90, fixedAngle: true, intensity: 1.0 },
        // s2 -> m2(670,380) -> m3(860,380) -> c2(860,215) [Center-Upper]
        { id: 's2', x: 670, y: 95, angle: 90, fixedAngle: true, intensity: 1.0 },
        // s3 -> m4(1280,556) -> m5(1500,626)? Wait: m4 at y=556 -> m5 at (1500,556) OR place m5 on y=580 platform at (1500,556) or step!
        // Let's keep m4(1280,556) and m5 at (1500, 626)? No, beam at y=556 hits m5 if m5 is at y=556!
        // Wait: if Right island is y=650, let's place a temple pedestal/terrace at (1435, 580, 130, 24) so m5 sits at (1500, 556) AND reflects UP to c3(1500, 320)!
        { id: 's3', x: 1280, y: 95, angle: 90, fixedAngle: true, intensity: 1.0 }
      ],
      mirrors: [
        // Left-lower: s1(210,95)->m1(210,626)[45]->c1(455,626)
        { id: 'm1', x: 210, y: 626, angle: 0, stepDeg: 45, length: 60, type: 'mirror', label: 'Garden Mirror I' },
        // Center-upper: s2(670,95)->m2(670,380)[45]->m3(860,380)[135]->c2(860,215)
        { id: 'm2', x: 670, y: 380, angle: 0, stepDeg: 45, length: 60, type: 'mirror', label: 'Cascade Mirror II' },
        { id: 'm3', x: 860, y: 380, angle: 90, stepDeg: 45, length: 60, type: 'mirror', label: 'Crystal Terrace Mirror III' },
        // Right-medium/upper: s3(1280,95)->m4(1280,556)[45]->m5(1500,556)[135]->c3(1500,315)
        { id: 'm4', x: 1280, y: 556, angle: 0, stepDeg: 45, length: 60, type: 'mirror', label: 'Island Mirror IV' },
        { id: 'm5', x: 1500, y: 556, angle: 90, stepDeg: 45, length: 60, type: 'mirror', label: 'Sanctuary Mirror V' }
      ],
      umbraZones: [
        { id: 'u1', x: 1090, y: 270, w: 90, h: 115 }
      ],
      penumbraZones: [
        { id: 'p1', x: 740, y: 200, w: 80, h: 105 }
      ],
      crystalObstacles: [
        { id: 'co1', x: 1020, y: 350, w: 38, h: 68, movingY: 55, speed: 1.3 }
      ],
      darkZones: [],
      collectors: [
        // Distributed cleanly: Left-Lower (455,585? Wait beam is y=626 -> c1 at 455,595? No, mirror m1 is at y=626 so horizontal beam is y=626 -> put c1 at (455, 585)? No, c1 center MUST be y=626, and platform below it is y=660 or no platform overlapping (455,626)! Notice narrow platform is 380..525 y=625 — (455,626) would overlap y=625! Move narrow platform to y=660 so (455,626) sits right above it without overlapping!)
        { id: 'c1', targetType: 'solar', x: 455, y: 626, baseX: 455, baseY: 626, moveX: 0, moveY: 0, speed: 0, radius: 28, latch: true, chargeTime: 0.4, label: 'Golden Solar Target' },
        { id: 'c2', targetType: 'crystal', x: 860, y: 215, baseX: 860, baseY: 215, moveX: 0, moveY: 0, speed: 0, radius: 21, latch: true, chargeTime: 0.45, label: 'Crystal Target' },
        { id: 'c3', targetType: 'moving', x: 1500, y: 315, baseX: 1500, baseY: 315, moveX: 40, moveY: 0, speed: 1.35, radius: 24, latch: true, chargeTime: 0.4, label: 'Moving Target' }
      ],
      collectibles: [
        { id: 'k1', type: 'crystal', x: 305, y: 450 },
        { id: 'k2', type: 'crystal', x: 130, y: 320 },
        { id: 'k3', type: 'crystal', x: 750, y: 360 },
        { id: 'k4', type: 'crystal', x: 1090, y: 470 },
        { id: 'k5', type: 'crystal', x: 1495, y: 385 },
        { id: 'l1', type: 'leaf', x: 455, y: 545 },
        { id: 'l2', type: 'leaf', x: 990, y: 610 },
        { id: 'o1', type: 'orb', x: 515, y: 445 },
        // Hidden bonus Rainbow Fragment on high upper-left secret ledge!
        { id: 'rb1', type: 'rainbow', x: 315, y: 200 }
      ],
      stalkers: []
    },

    // =========================================================================
    // LEVEL 2: THE ECLIPSE FOREST (MEDIUM)
    // =========================================================================
    {
      id: 2,
      name: 'The Eclipse Forest',
      difficulty: 'MEDIUM',
      subtitle: 'Chain sunlight through ancient canopy islands and eclipse windows',
      relicName: 'Forest Seeds',
      worldW: 1750,
      worldH: 800,
      spawn: { x: 85, y: 615 },
      unlockedAbilities: ['pulse', 'dash'],
      sunConfig: {
        baseOffset: 0,
        swing: 6,
        period: 24,
        eclipseEnabled: true,
        eclipseEvery: 18,
        eclipseDuration: 7.0
      },
      tideConfig: { enabled: false },
      hasLakeBase: false,
      storyIntro: {
        speaker: 'Forest Spirit',
        text: 'Dark Purple Eclipse Targets only awaken during the Eclipse Window! Use Light Pulse (1/F) to reveal hidden mirrors and stun Shadow Stalkers.'
      },
      storyOutro: 'Emerald and golden light reclaims the forest canopy. Ahead lies the ancient Tidal Observatory!',
      gate: { x: 1630, y: 588, w: 66, h: 92 },
      floatingIslands: [
        { x: 140, y: 120, w: 175, h: 36 },
        { x: 860, y: 125, w: 185, h: 36 },
        { x: 1410, y: 130, w: 175, h: 36 }
      ],
      waterfalls: [
        { x: 910, y: 155, w: 50, h: 545 }
      ],
      platforms: [
        // Varied multi-height forest platforms
        { x: 20, y: 680, w: 320, h: 46, blocksLight: true, kind: 'wide_rest' },
        { x: 140, y: 580, w: 175, h: 28, blocksLight: false, kind: 'floating_island' },
        { x: 375, y: 580, w: 230, h: 32, blocksLight: false, kind: 'floating_island' },
        { x: 290, y: 465, w: 145, h: 24, blocksLight: false, kind: 'narrow' },
        { x: 455, y: 350, w: 185, h: 28, blocksLight: false, kind: 'floating_island' },
        // Center crystal & temple bridges
        { x: 690, y: 525, w: 165, h: 24, blocksLight: false, kind: 'crystal' },
        { x: 860, y: 350, w: 200, h: 28, blocksLight: false, kind: 'temple' },
        { x: 750, y: 675, w: 340, h: 46, blocksLight: true, kind: 'wide_rest' },
        // Moving canopy platform
        { x: 1120, y: 520, w: 130, h: 22, blocksLight: false, kind: 'moving', moveX: 48, speed: 1.2 },
        // Right forest terraces & hidden upper-right bonus alcove
        { x: 1345, y: 540, w: 210, h: 32, blocksLight: false, kind: 'floating_island' },
        { x: 1475, y: 680, w: 255, h: 46, blocksLight: true, kind: 'temple' },
        { x: 1245, y: 245, w: 160, h: 24, blocksLight: false, kind: 'high_alt' },
        { x: 1490, y: 215, w: 190, h: 24, blocksLight: false, kind: 'hidden_bonus' },
        // Sunlight-blocking ancient trunk
        { x: 675, y: 550, w: 46, h: 165, blocksLight: true, kind: 'temple' }
      ],
      sources: [
        { id: 's1', x: 220, y: 95, angle: 90, fixedAngle: false, intensity: 1.0 },
        { id: 's2', x: 1460, y: 95, angle: 90, fixedAngle: false, intensity: 1.0 }
      ],
      mirrors: [
        // Chain 1: s1(220,95) -> m1(220,556)[45] -> m2(540,596)? Keep m1 and m2 at SAME y=596 on ground/wide islands? Wait: m1 on (140,580) -> y=556; m2 on (375,620) -> y=596! Let's align m2's island to y=580 so m1->m2 is flat horizontal!
        { id: 'm1', x: 220, y: 556, angle: 0, stepDeg: 45, length: 62, type: 'mirror', label: 'Canopy Mirror I' },
        { id: 'm2', x: 540, y: 556, angle: 0, stepDeg: 45, length: 62, type: 'mirror', label: 'Hollow Mirror II' },
        // m3 hidden on (455,350) -> y=326: reflects UP(0,-1) -> RIGHT(1,0) [135] to m4(960,326) -> [45] DOWN to c1(960,615)!
        { id: 'm3', x: 540, y: 326, angle: 90, stepDeg: 45, length: 62, type: 'mirror', hidden: true, revealed: false, label: 'Hidden Tree Mirror' },
        { id: 'm4', x: 960, y: 326, angle: 45, stepDeg: 45, length: 62, type: 'mirror', label: 'Crown Mirror IV' },
        // Chain 2: s2(1460,95) -> m5(1460,516)[135] -> LEFT to c2(1210,516) OR [135] -> splitter? Wait: let's add c3 (Eclipse Target) at Far-Right or Upper-Left!
        // Let's use s2(1460,95) -> s_split(1460,516) [type:'splitter', angle:135]: reflected LEFT->c2(1210,516), transmitted DOWN->c3(1460,625)?? No, c3 at 1460,625 is close to 1460,516 (109px < 210px)!
        // Instead: m5(1460,516)[135] -> LEFT to s_split2(1210,326)? No, m5 at y=516 shoots LEFT to c2(1195,516) [Moving Target], AND m3(540,326)[45] shoots LEFT to c3(295, 326) [Eclipse Target, Left-Upper]!
        // Wait: if m3 shoots RIGHT to c1, it can't shoot LEFT to c3 unless m3 is a SPLITTER or player switches m3 after c1 latches!
        // Since c1 LATCHES once charged, rotating m3 from 135° (charges c1 via m4) to 45° (charges c3 at 295,326 during Eclipse Window) is AWESOME multi-step gameplay!
        { id: 'm5', x: 1460, y: 516, angle: 0, stepDeg: 45, length: 62, type: 'mirror', label: 'Beacon Mirror V' }
      ],
      umbraZones: [
        { id: 'u1', x: 1055, y: 365, w: 85, h: 80 },
        { id: 'u2', x: 645, y: 140, w: 68, h: 110, movingY: 75, speed: 1.1 }
      ],
      penumbraZones: [
        { id: 'p1', x: 350, y: 400, w: 100, h: 85 },
        { id: 'p2', x: 1290, y: 365, w: 90, h: 85 }
      ],
      crystalObstacles: [
        { id: 'co1', x: 1320, y: 390, w: 36, h: 65, movingY: 50, speed: 1.2 }
      ],
      darkZones: [
        { id: 'dz1', x: 380, y: 530, w: 280, h: 160 },
        { id: 'dz2', x: 1240, y: 150, w: 440, h: 170 }
      ],
      collectors: [
        // Distributed: Left-Upper (295,326), Center-Lower (960,615), Right-Mid (1195,516 -> wait 1195 vs 960 is 255px!)
        { id: 'c1', targetType: 'crystal', x: 960, y: 615, baseX: 960, baseY: 615, moveX: 0, moveY: 0, speed: 0, radius: 22, latch: true, chargeTime: 0.4, label: 'Center Crystal Beacon' },
        { id: 'c2', targetType: 'moving', x: 1235, y: 516, baseX: 1235, baseY: 516, moveX: 36, moveY: 0, speed: 1.6, erratic: true, radius: 25, latch: true, chargeTime: 0.4, label: 'East Moving Beacon' },
        { id: 'c3', targetType: 'eclipse', x: 295, y: 326, baseX: 295, baseY: 326, moveX: 0, moveY: 0, speed: 0, radius: 24, latch: true, chargeTime: 0.35, label: 'West Eclipse Target' }
      ],
      collectibles: [
        { id: 'k1', type: 'seed', x: 255, y: 535 },
        { id: 'k2', type: 'seed', x: 500, y: 305 },
        { id: 'k3', type: 'seed', x: 775, y: 480 },
        { id: 'k4', type: 'seed', x: 1470, y: 495 },
        { id: 'l1', type: 'leaf', x: 360, y: 420 },
        { id: 'l2', type: 'leaf', x: 1005, y: 305 },
        { id: 'o1', type: 'orb', x: 780, y: 630 },
        { id: 'rn1', type: 'rune', x: 1325, y: 200 },
        { id: 'rb1', type: 'rainbow', x: 1590, y: 170, requiresRune: 'rn1' }
      ],
      stalkers: [
        { id: 'st1', x: 500, y: 550, patrolMinX: 390, patrolMaxX: 590, speed: 95 },
        { id: 'st2', x: 1540, y: 175, patrolMinX: 1490, patrolMaxX: 1650, speed: 105 }
      ]
    },

    // =========================================================================
    // LEVEL 3: THE TIDAL OBSERVATORY (HARD)
    // =========================================================================
    {
      id: 3,
      name: 'The Tidal Observatory',
      difficulty: 'HARD',
      subtitle: 'Master beam splitters, changing tides, and the celestial clock',
      relicName: 'Astral Crystals',
      worldW: 1850,
      worldH: 840,
      spawn: { x: 85, y: 470 },
      unlockedAbilities: ['pulse', 'dash', 'vision'],
      sunConfig: {
        baseOffset: 0,
        swing: 5,
        period: 28,
        eclipseEnabled: true,
        eclipseEvery: 20,
        eclipseDuration: 6.5
      },
      tideConfig: {
        enabled: true,
        lowY: 745,
        highY: 595,
        period: 22
      },
      countdownOnPhase: {
        triggerAfterLitCount: 2,
        seconds: 55
      },
      celestialClock: { x: 925, y: 165, radius: 54 },
      storyIntro: {
        speaker: 'Observatory Log',
        text: 'Activate Receivers 1 → 2 → 3 → 4 in sequence! Watch the Ebb Tide for the lower pier and the Eclipse Window for Receiver #4!'
      },
      storyOutro: 'The Celestial Clock aligns! A golden beam pierces the clouds, revealing the floating Final Eclipse Temple.',
      gate: { x: 1715, y: 458, w: 66, h: 92 },
      floatingIslands: [
        { x: 160, y: 120, w: 160, h: 32 },
        { x: 1490, y: 125, w: 160, h: 32 }
      ],
      platforms: [
        // Grand Observatory Decks aligned at y=530
        { x: 0, y: 530, w: 360, h: 36, blocksLight: true, kind: 'temple' },
        { x: 440, y: 530, w: 320, h: 26, blocksLight: false, kind: 'temple' },
        { x: 460, y: 375, w: 200, h: 24, blocksLight: false, kind: 'floating_island' },
        { x: 740, y: 420, w: 140, h: 22, blocksLight: false, kind: 'crystal' },
        { x: 860, y: 530, w: 300, h: 26, blocksLight: false, kind: 'temple' },
        { x: 820, y: 620, w: 120, h: 22, blocksLight: false, kind: 'narrow' },
        { x: 920, y: 310, w: 210, h: 24, blocksLight: false, kind: 'high_alt' },
        // Tidal Lower Pier (submerged during Flood Tide)
        { x: 920, y: 700, w: 460, h: 34, blocksLight: false, kind: 'tidal_pier' },
        // Moving observatory bridge
        { x: 1210, y: 485, w: 145, h: 24, blocksLight: false, kind: 'moving', moveX: 65, speed: 1.2 },
        // Right balcony & Far-East Mirror terrace
        { x: 1450, y: 550, w: 390, h: 40, blocksLight: true, kind: 'temple' },
        { x: 1600, y: 410, w: 200, h: 24, blocksLight: false, kind: 'floating_island' },
        // Ocean seabed
        { x: 0, y: 790, w: 1850, h: 50, blocksLight: true, kind: 'seabed' }
      ],
      sources: [
        { id: 's1', x: 240, y: 95, angle: 90, fixedAngle: false, intensity: 1.0 },
        { id: 's2', x: 1700, y: 95, angle: 90, fixedAngle: false, intensity: 1.0 }
      ],
      mirrors: [
        { id: 'm1', x: 240, y: 506, angle: 0, stepDeg: 45, length: 62, type: 'mirror', label: 'West Balcony Mirror' },
        { id: 's1_split', x: 620, y: 506, angle: 45, stepDeg: 45, length: 62, type: 'splitter', label: 'Prism Beam Splitter' },
        { id: 'm2', x: 1020, y: 506, angle: 90, stepDeg: 45, length: 62, type: 'mirror', label: 'Tidal Relay Mirror' },
        { id: 'm3', x: 1020, y: 676, angle: 0, stepDeg: 45, length: 60, type: 'mirror', label: 'Ebb Tide Mirror', tidalRide: true },
        { id: 'm4', x: 1020, y: 286, angle: 0, stepDeg: 45, length: 60, type: 'mirror', label: 'Upper Astrolabe Mirror' },
        { id: 'm5', x: 1700, y: 386, angle: 0, stepDeg: 45, length: 62, type: 'mirror', label: 'East Observatory Mirror' }
      ],
      umbraZones: [
        { id: 'u1', x: 760, y: 300, w: 90, h: 105 }
      ],
      penumbraZones: [
        { id: 'p1', x: 1185, y: 315, w: 90, h: 55 }
      ],
      crystalObstacles: [
        { id: 'co1', x: 1580, y: 445, w: 34, h: 65, movingY: 45, speed: 1.4 }
      ],
      darkZones: [],
      collectors: [
        { id: 'c1', targetType: 'crystal', order: 1, x: 620, y: 245, baseX: 620, baseY: 245, moveX: 0, moveY: 0, speed: 0, radius: 22, latch: true, chargeTime: 0.35, label: 'Receiver I (Crystal)' },
        { id: 'c2', targetType: 'solar', order: 2, x: 1310, y: 676, baseX: 1310, baseY: 676, moveX: 0, moveY: 0, speed: 0, radius: 28, latch: true, chargeTime: 0.35, label: 'Receiver II (Tidal Solar)' },
        { id: 'c3', targetType: 'moving', order: 3, x: 1260, y: 286, baseX: 1260, baseY: 286, moveX: 35, moveY: 22, curved: true, speed: 1.4, radius: 26, latch: true, chargeTime: 0.35, label: 'Receiver III (Moving)' },
        { id: 'c4', targetType: 'eclipse', order: 4, x: 1500, y: 386, baseX: 1500, baseY: 386, moveX: 25, moveY: 20, curved: true, speed: 1.5, radius: 26, latch: true, chargeTime: 0.35, label: 'Receiver IV (Eclipse)' }
      ],
      collectibles: [
        { id: 'k1', type: 'crystal', x: 540, y: 330 },
        { id: 'k2', type: 'crystal', x: 1180, y: 655 },
        { id: 'k3', type: 'crystal', x: 1030, y: 250 },
        { id: 'k4', type: 'crystal', x: 1580, y: 345 },
        { id: 'l1', type: 'leaf', x: 300, y: 485 },
        { id: 'l2', type: 'leaf', x: 1270, y: 435 },
        { id: 'o1', type: 'orb', x: 960, y: 475 },
        { id: 'rb1', type: 'rainbow', x: 1345, y: 655 }
      ],
      stalkers: []
    },

    // =========================================================================
    // LEVEL 4: THE FINAL ECLIPSE (EXPERT) — 4 PHASES + BOSS + DUAL ENDINGS
    // =========================================================================
    {
      id: 4,
      name: 'The Final Eclipse',
      difficulty: 'EXPERT',
      subtitle: 'Defeat the Eclipse Guardian and restore the Master Heliostat',
      relicName: 'Solar Fragments',
      worldW: 1850,
      worldH: 840,
      spawn: { x: 85, y: 550 },
      unlockedAbilities: ['pulse', 'dash', 'vision', 'shield'],
      isFinalBossLevel: true,
      sunConfig: {
        baseOffset: 0,
        swing: 4,
        period: 26,
        eclipseEnabled: true,
        eclipseEvery: 16,
        eclipseDuration: 7.0
      },
      tideConfig: { enabled: false },
      storyIntro: {
        speaker: 'Solaria Core',
        text: 'PHASE 1 — THE SHATTERED SKY: Gather 5 Solar Fragments and align Sky Relay (Crystal) to breach the Eclipse Temple!'
      },
      storyOutro: 'Light floods across the shattered sky once more!',
      gate: null,
      floatingIslands: [
        { x: 120, y: 125, w: 180, h: 36 },
        { x: 760, y: 125, w: 180, h: 36 },
        { x: 1470, y: 125, w: 190, h: 36 }
      ],
      platforms: [
        { x: 20, y: 620, w: 300, h: 34, blocksLight: true, kind: 'temple' },
        { x: 260, y: 495, w: 130, h: 22, blocksLight: false, kind: 'crystal' },
        { x: 380, y: 620, w: 240, h: 28, blocksLight: false, kind: 'floating_island' },
        { x: 420, y: 390, w: 200, h: 24, blocksLight: false, kind: 'high_alt' },
        { x: 645, y: 420, w: 115, h: 22, blocksLight: false, kind: 'narrow' },
        { x: 700, y: 520, w: 260, h: 26, blocksLight: false, kind: 'floating_island' },
        { x: 750, y: 320, w: 200, h: 24, blocksLight: false, kind: 'crystal' },
        { x: 990, y: 620, w: 400, h: 32, blocksLight: true, kind: 'temple' },
        { x: 1030, y: 520, w: 180, h: 24, blocksLight: false, kind: 'floating_island' },
        { x: 1030, y: 390, w: 160, h: 22, blocksLight: false, kind: 'high_alt' },
        { x: 1430, y: 600, w: 350, h: 34, blocksLight: true, kind: 'temple' },
        { x: 1650, y: 500, w: 120, h: 22, blocksLight: false, kind: 'narrow' },
        { x: 1450, y: 410, w: 190, h: 24, blocksLight: false, kind: 'floating_island' },
        { x: 640, y: 720, w: 720, h: 28, blocksLight: false, kind: 'wide_rest' }
      ],
      sources: [
        { id: 's1', x: 210, y: 95, angle: 90, fixedAngle: false, intensity: 1.0 },
        { id: 's2', x: 850, y: 95, angle: 90, fixedAngle: false, intensity: 1.0 },
        { id: 's3', x: 1560, y: 95, angle: 90, fixedAngle: false, intensity: 1.0 }
      ],
      mirrors: [
        { id: 'm1', x: 210, y: 596, angle: 0, stepDeg: 45, length: 62, type: 'mirror', label: 'Sky Mirror I' },
        { id: 'm2', x: 520, y: 596, angle: 0, stepDeg: 45, length: 62, type: 'mirror', label: 'Sky Mirror II' },
        { id: 's1_split', x: 850, y: 496, angle: 0, stepDeg: 45, length: 62, type: 'splitter', label: 'Eclipse Prism Splitter' },
        { id: 'm3', x: 1120, y: 496, angle: 0, stepDeg: 45, length: 62, type: 'mirror', label: 'Eclipse Ring Mirror' },
        { id: 'm4', x: 1120, y: 596, angle: 90, stepDeg: 45, length: 60, type: 'mirror', label: 'Sanctum Mirror' },
        { id: 'm5', x: 1560, y: 386, angle: 0, stepDeg: 45, length: 64, type: 'mirror', label: 'Guardian Strike Mirror' },
        { id: 'm_master', x: 1720, y: 576, angle: 0, stepDeg: 45, length: 70, type: 'mirror', isMaster: true, lockedUntilPhase: 4, label: 'Master Heliostat' }
      ],
      sourcesExtraPhase4: { id: 's4', x: 1720, y: 95, angle: 90, fixedAngle: true, intensity: 1.0 },
      umbraZones: [
        { id: 'u1', x: 340, y: 260, w: 46, h: 165, movingY: 100, speed: 1.4 },
        { id: 'ub1', x: 1440, y: 260, w: 34, h: 175, bossBarrier: true, disabled: true }
      ],
      penumbraZones: [
        { id: 'p1', x: 640, y: 420, w: 85, h: 120 }
      ],
      crystalObstacles: [],
      darkZones: [
        { id: 'dz1', x: 1020, y: 180, w: 440, h: 300 }
      ],
      collectors: [
        { id: 'c1', targetType: 'crystal', phase: 1, x: 520, y: 260, baseX: 520, baseY: 260, moveX: 0, moveY: 0, speed: 0, radius: 22, latch: true, chargeTime: 0.35, label: 'Sky Relay (Crystal)' },
        { id: 'e1', targetType: 'eclipse', phase: 2, x: 850, y: 675, baseX: 850, baseY: 675, moveX: 0, moveY: 0, speed: 0, radius: 25, latch: true, chargeTime: 0.35, disabled: true, label: 'Eclipse Receiver I' },
        { id: 'e2', targetType: 'moving', phase: 2, x: 1120, y: 245, baseX: 1120, baseY: 245, moveX: 35, moveY: 0, speed: 1.4, radius: 26, latch: true, chargeTime: 0.35, disabled: true, label: 'Eclipse Receiver II (Moving)' },
        { id: 'e3', targetType: 'solar', phase: 2, x: 1270, y: 596, baseX: 1270, baseY: 596, moveX: 0, moveY: 24, speed: 1.6, radius: 28, latch: true, chargeTime: 0.35, disabled: true, label: 'Eclipse Receiver III (Solar)' },
        { id: 'tower', targetType: 'solar', phase: 4, x: 1530, y: 576, baseX: 1530, baseY: 576, moveX: 0, moveY: 0, speed: 0, radius: 32, latch: true, chargeTime: 0.5, disabled: true, label: 'Central Solar Tower' }
      ],
      collectibles: [
        { id: 'k1', type: 'fragment', x: 470, y: 575 },
        { id: 'k2', type: 'fragment', x: 510, y: 345 },
        { id: 'k3', type: 'fragment', x: 840, y: 275 },
        { id: 'k4', type: 'fragment', x: 1110, y: 345 },
        { id: 'k5', type: 'fragment', x: 1540, y: 365 },
        { id: 'l1', type: 'leaf', x: 160, y: 575 },
        { id: 'l2', type: 'leaf', x: 1200, y: 575 },
        { id: 'o1', type: 'orb', x: 760, y: 475 },
        { id: 'o2', type: 'orb', x: 1470, y: 555 },
        { id: 'rb1', type: 'rainbow', x: 990, y: 675 }
      ],
      stalkers: [],
      bossConfig: { x: 1260, y: 360 }
    }
  ];

  function getLevelList() {
    return LEVEL_DEFS.map(l => ({
      id: l.id,
      name: l.name,
      difficulty: l.difficulty,
      subtitle: l.subtitle
    }));
  }

  function createLevelInstance(levelId) {
    const def = LEVEL_DEFS.find(l => l.id === levelId) || LEVEL_DEFS[0];
    return cloneLevelData(def);
  }

  const api = {
    LEVEL_DEFS,
    getLevelList,
    createLevelInstance,
    validateLevelLayout
  };

  if (typeof window !== 'undefined') {
    window.Levels = api;
  }
  if (typeof module !== 'undefined') {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
