import {
  WORLD_RADIUS,
  PLANETS,
  SKIRMISH_MARKER,
  SPACE_EVENTS,
  saveState,
  addLogEntry
} from './state.js';
import { AudioSys } from './audio.js';

const TURN_RATE = Math.PI; // 180 deg/s
const ACCEL = 290;
const MAX_SPEED = 245;
const BOOST_DURATION = 0.85;
const BOOST_COOLDOWN = 2.6;
const BOOST_ACCEL_MULT = 1.9;
const BOOST_SPEED_MULT = 1.55;
const DRAG_BASE = 0.45;
const FIRE_COOLDOWN = 0.24;

function normalizeAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function createStars(count = 240) {
  return Array.from({ length: count }, () => ({
    x: (Math.random() - 0.5) * WORLD_RADIUS * 2.6,
    y: (Math.random() - 0.5) * WORLD_RADIUS * 2.6,
    size: Math.random() < 0.16 ? 2.1 : 1.2,
    alpha: 0.3 + Math.random() * 0.7,
    depth: 0.25 + Math.random() * 0.75
  }));
}

export function createAsteroids(count = 18) {
  return Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
    const d = 260 + Math.random() * 1150;
    const pts = Array.from({ length: 7 }, (__, k) => {
      const ka = (k / 7) * Math.PI * 2;
      const kr = 14 + Math.random() * 14;
      return { x: Math.cos(ka) * kr, y: Math.sin(ka) * kr };
    });
    return {
      x: Math.cos(a) * d,
      y: Math.sin(a) * d,
      vx: (Math.random() - 0.5) * 14,
      vy: (Math.random() - 0.5) * 14,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.5,
      pts
    };
  });
}

