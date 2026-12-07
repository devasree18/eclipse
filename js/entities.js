// Game Entities: Player, Platforms, Collectibles, Enemies, Boss & Particles

(function (global) {
  class Player {
    constructor(x, y) {
      this.x = x;
      this.y = y;
      this.w = 30;
      this.h = 44;
      this.vx = 0;
      this.vy = 0;
      this.facing = 1;
      this.onGround = false;
      this.coyoteTimer = 0;
      this.jumpsLeft = 2;
      this.energy = 100;
      this.maxEnergy = 100;
      this.invulnTimer = 0;
      this.dashTimer = 0;
      this.shieldTimer = 0;
      this.pulseTimer = 0;
      this.visionTimer = 0;
      this.walkCycle = 0;
      this.inDarkZone = false;
      this.inWater = false;
    }
  }

  class ParticleSystem {
    constructor() {
      this.items = [];
      this.ambient = [];
    }

    clear() {
      this.items = [];
      this.ambient = [];
    }

    spawnBurst(x, y, color = '#ffd166', count = 18, speed = 150) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = (0.3 + Math.random() * 0.7) * speed;
        this.items.push({
          x,
          y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 20,
          life: 0.45 + Math.random() * 0.55,
          maxLife: 1.0,
          size: 2.5 + Math.random() * 4,
          color
        });
      }
    }

    spawnSpark(x, y, color = '#ffe89e') {
      this.items.push({
        x: x + (Math.random() - 0.5) * 14,
        y: y + (Math.random() - 0.5) * 14,
        vx: (Math.random() - 0.5) * 28,
        vy: -18 - Math.random() * 35,
        life: 0.6 + Math.random() * 0.4,
        maxLife: 1.0,
        size: 2 + Math.random() * 2.5,
        color
      });
    }

    initAmbient(levelId, width, height, highParticles = true) {
      this.ambient = [];
      const count = highParticles ? 34 : 14;
      for (let i = 0; i < count; i++) {
        if (levelId === 1) {
          // Butterflies & golden pollen
          this.ambient.push({
            kind: i % 3 === 0 ? 'butterfly' : 'pollen',
            x: Math.random() * width,
            y: 80 + Math.random() * (height - 180),
            phase: Math.random() * Math.PI * 2,
            speed: 22 + Math.random() * 26,
            color: i % 2 === 0 ? '#ffd166' : '#ff9ecd'
          });
        } else if (levelId === 2) {
          // Forest fireflies
          this.ambient.push({
            kind: 'firefly',
            x: Math.random() * width,
            y: 90 + Math.random() * (height - 160),
            phase: Math.random() * Math.PI * 2,
            speed: 18 + Math.random() * 22,
            color: i % 2 === 0 ? '#a9ff68' : '#56cfe1'
          });
        } else if (levelId === 3) {
          // Ocean mist & starlight sparkles
          this.ambient.push({
            kind: 'sparkle',
            x: Math.random() * width,
            y: 60 + Math.random() * (height - 200),
            phase: Math.random() * Math.PI * 2,
            speed: 14 + Math.random() * 20,
            color: '#9bf6ff'
          });
        } else {
          // Cosmic solar storm embers
          this.ambient.push({
            kind: 'ember',
            x: Math.random() * width,
            y: Math.random() * height,
            phase: Math.random() * Math.PI * 2,
            speed: 30 + Math.random() * 40,
            color: i % 2 === 0 ? '#ffd166' : '#c77dff'
          });
        }
      }
    }

    update(dt, time, worldW, worldH) {
      for (let i = this.items.length - 1; i >= 0; i--) {
        const p = this.items[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 90 * dt;
        p.life -= dt;
        if (p.life <= 0) {
          this.items.splice(i, 1);
        }
      }

      for (const a of this.ambient) {
        a.phase += dt * 1.8;
        a.x += Math.cos(a.phase * 0.7) * a.speed * dt;
        a.y += Math.sin(a.phase * 1.1) * (a.speed * 0.55) * dt;
        if (a.x < 0) a.x += worldW;
        if (a.x > worldW) a.x -= worldW;
        if (a.y < 40) a.y = worldH - 120;
        if (a.y > worldH - 60) a.y = 80;
      }
    }
  }

  class ShadowStalker {
    constructor(cfg) {
      this.id = cfg.id;
      this.x = cfg.x;
      this.y = cfg.y;
      this.homeX = cfg.x;
      this.homeY = cfg.y;
      this.radius = 22;
      this.patrolMinX = cfg.patrolMinX ?? cfg.x - 120;
      this.patrolMaxX = cfg.patrolMaxX ?? cfg.x + 120;
      this.speed = cfg.speed || 95;
      this.dir = 1;
      this.stunTimer = 0;
      this.chasing = false;
      this.pulsePhase = 0;
    }

    update(dt, player, darkZones) {
      this.pulsePhase += dt * 4;
      if (this.stunTimer > 0) {
        this.stunTimer -= dt;
        return;
      }

      // Shadow Chase: chases player whenever player is inside a dark zone near this stalker
      const playerCenterX = player.x + player.w * 0.5;
      const playerCenterY = player.y + player.h * 0.5;
      let playerInDark = false;
      for (const dz of darkZones) {
        if (
          playerCenterX >= dz.x && playerCenterX <= dz.x + dz.w &&
          playerCenterY >= dz.y && playerCenterY <= dz.y + dz.h
        ) {
          playerInDark = true;
          break;
        }
      }

      const dist = Math.hypot(playerCenterX - this.x, playerCenterY - this.y);
      if (playerInDark && dist < 420) {
        this.chasing = true;
        const dx = playerCenterX - this.x;
        const dy = playerCenterY - this.y;
        const d = Math.hypot(dx, dy) || 1;
        this.x += (dx / d) * this.speed * 1.25 * dt;
        this.y += (dy / d) * this.speed * 0.85 * dt;
      } else {
        this.chasing = false;
        this.x += this.dir * this.speed * 0.7 * dt;
        if (this.x <= this.patrolMinX) this.dir = 1;
        if (this.x >= this.patrolMaxX) this.dir = -1;
        this.y += (this.homeY - this.y) * 2.5 * dt;
      }
    }
  }

  class EclipseGuardianBoss {
    constructor(cfg) {
      this.x = cfg.x;
      this.y = cfg.y;
      this.homeX = cfg.x;
      this.homeY = cfg.y;
      this.radius = 38;
      this.shield = 3;
      this.maxShield = 3;
      this.active = false;
      this.defeated = false;
      this.hitCooldown = 0;
      this.attackTimer = 2.4;
      this.barrierTimer = 0;
      this.projectiles = [];
      this.phaseAngle = 0;
    }

    update(dt, player, umbraZones) {
      if (!this.active || this.defeated) return;
      this.phaseAngle += dt * 1.3;
      if (this.hitCooldown > 0) this.hitCooldown -= dt;

      // Move smoothly across dark sky arena
      this.x = this.homeX + Math.sin(this.phaseAngle) * 140;
      this.y = this.homeY + Math.cos(this.phaseAngle * 1.6) * 55;

      // Toggle temporary boss shadow barriers periodically
      this.barrierTimer += dt;
      const barrierPeriod = 6.5;
      const barrierActive = (this.barrierTimer % barrierPeriod) > 3.8;
      for (const u of umbraZones) {
        if (u.bossBarrier) {
          u.disabled = !barrierActive;
        }
      }

      // Fire shadow orbs at player
      this.attackTimer -= dt;
      if (this.attackTimer <= 0) {
        this.attackTimer = Math.max(1.5, 2.8 - (3 - this.shield) * 0.35);
        const px = player.x + player.w * 0.5;
        const py = player.y + player.h * 0.5;
        const dx = px - this.x;
        const dy = py - this.y;
        const d = Math.hypot(dx, dy) || 1;
        const spd = 210 + (3 - this.shield) * 30;
        this.projectiles.push({
          x: this.x,
          y: this.y,
          vx: (dx / d) * spd,
          vy: (dy / d) * spd,
          radius: 9,
          life: 4.5
        });
      }

      // Update projectiles
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const pr = this.projectiles[i];
        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;
        pr.life -= dt;
        if (pr.life <= 0) {
          this.projectiles.splice(i, 1);
        }
      }
    }
  }

  const api = {
    Player,
    ParticleSystem,
    ShadowStalker,
    EclipseGuardianBoss
  };

  if (typeof window !== 'undefined') {
    window.Entities = api;
  }
  if (typeof module !== 'undefined') {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
