/**
 * js/physics.js
 * Player movement, gravity, friction zones, moving platforms, and AABB collisions
 * for G0732 - Geyser Carillon.
 */
(function (global) {
  'use strict';

  const GRAVITY = 1480;
  const MAX_FALL_SPEED = 860;
  const JUMP_VELOCITY = -575;
  const COYOTE_TIME = 0.11;
  const JUMP_BUFFER_TIME = 0.12;

  const FRICTION_PROFILES = {
    normal: { maxSpeed: 275, accel: 2100, decel: 2200, airAccel: 1450 },
    high:   { maxSpeed: 195, accel: 2600, decel: 4400, airAccel: 1350 },
    zero:   { maxSpeed: 390, accel: 760,  decel: 42,   airAccel: 900 }
  };

  function rectsOverlap(a, b) {
    return (
      a.x < b.x + b.w &&
      a.x + a.w > b.x &&
      a.y < b.y + b.h &&
      a.y + a.h > b.y
    );
  }

  function updateMovingEntities(state, dt) {
    // Update moving platforms and compute per-frame delta
    state.movingPlatforms.forEach((mp) => {
      const prevX = mp.x;
      const prevY = mp.y;

      if (mp.maxX > mp.minX) {
        mp.x += mp.dirX * mp.speed * dt;
        if (mp.x >= mp.maxX) {
          mp.x = mp.maxX;
          mp.dirX = -1;
        } else if (mp.x <= mp.minX) {
          mp.x = mp.minX;
          mp.dirX = 1;
        }
      }

      if (mp.maxY > mp.minY) {
        mp.y += mp.dirY * mp.speed * dt;
        if (mp.y >= mp.maxY) {
          mp.y = mp.maxY;
          mp.dirY = -1;
        } else if (mp.y <= mp.minY) {
          mp.y = mp.minY;
          mp.dirY = 1;
        }
      }

      mp.dx = mp.x - prevX;
      mp.dy = mp.y - prevY;
    });

    // Update moving obstacles
    state.movingObstacles.forEach((obs) => {
      obs.y += obs.dirY * obs.speed * dt;
      if (obs.y >= obs.maxY) {
        obs.y = obs.maxY;
        obs.dirY = -1;
      } else if (obs.y <= obs.minY) {
        obs.y = obs.minY;
        obs.dirY = 1;
      }
    });
  }

  function getActiveFriction(player, state) {
    const cx = player.x + player.w * 0.5;
    const cy = player.y + player.h * 0.5;
    for (let i = 0; i < state.frictionZones.length; i++) {
      const fz = state.frictionZones[i];
      if (cx >= fz.x && cx <= fz.x + fz.w && cy >= fz.y && cy <= fz.y + fz.h) {
        return fz.state;
      }
    }
    return state.level.defaultFriction || 'normal';
  }

  function updatePlayerPhysics(state, input, dt, onJumpCallback) {
    const p = state.player;
    p.currentFriction = getActiveFriction(p, state);
    const profile = FRICTION_PROFILES[p.currentFriction] || FRICTION_PROFILES.normal;

    // Carry player if standing on a moving platform
    if (p.onGround && p.standingPlatform) {
      p.x += p.standingPlatform.dx || 0;
      p.y += p.standingPlatform.dy || 0;
    }

    // Horizontal input
    let moveDir = 0;
    if (input.left) moveDir -= 1;
    if (input.right) moveDir += 1;

    if (moveDir !== 0) {
      p.facing = moveDir;
      const accel = p.onGround ? profile.accel : profile.airAccel;
      p.vx += moveDir * accel * dt;
      if (p.vx > profile.maxSpeed) p.vx = Math.max(profile.maxSpeed, p.vx - 900 * dt);
      if (p.vx < -profile.maxSpeed) p.vx = Math.min(-profile.maxSpeed, p.vx + 900 * dt);
    } else if (p.onGround) {
      const decel = profile.decel * dt;
      if (Math.abs(p.vx) <= decel) {
        p.vx = 0;
      } else {
        p.vx -= Math.sign(p.vx) * decel;
      }
    } else {
      // Gentle air drag
      p.vx *= Math.pow(0.85, dt);
    }

    // Coyote time & jump buffer
    if (p.onGround) {
      p.coyoteTimer = COYOTE_TIME;
    } else {
      p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
    }

    if (input.jumpJustPressed) {
      p.jumpBufferTimer = JUMP_BUFFER_TIME;
    } else {
      p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);
    }

    if (p.jumpBufferTimer > 0 && p.coyoteTimer > 0) {
      p.vy = JUMP_VELOCITY;
      p.onGround = false;
      p.standingPlatform = null;
      p.coyoteTimer = 0;
      p.jumpBufferTimer = 0;
      if (onJumpCallback) onJumpCallback();
    }

    // Gravity
    p.vy = Math.min(MAX_FALL_SPEED, p.vy + GRAVITY * dt);

    // Gather solid colliders
    const solids = [];
    for (let i = 0; i < state.platforms.length; i++) solids.push(state.platforms[i]);
    for (let i = 0; i < state.movingPlatforms.length; i++) solids.push(state.movingPlatforms[i]);
    for (let i = 0; i < state.gates.length; i++) {
      const g = state.gates[i];
      if (!g.open && g.openProgress < 0.8) {
        solids.push({
          x: g.x,
          y: g.y,
          w: g.w,
          h: g.h * (1 - g.openProgress),
          isGate: true
        });
      }
    }

    // Move X
    p.x += p.vx * dt;
    if (p.x < 0) {
      p.x = 0;
      p.vx = 0;
    } else if (p.x + p.w > state.level.worldWidth) {
      p.x = state.level.worldWidth - p.w;
      p.vx = 0;
    }

    for (let i = 0; i < solids.length; i++) {
      const s = solids[i];
      if (rectsOverlap(p, s)) {
        if (p.vx > 0) {
          p.x = s.x - p.w;
        } else if (p.vx < 0) {
          p.x = s.x + s.w;
        }
        p.vx = 0;
      }
    }

    // Move Y
    p.y += p.vy * dt;
    p.onGround = false;
    p.standingPlatform = null;

    for (let i = 0; i < solids.length; i++) {
      const s = solids[i];
      if (rectsOverlap(p, s)) {
        if (p.vy > 0) {
          p.y = s.y - p.h;
          p.vy = 0;
          p.onGround = true;
          if (s.speed !== undefined) {
            p.standingPlatform = s;
          } else if (!s.isGate && s.w >= 80) {
            // Save safe respawn point away from ledge edges
            p.lastSafeX = Math.max(s.x + 8, Math.min(s.x + s.w - p.w - 8, p.x));
            p.lastSafeY = s.y - p.h - 2;
          }
        } else if (p.vy < 0) {
          p.y = s.y + s.h;
          p.vy = 0;
        }
      }
    }

    // Animation state
    if (!p.onGround) {
      p.animState = p.vy < 0 ? 'jump' : 'fall';
    } else if (Math.abs(p.vx) > 22) {
      p.animState = 'run';
      p.walkCycle += dt * (Math.abs(p.vx) * 0.045);
    } else {
      p.animState = 'idle';
      p.walkCycle += dt * 2.2;
    }

    if (p.invulnTimer > 0) {
      p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    }
  }

  global.GeyserPhysics = {
    rectsOverlap,
    updateMovingEntities,
    updatePlayerPhysics
  };
})(window);
