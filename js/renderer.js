/**
 * js/renderer.js
 * 2D Canvas atmospheric renderer for G0732 - Geyser Carillon.
 * Renders parallax caverns, steam particles, glowing carillon bells,
 * acoustic gates, friction chambers, animated character, and horror lighting.
 */
(function (global) {
  'use strict';

  class GameRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.width = canvas.width;
      this.height = canvas.height;
    }

    render(state, time) {
      const ctx = this.ctx;
      const { level, camera } = state;

      ctx.save();
      ctx.clearRect(0, 0, this.width, this.height);

      // Screen shake offset
      let shakeX = 0;
      let shakeY = 0;
      if (state.shakeTimer > 0) {
        const mag = state.shakeIntensity * (state.shakeTimer / 0.35);
        shakeX = (Math.random() - 0.5) * mag;
        shakeY = (Math.random() - 0.5) * mag;
      }

      this._drawBackground(ctx, level, camera, time);

      ctx.save();
      ctx.translate(-camera.x + shakeX, -camera.y + shakeY);

      this._drawFrictionZones(ctx, state, time);
      this._drawLavaPools(ctx, state, time);
      this._drawPlatforms(ctx, state, time);
      this._drawMovingObstacles(ctx, state, time);
      this._drawSwitches(ctx, state, time);
      this._drawCarillons(ctx, state, time);
      this._drawGates(ctx, state, time);
      this._drawExitPortal(ctx, state, time);
      this._drawSteamVents(ctx, state, time);
      this._drawPlayer(ctx, state, time);
      this._drawParticles(ctx, state);
      this._drawShockwaves(ctx, state);

      ctx.restore();

      // Atmospheric lighting & horror vignette in screen space
      this._drawAtmosphere(ctx, state, time);

      ctx.restore();
    }

    _drawBackground(ctx, level, camera, time) {
      const grad = ctx.createLinearGradient(0, 0, 0, this.height);
      grad.addColorStop(0, level.theme.bgTop);
      grad.addColorStop(1, level.theme.bgBottom);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.width, this.height);

      // Distant parallax rock pillars & geothermal pipes
      const p1 = -(camera.x * 0.18) % 320;
      ctx.fillStyle = 'rgba(10, 14, 22, 0.72)';
      for (let x = p1 - 320; x < this.width + 320; x += 320) {
        ctx.fillRect(x + 40, 0, 54, this.height);
        ctx.fillRect(x + 195, 60, 26, this.height - 60);
        // Horizontal distant pipe
        ctx.fillRect(x, 145, 320, 14);
      }

      // Midground industrial arches & flickering sconces
      const p2 = -(camera.x * 0.38) % 420;
      for (let x = p2 - 420; x < this.width + 420; x += 420) {
        ctx.fillStyle = 'rgba(17, 23, 33, 0.8)';
        ctx.fillRect(x + 90, 0, 22, this.height);
        ctx.fillRect(x + 290, 0, 18, this.height);

        // Flickering cavern light
        const flicker = 0.55 + Math.sin(time * 7 + x) * 0.15 + Math.sin(time * 13) * 0.08;
        const glow = ctx.createRadialGradient(x + 101, 220, 4, x + 101, 220, 95);
        glow.addColorStop(0, `rgba(245, 158, 11, ${0.24 * flicker})`);
        glow.addColorStop(1, 'rgba(245, 158, 11, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(x + 6, 125, 190, 190);
      }
    }

    _drawFrictionZones(ctx, state, time) {
      state.frictionZones.forEach((fz) => {
        const isZero = fz.state === 'zero';
        ctx.save();
        ctx.fillStyle = isZero
          ? 'rgba(56, 189, 248, 0.07)'
          : 'rgba(245, 158, 11, 0.07)';
        ctx.fillRect(fz.x, fz.y, fz.w, fz.h);

        // Animated floor sheen strip
        ctx.strokeStyle = isZero
          ? 'rgba(56, 189, 248, 0.55)'
          : 'rgba(245, 158, 11, 0.55)';
        ctx.lineWidth = 2;
        ctx.setLineDash(isZero ? [18, 10] : [6, 6]);
        ctx.lineDashOffset = isZero ? -time * 60 : 0;
        ctx.strokeRect(fz.x + 2, 16, fz.w - 4, this.height - 32);
        ctx.setLineDash([]);
        ctx.restore();
      });
    }

    _drawLavaPools(ctx, state, time) {
      state.lavaPools.forEach((pool) => {
        const grad = ctx.createLinearGradient(0, pool.y, 0, pool.y + pool.h);
        grad.addColorStop(0, '#fb923c');
        grad.addColorStop(0.3, '#ea580c');
        grad.addColorStop(1, '#7f1d1d');
        ctx.fillStyle = grad;
        ctx.fillRect(pool.x, pool.y, pool.w, pool.h);

        // Glowing top surface wave
        ctx.fillStyle = '#fde047';
        for (let wx = pool.x; wx < pool.x + pool.w; wx += 18) {
          const waveY = pool.y + Math.sin(time * 4 + wx * 0.05) * 2.5;
          ctx.fillRect(wx, waveY, 10, 3);
        }

        // Glow aura
        const aura = ctx.createLinearGradient(0, pool.y - 38, 0, pool.y);
        aura.addColorStop(0, 'rgba(239, 68, 68, 0)');
        aura.addColorStop(1, 'rgba(251, 146, 60, 0.35)');
        ctx.fillStyle = aura;
        ctx.fillRect(pool.x, pool.y - 38, pool.w, 38);
      });
    }

    _drawPlatforms(ctx, state) {
      const { theme } = state.level;
      const all = [
        ...state.platforms.map((p) => ({ ...p, moving: false })),
        ...state.movingPlatforms.map((p) => ({ ...p, moving: true }))
      ];

      all.forEach((p) => {
        ctx.fillStyle = theme.platformFill;
        ctx.fillRect(p.x, p.y, p.w, p.h);

        // Top rim
        ctx.fillStyle = p.moving ? '#f59e0b' : theme.platformTop;
        ctx.fillRect(p.x, p.y, p.w, 5);

        // Industrial rivets
        ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
        for (let rx = p.x + 12; rx < p.x + p.w - 8; rx += 32) {
          ctx.fillRect(rx, p.y + 9, 4, 4);
        }

        ctx.strokeStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(p.x, p.y, p.w, p.h);
      });
    }

    _drawMovingObstacles(ctx, state, time) {
      state.movingObstacles.forEach((obs) => {
        // Piston rod
        ctx.fillStyle = '#475569';
        ctx.fillRect(obs.x + obs.w * 0.5 - 5, 0, 10, obs.y);

        // Heated crusher head
        const grad = ctx.createLinearGradient(obs.x, obs.y, obs.x, obs.y + obs.h);
        grad.addColorStop(0, '#451a03');
        grad.addColorStop(1, '#dc2626');
        ctx.fillStyle = grad;
        ctx.fillRect(obs.x, obs.y, obs.w, obs.h);

        ctx.strokeStyle = `rgba(253, 186, 116, ${0.65 + Math.sin(time * 8) * 0.25})`;
        ctx.lineWidth = 2;
        ctx.strokeRect(obs.x, obs.y, obs.w, obs.h);
      });
    }

    _drawSwitches(ctx, state, time) {
      state.switches.forEach((sw) => {
        const zone = state.frictionZones.find((z) => z.id === sw.zoneId);
        const isZero = zone && zone.state === 'zero';
        const color = isZero ? '#38bdf8' : '#f59e0b';

        // Pedestal
        ctx.fillStyle = '#334155';
        ctx.fillRect(sw.x - 14, sw.y - 34, 28, 34);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(sw.x - 18, sw.y - 8, 36, 8);

        // Lever arm
        ctx.save();
        ctx.translate(sw.x, sw.y - 30);
        ctx.rotate(isZero ? -0.45 : 0.45);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(-3, -24, 6, 24);
        ctx.beginPath();
        ctx.arc(0, -26, 7, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
        ctx.restore();

        // Glow indicator
        const pulse = 0.65 + Math.sin(time * 5) * 0.3;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y - 18, 5, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.globalAlpha = pulse;
        ctx.fill();
        ctx.globalAlpha = 1;
      });
    }

    _drawCarillons(ctx, state, time) {
      state.carillons.forEach((car) => {
        const totalW = car.bellCount * 36 + 28;
        const left = car.x - totalW * 0.5;
        const frameTop = car.y - 122;

        // Industrial brass frame & vent pipes
        ctx.fillStyle = '#292218';
        ctx.fillRect(left, frameTop, 10, 122);
        ctx.fillRect(left + totalW - 10, frameTop, 10, 122);
        ctx.fillStyle = '#785a32';
        ctx.fillRect(left - 4, frameTop, totalW + 8, 12);

        // Steam console pedestal in front
        ctx.fillStyle = car.solved ? '#065f46' : '#3f2e18';
        ctx.fillRect(car.x - 22, car.y - 44, 44, 44);
        ctx.strokeStyle = car.solved ? '#34d399' : '#d97706';
        ctx.lineWidth = 2;
        ctx.strokeRect(car.x - 22, car.y - 44, 44, 44);

        // Pressure gauge dial
        ctx.beginPath();
        ctx.arc(car.x, car.y - 24, 10, 0, Math.PI * 2);
        ctx.fillStyle = '#0f172a';
        ctx.fill();
        ctx.strokeStyle = car.solved ? '#6ee7b7' : '#fbbf24';
        ctx.stroke();

        // Individual tuned bells 1..N
        for (let i = 0; i < car.bellCount; i++) {
          const bellNum = i + 1;
          const bx = left + 28 + i * 36;
          const by = frameTop + 14;
          const glow = car.bellGlow[i] || 0;
          const swing = Math.sin(time * 22) * (car.bellSwing[i] || 0) * 0.35;

          ctx.save();
          ctx.translate(bx, by);
          ctx.rotate(swing);

          // Bell glow halo
          if (glow > 0.05 || car.solved) {
            const halo = ctx.createRadialGradient(0, 22, 3, 0, 22, 34);
            const col = car.solved
              ? 'rgba(52, 211, 153, 0.55)'
              : car.errorFlash > 0
                ? 'rgba(239, 68, 68, 0.7)'
                : `rgba(94, 234, 212, ${0.85 * glow})`;
            halo.addColorStop(0, col);
            halo.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = halo;
            ctx.beginPath();
            ctx.arc(0, 22, 34, 0, Math.PI * 2);
            ctx.fill();
          }

          // Bell body
          ctx.beginPath();
          ctx.moveTo(-10, 8);
          ctx.quadraticCurveTo(-11, 24, -15, 32);
          ctx.lineTo(15, 32);
          ctx.quadraticCurveTo(11, 24, 10, 8);
          ctx.arc(0, 8, 10, 0, Math.PI, true);
          ctx.closePath();

          if (car.errorFlash > 0) {
            ctx.fillStyle = '#ef4444';
          } else if (car.solved) {
            ctx.fillStyle = '#34d399';
          } else if (glow > 0.1) {
            ctx.fillStyle = '#5eead4';
          } else {
            ctx.fillStyle = '#b48a4e';
          }
          ctx.fill();
          ctx.strokeStyle = '#fde68a';
          ctx.lineWidth = 1.2;
          ctx.stroke();

          ctx.restore();

          // Bell number badge above frame
          ctx.font = 'bold 12px Consolas, monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = glow > 0.1 ? '#5eead4' : '#f3e8d2';
          ctx.fillText(String(bellNum), bx, frameTop - 6);
        }
      });
    }

    _drawGates(ctx, state, time) {
      state.gates.forEach((g) => {
        const curH = g.h * (1 - g.openProgress);
        if (curH <= 2) return;

        ctx.save();
        // Gate pillar
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(g.x, g.y, g.w, curH);

        // Resonant acoustic strings
        const pulse = 0.55 + Math.sin(time * 6) * 0.35;
        ctx.strokeStyle = g.open ? '#34d399' : `rgba(245, 158, 11, ${pulse})`;
        ctx.lineWidth = 2;
        for (let sx = g.x + 6; sx < g.x + g.w - 4; sx += 7) {
          ctx.beginPath();
          ctx.moveTo(sx, g.y + 4);
          ctx.lineTo(sx, g.y + curH - 4);
          ctx.stroke();
        }

        ctx.strokeStyle = '#94a3b8';
        ctx.strokeRect(g.x, g.y, g.w, curH);
        ctx.restore();
      });
    }

    _drawExitPortal(ctx, state, time) {
      const ex = state.level.exit;
      const cx = ex.x + ex.w * 0.5;
      const cy = ex.y + ex.h * 0.5;

      // Beacon glow
      const glow = ctx.createRadialGradient(cx, cy, 8, cx, cy, 78);
      glow.addColorStop(0, 'rgba(52, 211, 153, 0.55)');
      glow.addColorStop(1, 'rgba(16, 185, 129, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, 78, 0, Math.PI * 2);
      ctx.fill();

      // Archway
      ctx.fillStyle = '#064e3b';
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(ex.x, ex.y, ex.w, ex.h, [28, 28, 4, 4]);
      ctx.fill();
      ctx.stroke();

      // Rotating inner vortex
      ctx.save();
      ctx.translate(cx, cy + 4);
      ctx.rotate(time * 1.8);
      ctx.strokeStyle = '#a7f3d0';
      ctx.lineWidth = 2;
      ctx.strokeRect(-14, -14, 28, 28);
      ctx.restore();

      ctx.font = 'bold 12px Consolas, monospace';
      ctx.fillStyle = '#a7f3d0';
      ctx.textAlign = 'center';
      ctx.fillText('EXIT', cx, ex.y - 8);
    }

    _drawSteamVents(ctx, state, time) {
      state.steamVents.forEach((v) => {
        // Nozzle housing
        ctx.fillStyle = '#334155';
        ctx.fillRect(v.x, v.y - 12, v.w, 12);
        ctx.fillStyle = v.phase === 'active' ? '#ef4444' : v.phase === 'warn' ? '#f59e0b' : '#475569';
        ctx.fillRect(v.x + 6, v.y - 16, v.w - 12, 6);

        // Warning telegraph glow
        if (v.phase === 'warn') {
          const pulse = 0.4 + Math.sin(time * 24) * 0.35;
          ctx.fillStyle = `rgba(245, 158, 11, ${pulse})`;
          ctx.fillRect(v.x + 4, v.y - 42, v.w - 8, 28);
        }

        // Active superheated steam jet
        if (v.phase === 'active') {
          const jetGrad = ctx.createLinearGradient(0, v.y - v.jetHeight, 0, v.y);
          jetGrad.addColorStop(0, 'rgba(226, 232, 240, 0.15)');
          jetGrad.addColorStop(0.4, 'rgba(248, 250, 252, 0.8)');
          jetGrad.addColorStop(1, 'rgba(251, 191, 36, 0.75)');
          ctx.fillStyle = jetGrad;
          ctx.fillRect(v.x + 5, v.y - v.jetHeight, v.w - 10, v.jetHeight - 12);
        }
      });
    }

    _drawPlayer(ctx, state, time) {
      const p = state.player;
      if (p.invulnTimer > 0 && Math.floor(time * 18) % 2 === 0) {
        return; // Hurt blink
      }

      const cx = p.x + p.w * 0.5;
      const cy = p.y + p.h * 0.5;

      // Lantern light cone ahead of player
      ctx.save();
      const lanternGrad = ctx.createRadialGradient(
        cx + p.facing * 14,
        cy - 6,
        4,
        cx + p.facing * 55,
        cy - 4,
        110
      );
      lanternGrad.addColorStop(0, 'rgba(253, 224, 71, 0.28)');
      lanternGrad.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = lanternGrad;
      ctx.beginPath();
      ctx.arc(cx + p.facing * 35, cy - 4, 110, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Articulated legs
      const legSwing = p.animState === 'run' ? Math.sin(p.walkCycle) * 7 : p.animState === 'jump' ? 5 : 0;
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 4, p.y + 30);
      ctx.lineTo(cx - 5 - legSwing, p.y + p.h - 2);
      ctx.moveTo(cx + 4, p.y + 30);
      ctx.lineTo(cx + 5 + legSwing, p.y + p.h - 2);
      ctx.stroke();

      // Body / Coat
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(p.x + 4, p.y + 15, p.w - 8, 20, 4);
      ctx.fill();
      ctx.stroke();

      // Brass diving/geothermal helmet
      ctx.beginPath();
      ctx.arc(cx, p.y + 10, 10, 0, Math.PI * 2);
      ctx.fillStyle = '#b48a4e';
      ctx.fill();
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Glowing visor
      ctx.fillStyle = '#5eead4';
      const vx = p.facing > 0 ? cx + 2 : cx - 8;
      ctx.fillRect(vx, p.y + 7, 6, 5);
    }

    _drawParticles(ctx, state) {
      state.particles.forEach((pt) => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
    }

    _drawShockwaves(ctx, state) {
      state.shockwaves.forEach((sw) => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, sw.life / sw.maxLife);
        ctx.strokeStyle = sw.color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      });
    }

    _drawAtmosphere(ctx, state, time) {
      // Dark horror peripheral vignette
      const vig = ctx.createRadialGradient(
        this.width * 0.5,
        this.height * 0.5,
        this.width * 0.25,
        this.width * 0.5,
        this.height * 0.5,
        this.width * 0.7
      );
      vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
      vig.addColorStop(1, 'rgba(2, 4, 8, 0.72)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, this.width, this.height);

      // Eruption critical red pulse overlay
      if (state.eruptionActive && state.eruptionRemaining <= 15) {
        const pulse = (Math.sin(time * 8) * 0.5 + 0.5) * 0.18;
        ctx.fillStyle = `rgba(220, 38, 38, ${pulse})`;
        ctx.fillRect(0, 0, this.width, this.height);
      }

      // Wrong bell / damage red flash
      if (state.damageFlash > 0) {
        ctx.fillStyle = `rgba(239, 68, 68, ${state.damageFlash * 0.38})`;
        ctx.fillRect(0, 0, this.width, this.height);
      }
    }
  }

  global.GameRenderer = GameRenderer;
})(window);
