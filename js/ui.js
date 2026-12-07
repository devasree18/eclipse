// UI Controller: Menus, Level Cards, HUD, Modals, Touch Controls & Ending Cinematics

(function (global) {
  class UIController {
    constructor(audio, renderer) {
      this.audio = audio;
      this.renderer = renderer;
      this.engine = null;
      this.endingRaf = null;
      this.menuRaf = null;
      this.currentScreen = 'menu';

      this._cacheElements();
      this._bindButtons();
      this._startMenuLoop();
    }

    attachEngine(engine) {
      this.engine = engine;
      this.refreshMenu();
      this._syncSettingsUI();
    }

    _cacheElements() {
      this.screens = {
        menu: document.getElementById('screen-menu'),
        character: document.getElementById('screen-character'),
        levels: document.getElementById('screen-levels'),
        instructions: document.getElementById('screen-instructions'),
        settings: document.getElementById('screen-settings')
      };
      this.charMode = 'newgame';
      this.selectedChar = 'boy';
      this.hud = document.getElementById('hud');
      this.menuBgCanvas = document.getElementById('menu-bg-canvas');

      this.modals = {
        pause: document.getElementById('modal-pause'),
        complete: document.getElementById('modal-complete'),
        gameover: document.getElementById('modal-gameover'),
        endingChoice: document.getElementById('modal-ending-choice'),
        endingCinematic: document.getElementById('modal-ending-cinematic')
      };

      this.el = {
        btnContinue: document.getElementById('btn-continue'),
        continueLabel: document.getElementById('continue-label'),
        menuHeroLabel: document.getElementById('menu-hero-label'),
        charConfirmName: document.getElementById('char-confirm-name'),
        charPreviewBoy: document.getElementById('char-preview-boy'),
        charPreviewGirl: document.getElementById('char-preview-girl'),
        medalsStrip: document.getElementById('menu-medals-summary'),
        levelGrid: document.getElementById('level-cards-grid'),
        hudLevelTag: document.getElementById('hud-level-tag'),
        hudLevelName: document.getElementById('hud-level-name'),
        hudEnergyVal: document.getElementById('hud-energy-val'),
        hudEnergyBar: document.getElementById('hud-energy-bar'),
        hudCrystals: document.getElementById('hud-crystals'),
        hudLeaves: document.getElementById('hud-leaves'),
        hudRainbows: document.getElementById('hud-rainbows'),
        hudCombo: document.getElementById('hud-combo'),
        hudSunPhase: document.getElementById('hud-sun-phase'),
        hudSunIntensity: document.getElementById('hud-sun-intensity'),
        hudSolarClockCard: document.querySelector('.solar-clock-card'),
        hudTideCard: document.getElementById('hud-tide-card'),
        hudTideState: document.getElementById('hud-tide-state'),
        hudTideLevel: document.getElementById('hud-tide-level'),
        hudTimerCard: document.getElementById('hud-timer-card'),
        hudTimerVal: document.getElementById('hud-timer-val'),
        hudObjective: document.getElementById('hud-objective-text'),
        hudBossWrap: document.getElementById('hud-boss-bar-wrap'),
        hudBossPhase: document.getElementById('hud-boss-phase'),
        hudBossBar: document.getElementById('hud-boss-bar'),
        storyBanner: document.getElementById('hud-story-banner'),
        storySpeaker: document.getElementById('story-speaker'),
        storyText: document.getElementById('story-text'),
        mirrorPanel: document.getElementById('hud-mirror-panel'),
        mirrorLabel: document.getElementById('mirror-panel-label'),
        mirrorAngle: document.getElementById('mirror-angle-val'),
        touchControls: document.getElementById('touch-controls'),
        btnMute: document.getElementById('btn-hud-mute')
      };
    }

    _bindButtons() {
      document.getElementById('btn-new-game').addEventListener('click', () => {
        this.audio.init();
        this.openCharacterSelect('newgame');
      });
      document.getElementById('btn-choose-hero').addEventListener('click', () => {
        this.audio.init();
        this.openCharacterSelect('pick');
      });
      document.getElementById('btn-char-back').addEventListener('click', () => this.showScreen('menu'));
      document.getElementById('card-char-boy').addEventListener('click', () => this.selectCharacter('boy'));
      document.getElementById('card-char-girl').addEventListener('click', () => this.selectCharacter('girl'));
      document.getElementById('btn-char-confirm').addEventListener('click', () => {
        this.engine.saveData.character = this.selectedChar;
        this.engine.persistSave();
        this.refreshMenu();
        if (this.charMode === 'newgame') {
          this.launchLevel(1);
        } else {
          this.showScreen('menu');
        }
      });
      document.getElementById('btn-continue').addEventListener('click', () => {
        this.audio.init();
        const lvl = Math.min(4, this.engine.saveData.unlockedLevel || 1);
        this.launchLevel(lvl);
      });
      document.getElementById('btn-level-select').addEventListener('click', () => {
        this.renderLevelSelect();
        this.showScreen('levels');
      });
      document.getElementById('btn-instructions').addEventListener('click', () => this.showScreen('instructions'));
      document.getElementById('btn-settings').addEventListener('click', () => this.showScreen('settings'));

      document.getElementById('btn-levels-back').addEventListener('click', () => this.showScreen('menu'));
      document.getElementById('btn-instructions-back').addEventListener('click', () => this.showScreen('menu'));
      document.getElementById('btn-settings-back').addEventListener('click', () => this.showScreen('menu'));

      // HUD buttons
      document.getElementById('btn-hud-pause').addEventListener('click', () => this.engine.togglePause());
      document.getElementById('btn-hud-restart').addEventListener('click', () => {
        if (this.engine.state) this.launchLevel(this.engine.state.level.id);
      });
      this.el.btnMute.addEventListener('click', () => {
        const muted = this.audio.toggleMute();
        this.el.btnMute.textContent = muted ? '🔇' : '🔊';
      });
      document.getElementById('btn-rot-ccw').addEventListener('click', () => this.engine.rotateSelectedMirror(-1));
      document.getElementById('btn-rot-cw').addEventListener('click', () => this.engine.rotateSelectedMirror(1));

      document.querySelectorAll('.ability-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          this.engine.activateAbility(btn.dataset.ability);
        });
      });

      // Pause modal
      document.getElementById('btn-resume').addEventListener('click', () => this.engine.togglePause(false));
      document.getElementById('btn-pause-restart').addEventListener('click', () => {
        this.hideAllModals();
        this.launchLevel(this.engine.state.level.id);
      });
      document.getElementById('btn-pause-levels').addEventListener('click', () => {
        this.exitToScreen('levels');
      });
      document.getElementById('btn-pause-menu').addEventListener('click', () => {
        this.exitToScreen('menu');
      });

      // Complete modal
      document.getElementById('btn-next-level').addEventListener('click', () => {
        const nextId = Math.min(4, this.engine.state.level.id + 1);
        this.hideAllModals();
        this.launchLevel(nextId);
      });
      document.getElementById('btn-complete-replay').addEventListener('click', () => {
        this.hideAllModals();
        this.launchLevel(this.engine.state.level.id);
      });
      document.getElementById('btn-complete-menu').addEventListener('click', () => this.exitToScreen('menu'));

      // Game Over modal
      document.getElementById('btn-retry').addEventListener('click', () => {
        this.hideAllModals();
        this.launchLevel(this.engine.state.level.id);
      });
      document.getElementById('btn-gameover-levels').addEventListener('click', () => this.exitToScreen('levels'));
      document.getElementById('btn-gameover-menu').addEventListener('click', () => this.exitToScreen('menu'));

      // Ending Choice & Cinematic
      document.getElementById('btn-ending-a').addEventListener('click', () => this.playEndingCinematic('A'));
      document.getElementById('btn-ending-b').addEventListener('click', () => this.playEndingCinematic('B'));
      document.getElementById('btn-ending-menu').addEventListener('click', () => this.exitToScreen('menu'));
      document.getElementById('btn-ending-levels').addEventListener('click', () => this.exitToScreen('levels'));

      // Settings inputs
      document.getElementById('opt-music').addEventListener('input', e => {
        this.engine.settings.musicVol = Number(e.target.value);
        this.audio.setMusicVolume(this.engine.settings.musicVol / 100);
        this.engine.persistSave();
      });
      document.getElementById('opt-sfx').addEventListener('input', e => {
        this.engine.settings.sfxVol = Number(e.target.value);
        this.audio.setSfxVolume(this.engine.settings.sfxVol / 100);
        this.engine.persistSave();
      });
      document.getElementById('opt-particles').addEventListener('change', e => {
        this.engine.settings.highParticles = e.target.checked;
        this.engine.persistSave();
      });
      document.getElementById('opt-angles').addEventListener('change', e => {
        this.engine.settings.showAngles = e.target.checked;
        this.engine.persistSave();
      });
      document.getElementById('opt-touch').addEventListener('change', e => {
        this.engine.settings.forceTouch = e.target.checked;
        this.engine.persistSave();
        this._updateTouchVisibility();
      });
      document.getElementById('opt-unlock-all').addEventListener('change', e => {
        this.engine.settings.unlockAll = e.target.checked;
        this.engine.persistSave();
        this.refreshMenu();
      });
      document.getElementById('btn-reset-save').addEventListener('click', () => {
        this.engine.resetSave();
        this._syncSettingsUI();
        this.refreshMenu();
      });

      // Touch controls
      const bindHold = (id, keyCode) => {
        const el = document.getElementById(id);
        el.addEventListener('pointerdown', e => { e.preventDefault(); this.engine.keys[keyCode] = true; });
        el.addEventListener('pointerup', () => { this.engine.keys[keyCode] = false; });
        el.addEventListener('pointerleave', () => { this.engine.keys[keyCode] = false; });
      };
      bindHold('touch-left-btn', 'TouchLeft');
      bindHold('touch-right-btn', 'TouchRight');
      document.getElementById('touch-jump').addEventListener('pointerdown', e => { e.preventDefault(); this.engine.jump(); });
      document.getElementById('touch-rot-l').addEventListener('pointerdown', e => { e.preventDefault(); this.engine.rotateSelectedMirror(-1); });
      document.getElementById('touch-rot-r').addEventListener('pointerdown', e => { e.preventDefault(); this.engine.rotateSelectedMirror(1); });
      document.getElementById('touch-interact').addEventListener('pointerdown', e => { e.preventDefault(); this.engine.interactNearestMirror(); });
      document.getElementById('touch-ability').addEventListener('pointerdown', e => { e.preventDefault(); this.engine.activateAbility(); });
    }

    _syncSettingsUI() {
      const s = this.engine.settings;
      document.getElementById('opt-music').value = s.musicVol;
      document.getElementById('opt-sfx').value = s.sfxVol;
      document.getElementById('opt-particles').checked = s.highParticles;
      document.getElementById('opt-angles').checked = s.showAngles;
      document.getElementById('opt-touch').checked = s.forceTouch;
      document.getElementById('opt-unlock-all').checked = s.unlockAll;
    }

    _updateTouchVisibility() {
      const isMobileTouch = window.matchMedia('(pointer: coarse)').matches && window.innerWidth <= 920;
      const show = (this.engine && this.engine.settings.forceTouch) || isMobileTouch;
      this.el.touchControls.classList.toggle('hidden', !show);
    }

    openCharacterSelect(mode = 'newgame') {
      this.charMode = mode;
      const savedChar = (this.engine && this.engine.saveData.character) || 'boy';
      this.selectCharacter(savedChar);
      const confirmBtn = document.getElementById('btn-char-confirm');
      if (mode === 'newgame') {
        confirmBtn.innerHTML = `☀ Start Adventure as <span id="char-confirm-name">${this.selectedChar === 'girl' ? 'Lyra' : 'Kai'}</span>`;
      } else {
        confirmBtn.innerHTML = `✔ Choose <span id="char-confirm-name">${this.selectedChar === 'girl' ? 'Lyra' : 'Kai'}</span>`;
      }
      this.el.charConfirmName = document.getElementById('char-confirm-name');
      this.showScreen('character');
    }

    selectCharacter(charId) {
      this.selectedChar = charId === 'girl' ? 'girl' : 'boy';
      document.getElementById('card-char-boy').classList.toggle('selected', this.selectedChar === 'boy');
      document.getElementById('card-char-girl').classList.toggle('selected', this.selectedChar === 'girl');
      if (this.el.charConfirmName) {
        this.el.charConfirmName.textContent = this.selectedChar === 'girl' ? 'Lyra' : 'Kai';
      }
    }

    showScreen(name) {
      this.currentScreen = name;
      Object.entries(this.screens).forEach(([k, el]) => {
        el.classList.toggle('active', k === name);
      });
      this.hud.classList.add('hidden');
      this.menuBgCanvas.classList.remove('hidden');
      this.hideAllModals();
      if (name === 'menu') this.refreshMenu();
      if (name === 'levels') this.renderLevelSelect();
    }

    refreshMenu() {
      if (!this.engine) return;
      const save = this.engine.saveData;
      const hasProgress = save.unlockedLevel > 1 || Object.keys(save.bestByLevel).length > 0;
      this.el.btnContinue.disabled = !hasProgress;
      this.el.continueLabel.textContent = hasProgress ? `(Region ${save.unlockedLevel})` : '';
      if (this.el.menuHeroLabel) {
        this.el.menuHeroLabel.textContent = save.character === 'girl' ? 'Lyra (Girl)' : 'Kai (Boy)';
      }

      const totalStars = Object.values(save.bestByLevel).reduce((acc, x) => acc + (x.stars || 0), 0);
      this.el.medalsStrip.innerHTML = `
        <span>⭐ Stars: <strong>${totalStars} / 12</strong></span>
        <span>🏅 Regions Cleared: <strong>${Object.keys(save.bestByLevel).length} / 4</strong></span>
        <span>🌅 Ending: <strong>${save.endingSeen ? `Ending ${save.endingSeen}` : 'Unclaimed'}</strong></span>
      `;
    }

    renderLevelSelect() {
      const levels = window.Levels.getLevelList();
      const save = this.engine.saveData;
      const unlockAll = this.engine.settings.unlockAll;
      this.el.levelGrid.innerHTML = '';

      for (const lvl of levels) {
        const unlocked = unlockAll || lvl.id <= (save.unlockedLevel || 1);
        const best = save.bestByLevel[lvl.id];
        const stars = best ? '★'.repeat(best.stars) + '☆'.repeat(3 - best.stars) : '☆☆☆';
        const card = document.createElement('div');
        card.className = `level-card ${unlocked ? '' : 'locked'}`;
        card.innerHTML = `
          <div>
            <div class="level-banner theme-${lvl.id}">
              <span class="diff-badge">${lvl.difficulty}</span>
              <span class="level-num">REGION 0${lvl.id}</span>
            </div>
            <h3 style="margin-top:12px;">${lvl.name}</h3>
            <p style="margin-top:6px;">${lvl.subtitle}</p>
          </div>
          <div>
            <div class="level-meta" style="margin-bottom:10px;">
              <span>${stars}</span>
              <span>${best ? `Best: ${best.score}` : unlocked ? 'Ready' : 'Locked'}</span>
            </div>
            <button class="btn ${unlocked ? 'btn-primary' : 'btn-ghost'}" style="width:100%;" ${unlocked ? '' : 'disabled'}>
              ${unlocked ? 'Play Region' : '🔒 Locked'}
            </button>
          </div>
        `;
        if (unlocked) {
          card.querySelector('button').addEventListener('click', () => this.launchLevel(lvl.id));
        }
        this.el.levelGrid.appendChild(card);
      }
    }

    launchLevel(levelId) {
      this.hideAllModals();
      Object.values(this.screens).forEach(s => s.classList.remove('active'));
      this.menuBgCanvas.classList.add('hidden');
      this.hud.classList.remove('hidden');
      this._updateTouchVisibility();
      this.engine.startLevel(levelId);
    }

    exitToScreen(screenName) {
      if (this.endingRaf) {
        cancelAnimationFrame(this.endingRaf);
        this.endingRaf = null;
      }
      this.engine.stopGame();
      this.showScreen(screenName);
    }

    hideAllModals() {
      Object.values(this.modals).forEach(m => m.classList.add('hidden'));
    }

    setPaused(isPaused) {
      this.modals.pause.classList.toggle('hidden', !isPaused);
    }

    showStoryBanner(speaker, text) {
      this.el.storySpeaker.textContent = speaker;
      this.el.storyText.textContent = text;
      this.el.storyBanner.classList.remove('hidden');
    }

    hideStoryBanner() {
      this.el.storyBanner.classList.add('hidden');
    }

    onLevelStart(state) {
      this.el.hudLevelTag.textContent = `LEVEL ${state.level.id}`;
      this.el.hudLevelName.textContent = state.level.name;
      const needsClock = Boolean(state.level.sunConfig && (state.level.sunConfig.swing > 0 || state.level.sunConfig.eclipseEnabled));
      if (this.el.hudSolarClockCard) {
        this.el.hudSolarClockCard.classList.toggle('hidden', !needsClock);
      }
      this.el.hudTideCard.classList.toggle('hidden', !(state.level.tideConfig && state.level.tideConfig.enabled));
      this.el.hudBossWrap.classList.add('hidden');
      this.el.hudTimerCard.classList.add('hidden');
    }

    updateHud(state, selectedAbility) {
      const lvl = state.level;
      const p = state.player;

      this.el.hudEnergyVal.textContent = `${Math.round(p.energy)}%`;
      this.el.hudEnergyBar.style.width = `${Math.max(0, Math.min(100, p.energy))}%`;

      this.el.hudCrystals.textContent = `${state.collectedRelics}/${state.totalRelics}`;
      this.el.hudLeaves.textContent = state.collectedLeaves;
      this.el.hudRainbows.textContent = state.collectedRainbows;
      this.el.hudCombo.textContent = `x${state.combo}`;

      // Solar clock
      const phaseNames = ['Dawn Sun', 'Morning Light', 'Midday Sun', 'Golden Dusk'];
      const phaseIdx = Math.floor(state.sunPhaseNorm * 4) % 4;
      const isEclipse = state.eclipseDim > 0.3;
      this.el.hudSunPhase.textContent = isEclipse ? 'Eclipse Window!' : phaseNames[phaseIdx];
      this.el.hudSunIntensity.textContent = `Intensity: ${Math.round(state.sunIntensity * 100)}%`;
      this.renderer.renderSolarClock(state.sunPhaseNorm, state.sunIntensity, isEclipse);

      // Tide indicator
      if (lvl.tideConfig && lvl.tideConfig.enabled) {
        this.el.hudTideState.textContent = state.isFloodTide ? 'Flood Tide' : 'Ebb Tide';
        this.el.hudTideLevel.textContent = state.isFloodTide ? 'Lower pier submerged' : 'Lower pier open!';
      }

      // Timer
      if (state.countdownActive) {
        this.el.hudTimerCard.classList.remove('hidden');
        const sec = Math.max(0, Math.ceil(state.countdownTimer));
        const mm = String(Math.floor(sec / 60)).padStart(2, '0');
        const ss = String(sec % 60).padStart(2, '0');
        this.el.hudTimerVal.textContent = `${mm}:${ss}`;
      } else {
        this.el.hudTimerCard.classList.add('hidden');
      }

      // Boss bar
      if (state.boss && state.boss.active && !state.boss.defeated) {
        this.el.hudBossWrap.classList.remove('hidden');
        this.el.hudBossPhase.textContent = `Shield: ${state.boss.shield}/${state.boss.maxShield}`;
        this.el.hudBossBar.style.width = `${(state.boss.shield / state.boss.maxShield) * 100}%`;
      } else {
        this.el.hudBossWrap.classList.add('hidden');
      }

      // Objective tracker
      this.el.hudObjective.textContent = this._computeObjectiveText(state);

      // Mirror panel
      const selM = lvl.mirrors.find(m => m.id === state.selectedMirrorId);
      if (selM && (!selM.hidden || selM.revealed)) {
        this.el.mirrorPanel.classList.remove('hidden');
        this.el.mirrorLabel.textContent = selM.label || 'Mirror';
        this.el.mirrorAngle.textContent = `${Math.round(selM.angle)}°`;
      } else {
        this.el.mirrorPanel.classList.add('hidden');
      }

      // Abilities bar
      document.querySelectorAll('.ability-btn').forEach(btn => {
        const id = btn.dataset.ability;
        const unlocked = lvl.unlockedAbilities.includes(id);
        const cd = state.cooldowns[id] || 0;
        btn.classList.toggle('locked', !unlocked);
        btn.classList.toggle('active', id === selectedAbility);
        const cdEl = btn.querySelector('.ab-cd');
        cdEl.textContent = !unlocked ? '🔒' : cd > 0 ? `${cd.toFixed(1)}s` : '';
      });
    }

    _computeObjectiveText(state) {
      const lvl = state.level;
      const chargedCount = lvl.collectors.filter(c => c.charged).length;
      if (lvl.id === 1) {
        if (state.gateOpen) return 'Enter the open Solar Gate on the far right!';
        return `Collect Sun Crystals (${state.collectedRelics}/${state.totalRelics}) & charge Solar Collectors (${chargedCount}/3)`;
      }
      if (lvl.id === 2) {
        if (state.gateOpen) return 'Enter the Solar Gate to reach the Tidal Observatory!';
        return `Gather Forest Seeds (${state.collectedRelics}/${state.totalRelics}) & ignite Forest Beacons (${chargedCount}/2)`;
      }
      if (lvl.id === 3) {
        if (state.gateOpen) return 'Observatory harmonized! Enter the Gate on the right balcony!';
        return `Activate Receivers in order 1→2→3→4 (Next: #${state.nextExpectedOrder})`;
      }
      if (lvl.id === 4) {
        if (state.phase === 1) return `Phase 1: Gather Solar Fragments (${state.collectedRelics}/${state.totalRelics}) & charge Sky Relay`;
        if (state.phase === 2) {
          const p2 = lvl.collectors.filter(c => c.phase === 2 && c.charged).length;
          return `Phase 2: Align 3 Eclipse Receivers (${p2}/3) before Solar Energy drains!`;
        }
        if (state.phase === 3) return `Phase 3: Reflect Mirror V's beam onto the Eclipse Guardian (${state.boss.shield} shield left)!`;
        return 'Phase 4: Rotate the Master Heliostat (far right) to fire into the Central Solar Tower!';
      }
      return '';
    }

    showLevelComplete(state, stars) {
      const mm = String(Math.floor(state.elapsed / 60)).padStart(2, '0');
      const ss = String(Math.floor(state.elapsed % 60)).padStart(2, '0');
      document.getElementById('complete-title').textContent = `${state.level.name} Restored!`;
      document.getElementById('complete-story').textContent = state.level.storyOutro;
      document.getElementById('complete-stars').textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
      document.getElementById('stat-time').textContent = `${mm}:${ss}`;
      document.getElementById('stat-relics').textContent = `${state.collectedRelics} / ${state.totalRelics}`;
      document.getElementById('stat-score').textContent = Math.round(state.score).toLocaleString();
      document.getElementById('stat-medal').textContent = stars === 3 ? 'Radiant Sun Medal' : stars === 2 ? 'Silver Crescent' : 'Sun Initiate';
      document.getElementById('btn-next-level').classList.toggle('hidden', state.level.id >= 4);
      this.modals.complete.classList.remove('hidden');
    }

    showGameOver(reason) {
      document.getElementById('gameover-reason').textContent = reason;
      this.modals.gameover.classList.remove('hidden');
    }

    showEndingChoice(state) {
      this._endingState = state;
      this.modals.endingChoice.classList.remove('hidden');
    }

    playEndingCinematic(choice) {
      this.modals.endingChoice.classList.add('hidden');
      this.modals.endingCinematic.classList.remove('hidden');

      this.engine.saveData.endingSeen = choice;
      this.engine.persistSave();

      const title = choice === 'A' ? 'Ending A — The Sun Returns' : 'Ending B — The New Guardian';
      const epilogue = choice === 'A'
        ? 'The Master Heliostat unleashes a beam of pure dawn. The ancient eclipse shatters, freeing the First Sun Guardian to rest at last while Solaria blooms in eternal golden sunlight!'
        : 'You step into the heart of the Master Heliostat and accept the ancient crown of light. As the immortal Sun Guardian, your radiant watch keeps every island temple shining forever!';

      document.getElementById('ending-title').textContent = title;
      document.getElementById('ending-epilogue').textContent = epilogue;

      const s = this._endingState;
      const mm = String(Math.floor(s.elapsed / 60)).padStart(2, '0');
      const ss = String(Math.floor(s.elapsed % 60)).padStart(2, '0');
      document.getElementById('ending-stats').innerHTML = `
        <div class="stat-item"><span>Final Time</span><strong>${mm}:${ss}</strong></div>
        <div class="stat-item"><span>Final Score</span><strong>${Math.round(s.score).toLocaleString()}</strong></div>
      `;

      const endCanvas = document.getElementById('ending-canvas');
      let t = 0;
      const anim = () => {
        t += 0.025;
        this.renderer.renderEndingCanvas(endCanvas, choice, t);
        this.endingRaf = requestAnimationFrame(anim);
      };
      if (this.endingRaf) cancelAnimationFrame(this.endingRaf);
      anim();
    }

    _startMenuLoop() {
      let t = 0;
      const tick = () => {
        t += 0.016;
        if (!this.menuBgCanvas.classList.contains('hidden')) {
          this.renderer.renderMenuBackground(t);
        }
        if (this.currentScreen === 'character') {
          this.renderer.renderCharacterPreview(this.el.charPreviewBoy, 'boy', t);
          this.renderer.renderCharacterPreview(this.el.charPreviewGirl, 'girl', t);
        }
        this.menuRaf = requestAnimationFrame(tick);
      };
      this.menuRaf = requestAnimationFrame(tick);
    }
  }

  if (typeof window !== 'undefined') {
    window.UIController = UIController;
  }
})(typeof window !== 'undefined' ? window : globalThis);
