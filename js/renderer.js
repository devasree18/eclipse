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
  }
  if (typeof window !== "undefined") window.GameRenderer = GameRenderer;
})(typeof window !== "undefined" ? window : globalThis);
