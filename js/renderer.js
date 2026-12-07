// Spectacular Fantasy-Nature 2D Canvas Renderer for Eclipse Heliostat

(function (global) {
  class GameRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.menuCanvas = document.getElementById('menu-bg-canvas');
      this.menuCtx = this.menuCanvas ? this.menuCanvas.getContext('2d') : null;
      this.clockCanvas = document.getElementById('solar-clock-canvas');
      this.clockCtx = this.clockCanvas ? this.clockCanvas.getContext('2d') : null;
    }

    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.canvas.width = Math.floor(w * dpr);
      this.canvas.height = Math.floor(h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (this.menuCanvas) {
        this.menuCanvas.width = Math.floor(w * dpr);
        this.menuCanvas.height = Math.floor(h * dpr);
        this.menuCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    }

    // Animated Eclipse background for Main Menu / Subscreens
    renderMenuBackground(time) {
      if (!this.menuCtx) return;
      const ctx = this.menuCtx;
      const w = window.innerWidth;
      const h = window.innerHeight;

      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#070b1a');
      grad.addColorStop(0.55, '#131d3d');
      grad.addColorStop(1, '#1d1433');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Twinkling stars
      ctx.fillStyle = 'rgba(255, 240, 200, 0.75)';
      for (let i = 0; i < 65; i++) {
        const sx = ((i * 197.3) % 1) * w;
        const sy = ((i * 313.7) % 1) * (h * 0.75);
        const tw = 0.35 + 0.65 * Math.abs(Math.sin(time * 1.4 + i));
        ctx.globalAlpha = tw;
        ctx.beginPath();
        ctx.arc(sx, sy, (i % 3 === 0 ? 2 : 1.2), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Giant Animated Solar Eclipse
      const cx = w * 0.5;
      const cy = h * 0.28;
      const r = Math.min(w, h) * 0.13;

      const corona = ctx.createRadialGradient(cx, cy, r * 0.8, cx, cy, r * 2.9);
      corona.addColorStop(0, 'rgba(255, 215, 110, 0.88)');
      corona.addColorStop(0.32, 'rgba(247, 157, 60, 0.42)');
      corona.addColorStop(0.68, 'rgba(157, 123, 255, 0.14)');
      corona.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = corona;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 2.9, 0, Math.PI * 2);
      ctx.fill();

      // Rotating light rays around eclipse
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(time * 0.08);
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        ctx.fillStyle = 'rgba(255, 224, 130, 0.09)';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, r * 2.4, a - 0.05, a + 0.05);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Dark Moon core
      ctx.fillStyle = '#090b16';
      ctx.beginPath();
      ctx.arc(cx + Math.sin(time * 0.35) * 4, cy, r * 0.94, 0, Math.PI * 2);
      ctx.fill();

      // Golden crescent rim
      ctx.strokeStyle = 'rgba(255, 232, 158, 0.92)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.97, 0, Math.PI * 2);
      ctx.stroke();

      // Silhouette islands at bottom
      ctx.fillStyle = '#0b1224';
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, h * 0.82);
      ctx.quadraticCurveTo(w * 0.25, h * 0.72, w * 0.5, h * 0.84);
      ctx.quadraticCurveTo(w * 0.78, h * 0.74, w, h * 0.82);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
    }

    renderSolarClock(sunPhaseNorm, sunIntensity, isEclipse) {
      if (!this.clockCtx) return;
      const ctx = this.clockCtx;
      const s = 46;
      ctx.clearRect(0, 0, s, s);

      ctx.strokeStyle = 'rgba(255, 209, 102, 0.4)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(23, 23, 19, 0, Math.PI * 2);
      ctx.stroke();

      // Sun arc path
      const ang = -Math.PI + sunPhaseNorm * Math.PI * 2;
      const sx = 23 + Math.cos(ang) * 13;
      const sy = 23 + Math.sin(ang) * 13;

      ctx.fillStyle = isEclipse ? '#7b61ff' : '#ffd166';
      ctx.beginPath();
      ctx.arc(sx, sy, 5.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.font = '9px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(isEclipse ? 'ECL' : `${Math.round(sunIntensity * 100)}%`, 23, 26);
    }

    renderGame(state) {
      const ctx = this.ctx;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const lvl = state.level;

      ctx.clearRect(0, 0, vw, vh);

      // Compute responsive scale to fit vertical world nicely while scrolling horizontally
      const scale = Math.max(0.72, Math.min(1.18, vh / lvl.worldH));
      const camX = state.camera.x;
      const camY = state.camera.y;

      // 1. Sky & Parallax Background (screen space)
      this._drawSkyAndBackdrop(ctx, vw, vh, state, camX);

      ctx.save();
      ctx.scale(scale, scale);
      ctx.translate(-camX + state.shakeX, -camY + state.shakeY);

      // 2. Distant Floating Islands (inspired by Solaria sky temples) & Waterfalls
      if (lvl.floatingIslands) {
        for (const isl of lvl.floatingIslands) {
          this._drawFloatingIsland(ctx, isl, lvl.id, state.time);
        }
      }
      if (lvl.waterfalls) {
        for (const wf of lvl.waterfalls) {
          this._drawWaterfall(ctx, wf, state.time);
        }
      }

      if (lvl.darkZones) {
        for (const dz of lvl.darkZones) {
          this._drawDarkZone(ctx, dz, state.time);
        }
      }

      // 3. Lake Base (Level 1) & Level Landmarks
      if (lvl.hasLakeBase) {
        this._drawLakeAndFish(ctx, lvl.worldW, lvl.worldH, lvl.lakeY || 705, state.time);
      }
      if (lvl.id === 1 && lvl.flowerSurprise) {
        this._drawGiantFlower(ctx, lvl.flowerSurprise, state.time);
      }
      if (lvl.id === 3 && lvl.celestialClock) {
        this._drawCelestialClock(ctx, lvl.celestialClock, state.time, state.countdownActive);
      }
      if (lvl.id === 4) {
        this._drawMasterTower(ctx, state);
      }

      // 4. Platforms
      for (const p of lvl.platforms) {
        this._drawPlatform(ctx, p, lvl.id, state.time);
      }

      // 5. Moving Crystal Obstacles, Penumbra & Umbra Zones
      for (const co of lvl.crystalObstacles || []) {
        this._drawCrystalObstacle(ctx, co, state.time);
      }
      for (const p of lvl.penumbraZones) {
        if (!p.disabled) this._drawPenumbra(ctx, p, state.time);
      }
      for (const u of lvl.umbraZones) {
        if (!u.disabled) this._drawUmbra(ctx, u, state.time);
      }

      // 6. Ancient Solar Gate
      if (lvl.gate) {
        this._drawGate(ctx, lvl.gate, state.gateOpen, state.time);
      }

      // 7. Solar Sources
      for (const s of lvl.sources) {
        this._drawSource(ctx, s, state);
      }

      // 8. Mirror Vision Preview (if active)
      if (state.player.visionTimer > 0 && state.previewSegments) {
        this._drawPreviewBeams(ctx, state.previewSegments, state.time);
      }

      // 9. Active Sunlight Beams + Impact Feedback
      if (state.rayResult && state.rayResult.segments) {
        this._drawBeams(ctx, state.rayResult.segments, state.time);
      }
      if (state.rayResult && state.rayResult.impacts) {
        this._drawImpacts(ctx, state.rayResult.impacts, state.time);
      }

      // 10. Collectors / 4 Distinct Target Types
      for (const c of lvl.collectors) {
        if (!c.disabled) this._drawCollector(ctx, c, state.time, state.nextExpectedOrder, state.isEclipseWindow);
      }

      // 11. Heliostat Mirrors & Splitters
      for (const m of lvl.mirrors) {
        if (m.hidden && !m.revealed) {
          this._drawHiddenMirrorShimmer(ctx, m, state.time);
          continue;
        }
        const isSel = state.selectedMirrorId === m.id;
        const isLit = state.rayResult && state.rayResult.litMirrorIds.has(m.id);
        this._drawMirror(ctx, m, isSel, isLit, state.settings.showAngles, state.time);
      }

      // 12. Collectibles
      for (const item of lvl.collectibles) {
        if (!item.collected) {
          this._drawCollectible(ctx, item, state.time, state.collectedRunes);
        }
      }

      // 13. Shadow Stalkers & Eclipse Guardian Boss
      for (const st of state.stalkers) {
        this._drawShadowStalker(ctx, st, state.time);
      }
      if (state.boss && state.boss.active && !state.boss.defeated) {
        this._drawBoss(ctx, state.boss, state.time);
      }

      // 14. Player (Sun Guardian — Boy or Girl)
      this._drawPlayer(ctx, state.player, state.time, state.character || 'boy');

      // 15. Tidal Water Overlay (Level 3)
      if (lvl.tideConfig && lvl.tideConfig.enabled) {
        this._drawTideWater(ctx, lvl.worldW, lvl.worldH, state.tideY, state.time);
      }

      // 16. Particles & Ambient Creatures
      this._drawParticles(ctx, state.particles, state.time);

      ctx.restore();

      // 17. Temporary Eclipse atmospheric dim overlay
      if (state.eclipseDim > 0) {
        ctx.fillStyle = `rgba(10, 6, 26, ${state.eclipseDim * 0.45})`;
        ctx.fillRect(0, 0, vw, vh);
      }
    }

    _drawSkyAndBackdrop(ctx, vw, vh, state, camX) {
      const id = state.level.id;
      const g = ctx.createLinearGradient(0, 0, 0, vh);
      if (id === 1) {
        g.addColorStop(0, '#1e6b9e');
        g.addColorStop(0.55, '#59b5c9');
        g.addColorStop(1, '#bfe6ba');
      } else if (id === 2) {
        g.addColorStop(0, '#091f24');
        g.addColorStop(0.55, '#123d3a');
        g.addColorStop(1, '#1d523c');
      } else if (id === 3) {
        g.addColorStop(0, '#142347');
        g.addColorStop(0.52, '#3a548c');
        g.addColorStop(1, '#d98a4e');
      } else {
        g.addColorStop(0, '#0a0718');
        g.addColorStop(0.55, '#1f123d');
        g.addColorStop(1, '#3b1847');
      }
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, vw, vh);

      // Soft sky atmosphere glow (only draw cosmic eclipse orb in Level 4 or during an active eclipse)
      if (id === 4 || state.eclipseDim > 0.2) {
        const sunX = vw * 0.5;
        const sunY = vh * 0.16;
        const sunR = 46;
        const glow = ctx.createRadialGradient(sunX, sunY, sunR * 0.4, sunX, sunY, sunR * 2.8);
        glow.addColorStop(0, 'rgba(255, 160, 80, 0.72)');
        glow.addColorStop(0.5, 'rgba(255, 210, 102, 0.22)');
        glow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(sunX, sunY, sunR * 2.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#160d2b';
        ctx.beginPath();
        ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = 3;
        ctx.stroke();
      }

      // Animated clouds at different speeds
      ctx.fillStyle = id === 2 ? 'rgba(130, 210, 190, 0.14)' : id === 4 ? 'rgba(190, 130, 255, 0.14)' : 'rgba(255, 255, 255, 0.42)';
      for (let i = 0; i < 7; i++) {
        const speed = 8 + (i % 3) * 7;
        const cx = ((i * 270 + state.time * speed - camX * (0.12 + (i % 2) * 0.06)) % (vw + 280)) - 140;
        const cy = 60 + (i % 3) * 52;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 82, 22, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + 32, cy - 11, 52, 19, 0, 0, Math.PI * 2);
        ctx.ellipse(cx - 32, cy - 6, 42, 15, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Distant layered green mountain ranges
      ctx.fillStyle = id === 1 ? 'rgba(136, 198, 122, 0.55)' : id === 2 ? 'rgba(14, 52, 42, 0.72)' : id === 3 ? 'rgba(30, 56, 98, 0.55)' : 'rgba(32, 18, 60, 0.65)';
      for (let i = 0; i < 8; i++) {
        const px = i * 280 - (camX * 0.16) % 280;
        const peak = vh * 0.42 + (i % 2) * 44;
        ctx.beginPath();
        ctx.moveTo(px - 170, vh);
        ctx.lineTo(px + 90, peak);
        ctx.lineTo(px + 310, vh);
        ctx.closePath();
        ctx.fill();
      }

      // Closer lush ridge & pine forest silhouettes
      ctx.fillStyle = id === 1 ? 'rgba(56, 132, 76, 0.62)' : id === 2 ? 'rgba(8, 32, 26, 0.82)' : id === 3 ? 'rgba(18, 36, 68, 0.65)' : 'rgba(18, 10, 36, 0.75)';
      for (let i = 0; i < 12; i++) {
        const px = i * 190 - (camX * 0.28) % 190;
        const base = vh * 0.74;
        const top = vh * 0.57 + (i % 3) * 18;
        ctx.beginPath();
        ctx.moveTo(px - 45, vh);
        ctx.lineTo(px, top);
        ctx.lineTo(px + 45, vh);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(px - 95, base, 190, vh - base);
      }

      // Golden sandy shoreline strip in Level 1
      if (id === 1) {
        ctx.fillStyle = 'rgba(242, 206, 114, 0.68)';
        ctx.fillRect(0, vh * 0.84, vw, vh * 0.06);
      }
    }

    _drawLakeAndFish(ctx, worldW, worldH, lakeY, time) {
      ctx.save();
      const g = ctx.createLinearGradient(0, lakeY, 0, worldH);
      g.addColorStop(0, 'rgba(72, 168, 224, 0.78)');
      g.addColorStop(0.5, 'rgba(42, 120, 192, 0.88)');
      g.addColorStop(1, 'rgba(22, 76, 146, 0.94)');
      ctx.fillStyle = g;
      ctx.fillRect(0, lakeY, worldW, worldH - lakeY);

      // Gentle water ripples
      ctx.strokeStyle = 'rgba(210, 245, 255, 0.42)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 10; i++) {
        const rx = ((i * 210 + time * 24) % worldW);
        const ry = lakeY + 12 + (i % 3) * 18;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx + 48, ry);
        ctx.stroke();
      }

      // Swimming fish silhouettes
      ctx.fillStyle = 'rgba(180, 225, 255, 0.34)';
      for (let i = 0; i < 7; i++) {
        const dir = i % 2 === 0 ? 1 : -1;
        const fx = ((i * 245 + time * 32 * dir) % worldW + worldW) % worldW;
        const fy = lakeY + 26 + (i % 3) * 16 + Math.sin(time * 2 + i) * 3;
        ctx.beginPath();
        ctx.ellipse(fx, fy, 14, 5.5, 0, 0, Math.PI * 2);
        ctx.moveTo(fx - dir * 13, fy);
        ctx.lineTo(fx - dir * 21, fy - 5);
        ctx.lineTo(fx - dir * 21, fy + 5);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    _drawFloatingIsland(ctx, isl, lvlId, time) {
      ctx.save();
      const bob = Math.sin(time * 1.1 + isl.x * 0.01) * 4;
      const x = isl.x;
      const y = isl.y + bob;
      const w = isl.w;
      const h = isl.h;

      // Craggy tapered underside
      ctx.fillStyle = lvlId === 4 ? '#2b1b47' : lvlId === 3 ? '#2b3d63' : '#3a4f41';
      ctx.beginPath();
      ctx.moveTo(x, y + 10);
      ctx.lineTo(x + w * 0.25, y + h + 18);
      ctx.lineTo(x + w * 0.52, y + h + 30);
      ctx.lineTo(x + w * 0.78, y + h + 14);
      ctx.lineTo(x + w, y + 10);
      ctx.closePath();
      ctx.fill();

      // Lush top rim
      ctx.fillStyle = lvlId === 4 ? '#ffd166' : lvlId === 3 ? '#e0b354' : '#4ad67c';
      ctx.beginPath();
      ctx.roundRect(x - 4, y, w + 8, 12, 6);
      ctx.fill();
      ctx.restore();
    }

    _drawWaterfall(ctx, wf, time) {
      const g = ctx.createLinearGradient(wf.x, wf.y, wf.x, wf.y + wf.h);
      g.addColorStop(0, 'rgba(130, 235, 255, 0.62)');
      g.addColorStop(1, 'rgba(56, 182, 255, 0.35)');
      ctx.fillStyle = g;
      ctx.fillRect(wf.x, wf.y, wf.w, wf.h);

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        const lx = wf.x + 12 + i * 16;
        const offset = (time * 140 + i * 65) % 90;
        ctx.beginPath();
        ctx.moveTo(lx, wf.y + offset);
        ctx.lineTo(lx, Math.min(wf.y + wf.h, wf.y + offset + 38));
        ctx.stroke();
      }

      // Splash foam at base
      ctx.fillStyle = 'rgba(220, 250, 255, 0.55)';
      ctx.beginPath();
      ctx.ellipse(wf.x + wf.w * 0.5, wf.y + wf.h, wf.w * 0.75, 11 + Math.sin(time * 6) * 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    _drawDarkZone(ctx, dz, time) {
      const g = ctx.createRadialGradient(
        dz.x + dz.w * 0.5, dz.y + dz.h * 0.5, 10,
        dz.x + dz.w * 0.5, dz.y + dz.h * 0.5, Math.max(dz.w, dz.h) * 0.7
      );
      g.addColorStop(0, 'rgba(20, 8, 42, 0.72)');
      g.addColorStop(1, 'rgba(10, 5, 24, 0.15)');
      ctx.fillStyle = g;
      ctx.fillRect(dz.x, dz.y, dz.w, dz.h);

      ctx.strokeStyle = `rgba(157, 123, 255, ${0.22 + 0.12 * Math.sin(time * 3)})`;
      ctx.setLineDash([6, 6]);
      ctx.strokeRect(dz.x, dz.y, dz.w, dz.h);
      ctx.setLineDash([]);
    }

    _drawPlatform(ctx, p, lvlId, time) {
      ctx.save();
      if (p.kind === 'floating_island' || p.kind === 'wide_rest' || p.kind === 'narrow') {
        // Craggy tapered floating rock underside (inspired by screenshot)
        const depth = p.kind === 'narrow' ? 54 : p.kind === 'wide_rest' ? 48 : 42;
        ctx.fillStyle = lvlId === 4 ? '#2d1c4d' : lvlId === 2 ? '#36271d' : '#573926';
        ctx.beginPath();
        ctx.moveTo(p.x + 6, p.y + 8);
        ctx.lineTo(p.x + p.w * 0.24, p.y + depth * 0.85);
        ctx.lineTo(p.x + p.w * 0.52, p.y + depth);
        ctx.lineTo(p.x + p.w * 0.78, p.y + depth * 0.8);
        ctx.lineTo(p.x + p.w - 6, p.y + 8);
        ctx.closePath();
        ctx.fill();

        // Subtle rock shading facets
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.beginPath();
        ctx.moveTo(p.x + p.w * 0.52, p.y + 10);
        ctx.lineTo(p.x + p.w * 0.52, p.y + depth);
        ctx.lineTo(p.x + p.w * 0.78, p.y + depth * 0.8);
        ctx.lineTo(p.x + p.w - 6, p.y + 8);
        ctx.closePath();
        ctx.fill();

        // Rich top earth rim & lush mossy grass cap
        ctx.fillStyle = '#734426';
        ctx.beginPath();
        ctx.roundRect(p.x, p.y + 4, p.w, 10, 4);
        ctx.fill();

        ctx.fillStyle = lvlId === 4 ? '#9d7bff' : lvlId === 2 ? '#2eb872' : '#7ac74f';
        ctx.beginPath();
        ctx.roundRect(p.x - 2, p.y, p.w + 4, 9, 5);
        ctx.fill();

        // Hanging moss & flowers
        for (let fx = p.x + 22; fx < p.x + p.w - 18; fx += 58) {
          ctx.fillStyle = lvlId === 4 ? '#ffd166' : fx % 2 === 0 ? '#ff8fab' : '#ffd166';
          ctx.beginPath();
          ctx.arc(fx, p.y - 3, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (p.kind === 'crystal') {
        // Translucent glowing blue crystal platform (light passes through!)
        const cg = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.h);
        cg.addColorStop(0, 'rgba(130, 240, 255, 0.78)');
        cg.addColorStop(1, 'rgba(42, 130, 210, 0.55)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.roundRect(p.x, p.y, p.w, p.h, 6);
        ctx.fill();
        ctx.strokeStyle = '#c8f8ff';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (p.kind === 'temple') {
        // Ancient golden observatory / temple stone
        ctx.fillStyle = lvlId === 4 ? '#2b1b47' : '#2d3b5e';
        ctx.fillRect(p.x, p.y, p.w, p.h);
        ctx.fillStyle = '#e0b354';
        ctx.fillRect(p.x, p.y, p.w, 6);
        // Decorative stone blocks
        ctx.strokeStyle = 'rgba(255, 215, 110, 0.25)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(p.x + 2, p.y + 6, p.w - 4, Math.max(4, p.h - 8));
      } else if (p.kind === 'high_alt') {
        ctx.fillStyle = '#47557a';
        ctx.beginPath();
        ctx.roundRect(p.x, p.y, p.w, p.h, 6);
        ctx.fill();
        ctx.fillStyle = '#ffd166';
        ctx.fillRect(p.x + 3, p.y, p.w - 6, 5);
      } else if (p.kind === 'hidden_bonus') {
        ctx.fillStyle = 'rgba(157, 123, 255, 0.72)';
        ctx.beginPath();
        ctx.roundRect(p.x, p.y, p.w, p.h, 8);
        ctx.fill();
        ctx.strokeStyle = '#ffe89e';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (p.kind === 'moving') {
        ctx.fillStyle = '#2d6a7a';
        ctx.beginPath();
        ctx.roundRect(p.x, p.y, p.w, p.h, 7);
        ctx.fill();
        ctx.fillStyle = '#9bf6ff';
        ctx.fillRect(p.x + 4, p.y, p.w - 8, 5);
        // Hover glow underneath
        ctx.fillStyle = `rgba(155, 246, 255, ${0.25 + 0.15 * Math.sin(time * 5)})`;
        ctx.beginPath();
        ctx.ellipse(p.x + p.w * 0.5, p.y + p.h + 5, p.w * 0.35, 5, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'tidal_pier') {
        ctx.fillStyle = '#2a4a63';
        ctx.fillRect(p.x, p.y, p.w, p.h);
        ctx.fillStyle = '#56cfe1';
        ctx.fillRect(p.x, p.y, p.w, 5);
      } else {
        ctx.fillStyle = '#2d3b5e';
        ctx.fillRect(p.x, p.y, p.w, p.h);
      }
      ctx.restore();
    }

    _drawCrystalObstacle(ctx, co, time) {
      ctx.save();
      const cx = co.x + co.w * 0.5;
      const cy = co.y + co.h * 0.5;
      ctx.fillStyle = 'rgba(110, 210, 255, 0.78)';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, co.y);
      ctx.lineTo(co.x + co.w, cy);
      ctx.lineTo(cx, co.y + co.h);
      ctx.lineTo(co.x, cy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = `rgba(255, 255, 255, ${0.4 + 0.3 * Math.sin(time * 4)})`;
      ctx.beginPath();
      ctx.arc(cx, cy, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    _drawUmbra(ctx, u, time) {
      ctx.save();
      const g = ctx.createLinearGradient(u.x, u.y, u.x + u.w, u.y + u.h);
      g.addColorStop(0, 'rgba(14, 8, 30, 0.92)');
      g.addColorStop(1, 'rgba(42, 14, 66, 0.88)');
      ctx.fillStyle = g;
      ctx.fillRect(u.x, u.y, u.w, u.h);
      ctx.strokeStyle = `rgba(180, 110, 255, ${0.45 + 0.25 * Math.sin(time * 4)})`;
      ctx.lineWidth = 2;
      ctx.strokeRect(u.x, u.y, u.w, u.h);

      ctx.fillStyle = 'rgba(220, 190, 255, 0.72)';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('UMBRA', u.x + u.w * 0.5, u.y + u.h * 0.5 + 4);
      ctx.restore();
    }

    _drawPenumbra(ctx, p, time) {
      ctx.save();
      ctx.fillStyle = 'rgba(70, 50, 95, 0.42)';
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.strokeStyle = 'rgba(247, 157, 60, 0.45)';
      ctx.setLineDash([5, 5]);
      ctx.strokeRect(p.x, p.y, p.w, p.h);
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(255, 215, 160, 0.75)';
      ctx.font = 'bold 9px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PENUMBRA 50%', p.x + p.w * 0.5, p.y + 14);
      ctx.restore();
    }

    _drawSource(ctx, s, state) {
      ctx.save();
      // Ancient Solar Emitter Pylon / Arch Ring
      ctx.strokeStyle = 'rgba(255, 209, 102, 0.55)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 18, Math.PI, 0);
      ctx.stroke();

      const pulse = 1 + Math.sin(state.time * 4) * 0.1;
      const g = ctx.createRadialGradient(s.x, s.y, 4, s.x, s.y, 30 * pulse);
      g.addColorStop(0, '#fffbe0');
      g.addColorStop(0.5, '#ffd166');
      g.addColorStop(1, 'rgba(255, 209, 102, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 30 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffe89e';
      ctx.beginPath();
      ctx.arc(s.x, s.y, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    _drawBeams(ctx, segments, time) {
      ctx.save();
      ctx.lineCap = 'round';
      for (const seg of segments) {
        const w = 5 + seg.intensity * 6;
        // Outer glow
        ctx.strokeStyle = seg.inPenumbra ? 'rgba(247, 157, 60, 0.32)' : (seg.color === '#9bf6ff' ? 'rgba(155, 246, 255, 0.35)' : 'rgba(255, 215, 102, 0.35)');
        ctx.lineWidth = w + 10;
        ctx.beginPath();
        ctx.moveTo(seg.x1, seg.y1);
        ctx.lineTo(seg.x2, seg.y2);
        ctx.stroke();

        // Mid beam
        ctx.strokeStyle = seg.color || '#ffd166';
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.moveTo(seg.x1, seg.y1);
        ctx.lineTo(seg.x2, seg.y2);
        ctx.stroke();

        // Bright core
        ctx.strokeStyle = `rgba(255, 255, 245, ${0.4 + 0.5 * seg.intensity})`;
        ctx.lineWidth = Math.max(2, w * 0.38);
        ctx.beginPath();
        ctx.moveTo(seg.x1, seg.y1);
        ctx.lineTo(seg.x2, seg.y2);
        ctx.stroke();

        // Travelling light motes
        const len = Math.hypot(seg.x2 - seg.x1, seg.y2 - seg.y1);
        if (len > 20) {
          const step = 70;
          const offset = (time * 180) % step;
          ctx.fillStyle = '#ffffff';
          for (let d = offset; d < len; d += step) {
            const t = d / len;
            const px = seg.x1 + (seg.x2 - seg.x1) * t;
            const py = seg.y1 + (seg.y2 - seg.y1) * t;
            ctx.beginPath();
            ctx.arc(px, py, 2.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      ctx.restore();
    }

    _drawPreviewBeams(ctx, segments, time) {
      ctx.save();
      ctx.setLineDash([8, 8]);
      ctx.lineDashOffset = -time * 40;
      ctx.strokeStyle = 'rgba(120, 235, 255, 0.45)';
      ctx.lineWidth = 2.5;
      for (const seg of segments) {
        ctx.beginPath();
        ctx.moveTo(seg.x1, seg.y1);
        ctx.lineTo(seg.x2, seg.y2);
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawHiddenMirrorShimmer(ctx, m, time) {
      ctx.save();
      ctx.strokeStyle = `rgba(140, 255, 210, ${0.22 + 0.2 * Math.sin(time * 4)})`;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(m.x, m.y, 24, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(180, 255, 230, 0.7)';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('? Pulse (1/F)', m.x, m.y + 36);
      ctx.restore();
    }

    _drawMirror(ctx, m, isSelected, isLit, showAngles, time) {
      const ep = window.Raycaster.getMirrorEndpoints(m);
      ctx.save();

      // Grounded Stone & Brass Pedestal Plinth (rests flush at m.y + 24)
      ctx.strokeStyle = '#6c7c9e';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(m.x, m.y);
      ctx.lineTo(m.x, m.y + 20);
      ctx.stroke();

      ctx.fillStyle = '#2d3b59';
      ctx.strokeStyle = '#e0b354';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(m.x - 16, m.y + 17, 32, 7, 3);
      ctx.fill();
      ctx.stroke();

      // Selection halo
      if (isSelected) {
        ctx.strokeStyle = `rgba(255, 224, 120, ${0.65 + 0.3 * Math.sin(time * 6)})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(m.x, m.y, 38, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Mirror backing
      ctx.lineCap = 'round';
      ctx.strokeStyle = m.isMaster ? '#ffd166' : m.type === 'splitter' ? '#48bfe3' : '#2a3d66';
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.moveTo(ep.x1, ep.y1);
      ctx.lineTo(ep.x2, ep.y2);
      ctx.stroke();

      // Reflective surface
      ctx.strokeStyle = isLit ? '#fffbe6' : m.type === 'splitter' ? '#9bf6ff' : '#cfe8ff';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(ep.x1, ep.y1);
      ctx.lineTo(ep.x2, ep.y2);
      ctx.stroke();

      // Splitter prism diamond
      if (m.type === 'splitter') {
        ctx.fillStyle = '#9bf6ff';
        ctx.beginPath();
        ctx.moveTo(m.x, m.y - 10);
        ctx.lineTo(m.x + 10, m.y);
        ctx.lineTo(m.x, m.y + 10);
        ctx.lineTo(m.x - 10, m.y);
        ctx.closePath();
        ctx.fill();
      }

      if (showAngles || isSelected) {
        ctx.fillStyle = isSelected ? '#ffd166' : 'rgba(255,255,255,0.65)';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`${Math.round(m.angle)}°`, m.x, m.y - 34);
      }

      ctx.restore();
    }

    _drawCollector(ctx, c, time, nextExpectedOrder, isEclipseWindow) {
      const tType = c.targetType || 'solar';
      const r = c.radius || (tType === 'solar' ? 28 : tType === 'crystal' ? 21 : 24);
      const active = c.charged || c.lit;
      ctx.save();

      // Aura glow
      const auraCol = c.charged
        ? 'rgba(56, 211, 153, 0.85)'
        : tType === 'crystal'
          ? 'rgba(86, 207, 225, 0.55)'
          : tType === 'eclipse'
            ? (isEclipseWindow ? 'rgba(180, 110, 255, 0.78)' : 'rgba(90, 50, 140, 0.32)')
            : active ? 'rgba(255, 224, 110, 0.88)' : 'rgba(255, 209, 102, 0.42)';

      const g = ctx.createRadialGradient(c.x, c.y, 4, c.x, c.y, r * 2.0);
      g.addColorStop(0, auraCol);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(c.x, c.y, r * 2.0, 0, Math.PI * 2);
      ctx.fill();

      if (tType === 'crystal') {
        // Blue Glowing Faceted Crystal Target
        ctx.fillStyle = c.charged ? '#38d399' : c.lit ? '#9bf6ff' : '#1b4965';
        ctx.strokeStyle = '#9bf6ff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(c.x, c.y - r);
        ctx.lineTo(c.x + r * 0.82, c.y);
        ctx.lineTo(c.x, c.y + r);
        ctx.lineTo(c.x - r * 0.82, c.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (tType === 'eclipse') {
        // Dark Purple Eclipse Target with glowing outer ring
        ctx.strokeStyle = isEclipseWindow ? '#ffd166' : '#9d7bff';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = c.charged ? '#38d399' : '#240b42';
        ctx.beginPath();
        ctx.arc(c.x, c.y, r * 0.72, 0, Math.PI * 2);
        ctx.fill();
      } else if (tType === 'moving') {
        // Winged Moving Timing Target
        ctx.strokeStyle = '#9bf6ff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = c.charged ? '#38d399' : '#ffd166';
        ctx.beginPath();
        ctx.arc(c.x, c.y, r * 0.58, 0, Math.PI * 2);
        ctx.fill();
        // Wings
        ctx.fillStyle = 'rgba(155, 246, 255, 0.8)';
        ctx.beginPath();
        ctx.ellipse(c.x - r - 6, c.y, 7, 4, -0.3, 0, Math.PI * 2);
        ctx.ellipse(c.x + r + 6, c.y, 7, 4, 0.3, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // A. Large Golden Solar Target
        ctx.strokeStyle = active ? '#fff3b0' : '#ffd166';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = c.charged ? '#38d399' : c.lit ? '#fff3b0' : '#f79d3c';
        ctx.beginPath();
        ctx.arc(c.x, c.y, r * 0.66, 0, Math.PI * 2);
        ctx.fill();
      }

      // Charge arc
      if (c.chargeProgress > 0 && !c.charged) {
        ctx.strokeStyle = '#38d399';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(c.x, c.y, r + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, c.chargeProgress));
        ctx.stroke();
      }

      // Labels / Order / Window feedback
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      if (c.order) {
        ctx.fillStyle = c.order === nextExpectedOrder ? '#ffd166' : '#ffffff';
        ctx.fillText(`#${c.order}`, c.x, c.y + 4);
      } else if (c.charged) {
        ctx.fillStyle = '#38d399';
        ctx.fillText('ACTIVE ✓', c.x, c.y - r - 10);
      } else if (tType === 'eclipse') {
        ctx.fillStyle = isEclipseWindow ? '#ffd166' : '#c77dff';
        ctx.fillText(isEclipseWindow ? 'ECLIPSE READY' : 'WAIT ECLIPSE', c.x, c.y - r - 10);
      }
      ctx.restore();
    }

    _drawImpacts(ctx, impacts, time) {
      ctx.save();
      for (const imp of impacts) {
        if (imp.kind === 'blocked') {
          ctx.fillStyle = 'rgba(255, 94, 120, 0.8)';
          ctx.beginPath();
          ctx.arc(imp.x, imp.y, 6 + Math.sin(time * 12) * 2, 0, Math.PI * 2);
          ctx.fill();
        } else if (imp.kind === 'dimmed' || imp.kind === 'wait_window') {
          ctx.strokeStyle = '#ff9f43';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(imp.x, imp.y, 9, 0, Math.PI * 2);
          ctx.stroke();
        } else if (imp.kind === 'lit') {
          ctx.fillStyle = 'rgba(255, 248, 200, 0.85)';
          ctx.beginPath();
          ctx.arc(imp.x, imp.y, 7, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    _drawCollectible(ctx, item, time, collectedRunes) {
      if (item.requiresRune && !collectedRunes.has(item.requiresRune)) {
        // Shimmering locked outline
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 160, 230, 0.45)';
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(item.x, item.y, 16, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        return;
      }

      const bob = Math.sin(time * 3.5 + item.x * 0.05) * 5;
      const x = item.x;
      const y = item.y + bob;
      ctx.save();

      if (item.type === 'crystal' || item.type === 'seed' || item.type === 'fragment') {
        const col = item.type === 'seed' ? '#56cfe1' : item.type === 'fragment' ? '#ff9f43' : '#ffd166';
        ctx.fillStyle = col;
        ctx.shadowColor = col;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.moveTo(x, y - 14);
        ctx.lineTo(x + 10, y);
        ctx.lineTo(x, y + 14);
        ctx.lineTo(x - 10, y);
        ctx.closePath();
        ctx.fill();
      } else if (item.type === 'leaf') {
        ctx.fillStyle = '#ffe066';
        ctx.beginPath();
        ctx.ellipse(x, y, 10, 5, Math.sin(time * 2) * 0.4, 0, Math.PI * 2);
        ctx.fill();
      } else if (item.type === 'orb') {
        ctx.fillStyle = '#38d399';
        ctx.shadowColor = '#38d399';
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(x, y, 10, 0, Math.PI * 2);
        ctx.fill();
      } else if (item.type === 'rune') {
        ctx.strokeStyle = '#c77dff';
        ctx.lineWidth = 3;
        ctx.strokeRect(x - 9, y - 9, 18, 18);
        ctx.fillStyle = '#e0aaff';
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fill();
      } else if (item.type === 'rainbow') {
        const grad = ctx.createLinearGradient(x - 12, y - 12, x + 12, y + 12);
        grad.addColorStop(0, '#ff5e78');
        grad.addColorStop(0.5, '#ffd166');
        grad.addColorStop(1, '#56cfe1');
        ctx.fillStyle = grad;
        ctx.shadowColor = '#ffffff';
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.arc(x, y, 12, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawGate(ctx, g, open, time) {
      ctx.save();
      ctx.fillStyle = '#1e2742';
      ctx.strokeStyle = open ? '#ffd166' : '#586787';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(g.x, g.y, g.w, g.h, [28, 28, 4, 4]);
      ctx.fill();
      ctx.stroke();

      if (open) {
        const portal = ctx.createRadialGradient(
          g.x + g.w * 0.5, g.y + g.h * 0.55, 4,
          g.x + g.w * 0.5, g.y + g.h * 0.55, g.w * 0.75
        );
        portal.addColorStop(0, '#fffbe6');
        portal.addColorStop(0.5, '#ffd166');
        portal.addColorStop(1, 'rgba(56, 211, 153, 0.2)');
        ctx.fillStyle = portal;
        ctx.beginPath();
        ctx.ellipse(g.x + g.w * 0.5, g.y + g.h * 0.56, g.w * 0.34, g.h * 0.36, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffd166';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('ENTER GATE', g.x + g.w * 0.5, g.y - 10 + Math.sin(time * 4) * 3);
      } else {
        ctx.fillStyle = '#8b9dc3';
        ctx.font = '10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('LOCKED', g.x + g.w * 0.5, g.y - 8);
      }
      ctx.restore();
    }

    _drawGiantFlower(ctx, fl, time) {
      ctx.save();
      const scale = fl.bloomed ? 1 : 0.25;
      ctx.translate(fl.x, fl.y);
      // Stem
      ctx.strokeStyle = '#2d9d5c';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-10, -40, 0, -90 * scale - 20);
      ctx.stroke();

      const fy = -90 * scale - 20;
      if (fl.bloomed) {
        const glow = ctx.createRadialGradient(0, fy, 8, 0, fy, 95);
        glow.addColorStop(0, 'rgba(255, 245, 160, 0.9)');
        glow.addColorStop(1, 'rgba(255, 200, 60, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, fy, 95, 0, Math.PI * 2);
        ctx.fill();

        for (let i = 0; i < 8; i++) {
          ctx.save();
          ctx.translate(0, fy);
          ctx.rotate((i / 8) * Math.PI * 2 + time * 0.3);
          ctx.fillStyle = i % 2 === 0 ? '#ffd166' : '#ff9ecd';
          ctx.beginPath();
          ctx.ellipse(26, 0, 22, 11, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.fillStyle = '#fff9d6';
        ctx.beginPath();
        ctx.arc(0, fy, 16, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#ff9ecd';
        ctx.beginPath();
        ctx.arc(0, fy, 11, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawCelestialClock(ctx, clock, time, active) {
      ctx.save();
      ctx.translate(clock.x, clock.y);
      ctx.strokeStyle = active ? '#ffd166' : 'rgba(224, 179, 84, 0.55)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, clock.radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.rotate(time * (active ? 0.9 : 0.25));
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (clock.radius - 10), Math.sin(a) * (clock.radius - 10));
        ctx.lineTo(Math.cos(a) * (clock.radius + 6), Math.sin(a) * (clock.radius + 6));
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawMasterTower(ctx, state) {
      const tx = 1490;
      const ty = 555;
      ctx.save();
      ctx.fillStyle = '#2c1e4a';
      ctx.fillRect(tx - 18, ty - 70, 36, 115);
      ctx.strokeStyle = state.phase >= 4 ? '#ffd166' : '#7b5ca8';
      ctx.lineWidth = 3;
      ctx.strokeRect(tx - 18, ty - 70, 36, 115);
      ctx.fillStyle = '#ffd166';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SOLAR TOWER', tx, ty - 80);
      ctx.restore();
    }

    _drawTideWater(ctx, worldW, worldH, tideY, time) {
      ctx.save();
      const g = ctx.createLinearGradient(0, tideY, 0, worldH);
      g.addColorStop(0, 'rgba(56, 182, 255, 0.52)');
      g.addColorStop(0.4, 'rgba(22, 102, 168, 0.72)');
      g.addColorStop(1, 'rgba(10, 38, 84, 0.88)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, worldH);
      for (let x = 0; x <= worldW; x += 40) {
        const wy = tideY + Math.sin(x * 0.02 + time * 2.5) * 6;
        ctx.lineTo(x, wy);
      }
      ctx.lineTo(worldW, worldH);
      ctx.closePath();
      ctx.fill();

      // Surface glint
      ctx.strokeStyle = 'rgba(180, 245, 255, 0.8)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let x = 0; x <= worldW; x += 40) {
        const wy = tideY + Math.sin(x * 0.02 + time * 2.5) * 6;
        if (x === 0) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
      ctx.restore();
    }

    _drawShadowStalker(ctx, st, time) {
      ctx.save();
      const pulse = 1 + Math.sin(st.pulsePhase) * 0.12;
      ctx.fillStyle = st.stunTimer > 0 ? 'rgba(130, 190, 255, 0.6)' : '#120724';
      ctx.shadowColor = st.chasing ? '#ff5e78' : '#9d7bff';
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.radius * pulse, 0, Math.PI * 2);
      ctx.fill();

      // Glowing eyes
      ctx.fillStyle = st.stunTimer > 0 ? '#ffffff' : st.chasing ? '#ff5e78' : '#c77dff';
      ctx.beginPath();
      ctx.arc(st.x - 7, st.y - 3, 3.5, 0, Math.PI * 2);
      ctx.arc(st.x + 7, st.y - 3, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    _drawBoss(ctx, boss, time) {
      ctx.save();
      // Aura
      const g = ctx.createRadialGradient(boss.x, boss.y, 10, boss.x, boss.y, 68);
      g.addColorStop(0, 'rgba(180, 70, 255, 0.8)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(boss.x, boss.y, 68, 0, Math.PI * 2);
      ctx.fill();

      // Shield ring
      ctx.strokeStyle = boss.hitCooldown > 0 ? '#ffd166' : '#c77dff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(boss.x, boss.y, boss.radius + 8, 0, Math.PI * 2);
      ctx.stroke();

      // Core
      ctx.fillStyle = '#150826';
      ctx.beginPath();
      ctx.arc(boss.x, boss.y, boss.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ff5e78';
      ctx.beginPath();
      ctx.arc(boss.x - 10, boss.y - 4, 5, 0, Math.PI * 2);
      ctx.arc(boss.x + 10, boss.y - 4, 5, 0, Math.PI * 2);
      ctx.fill();

      // Projectiles
      for (const pr of boss.projectiles) {
        ctx.fillStyle = '#ff5e78';
        ctx.shadowColor = '#ff5e78';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(pr.x, pr.y, pr.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawPlayer(ctx, p, time, character = 'boy') {
      ctx.save();
      const cx = p.x + p.w * 0.5;
      const cy = p.y + p.h * 0.5;
      const isGirl = character === 'girl';
      const stride = Math.abs(p.vx) > 15 && p.onGround ? Math.sin(time * 16) * 4 : 0;

      // Light Pulse expanding ring
      if (p.pulseTimer > 0) {
        const prog = 1 - p.pulseTimer / 0.6;
        ctx.strokeStyle = `rgba(255, 232, 158, ${1 - prog})`;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(cx, cy, 30 + prog * 190, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Eclipse Shield dome
      if (p.shieldTimer > 0) {
        ctx.fillStyle = 'rgba(255, 209, 102, 0.22)';
        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx, cy, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      if (p.invulnTimer > 0 && Math.floor(time * 16) % 2 === 0) {
        ctx.globalAlpha = 0.45;
      }

      // Tech Solar Backpack (behind torso)
      ctx.fillStyle = '#1f2c48';
      ctx.beginPath();
      ctx.roundRect(cx - p.facing * 14 - 4, p.y + 17, 9, 16, 3);
      ctx.fill();
      ctx.fillStyle = '#48bfe3';
      ctx.beginPath();
      ctx.arc(cx - p.facing * 14, p.y + 22, 2.3, 0, Math.PI * 2);
      ctx.fill();

      // Legs & Sneakers
      ctx.fillStyle = '#24293b';
      ctx.fillRect(cx - 8 + stride * 0.5, p.y + 30, 6, 10);
      ctx.fillRect(cx + 2 - stride * 0.5, p.y + 30, 6, 10);

      // Sneakers (Blue for Boy, Pink for Girl)
      ctx.fillStyle = isGirl ? '#ff4d8d' : '#1d7dfa';
      ctx.fillRect(cx - 9 + stride * 0.5, p.y + 39, 8, 5);
      ctx.fillRect(cx + 1 - stride * 0.5, p.y + 39, 8, 5);

      // Jacket / Hoodie (Cobalt Blue/White for Boy, Amber Yellow/White for Girl)
      ctx.fillStyle = isGirl ? '#ffb703' : '#1e88e5';
      ctx.beginPath();
      ctx.roundRect(cx - 10, p.y + 16, 20, 16, 4);
      ctx.fill();

      // White inner shirt + sun crest
      ctx.fillStyle = '#f8f9fa';
      ctx.fillRect(cx - 4, p.y + 17, 8, 13);
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(cx, p.y + 22, 2.6, 0, Math.PI * 2);
      ctx.fill();

      // Girl golden belt
      if (isGirl) {
        ctx.fillStyle = '#f79d3c';
        ctx.fillRect(cx - 9, p.y + 29, 18, 3);
        ctx.fillStyle = '#56cfe1';
        ctx.fillRect(cx - 2, p.y + 29, 4, 3);
      }

      // Cyan Wrist Gauntlet & Solar Staff
      ctx.fillStyle = '#48bfe3';
      ctx.fillRect(cx + p.facing * 8, p.y + 23, 5, 4);

      ctx.strokeStyle = '#ffe89e';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(cx + p.facing * 13, p.y + 38);
      ctx.lineTo(cx + p.facing * 16, p.y + 6);
      ctx.stroke();
      ctx.fillStyle = '#fff9d6';
      ctx.beginPath();
      ctx.arc(cx + p.facing * 16, p.y + 5, 4.2, 0, Math.PI * 2);
      ctx.fill();

      // Girl Ponytail + Yellow Bow (behind head)
      if (isGirl) {
        ctx.fillStyle = '#5c3317';
        ctx.beginPath();
        ctx.ellipse(cx - p.facing * 12, p.y + 12 + Math.sin(time * 6) * 1.5, 6, 11, p.facing * 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffd166';
        ctx.beginPath();
        ctx.arc(cx - p.facing * 8, p.y + 5, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Face
      ctx.fillStyle = '#ffd9b8';
      ctx.beginPath();
      ctx.arc(cx, p.y + 10, 9.5, 0, Math.PI * 2);
      ctx.fill();

      // Brown Hair
      ctx.fillStyle = '#5c3317';
      ctx.beginPath();
      ctx.arc(cx, p.y + 7, 10, Math.PI, 0);
      ctx.fill();
      if (!isGirl) {
        // Spiky boy hair tufts
        ctx.beginPath();
        ctx.moveTo(cx - 9, p.y + 4);
        ctx.lineTo(cx - 5, p.y - 4);
        ctx.lineTo(cx, p.y + 2);
        ctx.lineTo(cx + 5, p.y - 4);
        ctx.lineTo(cx + 9, p.y + 4);
        ctx.fill();
      }

      // Eyes
      ctx.fillStyle = '#2b190d';
      ctx.beginPath();
      ctx.arc(cx + p.facing * 4, p.y + 10, 2.0, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    renderCharacterPreview(canvas, character, time) {
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const isGirl = character === 'girl';
      const bob = Math.sin(time * 2.5) * 4;
      const cx = w * 0.5;
      const baseY = h * 0.86 + bob;

      // Ground shadow & pedestal glow
      ctx.fillStyle = isGirl ? 'rgba(255, 209, 102, 0.28)' : 'rgba(86, 207, 225, 0.28)';
      ctx.beginPath();
      ctx.ellipse(cx, h * 0.89, 54, 12, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      // Draw scaled detailed hero portrait
      ctx.translate(cx, baseY - 110);
      ctx.scale(2.85, 2.85);

      // Backpack
      ctx.fillStyle = '#1d2b4a';
      ctx.beginPath();
      ctx.roundRect(-18, -14, 10, 20, 3);
      ctx.fill();
      ctx.fillStyle = '#48bfe3';
      ctx.beginPath();
      ctx.arc(-14, -8, 2.5, 0, Math.PI * 2);
      ctx.arc(-14, -1, 2.5, 0, Math.PI * 2);
      ctx.fill();

      // Legs
      ctx.fillStyle = '#23283a';
      ctx.fillRect(-9, 8, 7, 17);
      ctx.fillRect(2, 8, 7, 17);

      // Sneakers
      ctx.fillStyle = isGirl ? '#ff4d8d' : '#1d7dfa';
      ctx.beginPath();
      ctx.roundRect(-11, 23, 10, 6, 2);
      ctx.roundRect(1, 23, 10, 6, 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-11, 27, 10, 2);
      ctx.fillRect(1, 27, 10, 2);

      // Jacket
      ctx.fillStyle = isGirl ? '#ffb703' : '#1e88e5';
      ctx.beginPath();
      ctx.roundRect(-12, -14, 24, 23, 5);
      ctx.fill();

      // White shirt + sun crest
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-5, -13, 10, 19);
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(0, -5, 3.2, 0, Math.PI * 2);
      ctx.fill();

      // Girl belt
      if (isGirl) {
        ctx.fillStyle = '#f79d3c';
        ctx.fillRect(-11, 5, 22, 4);
        ctx.fillStyle = '#56cfe1';
        ctx.beginPath();
        ctx.arc(0, 7, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Arms + Cyan Gauntlets
      ctx.fillStyle = isGirl ? '#ffb703' : '#1e88e5';
      ctx.fillRect(-15, -12, 4, 14);
      ctx.fillRect(11, -12, 4, 14);
      ctx.fillStyle = '#48bfe3';
      ctx.fillRect(-15, 0, 4, 5);
      ctx.fillRect(11, 0, 4, 5);

      // Ponytail for girl
      if (isGirl) {
        ctx.fillStyle = '#5c3317';
        ctx.beginPath();
        ctx.ellipse(-14, -22, 6, 13, 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffd166';
        ctx.beginPath();
        ctx.arc(-9, -31, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Head
      ctx.fillStyle = '#ffd9b8';
      ctx.beginPath();
      ctx.arc(0, -25, 11.5, 0, Math.PI * 2);
      ctx.fill();

      // Hair
      ctx.fillStyle = '#5c3317';
      ctx.beginPath();
      ctx.arc(0, -28, 12.2, Math.PI, 0);
      ctx.fill();
      if (!isGirl) {
        ctx.beginPath();
        ctx.moveTo(-11, -30);
        ctx.lineTo(-7, -40);
        ctx.lineTo(-1, -34);
        ctx.lineTo(4, -41);
        ctx.lineTo(11, -30);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(-5, -31, 7, Math.PI, 0);
        ctx.arc(5, -31, 7, Math.PI, 0);
        ctx.fill();
      }

      // Expressive eyes & smile
      ctx.fillStyle = '#2b190d';
      ctx.beginPath();
      ctx.arc(-4.2, -25, 2.1, 0, Math.PI * 2);
      ctx.arc(4.2, -25, 2.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-3.6, -25.7, 0.8, 0, Math.PI * 2);
      ctx.arc(4.8, -25.7, 0.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#9c563a';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(0, -21, 3.5, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();

      ctx.restore();
    }

    _drawParticles(ctx, particles, time) {
      ctx.save();
      for (const a of particles.ambient) {
        ctx.fillStyle = a.color;
        if (a.kind === 'butterfly') {
          const flap = Math.abs(Math.sin(time * 12 + a.phase));
          ctx.beginPath();
          ctx.ellipse(a.x - 3, a.y, 4 * flap + 1, 3, -0.4, 0, Math.PI * 2);
          ctx.ellipse(a.x + 3, a.y, 4 * flap + 1, 3, 0.4, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.globalAlpha = 0.45 + 0.45 * Math.sin(time * 3 + a.phase);
          ctx.beginPath();
          ctx.arc(a.x, a.y, a.kind === 'firefly' ? 3 : 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

      for (const p of particles.items) {
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    renderEndingCanvas(canvas, endingType, time) {
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const w = canvas.width;
      const h = canvas.height;
      const g = ctx.createLinearGradient(0, 0, 0, h);
      if (endingType === 'A') {
        g.addColorStop(0, '#1f6fb2');
        g.addColorStop(0.55, '#64c9cf');
        g.addColorStop(1, '#ffe89e');
      } else {
        g.addColorStop(0, '#180d33');
        g.addColorStop(0.55, '#3b2478');
        g.addColorStop(1, '#ffd166');
      }
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      const cx = w * 0.5;
      const cy = h * 0.44;
      const rad = ctx.createRadialGradient(cx, cy, 8, cx, cy, 120);
      rad.addColorStop(0, '#ffffff');
      rad.addColorStop(0.4, endingType === 'A' ? 'rgba(255, 224, 110, 0.9)' : 'rgba(199, 125, 255, 0.85)');
      rad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rad;
      ctx.beginPath();
      ctx.arc(cx, cy, 120, 0, Math.PI * 2);
      ctx.fill();

      // Rotating sunbeams
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(time * 0.25);
      ctx.fillStyle = 'rgba(255, 248, 200, 0.22)';
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, 150, a - 0.06, a + 0.06);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Island silhouette
      ctx.fillStyle = endingType === 'A' ? '#246a49' : '#1b1136';
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.quadraticCurveTo(w * 0.5, h * 0.62, w, h);
      ctx.fill();
    }
  }

  if (typeof window !== 'undefined') {
    window.GameRenderer = GameRenderer;
  }
  if (typeof module !== 'undefined') {
    module.exports = { GameRenderer };
  }
})(typeof window !== 'undefined' ? window : globalThis);