export function createEngine(initialState) {
  const stars = createStars(240);
  const asteroids = createAsteroids(18);
  const escortsRuntime = [];

  const battle = {
    active: false,
    enemies: [],
    targetId: null,
    lasers: [],
    sparks: [],
    pendingResult: null
  };

  const runtime = {
    stars,
    asteroids,
    escortsRuntime,
    battle,
    nearPlanet: null,
    nearSkirmish: false,
    nearSpaceEvent: null,
    lastTriggeredEventId: null,
    flagshipFireCd: 0,
    boostTimer: 0,
    boostCd: 0,
    thrustLevel: 0,
    saveTimer: 0
  };

  function syncEscortRuntime(state) {
    const count = Math.max(0, (state.fleet ? state.fleet.length : 1) - 1);
    while (escortsRuntime.length < count) {
      escortsRuntime.push({
        x: state.x - 40,
        y: state.y + 40,
        vx: 0,
        vy: 0,
        angle: state.angle,
        fireCd: 0.3
      });
    }
    escortsRuntime.length = count;
  }

  function spawnSparks(x, y, color, count = 6) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 40 + Math.random() * 90;
      battle.sparks.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        color,
        life: 0.28
      });
    }
  }

  function fireLaser(x, y, tx, ty, color, dmg, team, speed = 580, life = 0.8) {
    const ang = Math.atan2(ty - y, tx - x);
    battle.lasers.push({
      x,
      y,
      vx: Math.cos(ang) * speed,
      vy: Math.sin(ang) * speed,
      color,
      dmg,
      team,
      life
    });
  }

  function firePlayerWeapon(state) {
    if (runtime.flagshipFireCd > 0) return false;
    runtime.flagshipFireCd = FIRE_COOLDOWN;

    const flagshipGuns = state.fleet && state.fleet[0] ? state.fleet[0].guns : 16;
    const muzzleX = state.x + Math.cos(state.angle) * 18;
    const muzzleY = state.y + Math.sin(state.angle) * 18;

    let tx = muzzleX + Math.cos(state.angle) * 240;
    let ty = muzzleY + Math.sin(state.angle) * 240;

    if (battle.active && battle.enemies.length > 0) {
      const target =
        battle.enemies.find((e) => e.id === battle.targetId) || battle.enemies[0];
      if (target) {
        battle.targetId = target.id;
        const dist = Math.hypot(target.x - state.x, target.y - state.y);
        if (dist < 460) {
          tx = target.x;
          ty = target.y;
        }
      }
    }

    fireLaser(muzzleX, muzzleY, tx, ty, '#38bdf8', flagshipGuns, 'enemy', 640, 0.85);
    AudioSys.playLaser();
    return true;
  }

  function triggerBoost(state) {
    if (runtime.boostCd > 0 || runtime.boostTimer > 0) return false;
    runtime.boostTimer = BOOST_DURATION;
    runtime.boostCd = BOOST_COOLDOWN;
    AudioSys.playBoost();
    const rearX = state.x - Math.cos(state.angle) * 16;
    const rearY = state.y - Math.sin(state.angle) * 16;
    spawnSparks(rearX, rearY, '#38bdf8', 8);
    return true;
  }

  function spawnSkirmish(state, nearPlayer = false, onToast = null) {
    if (battle.active || battle.pendingResult) return false;
    battle.active = true;
    battle.lasers = [];
    battle.enemies = [0, 1].map((idx) => {
      const ang = (idx === 0 ? -0.6 : 0.6) + Math.random() * 0.4;
      const dist = nearPlayer ? 230 : 260;
      return {
        id: 'raider_' + idx + '_' + Date.now(),
        name: idx === 0 ? 'Ash-Fang Raider' : 'Ash-Fang Striker',
        x: state.x + Math.cos(ang) * dist,
        y: state.y + Math.sin(ang) * dist,
        vx: 0,
        vy: 0,
        angle: ang + Math.PI,
        hull: 65,
        maxHull: 65,
        fireCd: 0.8 + idx * 0.4
      };
    });
    battle.targetId = battle.enemies[0].id;
    AudioSys.playHit();
    if (onToast) onToast('2 Raider craft inbound! Tap FIRE or tap enemy to target.');
    return true;
  }

  function retreatFromBattle(state, onToast = null) {
    battle.active = false;
    battle.enemies = [];
    battle.targetId = null;
    battle.lasers = [];

    const dx = state.x - SKIRMISH_MARKER.x;
    const dy = state.y - SKIRMISH_MARKER.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d < 150) {
      state.x = SKIRMISH_MARKER.x + (dx / d) * 185;
      state.y = SKIRMISH_MARKER.y + (dy / d) * 185;
    }
    if (onToast) onToast('Disengaged from skirmish.');
  }

  function selectTargetAt(state, screenX, screenY, viewW, viewH) {
    if (!battle.active || battle.enemies.length === 0) return null;
    const worldX = state.x + (screenX - viewW / 2);
    const worldY = state.y + (screenY - viewH / 2);
    for (const en of battle.enemies) {
      if (Math.hypot(en.x - worldX, en.y - worldY) < 36) {
        battle.targetId = en.id;
        return en;
      }
    }
    return null;
  }

  function computeSkirmishReward(state) {
    const baseCr = 85;
    const baseGl = 25;
    let bonusCr = 0;
    let bonusGl = 0;
    const bonusReasons = [];

    if (state.flags && state.flags.kepler_bounty) {
      bonusCr += 40;
      bonusReasons.push(
        'Because of your decision at Kepler Reach (Charter Bounty), the guild wires an extra +40 Credits.'
      );
    }
    if (state.flags && state.flags.kepler_intel) {
      bonusCr += 20;
      bonusGl += 10;
      bonusReasons.push(
        'Because of your decision at Kepler Reach (Raider Intel), tactical telemetry earns +20 Credits and +10 Glory.'
      );
    }

    return {
      baseCr,
      baseGl,
      bonusCr,
      bonusGl,
      rewardCr: baseCr + bonusCr,
      rewardGl: baseGl + bonusGl,
      bonusReasons
    };
  }

  function step(dt, state, input = {}, callbacks = {}) {
    syncEscortRuntime(state);

    if (runtime.flagshipFireCd > 0) runtime.flagshipFireCd = Math.max(0, runtime.flagshipFireCd - dt);
    if (runtime.boostTimer > 0) runtime.boostTimer = Math.max(0, runtime.boostTimer - dt);
    if (runtime.boostCd > 0) runtime.boostCd = Math.max(0, runtime.boostCd - dt);

    const paused = Boolean(callbacks.paused);
    if (paused) {
      AudioSys.setEngine(0);
      runtime.thrustLevel = 0;
      return;
    }

    // --- Steering & Thrust ---
    let thrust = 0;
    let turnInput = 0;

    if (input.up) thrust += 1;
    if (input.down) thrust -= 0.45;
    if (input.left) turnInput -= 1;
    if (input.right) turnInput += 1;

    if (turnInput !== 0) {
      state.angle = normalizeAngle(state.angle + turnInput * TURN_RATE * dt);
    }

    const joy = input.joystick;
    if (joy && joy.active && joy.magnitude > 0) {
      const desired = joy.angle;
      const diff = normalizeAngle(desired - state.angle);
      const maxStep = TURN_RATE * dt;
      state.angle = normalizeAngle(
        state.angle + Math.max(-maxStep, Math.min(maxStep, diff))
      );
      thrust = Math.max(thrust, Math.min(1, joy.magnitude));
    }

    if (input.fire) {
      firePlayerWeapon(state);
    }

    const boosting = runtime.boostTimer > 0;
    if (boosting) {
      thrust = Math.max(thrust, 0.92);
    }

    const curAccel = boosting ? ACCEL * BOOST_ACCEL_MULT : ACCEL;
    const curMaxSpeed = boosting ? MAX_SPEED * BOOST_SPEED_MULT : MAX_SPEED;

    if (thrust !== 0) {
      state.vx += Math.cos(state.angle) * curAccel * thrust * dt;
      state.vy += Math.sin(state.angle) * curAccel * thrust * dt;
    }

    // Inertial glide drag
    const drag = Math.pow(DRAG_BASE, dt);
    state.vx *= drag;
    state.vy *= drag;

    let spd = Math.hypot(state.vx, state.vy);
    if (thrust === 0 && spd < 0.6) {
      state.vx = 0;
      state.vy = 0;
      spd = 0;
    } else if (spd > curMaxSpeed) {
      state.vx = (state.vx / spd) * curMaxSpeed;
      state.vy = (state.vy / spd) * curMaxSpeed;
    }

    state.x += state.vx * dt;
    state.y += state.vy * dt;

    // Soft world boundary
    const distOrigin = Math.hypot(state.x, state.y);
    if (distOrigin > WORLD_RADIUS) {
      const push = (distOrigin - WORLD_RADIUS) * 2.2 * dt;
      state.vx -= (state.x / distOrigin) * push;
      state.vy -= (state.y / distOrigin) * push;
    }

    runtime.thrustLevel = Math.min(1.4, Math.abs(thrust) + (boosting ? 0.45 : 0));
    AudioSys.setEngine(runtime.thrustLevel);

    // Shield regen outside combat
    if (!battle.active && state.shield < state.maxShield) {
      state.shield = Math.min(state.maxShield, state.shield + 4 * dt);
    }

    // Asteroids drift
    for (const ast of asteroids) {
      ast.x += ast.vx * dt;
      ast.y += ast.vy * dt;
      ast.rot += ast.vrot * dt;
      if (ast.x > WORLD_RADIUS) ast.x = -WORLD_RADIUS;
      if (ast.x < -WORLD_RADIUS) ast.x = WORLD_RADIUS;
      if (ast.y > WORLD_RADIUS) ast.y = -WORLD_RADIUS;
      if (ast.y < -WORLD_RADIUS) ast.y = WORLD_RADIUS;
    }

    // Proximity checks: planets, skirmish, space events
    runtime.nearPlanet = null;
    for (const p of PLANETS) {
      if (Math.hypot(state.x - p.x, state.y - p.y) < p.r + 56) {
        runtime.nearPlanet = p;
        break;
      }
    }

    runtime.nearSkirmish =
      Math.hypot(state.x - SKIRMISH_MARKER.x, state.y - SKIRMISH_MARKER.y) < 110;
    if (runtime.nearSkirmish && !battle.active && !battle.pendingResult) {
      const spawned = spawnSkirmish(state, true, callbacks.onToast);
      if (spawned && callbacks.onSkirmishStart) callbacks.onSkirmishStart();
    }

    let foundEvent = null;
    for (const ev of SPACE_EVENTS) {
      if (state.resolvedSpaceEvents && state.resolvedSpaceEvents[ev.id]) continue;
      if (Math.hypot(state.x - ev.x, state.y - ev.y) < ev.r + 48) {
        foundEvent = ev;
        break;
      }
    }
    runtime.nearSpaceEvent = foundEvent;
    if (!foundEvent) {
      runtime.lastTriggeredEventId = null;
    } else if (
      !battle.active &&
      !battle.pendingResult &&
      runtime.lastTriggeredEventId !== foundEvent.id
    ) {
      runtime.lastTriggeredEventId = foundEvent.id;
      if (callbacks.onSpaceEvent) {
        callbacks.onSpaceEvent(foundEvent);
      }
    }

    // Escort formation follow
    escortsRuntime.forEach((esc, idx) => {
      let offX;
      let offY;
      if (state.formation === 'line') {
        offX = -(idx + 1) * 56;
        offY = 0;
      } else {
        const side = idx % 2 === 0 ? 1 : -1;
        offX = -48 - Math.floor(idx / 2) * 32;
        offY = side * 48;
      }
      const cos = Math.cos(state.angle);
      const sin = Math.sin(state.angle);
      const tx = state.x + offX * cos - offY * sin;
      const ty = state.y + offX * sin + offY * cos;
      esc.x += (tx - esc.x) * Math.min(1, 3.8 * dt);
      esc.y += (ty - esc.y) * Math.min(1, 3.8 * dt);

      const diff = normalizeAngle(state.angle - esc.angle);
      esc.angle = normalizeAngle(esc.angle + diff * Math.min(1, 6 * dt));
      esc.fireCd -= dt;
    });

    // Battle combat
    if (battle.active) {
      const target =
        battle.enemies.find((e) => e.id === battle.targetId) || battle.enemies[0];
      if (target) battle.targetId = target.id;

      // Escorts auto-fire at locked target
      escortsRuntime.forEach((esc, idx) => {
        if (target && esc.fireCd <= 0) {
          const d = Math.hypot(target.x - esc.x, target.y - esc.y);
          if (d < 360) {
            esc.fireCd = 0.58;
            const guns = state.fleet[idx + 1] ? state.fleet[idx + 1].guns : 10;
            fireLaser(esc.x, esc.y, target.x, target.y, '#2dd4bf', guns, 'enemy', 560, 0.78);
          }
        }
      });

      // Raider AI
      for (const en of battle.enemies) {
        const dx = state.x - en.x;
        const dy = state.y - en.y;
        const d = Math.hypot(dx, dy) || 1;
        en.angle = Math.atan2(dy, dx);
        const orbitSpd = d > 170 ? 115 : -35;
        const strafeX = -dy / d;
        const strafeY = dx / d;
        en.x += ((dx / d) * orbitSpd + strafeX * 65) * dt;
        en.y += ((dy / d) * orbitSpd + strafeY * 65) * dt;

        en.fireCd -= dt;
        if (en.fireCd <= 0 && d < 320) {
          en.fireCd = 1.25;
          fireLaser(en.x, en.y, state.x, state.y, '#f43f5e', 8, 'player', 520, 0.8);
        }
      }
    }

    // Lasers update (runs even outside battle so manual FIRE shots always fly and fade)
    for (let i = battle.lasers.length - 1; i >= 0; i--) {
      const l = battle.lasers[i];
      l.x += l.vx * dt;
      l.y += l.vy * dt;
      l.life -= dt;
      let hit = false;

      if (l.team === 'enemy' && battle.active) {
        for (const en of battle.enemies) {
          if (Math.hypot(en.x - l.x, en.y - l.y) < 24) {
            en.hull -= l.dmg;
            hit = true;
            spawnSparks(l.x, l.y, l.color);
            AudioSys.playHit();
            break;
          }
        }
      } else if (l.team === 'player' && battle.active) {
        if (Math.hypot(state.x - l.x, state.y - l.y) < 20) {
          if (state.shield > 0) {
            state.shield = Math.max(0, state.shield - l.dmg);
          } else {
            state.hull = Math.max(10, state.hull - l.dmg * 0.7);
          }
          hit = true;
          spawnSparks(l.x, l.y, '#fb7185');
        }
      }

      if (hit || l.life <= 0) {
        battle.lasers.splice(i, 1);
      }
    }

    // Check skirmish victory
    if (battle.active) {
      battle.enemies = battle.enemies.filter((e) => e.hull > 0);
      if (battle.enemies.length === 0) {
        battle.active = false;
        battle.lasers = [];
        const reward = computeSkirmishReward(state);
        state.credits += reward.rewardCr;
        state.glory += reward.rewardGl;
        state.skirmishesWon += 1;

        if (reward.bonusCr > 0 || reward.bonusGl > 0) {
          addLogEntry(state, {
            kind: 'bounty',
            title: 'Skirmish Bounty Settled',
            detail: reward.bonusReasons.join(' '),
            origin: 'Kepler Reach'
          });
        }

        AudioSys.playChime();
        battle.pendingResult = reward;
        saveState(state);

        if (callbacks.onSkirmishWin) {
          callbacks.onSkirmishWin(reward);
        }
      }
    }

    // Sparks update
    for (let i = battle.sparks.length - 1; i >= 0; i--) {
      const sp = battle.sparks[i];
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.life -= dt;
      if (sp.life <= 0) battle.sparks.splice(i, 1);
    }

    // Periodic autosave
    runtime.saveTimer += dt;
    if (runtime.saveTimer > 2.5) {
      runtime.saveTimer = 0;
      saveState(state);
    }
  }

  syncEscortRuntime(initialState);

  return {
    runtime,
    step,
    syncEscortRuntime,
    firePlayerWeapon,
    triggerBoost,
    spawnSkirmish,
    retreatFromBattle,
    selectTargetAt
  };
}
