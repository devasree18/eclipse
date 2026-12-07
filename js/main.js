// Application Bootstrap for Eclipse Heliostat: The Last Light

window.addEventListener('DOMContentLoaded', () => {
  const gameCanvas = document.getElementById('game-canvas');
  const audio = new window.AudioManager();
  const renderer = new window.GameRenderer(gameCanvas);
  const ui = new window.UIController(audio, renderer);
  const engine = new window.GameEngine(gameCanvas, audio, renderer, ui);

  ui.attachEngine(engine);

  const handleResize = () => renderer.resize();
  window.addEventListener('resize', handleResize);
  handleResize();

  // Unlock Web Audio on first user interaction
  const unlockAudio = () => {
    audio.init();
    window.removeEventListener('pointerdown', unlockAudio);
    window.removeEventListener('keydown', unlockAudio);
  };
  window.addEventListener('pointerdown', unlockAudio);
  window.addEventListener('keydown', unlockAudio);

  // Expose debug handle for automated verification if needed
  window.__ECLIPSE_GAME__ = { engine, ui, renderer, audio };
});
