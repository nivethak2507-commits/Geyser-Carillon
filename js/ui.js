/**
 * js/ui.js
 * Manages menus, HUD, overlays, level selection, localStorage progression,
 * and on-screen mobile touch controls for G0732 - Geyser Carillon.
 */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'g0732_geyser_carillon_save_v1';

  class UIController {
    constructor() {
      this.el = {
        hud: document.getElementById('hud'),
        touchControls: document.getElementById('touch-controls'),
        touchBells: document.getElementById('touch-bells'),
        bellBtns: Array.from(document.querySelectorAll('.bell-btn')),

        levelBadge: document.getElementById('hud-level-badge'),
        levelName: document.getElementById('hud-level-name'),
        healthFill: document.getElementById('hud-health-fill'),
        healthText: document.getElementById('hud-health-text'),
        frictionPill: document.getElementById('hud-friction-pill'),
        pressureFill: document.getElementById('hud-pressure-fill'),
        timer: document.getElementById('hud-timer'),
        puzzleProgress: document.getElementById('hud-puzzle-progress'),
        objective: document.getElementById('hud-objective'),

        seqBar: document.getElementById('carillon-sequence-hud'),
        seqNodes: document.getElementById('carillon-seq-nodes'),
        feedback: document.getElementById('feedback-banner'),
        bottomBar: document.getElementById('bottom-instruction-bar'),
        instructionBadge: document.getElementById('instruction-badge'),
        instructionText: document.getElementById('instruction-text'),

        menuScreen: document.getElementById('menu-screen'),
        levelSelectScreen: document.getElementById('level-select-screen'),
        howToScreen: document.getElementById('how-to-play-screen'),
        pauseScreen: document.getElementById('pause-screen'),
        levelCompleteScreen: document.getElementById('level-complete-screen'),
        gameOverScreen: document.getElementById('game-over-screen'),
        victoryScreen: document.getElementById('victory-screen'),

        levelCards: document.getElementById('level-cards-container'),
        lcLevelName: document.getElementById('lc-level-name'),
        lcTime: document.getElementById('lc-time'),
        lcBestTime: document.getElementById('lc-best-time'),
        lcHealth: document.getElementById('lc-health'),
        goReason: document.getElementById('game-over-reason'),
        victorySummary: document.getElementById('victory-summary'),

        btnHudSound: document.getElementById('btn-hud-sound'),
        btnMenuSound: document.getElementById('btn-menu-sound'),
        btnPauseSound: document.getElementById('btn-pause-sound'),
        btnNextLevel: document.getElementById('btn-next-level')
      };

      this.save = this._loadSave();
      this.touchEnabled = ('ontouchstart' in global) || (navigator.maxTouchPoints > 0) || global.innerWidth <= 900;
      this.feedbackTimer = null;
    }

    _loadSave() {
      try {
        const raw = global.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          return {
            unlockedLevel: Math.max(1, Math.min(3, parsed.unlockedLevel || 1)),
            bestTimes: parsed.bestTimes || {}
          };
        }
      } catch (_) {}
      return { unlockedLevel: 1, bestTimes: {} };
    }

    _persistSave() {
      try {
        global.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.save));
      } catch (_) {}
    }

    recordLevelCompletion(levelId, seconds) {
      if (levelId >= this.save.unlockedLevel && levelId < 3) {
        this.save.unlockedLevel = levelId + 1;
      }
      const prevBest = this.save.bestTimes[levelId];
      if (prevBest === undefined || seconds < prevBest) {
        this.save.bestTimes[levelId] = seconds;
      }
      this._persistSave();
      return this.save.bestTimes[levelId];
    }

    formatTime(seconds) {
      const s = Math.max(0, Math.ceil(seconds));
      const m = Math.floor(s / 60);
      const rem = s % 60;
      return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
    }

    formatExactTime(seconds) {
      const m = Math.floor(seconds / 60);
      const rem = (seconds % 60).toFixed(1);
      return `${m}m ${rem}s`;
    }

    hideAllScreens() {
      [
        this.el.menuScreen,
        this.el.levelSelectScreen,
        this.el.howToScreen,
        this.el.pauseScreen,
        this.el.levelCompleteScreen,
        this.el.gameOverScreen,
        this.el.victoryScreen
      ].forEach((s) => s.classList.add('hidden'));
    }

    showScreen(screenName) {
      this.hideAllScreens();
      const map = {
        menu: this.el.menuScreen,
        levelSelect: this.el.levelSelectScreen,
        howTo: this.el.howToScreen,
        pause: this.el.pauseScreen,
        levelComplete: this.el.levelCompleteScreen,
        gameOver: this.el.gameOverScreen,
        victory: this.el.victoryScreen
      };
      if (map[screenName]) {
        map[screenName].classList.remove('hidden');
      }
      const isPlaying = screenName === 'playing';
      const showHud = isPlaying || screenName === 'pause';
      this.el.hud.classList.toggle('hidden', !showHud);
      this.el.bottomBar.classList.toggle('hidden', !showHud);
      this.el.touchControls.classList.toggle('hidden', !(isPlaying && this.touchEnabled));
    }

    toggleTouchControls() {
      this.touchEnabled = !this.touchEnabled;
      const hudVisible = !this.el.hud.classList.contains('hidden');
      const pauseHidden = this.el.pauseScreen.classList.contains('hidden');
      this.el.touchControls.classList.toggle('hidden', !(this.touchEnabled && hudVisible && pauseHidden));
      return this.touchEnabled;
    }

    updateSoundButtons(enabled) {
      const label = enabled ? 'SOUND: ON' : 'SOUND: OFF';
      this.el.btnMenuSound.textContent = label;
      this.el.btnPauseSound.textContent = label;
      this.el.btnHudSound.textContent = enabled ? '🔊' : '🔇';
    }

    renderLevelSelect(levels, onSelectLevel) {
      this.el.levelCards.innerHTML = '';
      levels.forEach((lvl) => {
        const unlocked = lvl.id <= this.save.unlockedLevel;
        const best = this.save.bestTimes[lvl.id];

        const card = document.createElement('div');
        card.className = `level-card ${unlocked ? 'unlocked' : 'locked'}`;
        card.innerHTML = `
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
              <span class="badge ${lvl.badgeClass}">LVL ${lvl.id} • ${lvl.difficulty}</span>
              <span class="level-meta">${unlocked ? (best !== undefined ? `BEST: ${this.formatExactTime(best)}` : 'READY') : '🔒 LOCKED'}</span>
            </div>
            <h3>${lvl.name}</h3>
            <p>${lvl.description}</p>
          </div>
          <div style="margin-top:8px;">
            <div class="level-meta" style="margin-bottom:8px;">Bells: ${lvl.bellCount} • Gates: ${lvl.gates.length} • Timer: ${lvl.eruptionTime}s</div>
            <button class="btn ${unlocked ? 'btn-primary' : 'btn-ghost'} btn-sm" style="width:100%;" ${unlocked ? '' : 'disabled'}>
              ${unlocked ? `ENTER LEVEL ${lvl.id}` : 'COMPLETE PREVIOUS LEVEL'}
            </button>
          </div>
        `;
        if (unlocked) {
          card.querySelector('button').addEventListener('click', () => onSelectLevel(lvl.id));
        }
        this.el.levelCards.appendChild(card);
      });
    }

    configureLevelHUD(level) {
      this.el.levelBadge.className = `badge ${level.badgeClass}`;
      this.el.levelBadge.textContent = `LVL ${level.id} • ${level.difficulty}`;
      this.el.levelName.textContent = level.name;

      // Show only bell buttons needed for this level
      this.el.bellBtns.forEach((btn) => {
        const n = Number(btn.dataset.bell);
        btn.classList.toggle('hidden', n > level.bellCount);
      });
    }

    updateHUD(state, nearCarillon, statusText, instruction) {
      const { player, level } = state;

      // Health
      const pct = Math.max(0, (player.hp / player.maxHp) * 100);
      this.el.healthFill.style.width = `${pct}%`;
      this.el.healthText.textContent = `${player.hp} / ${player.maxHp}`;

      // Friction
      const fr = player.currentFriction || 'normal';
      this.el.frictionPill.className = `friction-pill friction-${fr}`;
      this.el.frictionPill.textContent =
        fr === 'zero' ? 'ZERO FRICTION (SLICK)' : fr === 'high' ? 'HIGH FRICTION (GRIP)' : 'NORMAL GRIP';

      // Eruption countdown
      if (!state.eruptionActive) {
        this.el.timer.textContent = 'BASIN CALM';
        this.el.timer.className = 'hud-mono timer-safe';
        this.el.pressureFill.style.width = '5%';
      } else {
        this.el.timer.textContent = this.formatTime(state.eruptionRemaining);
        const ratio = 1 - state.eruptionRemaining / level.eruptionTime;
        this.el.pressureFill.style.width = `${Math.min(100, Math.max(0, ratio * 100))}%`;

        if (state.eruptionRemaining <= 15) {
          this.el.timer.className = 'hud-mono timer-crit';
        } else if (state.eruptionRemaining <= 35) {
          this.el.timer.className = 'hud-mono timer-warn';
        } else {
          this.el.timer.className = 'hud-mono timer-safe';
        }
      }

      // Puzzle progress
      const solvedGates = state.gates.filter((g) => g.open).length;
      if (nearCarillon) {
        const doneCount = nearCarillon.inputIndex;
        const total = nearCarillon.sequence.length;
        this.el.puzzleProgress.textContent = `CARILLON: ${doneCount} / ${total} BELLS • GATES: ${solvedGates} / ${state.gates.length}`;
        this._renderSequenceBar(nearCarillon, state.level.id === 1);
      } else {
        const solvedCars = state.carillons.filter((c) => c.solved).length;
        this.el.puzzleProgress.textContent = `CARILLONS: ${solvedCars} / ${state.carillons.length} • GATES: ${solvedGates} / ${state.gates.length}`;
        this.el.seqBar.classList.add('hidden');
      }

      this.el.touchBells.classList.toggle('near-carillon', Boolean(nearCarillon && !nearCarillon.solved));
      this.el.objective.textContent = statusText;

      if (instruction) {
        this.el.instructionBadge.textContent = instruction.badge;
        this.el.instructionBadge.className = `instruction-badge ${instruction.badgeClass || ''}`.trim();
        this.el.instructionText.textContent = instruction.text;
      }
    }

    _renderSequenceBar(carillon, showHintNumbers) {
      this.el.seqBar.classList.remove('hidden');
      this.el.seqNodes.innerHTML = '';
      carillon.sequence.forEach((bellNum, idx) => {
        const node = document.createElement('span');
        const isDone = idx < carillon.inputIndex || carillon.solved;
        const isNext = !carillon.solved && idx === carillon.inputIndex;
        node.className = `seq-node ${isDone ? 'done' : isNext ? 'active' : ''}`;
        if (isDone || (showHintNumbers && carillon.previewed)) {
          node.textContent = String(bellNum);
        } else {
          node.textContent = '?';
        }
        this.el.seqNodes.appendChild(node);
      });
    }

    showFeedback(message, type = 'info', durationMs = 2000) {
      this.el.feedback.textContent = message;
      this.el.feedback.className = `feedback-banner feedback-${type}`;
      this.el.feedback.classList.remove('hidden');

      if (this.feedbackTimer) clearTimeout(this.feedbackTimer);
      this.feedbackTimer = setTimeout(() => {
        this.el.feedback.classList.add('hidden');
      }, durationMs);
    }

    showLevelComplete(level, elapsedSeconds, bestSeconds, player) {
      this.el.lcLevelName.textContent = `Level ${level.id}: ${level.name} (${level.difficulty})`;
      this.el.lcTime.textContent = this.formatExactTime(elapsedSeconds);
      this.el.lcBestTime.textContent = this.formatExactTime(bestSeconds);
      this.el.lcHealth.textContent = `${player.hp} / ${player.maxHp}`;
      this.showScreen('levelComplete');
    }

    showGameOver(reason) {
      this.el.goReason.textContent = reason;
      this.showScreen('gameOver');
    }

    showFinalVictory(levels, totalRunTime) {
      const rows = levels
        .map((lvl) => {
          const b = this.save.bestTimes[lvl.id];
          return `<div class="stat-row"><span>Level ${lvl.id} (${lvl.difficulty}) — ${lvl.name}</span><strong>${
            b !== undefined ? this.formatExactTime(b) : 'Cleared'
          }</strong></div>`;
        })
        .join('');
      this.el.victorySummary.innerHTML =
        rows +
        `<div class="stat-row" style="border-top:1px solid #334155;padding-top:8px;margin-top:4px;"><span>Final Level Run Time</span><strong style="color:#6ee7b7;">${this.formatExactTime(
          totalRunTime
        )}</strong></div>`;
      this.showScreen('victory');
    }
  }

  global.UIController = UIController;
})(window);
