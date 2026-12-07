// Core Game Engine: Physics, Optics Loop, Abilities, Tides, Boss & Persistence

(function (global) {
  const SAVE_KEY = 'eclipse_heliostat_save_v1';

  const ABILITIES = {
    pulse: { id: 'pulse', name: 'Light Pulse', cooldown: 6.0, cost: 10 },
    dash: { id: 'dash', name: 'Solar Dash', cooldown: 3.5, cost: 12 },
    vision: { id: 'vision', name: 'Mirror Vision', cooldown: 8.0, cost: 10 },
    shield: { id: 'shield', name: 'Eclipse Shield', cooldown: 7.0, cost: 15 }
  };

  class GameEngine {
    constructor(canvas, audio, renderer, ui) {
      this.canvas = canvas;
      this.audio = audio;
      this.renderer = renderer;
      this.ui = ui;

      this.saveData = this.loadSave();
      this.settings = this.saveData.settings;

      this.running = false;
      this.paused = false;
      this.rafId = null;
      this.lastTs = 0;

      this.keys = {};
      this.state = null;
      this.selectedAbility = 'pulse';

      this._bindInputs();
    }

    loadSave() {
      const defaults = {
        character: 'boy',
        unlockedLevel: 1,
        bestByLevel: {},
        endingSeen: null,
        settings: {
          musicVol: 65,
          sfxVol: 80,
          highParticles: true,
          showAngles: true,
          forceTouch: false,
          unlockAll: false
        }
      };
      try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (!raw) return defaults;
        const parsed = JSON.parse(raw);
        return {
          ...defaults,
          ...parsed,
          settings: { ...defaults.settings, ...(parsed.settings || {}) }
        };
      } catch (e) {
        return defaults;
      }
    }

    persistSave() {
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify(this.saveData));
      } catch (e) {}
    }

    resetSave() {
      localStorage.removeItem(SAVE_KEY);
      this.saveData = this.loadSave();
      this.settings = this.saveData.settings;
      this.persistSave();
    }

    startLevel(levelId) {
      const lvl = window.Levels.createLevelInstance(levelId);
      const { Player, ParticleSystem, ShadowStalker, EclipseGuardianBoss } = window.Entities;

      const player = new Player(lvl.spawn.x, lvl.spawn.y);
      const particles = new ParticleSystem();
      particles.initAmbient(lvl.id, lvl.worldW, lvl.worldH, this.settings.highParticles);

      const stalkers = (lvl.stalkers || []).map(s => new ShadowStalker(s));
      const boss = lvl.bossConfig ? new EclipseGuardianBoss(lvl.bossConfig) : null;

      // Save base positions for moving platforms & umbra zones
      for (const p of lvl.platforms) {
        p.baseX = p.x;
        p.baseY = p.y;
      }
      for (const u of lvl.umbraZones) {
        u.baseX = u.x;
        u.baseY = u.y;
      }
      for (const co of lvl.crystalObstacles || []) {
        co.baseX = co.x;
        co.baseY = co.y;
      }
      for (const m of lvl.mirrors) {
        m.baseY = m.y;
      }

      this.state = {
        level: lvl,
        character: this.saveData.character || 'boy',
        player,
        particles,
        stalkers,
        boss,
        time: 0,
        elapsed: 0,
        sunPhaseNorm: 0.25,
        sunAngleOffset: 0,
        sunIntensity: 1.0,
        eclipseDim: 0,
        tideY: lvl.tideConfig && lvl.tideConfig.enabled ? lvl.tideConfig.lowY : lvl.worldH + 200,
        isFloodTide: false,
        selectedMirrorId: lvl.mirrors[0] ? lvl.mirrors[0].id : null,
        rayResult: null,
        previewSegments: [],
        cooldowns: { pulse: 0, dash: 0, vision: 0, shield: 0 },
        collectedRelics: 0,
        totalRelics: lvl.collectibles.filter(c => ['crystal', 'seed', 'fragment'].includes(c.type)).length,
        collectedLeaves: 0,
        collectedRainbows: 0,
        collectedRunes: new Set(),
        combo: 1,
        score: 0,
        gateOpen: false,
        nextExpectedOrder: lvl.id === 3 ? 1 : null,
        countdownActive: false,
        countdownTimer: 0,
        phase: 1, // Used in Level 4 (1..4)
        phase2EnergyDrain: false,
        shownTutorials: new Set(),
        storyTimer: 0,
        camera: { x: 0, y: 0 },
        shakeTimer: 0,
        shakeX: 0,
        shakeY: 0,
        settings: this.settings,
        completed: false,
        failed: false
      };

      this.selectedAbility = lvl.unlockedAbilities[0] || 'pulse';
      this.paused = false;
      this.running = true;

      this.audio.setMusicVolume(this.settings.musicVol / 100);
      this.audio.setSfxVolume(this.settings.sfxVol / 100);
      this.audio.startAmbience(lvl.id);

      this.showStory(lvl.storyIntro.speaker, lvl.storyIntro.text, 6.0);
      this.ui.onLevelStart(this.state, this.selectedAbility);

      if (this.rafId) cancelAnimationFrame(this.rafId);
      this.lastTs = performance.now();
      this.rafId = requestAnimationFrame(ts => this._loop(ts));
    }

    stopGame() {
      this.running = false;
      this.paused = false;
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      this.audio.stopAmbience();
    }

    togglePause(forceVal = null) {
      if (!this.running || !this.state || this.state.completed || this.state.failed) return;
      this.paused = forceVal !== null ? forceVal : !this.paused;
      this.ui.setPaused(this.paused);
    }

    showStory(speaker, text, duration = 5.0) {
      if (!this.state) return;
      this.state.storyTimer = duration;
      this.ui.showStoryBanner(speaker, text);
    }

    _loop(ts) {
      if (!this.running) return;
      const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
      this.lastTs = ts;

      if (!this.paused && !this.state.completed && !this.state.failed) {
        this._update(dt);
      }

      this.renderer.renderGame(this.state);
      this.ui.updateHud(this.state, this.selectedAbility);

      this.rafId = requestAnimationFrame(nextTs => this._loop(nextTs));
    }

    _update(dt) {
      const s = this.state;
      const lvl = s.level;
      const p = s.player;

      s.time += dt;
      s.elapsed += dt;

      // Story banner timer
      if (s.storyTimer > 0) {
        s.storyTimer -= dt;
        if (s.storyTimer <= 0) this.ui.hideStoryBanner();
      }

      // Cooldowns & timers
      for (const k of Object.keys(s.cooldowns)) {
        if (s.cooldowns[k] > 0) s.cooldowns[k] = Math.max(0, s.cooldowns[k] - dt);
      }
      if (p.invulnTimer > 0) p.invulnTimer -= dt;
      if (p.dashTimer > 0) p.dashTimer -= dt;
      if (p.shieldTimer > 0) p.shieldTimer -= dt;
      if (p.pulseTimer > 0) p.pulseTimer -= dt;
      if (p.visionTimer > 0) p.visionTimer -= dt;

      // Screen shake
      if (s.shakeTimer > 0) {
        s.shakeTimer -= dt;
        s.shakeX = (Math.random() - 0.5) * 9;
        s.shakeY = (Math.random() - 0.5) * 9;
      } else {
        s.shakeX = 0;
        s.shakeY = 0;
      }

      // 1. Dynamic Sunlight & Eclipse System
      const sc = lvl.sunConfig;
      s.sunPhaseNorm = (s.time / (sc.period || 30)) % 1;
      s.sunAngleOffset = sc.swing ? Math.sin(s.sunPhaseNorm * Math.PI * 2) * sc.swing : 0;

      let isEclipse = false;
      if (sc.eclipseEnabled && sc.eclipseEvery) {
        const cyc = s.time % sc.eclipseEvery;
        if (cyc > sc.eclipseEvery - sc.eclipseDuration) {
          isEclipse = true;
          s.eclipseDim = Math.min(1, s.eclipseDim + dt * 1.8);
        } else {
          s.eclipseDim = Math.max(0, s.eclipseDim - dt * 1.5);
        }
      } else {
        s.eclipseDim = 0;
      }
      s.sunIntensity = isEclipse
        ? 0.25
        : (sc.swing === 0 && !sc.eclipseEnabled)
          ? 1.0
          : 0.9 + 0.1 * Math.cos(s.sunPhaseNorm * Math.PI * 2);

      // 2. Tidal System (Level 3)
      if (lvl.tideConfig && lvl.tideConfig.enabled) {
        const tc = lvl.tideConfig;
        const wave = (Math.sin((s.time / tc.period) * Math.PI * 2 - Math.PI / 2) + 1) * 0.5;
        s.tideY = tc.lowY - wave * (tc.lowY - tc.highY);
        s.isFloodTide = s.tideY < 670;
      }

      // 3. Moving Platforms, Umbra Zones, Collectors & Tidal Mirror
      for (const plat of lvl.platforms) {
        if (plat.moveX) {
          plat.x = plat.baseX + Math.sin(s.time * (plat.speed || 1)) * plat.moveX;
        }
      }
      for (const u of lvl.umbraZones) {
        if (u.movingY) {
          u.y = u.baseY + Math.sin(s.time * (u.speed || 1)) * u.movingY;
        }
      }
      for (const co of lvl.crystalObstacles || []) {
        if (co.movingY) {
          co.y = co.baseY + Math.sin(s.time * (co.speed || 1.2)) * co.movingY;
        }
      }
      for (const m of lvl.mirrors) {
        if (m.tidalRide && lvl.tideConfig && lvl.tideConfig.enabled) {
          // Gently floats on lower pier when flood tide rises slightly
          m.y = Math.min(m.baseY, s.tideY - 22);
        }
      }
      for (const c of lvl.collectors) {
        if (c.disabled) continue;
        if (c.curved) {
          c.x = c.baseX + Math.cos(s.time * c.speed) * (c.moveX || 0);
          c.y = c.baseY + Math.sin(s.time * c.speed * 1.4) * (c.moveY || 0);
        } else if (c.erratic) {
          c.x = c.baseX + Math.sin(s.time * c.speed) * (c.moveX || 0) * 0.7 + Math.sin(s.time * c.speed * 2.1) * (c.moveX || 0) * 0.3;
          c.y = c.baseY + Math.cos(s.time * c.speed) * (c.moveY || 0);
        } else {
          if (c.moveX) c.x = c.baseX + Math.sin(s.time * (c.speed || 1)) * c.moveX;
          if (c.moveY) c.y = c.baseY + Math.sin(s.time * (c.speed || 1)) * c.moveY;
        }
      }

      // 4. Player Movement & Platform Collision
      this._updatePlayer(dt);

      // 5. Raycasting & Collector Charging
      const activeBlockers = [
        ...lvl.platforms.filter(pl => pl.blocksLight),
        ...(lvl.crystalObstacles || [])
      ];
      const bossTarget = (s.boss && s.boss.active && !s.boss.defeated)
        ? { active: true, x: s.boss.x, y: s.boss.y, radius: s.boss.radius + 8 }
        : null;

      const isEclipseWindow = isEclipse || s.sunPhaseNorm > 0.60 || lvl.id === 4;
      s.isEclipseWindow = isEclipseWindow;

      const activeCollectors = lvl.collectors.filter(c => !c.disabled);
      s.rayResult = window.Raycaster.traceLightBeams({
        sources: lvl.sources,
        mirrors: lvl.mirrors,
        blockers: activeBlockers,
        umbraZones: lvl.umbraZones,
        penumbraZones: lvl.penumbraZones,
        collectors: activeCollectors,
        bossTarget,
        sunAngleOffset: s.sunAngleOffset,
        sunIntensity: s.sunIntensity,
        isEclipseWindow
      });

      // Mirror Vision preview rays
      if (p.visionTimer > 0) {
        const previewRes = window.Raycaster.traceLightBeams({
          sources: lvl.sources,
          mirrors: lvl.mirrors.map(m => ({ ...m, revealed: true })),
          blockers: activeBlockers,
          umbraZones: lvl.umbraZones,
          penumbraZones: lvl.penumbraZones,
          collectors: activeCollectors,
          sunAngleOffset: s.sunAngleOffset,
          sunIntensity: 1.0,
          isEclipseWindow: true,
          maxBounces: 14
        });
        s.previewSegments = previewRes.segments;
      } else {
        s.previewSegments = [];
      }

      // Collector charging & sequence checks
      this._updateCollectors(dt);

      // 6. Collectibles & Tutorials
      this._updateCollectiblesAndTutorials();

      // 7. Enemies & Level 4 Phase / Boss Logic
      this._updateEnemiesAndPhases(dt);

      // 8. Countdown & Energy Drain Failure Checks
      if (s.countdownActive) {
        s.countdownTimer -= dt;
        if (s.countdownTimer <= 0) {
          this._triggerGameOver("The Celestial Clock's eclipse window closed before all receivers aligned.");
          return;
        }
      }
      if (s.phase2EnergyDrain && s.phase === 2) {
        p.energy = Math.max(0, p.energy - 2.1 * dt);
      } else {
        // Gentle solar recharge when standing in daylight
        if (!p.inDarkZone && !p.inWater) {
          p.energy = Math.min(p.maxEnergy, p.energy + 3.5 * dt);
        }
      }

      if (p.energy <= 0) {
        this._triggerGameOver('Your Solar Energy was completely drained by the eclipse darkness.');
        return;
      }

      // 9. Particles & Camera
      s.particles.update(dt, s.time, lvl.worldW, lvl.worldH);
      this._updateCamera();

      // 10. Gate Entry Check (Levels 1-3)
      if (s.gateOpen && lvl.gate) {
        const g = lvl.gate;
        if (
          p.x + p.w > g.x && p.x < g.x + g.w &&
          p.y + p.h > g.y && p.y < g.y + g.h
        ) {
          this._completeLevel();
        }
      }
    }

    _updatePlayer(dt) {
      const s = this.state;
      const lvl = s.level;
      const p = s.player;

      const left = this.keys['ArrowLeft'] || this.keys['KeyA'] || this.keys['TouchLeft'];
      const right = this.keys['ArrowRight'] || this.keys['KeyD'] || this.keys['TouchRight'];
      const speed = p.dashTimer > 0 ? 640 : 295;

      if (p.dashTimer <= 0) {
        if (left && !right) {
          p.vx = -speed;
          p.facing = -1;
        } else if (right && !left) {
          p.vx = speed;
          p.facing = 1;
        } else {
          p.vx *= 0.72;
          if (Math.abs(p.vx) < 8) p.vx = 0;
        }
      }

      // Gravity
      const grav = p.inWater ? 620 : 1280;
      p.vy = Math.min(720, p.vy + grav * dt);

      // Horizontal move + collide
      p.x += p.vx * dt;
      p.x = Math.max(8, Math.min(lvl.worldW - p.w - 8, p.x));
      for (const pl of lvl.platforms) {
        if (pl.h > 45 && this._aabb(p.x, p.y, p.w, p.h, pl.x, pl.y, pl.w, pl.h)) {
          if (p.vx > 0) p.x = pl.x - p.w;
          else if (p.vx < 0) p.x = pl.x + pl.w;
          p.vx = 0;
        }
      }

      // Vertical move + collide
      const prevBottom = p.y + p.h;
      p.y += p.vy * dt;
      p.onGround = false;

      for (const pl of lvl.platforms) {
        if (this._aabb(p.x, p.y, p.w, p.h, pl.x, pl.y, pl.w, pl.h)) {
          if (p.vy >= 0 && prevBottom <= pl.y + 18) {
            p.y = pl.y - p.h;
            p.vy = 0;
            p.onGround = true;
            p.jumpsLeft = 2;
            p.coyoteTimer = 0.12;
          } else if (p.vy < 0 && pl.h > 45) {
            p.y = pl.y + pl.h;
            p.vy = 0;
          }
        }
      }

      if (!p.onGround && p.coyoteTimer > 0) {
        p.coyoteTimer -= dt;
      }

      // Falling into the lake in Level 1 ends the game immediately
      if (lvl.hasLakeBase && p.y + p.h > (lvl.lakeY || 705) + 14) {
        s.particles.spawnBurst(p.x + p.w * 0.5, lvl.lakeY || 705, '#9bf6ff', 22, 160);
        this._triggerGameOver('You fell into the lake! Time your jumps carefully across the floating islands.');
        return;
      }

      // Fall safety respawn on nearest safe platform if fallen off sky island
      if (p.y > lvl.worldH + 40) {
        this._triggerGameOver('You fell into the abyss below the floating islands!');
        return;
      }

      // Check Dark Zone & Water exposure
      const pcx = p.x + p.w * 0.5;
      const pcy = p.y + p.h * 0.5;
      p.inDarkZone = false;
      for (const dz of lvl.darkZones || []) {
        if (pcx >= dz.x && pcx <= dz.x + dz.w && pcy >= dz.y && pcy <= dz.y + dz.h) {
          p.inDarkZone = true;
          break;
        }
      }

      p.inWater = lvl.tideConfig && lvl.tideConfig.enabled && (p.y + p.h > s.tideY + 14);
      if (p.inWater) {
        if (p.y + p.h > s.tideY + 42 || p.y + p.h >= 782) {
          s.particles.spawnBurst(pcx, s.tideY, '#9bf6ff', 18, 140);
          this._triggerGameOver('You fell into the ocean depths! Watch the rising tide carefully.');
          return;
        }
        p.jumpsLeft = 2;
        p.energy = Math.max(0, p.energy - 10 * dt);
      }

      // Proximity reveal for hidden mirrors in Level 2
      for (const m of lvl.mirrors) {
        if (m.hidden && !m.revealed) {
          if (Math.hypot(pcx - m.x, pcy - m.y) < 88) {
            m.revealed = true;
            s.particles.spawnBurst(m.x, m.y, '#56cfe1', 16);
            this.audio.playCollectorActivate(1);
            this.showStory('Discovery', 'You uncovered a hidden Heliostat Mirror behind the ancient canopy!', 3.8);
          }
        }
      }
    }

    _updateCollectors(dt) {
      const s = this.state;
      const lvl = s.level;

      for (const c of lvl.collectors) {
        if (c.disabled || c.charged) continue;
        if (!c.lit && c.feedback === 'wait_window' && !c.warnedWindow) {
          c.warnedWindow = true;
          this.showStory('Eclipse Target', 'This dark-purple Eclipse Target only activates during the Dusk / Eclipse Window!', 3.6);
        } else if (!c.lit && c.feedback === 'dimmed' && !c.warnedDim) {
          c.warnedDim = true;
          this.showStory('Crystal Target', 'Crystal Targets require full beam strength—avoid Penumbra zones!', 3.4);
        }
        if (c.lit) {
          // Enforce sequence order in Level 3
          if (c.order && c.order !== s.nextExpectedOrder) {
            if (!c.warnedOrder) {
              c.warnedOrder = true;
              this.showStory('Observatory Sequence', `Activate Receiver #${s.nextExpectedOrder} before Receiver #${c.order}!`, 3.2);
            }
            continue;
          }

          c.chargeProgress = (c.chargeProgress || 0) + dt / (c.chargeTime || 0.45);
          if (Math.random() < 0.35) s.particles.spawnSpark(c.x, c.y, '#ffe89e');
          if (c.chargeProgress >= 1) {
            c.charged = true;
            c.chargeProgress = 1;
            s.score += 200 * s.combo;
            s.combo = Math.min(6, s.combo + 1);
            this.audio.playCollectorActivate(s.combo);
            s.particles.spawnBurst(c.x, c.y, '#ffd166', 24, 180);

            if (c.order) {
              s.nextExpectedOrder++;
              if (lvl.countdownOnPhase && s.nextExpectedOrder > lvl.countdownOnPhase.triggerAfterLitCount && !s.countdownActive) {
                s.countdownActive = true;
                s.countdownTimer = lvl.countdownOnPhase.seconds;
                this.showStory('Celestial Clock Awakens!', 'The Giant Celestial Clock is spinning! Align Receivers #3 & #4 before the timer runs out!', 5.0);
              }
            }
          }
        } else {
          c.chargeProgress = Math.max(0, (c.chargeProgress || 0) - dt * 0.8);
        }
      }

      // Check Level 1 flower surprise & gate conditions
      if (lvl.id === 1) {
        const allCharged = lvl.collectors.every(c => c.charged);
        if (allCharged && lvl.flowerSurprise && !lvl.flowerSurprise.bloomed) {
          lvl.flowerSurprise.bloomed = true;
          s.particles.spawnBurst(lvl.flowerSurprise.x, lvl.flowerSurprise.y - 105, '#ffd166', 50, 240);
          this.audio.playVictory();
          this.showStory('Golden Lotus Blooms!', 'All 3 Solar Collectors ignited! An ancient golden lotus blooms across the garden!', 5.5);
        }
        if (allCharged && s.collectedRelics >= s.totalRelics && !s.gateOpen) {
          s.gateOpen = true;
          this.audio.playGateOpen();
          this.showStory('Solar Gate Awakened', 'The Ancient Solar Gate is open! Step into the portal on the right to enter the Eclipse Forest!', 5.0);
        }
      } else if (lvl.id === 2) {
        const allCharged = lvl.collectors.every(c => c.charged);
        if (allCharged && s.collectedRelics >= s.totalRelics && !s.gateOpen) {
          s.gateOpen = true;
          this.audio.playGateOpen();
          this.showStory('Forest Beacon Restored', 'Sunlight floods the ancient woods! Enter the Solar Gate to reach the Tidal Observatory!', 5.0);
        }
      } else if (lvl.id === 3) {
        const allCharged = lvl.collectors.every(c => c.charged);
        if (allCharged && !s.gateOpen) {
          s.gateOpen = true;
          s.countdownActive = false;
          this.audio.playGateOpen();
          this.showStory('Observatory Aligned!', 'All 4 Astral Receivers harmonized! Enter the Gate to ascend to the Final Eclipse Temple!', 5.0);
        }
      }
    }

    _updateCollectiblesAndTutorials() {
      const s = this.state;
      const lvl = s.level;
      const p = s.player;
      const pcx = p.x + p.w * 0.5;
      const pcy = p.y + p.h * 0.5;

      for (const item of lvl.collectibles) {
        if (item.collected) continue;
        if (item.requiresRune && !s.collectedRunes.has(item.requiresRune)) continue;

        if (Math.hypot(pcx - item.x, pcy - item.y) < 30) {
          item.collected = true;
          s.particles.spawnBurst(item.x, item.y, '#ffe89e', 16, 130);
          this.audio.playCollect(item.type);

          if (['crystal', 'seed', 'fragment'].includes(item.type)) {
            s.collectedRelics++;
            s.score += 150;
          } else if (item.type === 'leaf') {
            s.collectedLeaves++;
            s.score += 100;
          } else if (item.type === 'orb') {
            p.energy = Math.min(p.maxEnergy, p.energy + 45);
            for (const k of Object.keys(s.cooldowns)) s.cooldowns[k] = 0;
            s.score += 120;
            this.showStory('Solar Orb', 'Solar Energy & Ability Cooldowns recharged!', 2.6);
          } else if (item.type === 'rune') {
            s.collectedRunes.add(item.id);
            s.score += 250;
            this.showStory('Ancient Rune Found!', 'A hidden Rainbow Fragment in the upper shadow canopy has been unlocked!', 4.0);
          } else if (item.type === 'rainbow') {
            s.collectedRainbows++;
            s.score += 500;
            this.showStory('Rainbow Fragment!', 'Rare celestial relic recovered (+500 bonus)!', 3.5);
          }
        }
      }

      if (lvl.tutorials) {
        for (const tut of lvl.tutorials) {
          if (!s.shownTutorials.has(tut.id) && pcx >= tut.x && pcx <= tut.x + tut.w) {
            s.shownTutorials.add(tut.id);
            this.showStory(tut.speaker, tut.text, 5.5);
          }
        }
      }
    }

    _updateEnemiesAndPhases(dt) {
      const s = this.state;
      const lvl = s.level;
      const p = s.player;
      const pcx = p.x + p.w * 0.5;
      const pcy = p.y + p.h * 0.5;

      // Shadow Stalkers (Level 2)
      for (const st of s.stalkers) {
        st.update(dt, p, lvl.darkZones || []);
        if (st.stunTimer <= 0 && Math.hypot(pcx - st.x, pcy - st.y) < st.radius + 16) {
          this._damagePlayer(20, 'Struck by a Shadow Stalker!');
        }
      }

      // Level 4 Multi-Phase Progression & Boss
      if (lvl.id === 4) {
        const c1 = lvl.collectors.find(c => c.id === 'c1');
        const e1 = lvl.collectors.find(c => c.id === 'e1');
        const e2 = lvl.collectors.find(c => c.id === 'e2');
        const e3 = lvl.collectors.find(c => c.id === 'e3');
        const tower = lvl.collectors.find(c => c.id === 'tower');

        if (s.phase === 1 && c1 && c1.charged && s.collectedRelics >= s.totalRelics) {
          s.phase = 2;
          s.phase2EnergyDrain = true;
          for (const col of lvl.collectors) {
            if (col.phase === 2) col.disabled = false;
          }
          this.audio.playGateOpen();
          this.showStory('PHASE 2 — ECLIPSE MASTER PUZZLE', 'Align the Prism Splitter and Eclipse Mirrors to charge all 3 Eclipse Receivers before your Solar Energy drains!', 6.0);
        } else if (s.phase === 2 && e1?.charged && e2?.charged && e3?.charged) {
          s.phase = 3;
          s.phase2EnergyDrain = false;
          p.energy = Math.min(p.maxEnergy, p.energy + 40);
          if (s.boss) s.boss.active = true;
          this.audio.playBossHit();
          this.showStory('PHASE 3 — THE ECLIPSE GUARDIAN', 'The Eclipse Guardian awakens! Use Eclipse Shield (4/F) against shadow orbs and reflect light from Mirror V onto the Boss 3 times!', 6.5);
        } else if (s.phase === 3 && s.boss) {
          s.boss.update(dt, p, lvl.umbraZones);

          // Check reflected light hitting boss
          if (s.rayResult && s.rayResult.bossHitCount > 0 && s.boss.hitCooldown <= 0) {
            s.boss.hitCooldown = 2.0;
            s.boss.shield--;
            s.shakeTimer = 0.35;
            s.particles.spawnBurst(s.boss.x, s.boss.y, '#ffd166', 32, 220);
            this.audio.playBossHit();

            if (s.boss.shield <= 0) {
              s.boss.defeated = true;
              s.boss.active = false;
              s.boss.projectiles = [];
              for (const u of lvl.umbraZones) if (u.bossBarrier) u.disabled = true;
              s.phase = 4;
              // Unlock Phase 4 source + Master Heliostat + Tower
              lvl.sources.push(lvl.sourcesExtraPhase4);
              if (tower) tower.disabled = false;
              this.audio.playGateOpen();
              this.showStory('PHASE 4 — RESTORE THE LAST LIGHT', 'The Guardian\'s shield shatters! Rotate the Master Heliostat (far right) to fire the final beam into the Central Solar Tower!', 7.0);
            } else {
              this.showStory('Direct Hit!', `Sunlight pierced the Eclipse Guardian's shield! (${s.boss.shield} layers remaining)`, 3.2);
            }
          }

          // Boss projectiles hitting player
          for (let i = s.boss.projectiles.length - 1; i >= 0; i--) {
            const pr = s.boss.projectiles[i];
            if (Math.hypot(pcx - pr.x, pcy - pr.y) < pr.radius + 18) {
              s.boss.projectiles.splice(i, 1);
              if (p.shieldTimer > 0) {
                s.particles.spawnBurst(pr.x, pr.y, '#ffd166', 14, 120);
                this.audio.playMirrorSelect();
              } else {
                this._damagePlayer(22, 'Hit by a Shadow Guardian orb!');
              }
            }
          }
        } else if (s.phase === 4 && tower && tower.charged) {
          s.completed = true;
          this.audio.playVictory();
          this._saveCompletion();
          this.ui.showEndingChoice(this.state);
        }
      }
    }

    _damagePlayer(amount, reason) {
      const s = this.state;
      const p = s.player;
      if (p.invulnTimer > 0 || p.dashTimer > 0) return;
      p.energy = Math.max(0, p.energy - amount);
      p.invulnTimer = 1.25;
      s.combo = 1;
      s.shakeTimer = 0.25;
      this.audio.playDamage();
      s.particles.spawnBurst(p.x + p.w * 0.5, p.y + p.h * 0.5, '#ff5e78', 16, 140);
      if (reason) this.showStory('Caution!', reason, 2.2);
    }

    _triggerGameOver(reason) {
      this.state.failed = true;
      this.audio.stopAmbience();
      this.audio.playDamage();
      this.ui.showGameOver(reason);
    }

    _saveCompletion() {
      const s = this.state;
      const lvlId = s.level.id;
      const prev = this.saveData.bestByLevel[lvlId] || { stars: 0, score: 0, bestTime: Infinity };

      const stars = s.collectedRelics >= s.totalRelics ? (s.elapsed < 130 ? 3 : 2) : 1;
      this.saveData.bestByLevel[lvlId] = {
        stars: Math.max(prev.stars, stars),
        score: Math.max(prev.score, Math.round(s.score)),
        bestTime: Math.min(prev.bestTime, s.elapsed)
      };
      if (lvlId >= this.saveData.unlockedLevel && lvlId < 4) {
        this.saveData.unlockedLevel = lvlId + 1;
      }
      this.persistSave();
      return stars;
    }

    _completeLevel() {
      this.state.completed = true;
      this.audio.playVictory();
      const stars = this._saveCompletion();
      this.ui.showLevelComplete(this.state, stars);
    }

    _updateCamera() {
      const s = this.state;
      const lvl = s.level;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const scale = Math.max(0.72, Math.min(1.18, vh / lvl.worldH));
      const viewWorldW = vw / scale;
      const viewWorldH = vh / scale;

      const targetX = s.player.x + s.player.w * 0.5 - viewWorldW * 0.45;
      const targetY = s.player.y + s.player.h * 0.5 - viewWorldH * 0.55;

      const maxCamX = Math.max(0, lvl.worldW - viewWorldW);
      const maxCamY = Math.max(0, lvl.worldH - viewWorldH);

      s.camera.x += (Math.max(0, Math.min(maxCamX, targetX)) - s.camera.x) * 0.12;
      s.camera.y += (Math.max(0, Math.min(maxCamY, targetY)) - s.camera.y) * 0.12;
    }

    _aabb(ax, ay, aw, ah, bx, by, bw, bh) {
      return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
    }

    // ================= PLAYER ACTIONS =================

    jump() {
      if (!this.running || this.paused || !this.state || this.state.completed || this.state.failed) return;
      const p = this.state.player;
      if (p.onGround || p.coyoteTimer > 0 || p.jumpsLeft > 0) {
        p.vy = -560;
        p.onGround = false;
        p.coyoteTimer = 0;
        p.jumpsLeft = Math.max(0, p.jumpsLeft - 1);
        this.audio.playJump();
        this.state.particles.spawnSpark(p.x + p.w * 0.5, p.y + p.h, '#ffe89e');
      }
    }

    interactNearestMirror() {
      if (!this.state) return;
      const p = this.state.player;
      const pcx = p.x + p.w * 0.5;
      const pcy = p.y + p.h * 0.5;
      let best = null;
      let bestD = 140;
      for (const m of this.state.level.mirrors) {
        if (m.hidden && !m.revealed) continue;
        if (m.lockedUntilPhase && this.state.phase < m.lockedUntilPhase) continue;
        const d = Math.hypot(pcx - m.x, pcy - m.y);
        if (d < bestD) {
          bestD = d;
          best = m;
        }
      }
      if (best) {
        this.state.selectedMirrorId = best.id;
        this.audio.playMirrorSelect();
      }
    }

    rotateSelectedMirror(dir) {
      if (!this.state || this.paused || this.state.completed || this.state.failed) return;
      let m = this.state.level.mirrors.find(x => x.id === this.state.selectedMirrorId);
      if (!m) {
        this.interactNearestMirror();
        m = this.state.level.mirrors.find(x => x.id === this.state.selectedMirrorId);
      }
      if (!m) return;
      if (m.lockedUntilPhase && this.state.phase < m.lockedUntilPhase) {
        this.showStory('Locked', 'Defeat the Eclipse Guardian to unlock the Master Heliostat!', 2.6);
        return;
      }
      const step = m.stepDeg || 45;
      m.angle = ((m.angle + dir * step) % 360 + 360) % 360;
      this.audio.playMirrorRotate();
      this.state.particles.spawnSpark(m.x, m.y, '#9bf6ff');
    }

    activateAbility(abilityId = null) {
      if (!this.state || this.paused || this.state.completed || this.state.failed) return;
      const id = abilityId || this.selectedAbility;
      if (!this.state.level.unlockedAbilities.includes(id)) {
        this.showStory('Ability Locked', `This ability unlocks in a later region!`, 2.2);
        return;
      }
      this.selectedAbility = id;
      const ab = ABILITIES[id];
      if (this.state.cooldowns[id] > 0) return;

      const p = this.state.player;
      if (p.energy < ab.cost) {
        this.showStory('Low Solar Energy', 'Collect a Solar Orb or step into sunlight!', 2.0);
        return;
      }

      p.energy = Math.max(5, p.energy - ab.cost);
      this.state.cooldowns[id] = ab.cooldown;
      this.audio.playAbility(id);

      const pcx = p.x + p.w * 0.5;
      const pcy = p.y + p.h * 0.5;

      if (id === 'pulse') {
        p.pulseTimer = 0.6;
        for (const m of this.state.level.mirrors) {
          if (m.hidden && !m.revealed && Math.hypot(pcx - m.x, pcy - m.y) < 320) {
            m.revealed = true;
            this.state.particles.spawnBurst(m.x, m.y, '#56cfe1', 18);
          }
        }
        for (const st of this.state.stalkers) {
          if (Math.hypot(pcx - st.x, pcy - st.y) < 260) {
            st.stunTimer = 4.0;
            this.state.particles.spawnBurst(st.x, st.y, '#ffe89e', 16);
          }
        }
      } else if (id === 'dash') {
        p.dashTimer = 0.24;
        p.vx = p.facing * 660;
        p.vy = Math.min(p.vy, 0);
        this.state.particles.spawnBurst(pcx, pcy, '#ffd166', 14, 120);
      } else if (id === 'vision') {
        p.visionTimer = 6.5;
      } else if (id === 'shield') {
        p.shieldTimer = 4.5;
      }
    }

    _handleCanvasClick(clientX, clientY) {
      if (!this.running || this.paused || !this.state) return;
      const rect = this.canvas.getBoundingClientRect();
      const sx = clientX - rect.left;
      const sy = clientY - rect.top;
      const vh = window.innerHeight;
      const scale = Math.max(0.72, Math.min(1.18, vh / this.state.level.worldH));
      const wx = sx / scale + this.state.camera.x;
      const wy = sy / scale + this.state.camera.y;

      for (const m of this.state.level.mirrors) {
        if (m.hidden && !m.revealed) continue;
        if (Math.hypot(wx - m.x, wy - m.y) < 48) {
          if (this.state.selectedMirrorId === m.id) {
            this.rotateSelectedMirror(1);
          } else {
            this.state.selectedMirrorId = m.id;
            this.audio.playMirrorSelect();
          }
          return;
        }
      }
    }

    _bindInputs() {
      window.addEventListener('keydown', e => {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
          if (this.running) e.preventDefault();
        }
        const wasDown = this.keys[e.code];
        this.keys[e.code] = true;

        if (!this.running) return;
        if (e.code === 'KeyP' || e.code === 'Escape') {
          this.togglePause();
          return;
        }
        if (this.paused) return;

        if (!wasDown && (e.code === 'Space' || e.code === 'KeyW' || e.code === 'ArrowUp')) {
          this.jump();
        }
        if (!wasDown && e.code === 'KeyE') this.interactNearestMirror();
        if (!wasDown && e.code === 'KeyQ') this.rotateSelectedMirror(-1);
        if (!wasDown && e.code === 'KeyR') this.rotateSelectedMirror(1);
        if (!wasDown && e.code === 'KeyF') this.activateAbility();
        if (!wasDown && e.code === 'Digit1') this.activateAbility('pulse');
        if (!wasDown && e.code === 'Digit2') this.activateAbility('dash');
        if (!wasDown && e.code === 'Digit3') this.activateAbility('vision');
        if (!wasDown && e.code === 'Digit4') this.activateAbility('shield');
      });

      window.addEventListener('keyup', e => {
        this.keys[e.code] = false;
      });

      this.canvas.addEventListener('pointerdown', e => {
        this._handleCanvasClick(e.clientX, e.clientY);
      });
    }
  }

  if (typeof window !== 'undefined') {
    window.GameEngine = GameEngine;
    window.ABILITIES = ABILITIES;
  }
  if (typeof module !== 'undefined') {
    module.exports = { GameEngine, ABILITIES };
  }
})(typeof window !== 'undefined' ? window : globalThis);
