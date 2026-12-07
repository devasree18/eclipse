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
  const api = { Player, ParticleSystem, ShadowStalker };
  if (typeof window !== "undefined") window.Entities = api;
  if (typeof module !== "undefined") module.exports = api;
})();
