/**
 * js/game.js
 * Core game loop, state management, keyboard & touch input handling,
 * puzzle logic, hazards, and level progression for G0732 - Geyser Carillon.
 */
(function (global) {
  'use strict';

  const LOGICAL_WIDTH = 1280;
  const LOGICAL_HEIGHT = 720;

  class GeyserCarillonGame {
    constructor() {
      this.canvas = document.getElementById('gameCanvas');
      this.renderer = new global.GameRenderer(this.canvas);
      this.audio = global.GeyserAudio;
      this.ui = new global.UIController();
      this.levels = global.GEYSER_LEVELS;

      this.mode = 'menu'; // 'menu' | 'playing' | 'paused' | 'ended'
      this.currentLevelIndex = 0;
      this.state = null;
      this.lastTimestamp = 0;
      this.elapsedTime = 0;

      this.input = {
        left: false,
        right: false,
        jumpHeld: false,
        jumpJustPressed: false
      };

      this._bindUIEvents();
      this._bindKeyboardEvents();
      this._bindTouchEvents();

      this.ui.updateSoundButtons(this.audio.enabled);
      this.ui.showScreen('menu');

      requestAnimationFrame((ts) => this._loop(ts));
      
    }

    _bindUIEvents() {
      const blurClick = (el, fn) => {
        el.addEventListener('click', () => {
          el.blur();
          this.audio.init();
          fn();
        });
      };

      blurClick(document.getElementById('btn-play'), () => {
        const startId = this.ui.save.unlockedLevel || 1;
        this.startLevel(startId);
      });

      blurClick(document.getElementById('btn-level-select'), () => {
        this.ui.renderLevelSelect(this.levels, (lvlId) => this.startLevel(lvlId));
        this.ui.showScreen('levelSelect');
      });

      blurClick(document.getElementById('btn-how-to-play'), () => {
        this.ui.showScreen('howTo');
      });

      blurClick(document.getElementById('btn-close-levels'), () => this.ui.showScreen('menu'));
      blurClick(document.getElementById('btn-close-howto'), () => this.ui.showScreen('menu'));

      const toggleSound = () => {
        const enabled = this.audio.toggle();
        this.ui.updateSoundButtons(enabled);
      };
      blurClick(document.getElementById('btn-menu-sound'), toggleSound);
      blurClick(document.getElementById('btn-pause-sound'), toggleSound);
      blurClick(document.getElementById('btn-hud-sound'), toggleSound);

      blurClick(document.getElementById('btn-hud-touch'), () => {
        const on = this.ui.toggleTouchControls();
        this.ui.showFeedback(on ? 'ON-SCREEN CONTROLS ENABLED' : 'ON-SCREEN CONTROLS HIDDEN', 'info', 1400);
      });

      blurClick(document.getElementById('btn-hud-pause'), () => this.togglePause());
      blurClick(document.getElementById('btn-hud-restart'), () => this.restartCurrentLevel());
      blurClick(document.getElementById('btn-resume'), () => this.togglePause());
      blurClick(document.getElementById('btn-pause-restart'), () => this.restartCurrentLevel());
      blurClick(document.getElementById('btn-pause-menu'), () => this.returnToMenu());

      blurClick(document.getElementById('btn-next-level'), () => {
        const nextId = Math.min(3, this.levels[this.currentLevelIndex].id + 1);
        this.startLevel(nextId);
      });

      blurClick(document.getElementById('btn-lc-replay'), () => this.restartCurrentLevel());
      blurClick(document.getElementById('btn-lc-menu'), () => this.returnToMenu());

      blurClick(document.getElementById('btn-try-again'), () => this.restartCurrentLevel());
      blurClick(document.getElementById('btn-go-menu'), () => this.returnToMenu());

      blurClick(document.getElementById('btn-victory-replay'), () => this.startLevel(1));
      blurClick(document.getElementById('btn-victory-menu'), () => this.returnToMenu());
    }

    _bindKeyboardEvents() {
      global.addEventListener('keydown', (e) => {
        if (e.code === 'Escape') {
          if (this.mode === 'playing' || this.mode === 'paused') {
            e.preventDefault();
            this.togglePause();
          }
          return;
        }

        if (this.mode !== 'playing') return;

        if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'Space'].includes(e.code)) {
          e.preventDefault();
        }

        if (e.code === 'KeyA' || e.code === 'ArrowLeft') this.input.left = true;
        if (e.code === 'KeyD' || e.code === 'ArrowRight') this.input.right = true;

        if ((e.code === 'KeyW' || e.code === 'Space' || e.code === 'ArrowUp') && !e.repeat) {
          this.input.jumpHeld = true;
          this.input.jumpJustPressed = true;
        }

        if (e.code === 'KeyE' && !e.repeat) {
          this.handleInteract();
        }

        const bellKeyMap = {
          Digit1: 1, Numpad1: 1,
          Digit2: 2, Numpad2: 2,
          Digit3: 3, Numpad3: 3,
          Digit4: 4, Numpad4: 4,
          Digit5: 5, Numpad5: 5
        };
        if (bellKeyMap[e.code] && !e.repeat) {
          this.handleBellStrike(bellKeyMap[e.code]);
        }
      });

      global.addEventListener('keyup', (e) => {
        if (e.code === 'KeyA' || e.code === 'ArrowLeft') this.input.left = false;
        if (e.code === 'KeyD' || e.code === 'ArrowRight') this.input.right = false;
        if (e.code === 'KeyW' || e.code === 'Space' || e.code === 'ArrowUp') this.input.jumpHeld = false;
      });

      global.addEventListener('blur', () => {
        this.input.left = false;
        this.input.right = false;
        this.input.jumpHeld = false;
      });
    }

    _bindTouchEvents() {
      const bindHold = (btnId, onDown, onUp) => {
        const el = document.getElementById(btnId);
        const start = (e) => {
          e.preventDefault();
          el.classList.add('pressed');
          onDown();
        };
        const end = (e) => {
          e.preventDefault();
          el.classList.remove('pressed');
          if (onUp) onUp();
        };
        el.addEventListener('pointerdown', start);
        el.addEventListener('pointerup', end);
        el.addEventListener('pointerleave', end);
        el.addEventListener('pointercancel', end);
      };

      bindHold('touch-btn-left', () => { this.input.left = true; }, () => { this.input.left = false; });
      bindHold('touch-btn-right', () => { this.input.right = true; }, () => { this.input.right = false; });
      bindHold('touch-btn-jump', () => {
        if (this.mode === 'playing') {
          this.input.jumpHeld = true;
          this.input.jumpJustPressed = true;
        }
      }, () => {
        this.input.jumpHeld = false;
      });

      bindHold('touch-btn-interact', () => {
        if (this.mode === 'playing') this.handleInteract();
      });

      document.querySelectorAll('.bell-btn').forEach((btn) => {
        btn.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          btn.classList.add('pressed');
          if (this.mode === 'playing') {
            this.handleBellStrike(Number(btn.dataset.bell));
          }
        });
        const release = () => btn.classList.remove('pressed');
        btn.addEventListener('pointerup', release);
        btn.addEventListener('pointerleave', release);
        btn.addEventListener('pointercancel', release);
      });
    }

    startLevel(levelId) {
      const idx = this.levels.findIndex((l) => l.id === levelId);
      this.currentLevelIndex = idx >= 0 ? idx : 0;
      const lvl = this.levels[this.currentLevelIndex];

      this.state = {
        level: lvl,
        player: {
          x: lvl.spawn.x,
          y: lvl.spawn.y,
          w: 30,
          h: 46,
          vx: 0,
          vy: 0,
          onGround: false,
          facing: 1,
          coyoteTimer: 0,
          jumpBufferTimer: 0,
          walkCycle: 0,
          animState: 'idle',
          hp: 3,
          maxHp: 3,
          invulnTimer: 0,
          currentFriction: lvl.defaultFriction || 'normal',
          standingPlatform: null,
          lastSafeX: lvl.spawn.x,
          lastSafeY: lvl.spawn.y
        },
        camera: { x: 0, y: 0 },
        platforms: lvl.platforms.map((p) => ({ ...p })),
        movingPlatforms: lvl.movingPlatforms.map((mp) => ({
          ...mp,
          dirX: 1,
          dirY: 1,
          dx: 0,
          dy: 0
        })),
        movingObstacles: lvl.movingObstacles.map((o) => ({ ...o, dirY: 1 })),
        lavaPools: lvl.lavaPools.map((lp) => ({ ...lp })),
        frictionZones: lvl.frictionZones.map((fz) => ({ ...fz })),
        switches: lvl.switches.map((sw) => ({ ...sw })),
        steamVents: lvl.steamVents.map((sv) => ({
          ...sv,
          phase: 'off',
          wasActive: false,
          moveDir: 1
        })),
        carillons: lvl.carillons.map((c) => ({
          ...c,
          inputIndex: 0,
          solved: false,
          previewed: false,
          previewActive: false,
          previewStep: 0,
          previewTimer: 0,
          errorFlash: 0,
          bellGlow: new Array(c.bellCount).fill(0),
          bellSwing: new Array(c.bellCount).fill(0)
        })),
        gates: lvl.gates.map((g) => ({
          ...g,
          open: false,
          openProgress: 0
        })),
        particles: [],
        shockwaves: [],
        eruptionActive: !lvl.eruptionStartsOnCarillon,
        eruptionRemaining: lvl.eruptionTime,
        runElapsed: 0,
        damageFlash: 0,
        shakeTimer: 0,
        shakeIntensity: 0
      };

      this.input.left = false;
      this.input.right = false;
      this.input.jumpHeld = false;
      this.input.jumpJustPressed = false;

      this.mode = 'playing';
      this.audio.startAmbient();
      this.ui.configureLevelHUD(lvl);
      this.ui.showScreen('playing');
      this.ui.showFeedback(`SECTOR ${lvl.id}: ${lvl.name.toUpperCase()}`, 'info', 2200);
    }

    restartCurrentLevel() {
      const lvl = this.levels[this.currentLevelIndex];
      this.startLevel(lvl.id);
    }

    returnToMenu() {
      this.mode = 'menu';
      this.audio.stopAmbient();
      this.ui.showScreen('menu');
    }

    togglePause() {
      if (this.mode === 'playing') {
        this.mode = 'paused';
        this.ui.showScreen('pause');
      } else if (this.mode === 'paused') {
        this.mode = 'playing';
        this.ui.showScreen('playing');
      }
    }

    _getNearestCarillon() {
      if (!this.state) return null;
      const p = this.state.player;
      const px = p.x + p.w * 0.5;
      const py = p.y + p.h * 0.5;
      let best = null;
      let bestDist = Infinity;

      this.state.carillons.forEach((c) => {
        const d = Math.hypot(px - c.x, py - (c.y - 40));
        if (d <= c.interactRadius && d < bestDist) {
          best = c;
          bestDist = d;
        }
      });
      return best;
    }

    _getNearestSwitch() {
      if (!this.state) return null;
      const p = this.state.player;
      const px = p.x + p.w * 0.5;
      const py = p.y + p.h * 0.5;
      let best = null;
      let bestDist = Infinity;

      this.state.switches.forEach((sw) => {
        const d = Math.hypot(px - sw.x, py - (sw.y - 24));
        if (d <= 68 && d < bestDist) {
          best = sw;
          bestDist = d;
        }
      });
      return best;
    }

    handleInteract() {
      if (!this.state) return;

      // Prioritize Friction Switch if standing right next to one
      const sw = this._getNearestSwitch();
      if (sw) {
        const zone = this.state.frictionZones.find((z) => z.id === sw.zoneId);
        if (zone) {
          zone.state = zone.state === 'high' ? 'zero' : 'high';
          const isZero = zone.state === 'zero';
          this.audio.playSwitch(isZero);
          this.ui.showFeedback(
            isZero ? 'CHAMBER SHIFTED: ZERO FRICTION (SLICK)' : 'CHAMBER SHIFTED: HIGH FRICTION (GRIP)',
            'info',
            1800
          );
          this._spawnShockwave(sw.x, sw.y - 20, isZero ? '#38bdf8' : '#f59e0b', 55);
        }
        return;
      }

      const car = this._getNearestCarillon();
      if (car) {
        if (car.solved) {
          this.ui.showFeedback('This Carillon is already attuned.', 'ok', 1400);
          return;
        }

        // Awaken eruption timer in Level 1 once Carillon is operated
        if (!this.state.eruptionActive) {
          this.state.eruptionActive = true;
          this.ui.showFeedback('CARILLON AWAKENED! GEOTHERMAL PRESSURE RISING!', 'info', 2400);
        }

        car.previewed = true;
        car.previewActive = true;
        car.previewStep = 0;
        car.previewTimer = 0.05;
        if (car.showHintBanner) {
          this.ui.showFeedback(`CHIME SEQUENCE: ${car.sequence.join(' → ')}`, 'info', 3000);
        } else {
          this.ui.showFeedback('LISTEN & WATCH THE BELL SEQUENCE...', 'info', 1800);
        }
      }
    }

    handleBellStrike(bellNum) {
      if (!this.state) return;
      const car = this._getNearestCarillon();

      if (!car) {
        this.ui.showFeedback('Move near a Carillon machine to strike bells!', 'info', 1400);
        return;
      }
      if (car.solved) {
        this.ui.showFeedback('Carillon already unlocked!', 'ok', 1200);
        return;
      }
      if (bellNum > car.bellCount) {
        return;
      }

      // Stop preview if player manually takes over
      car.previewActive = false;

      if (!this.state.eruptionActive) {
        this.state.eruptionActive = true;
      }

      const bellIdx = bellNum - 1;
      const totalW = car.bellCount * 36 + 28;
      const bx = car.x - totalW * 0.5 + 28 + bellIdx * 36;
      const by = car.y - 108 + 20;

      car.bellGlow[bellIdx] = 1.0;
      car.bellSwing[bellIdx] = 1.0;

      const expected = car.sequence[car.inputIndex];
      if (bellNum === expected) {
        this.audio.playBell(bellNum, false);
        this._spawnShockwave(bx, by, '#5eead4', 60);
        car.inputIndex += 1;

        if (car.inputIndex >= car.sequence.length) {
          car.solved = true;
          const gate = this.state.gates.find((g) => g.id === car.linkedGateId);
          if (gate) gate.open = true;
          this.audio.playGateUnlock();
          this.state.shakeTimer = 0.25;
          this.state.shakeIntensity = 6;
          this.ui.showFeedback('ACOUSTIC GATE UNLOCKED!', 'ok', 2200);
        }
      } else {
        // Wrong bell -> horror dissonance + reset sequence
        this.audio.playWrongBell();
        this._spawnShockwave(bx, by, '#ef4444', 75);
        car.inputIndex = 0;
        car.errorFlash = 0.6;
        this.state.damageFlash = 0.65;
        this.state.shakeTimer = 0.35;
        this.state.shakeIntensity = 12;
        this.ui.showFeedback('WRONG BELL! SEQUENCE RESET!', 'err', 1900);
      }
    }

    _spawnShockwave(x, y, color, maxRadius = 60) {
      this.state.shockwaves.push({
        x,
        y,
        color,
        radius: 6,
        maxRadius,
        life: 0.45,
        maxLife: 0.45
      });
    }

    _spawnParticle(x, y, vx, vy, size, color, life) {
      if (this.state.particles.length > 260) return;
      this.state.particles.push({ x, y, vx, vy, size, color, life, maxLife: life });
    }

    _damagePlayer(amount, reason, respawnOnSafeLedge = false) {
      const p = this.state.player;
      if (p.invulnTimer > 0 || this.mode !== 'playing') return;

      p.hp = Math.max(0, p.hp - amount);
      p.invulnTimer = 1.25;
      this.state.damageFlash = 0.9;
      this.state.shakeTimer = 0.35;
      this.state.shakeIntensity = 14;
      this.audio.playDamage();

      if (p.hp <= 0) {
        this._triggerGameOver(reason);
        return;
      }

      if (respawnOnSafeLedge) {
        p.x = p.lastSafeX;
        p.y = p.lastSafeY;
        p.vx = 0;
        p.vy = 0;
        this.ui.showFeedback('BURNED BY MOLTEN POOL! (-1 VITAL)', 'err', 1700);
      } else {
        p.vy = -260;
        this.ui.showFeedback('SCALDED BY HAZARD! (-1 VITAL)', 'err', 1500);
      }
    }

    _triggerGameOver(reason) {
      this.mode = 'ended';
      this.ui.showGameOver(reason);
    }

    _triggerLevelComplete() {
      this.mode = 'ended';
      this.audio.playVictory();
      const lvl = this.state.level;
      const best = this.ui.recordLevelCompletion(lvl.id, this.state.runElapsed);

      if (lvl.id >= this.levels.length) {
        this.ui.showFinalVictory(this.levels, this.state.runElapsed);
      } else {
        this.ui.showLevelComplete(lvl, this.state.runElapsed, best, this.state.player);
      }
    }

    _update(dt) {
      const s = this.state;
      s.runElapsed += dt;

      // Update eruption countdown
      if (s.eruptionActive) {
        s.eruptionRemaining -= dt;
        if (s.eruptionRemaining <= 0) {
          s.eruptionRemaining = 0;
          this.audio.playEruption();
          this._triggerGameOver('Catastrophic geyser eruption sealed the underground route!');
          return;
        }
      }

      // Update moving platforms and obstacles
      global.GeyserPhysics.updateMovingEntities(s, dt);

      // Update player physics
      global.GeyserPhysics.updatePlayerPhysics(s, this.input, dt, () => {
        this.audio.playJump();
      });
      this.input.jumpJustPressed = false;

      // Update gates opening animation
      s.gates.forEach((g) => {
        if (g.open && g.openProgress < 1) {
          g.openProgress = Math.min(1, g.openProgress + dt * 1.45);
        }
      });

      // Update carillons (glow decay + sequence preview playback)
      s.carillons.forEach((car) => {
        if (car.errorFlash > 0) car.errorFlash = Math.max(0, car.errorFlash - dt);
        for (let i = 0; i < car.bellCount; i++) {
          car.bellGlow[i] = Math.max(0, car.bellGlow[i] - dt * 1.6);
          car.bellSwing[i] = Math.max(0, car.bellSwing[i] - dt * 1.3);
        }

        if (car.previewActive) {
          car.previewTimer -= dt;
          if (car.previewTimer <= 0) {
            if (car.previewStep < car.sequence.length) {
              const bellNum = car.sequence[car.previewStep];
              const idx = bellNum - 1;
              car.bellGlow[idx] = 1.0;
              car.bellSwing[idx] = 1.0;
              this.audio.playBell(bellNum, true);

              const totalW = car.bellCount * 36 + 28;
              const bx = car.x - totalW * 0.5 + 28 + idx * 36;
              const by = car.y - 108 + 20;
              this._spawnShockwave(bx, by, '#fbbf24', 52);

              car.previewStep += 1;
              car.previewTimer = 0.52;
            } else {
              car.previewActive = false;
            }
          }
        }
      });

      // Update steam vents + hazard collision
      const p = s.player;
      s.steamVents.forEach((v) => {
        if (v.moveSpeed > 0) {
          v.x += v.moveDir * v.moveSpeed * dt;
          if (v.x >= v.moveMaxX) {
            v.x = v.moveMaxX;
            v.moveDir = -1;
          } else if (v.x <= v.moveMinX) {
            v.x = v.moveMinX;
            v.moveDir = 1;
          }
        }

        const cyclePos = (s.runElapsed + v.phaseOffset) % v.cycleDuration;
        const offDur = Math.max(0.2, v.cycleDuration - v.warnDuration - v.activeDuration);

        if (cyclePos < offDur) {
          v.phase = 'off';
          v.wasActive = false;
        } else if (cyclePos < offDur + v.warnDuration) {
          v.phase = 'warn';
          v.wasActive = false;
          if (Math.random() < 0.35) {
            this._spawnParticle(
              v.x + v.w * 0.5 + (Math.random() - 0.5) * 18,
              v.y - 16,
              (Math.random() - 0.5) * 20,
              -55 - Math.random() * 40,
              3 + Math.random() * 3,
              'rgba(251, 191, 36, 0.7)',
              0.4
            );
          }
        } else {
          v.phase = 'active';
          if (!v.wasActive) {
            v.wasActive = true;
            // Play steam burst SFX if within earshot of camera
            if (Math.abs(v.x - (s.camera.x + LOGICAL_WIDTH * 0.5)) < 850) {
              this.audio.playSteamBurst(0.55);
            }
          }
          if (Math.random() < 0.85) {
            this._spawnParticle(
              v.x + v.w * 0.5 + (Math.random() - 0.5) * 24,
              v.y - 18 - Math.random() * (v.jetHeight * 0.4),
              (Math.random() - 0.5) * 35,
              -180 - Math.random() * 140,
              5 + Math.random() * 6,
              'rgba(226, 232, 240, 0.65)',
              0.55
            );
          }

          const jetBox = {
            x: v.x + 6,
            y: v.y - v.jetHeight,
            w: v.w - 12,
            h: v.jetHeight - 10
          };
          if (global.GeyserPhysics.rectsOverlap(p, jetBox)) {
            this._damagePlayer(1, 'Scalded by superheated geothermal steam vents.');
          }
        }
      });

      // Moving obstacles collision
      s.movingObstacles.forEach((obs) => {
        if (global.GeyserPhysics.rectsOverlap(p, obs)) {
          this._damagePlayer(1, 'Crushed by geothermal chamber machinery.');
        }
      });

      // Lava pools collision + ambient embers
      s.lavaPools.forEach((pool) => {
        if (Math.random() < 0.25) {
          this._spawnParticle(
            pool.x + Math.random() * pool.w,
            pool.y,
            (Math.random() - 0.5) * 20,
            -35 - Math.random() * 45,
            2 + Math.random() * 2.5,
            '#fb923c',
            0.8
          );
        }
        if (global.GeyserPhysics.rectsOverlap(p, pool)) {
          this._damagePlayer(1, 'Consumed by molten geothermal pools.', true);
        }
      });

      // Fallback abyss safety check
      if (p.y > LOGICAL_HEIGHT + 10) {
        this._damagePlayer(1, 'Fell into the geothermal abyss.', true);
      }

      // Ambient cave dust / steam motes
      if (Math.random() < 0.2) {
        this._spawnParticle(
          s.camera.x + Math.random() * LOGICAL_WIDTH,
          LOGICAL_HEIGHT - 40,
          (Math.random() - 0.5) * 14,
          -20 - Math.random() * 25,
          2 + Math.random() * 2,
          'rgba(148, 163, 184, 0.25)',
          2.2
        );
      }

      // Update particles & shockwaves
      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }

      for (let i = s.shockwaves.length - 1; i >= 0; i--) {
        const sw = s.shockwaves[i];
        sw.life -= dt;
        sw.radius += (sw.maxRadius / sw.maxLife) * dt;
        if (sw.life <= 0) s.shockwaves.splice(i, 1);
      }

      // Effects decay
      if (s.damageFlash > 0) s.damageFlash = Math.max(0, s.damageFlash - dt * 2.2);
      if (s.shakeTimer > 0) s.shakeTimer = Math.max(0, s.shakeTimer - dt);

      // Camera smooth follow
      const targetCamX = Math.max(
        0,
        Math.min(s.level.worldWidth - LOGICAL_WIDTH, p.x + p.w * 0.5 - LOGICAL_WIDTH * 0.42)
      );
      s.camera.x += (targetCamX - s.camera.x) * Math.min(1, dt * 7.5);

      // Check exit portal
      if (global.GeyserPhysics.rectsOverlap(p, s.level.exit)) {
        this._triggerLevelComplete();
        return;
      }

      // Compute concise top-HUD status & dynamic bottom-bar instruction
      const nearSw = this._getNearestSwitch();
      const nearCar = this._getNearestCarillon();
      const { statusText, instruction } = this._getHUDStatusAndInstruction(nearSw, nearCar);

      this.ui.updateHUD(s, nearCar, statusText, instruction);
    }

    _getHUDStatusAndInstruction(nearSw, nearCar) {
      const s = this.state;
      const lvlId = s.level.id;
      const px = s.player.x;
      const nextIdx = s.carillons.findIndex((c) => !c.solved);
      const nextUnsolved = nextIdx >= 0 ? s.carillons[nextIdx] : null;

      let statusText = 'STATUS: ALL GATES OPEN — ESCAPE!';
      if (nextUnsolved) {
        statusText = nextUnsolved.previewed
          ? `STATUS: CARILLON ${nextIdx + 1} ACTIVE (${nextUnsolved.inputIndex}/${nextUnsolved.sequence.length})`
          : `STATUS: GATE ${nextIdx + 1} LOCKED`;
      }

      // Contextual proximity instructions take priority
      if (nearSw) {
        const zone = s.frictionZones.find((z) => z.id === nearSw.zoneId);
        const isZero = zone && zone.state === 'zero';
        return {
          statusText,
          instruction: {
            badge: 'SWITCH',
            badgeClass: 'badge-action',
            text: `Press [E] to toggle ${nearSw.label} (${isZero ? 'ZERO FRICTION → switch to HIGH GRIP' : 'HIGH GRIP → switch to ZERO FRICTION'}).`
          }
        };
      }

      if (nearCar && !nearCar.solved) {
        return {
          statusText,
          instruction: {
            badge: 'CARILLON',
            badgeClass: 'badge-action',
            text: nearCar.previewed
              ? `Strike bells [1–${nearCar.bellCount}] in exact order (${nearCar.inputIndex}/${nearCar.sequence.length}) • Press [E] to replay chime.`
              : `Press [E] to hear the ${nearCar.bellCount}-bell sequence, then press keys [1–${nearCar.bellCount}] in order.`
          }
        };
      }

      // Level & progress-specific instructions
      if (lvlId === 1) {
        if (!s.carillons[0].solved) {
          if (px < 460) {
            return {
              statusText,
              instruction: {
                badge: 'EASY • CONTROLS',
                text: 'Objective: Reach the Carillon ahead. Controls: [A/D] or Arrows Move • [W/Space] Jump • [ESC] Pause.'
              }
            };
          }
          if (px < 810) {
            return {
              statusText,
              instruction: {
                badge: 'EASY • HAZARD',
                text: 'Objective: Use the upper stone bridge to pass the slow steam vent and reach the Carillon ahead.'
              }
            };
          }
          return {
            statusText,
            instruction: {
              badge: 'EASY • PUZZLE',
              text: 'Objective: Approach the Carillon, press [E] to hear its chime, and strike [1–3] to open the gate.'
            }
          };
        }
        return {
          statusText,
          instruction: {
            badge: 'EASY • ESCAPE',
            text: 'Objective: Acoustic Gate unlocked! Move right through the open gate to reach the EXIT portal.'
          }
        };
      }

      if (lvlId === 2) {
        if (!s.carillons[0].solved) {
          return {
            statusText,
            instruction: {
              badge: 'MEDIUM • PUZZLE I',
              text: 'Avoid pulsing steam vents and attune the 4-bell Carillon ([E] preview, [1–4] strike) to unlock Gate I.'
            }
          };
        }
        if (!s.carillons[1].solved && px < 1540) {
          return {
            statusText,
            instruction: {
              badge: 'MEDIUM • FRICTION',
              text: 'Use [E] at Friction Switches to toggle HIGH GRIP vs ZERO FRICTION (slick momentum) across the pit.'
            }
          };
        }
        if (!s.carillons[1].solved) {
          return {
            statusText,
            instruction: {
              badge: 'MEDIUM • PUZZLE II',
              text: 'Time the vertical lift past the steam vent and solve 4-bell Carillon II ([E] preview, [1–4] strike).'
            }
          };
        }
        return {
          statusText,
          instruction: {
            badge: 'MEDIUM • ESCAPE',
            text: 'Both gates are open! Sprint right to the EXIT before the eruption pressure cycle ends.'
          }
        };
      }

      // Level 3 (Hard)
      if (!s.carillons[0].solved) {
        return {
          statusText,
          instruction: {
            badge: 'HARD • SECTOR I',
            badgeClass: 'badge-danger',
            text: 'Cross molten pools via moving platforms, evade rapid vents, and solve 5-bell Carillon I ([E], [1–5]).'
          }
        };
      }
      if (!s.carillons[1].solved) {
        return {
          statusText,
          instruction: {
            badge: 'HARD • CORE',
            badgeClass: 'badge-danger',
            text: 'Slick Zero-Friction core: toggle [E] Friction Switches for control, dodge the heated piston, and solve 5-bell Carillon II.'
          }
        };
      }
      if (!s.carillons[2].solved) {
        return {
          statusText,
          instruction: {
            badge: 'HARD • GAUNTLET',
            badgeClass: 'badge-danger',
            text: 'Time alternating rapid steam vents, leap the final molten pool, and solve 5-bell Carillon III ([1–5]).'
          }
        };
      }
      return {
        statusText,
        instruction: {
          badge: 'HARD • ESCAPE',
          badgeClass: 'badge-danger',
          text: 'All Acoustic Gates unlocked! Enter the glowing EXIT portal immediately before the final eruption!'
        }
      };
    }

    _loop(timestamp) {
      const dt = this.lastTimestamp ? Math.min(0.05, (timestamp - this.lastTimestamp) / 1000) : 0.016;
      this.lastTimestamp = timestamp;
      this.elapsedTime += dt;

      if (this.mode === 'playing' && this.state) {
        this._update(dt);
      }

      if (this.state && (this.mode === 'playing' || this.mode === 'paused' || this.mode === 'ended')) {
        this.renderer.render(this.state, this.elapsedTime);
      }

      requestAnimationFrame((ts) => this._loop(ts));
    }
  }

  global.addEventListener('DOMContentLoaded', () => {
    global.__GEYSER_GAME__ = new GeyserCarillonGame();
  });
})(window);
