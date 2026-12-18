import { CFG, B_STATE, P_STATE, RELEASE_MODE, E_TYPE, EV_TYPE } from '../config/constants.js';
import { WAVES } from '../config/waves.json.js';
import { createRng } from './rng.js';
import { createPools } from './pools.js';
import { createSpatialHash } from './spatialHash.js';
import { stepVortex } from './vortexPhysics.js';
import { stepCollisions } from './collisionCCD.js';
import { stepEnemies } from './enemyAI.js';
import { spawnBoss, stepBoss } from './bossPatterns.js';
import { rollCards, applyCard, updateMassTier } from './roguelite.js';

function spawnEnemyEntity(pools, type, x, y) {
  const i = pools.spawnEnemy();
  if (i < 0) return -1;
  const e = pools.enemies;
  e.x[i] = x; e.y[i] = y; e.prevX[i] = x; e.prevY[i] = y;
  e.vx[i] = 0; e.vy[i] = 40; e.type[i] = type;
  e.timer[i] = 0; e.state[i] = 0; e.flags[i] = 0; e.tier[i] = 0;
  let hp = 15, r = 12;
  if (type === E_TYPE.SPREADER) { hp = 35; r = 16; }
  else if (type === E_TYPE.SPIRAL) { hp = 50; r = 16; }
  else if (type === E_TYPE.NULLIFIER) { hp = 40; r = 15; }
  else if (type === E_TYPE.BULWARK) { hp = 140; r = 22; }
  e.hp[i] = hp; e.maxHp[i] = hp; e.r[i] = r;
  return i;
}

export function createSim(seed = 1337) {
  let rng = createRng(seed);
  const pools = createPools();
  const hash = createSpatialHash(CFG.HASH_CELL);
  const spawnCounts = new Int32Array(16);

  const state = {
    px: CFG.WORLD_W * 0.5, py: CFG.WORLD_H * 0.75,
    prevPx: CFG.WORLD_W * 0.5, prevPy: CFG.WORLD_H * 0.75,
    pvx: 0, pvy: 0, hp: CFG.MAX_HP, maxHp: CFG.MAX_HP,
    shield: 0, shieldMax: 0, invulnTimer: 0,
    playerState: P_STATE.IDLE, releaseMode: RELEASE_MODE.NOVA,
    holdTimer: 0, cdTimer: 0, haste: 0,
    omegaOrb: CFG.OMEGA_ORB, cMax: CFG.C_MAX_BASE, overloadT0: CFG.OVERLOAD_T0,
    rOrb: CFG.R_ORB_0, rSuct: CFG.R_SUCT_0, zoom: 1.0,
    mass: 0, massTier: 0, score: 0, chainCount: 0, lastNovaCount: 1,
    wave: 0, waveTimer: 0, choosingCard: false,
    cardChoices: ['', '', ''], pickedCards: [],
    pierce: 0, wallBounce: 0, chainExplosion: 0,
    suctRadiusMult: 1, pickupMagnetMult: 1, pickupValueMult: 1,
    cdRefundOnKill: 0, cdShockwave: 0, offsetY: CFG.OFFSET_Y_DEFAULT
  };

  function reset(newSeed) {
    rng = createRng(newSeed !== undefined ? newSeed : 1337);
    pools.reset();
    state.px = CFG.WORLD_W * 0.5; state.py = CFG.WORLD_H * 0.75;
    state.prevPx = state.px; state.prevPy = state.py;
    state.pvx = 0; state.pvy = 0;
    state.hp = CFG.MAX_HP; state.maxHp = CFG.MAX_HP;
    state.shield = 0; state.shieldMax = 0; state.invulnTimer = 0;
    state.playerState = P_STATE.IDLE; state.releaseMode = RELEASE_MODE.NOVA;
    state.holdTimer = 0; state.cdTimer = 0; state.haste = 0;
    state.omegaOrb = CFG.OMEGA_ORB; state.cMax = CFG.C_MAX_BASE;
    state.overloadT0 = CFG.OVERLOAD_T0; state.rOrb = CFG.R_ORB_0;
    state.rSuct = CFG.R_SUCT_0; state.zoom = 1.0;
    state.mass = 0; state.massTier = 0; state.score = 0;
    state.chainCount = 0; state.lastNovaCount = 1;
    state.wave = 0; state.waveTimer = 0; state.choosingCard = false;
    state.cardChoices[0] = ''; state.cardChoices[1] = ''; state.cardChoices[2] = '';
    state.pickedCards.length = 0;
    state.pierce = 0; state.wallBounce = 0; state.chainExplosion = 0;
    state.suctRadiusMult = 1; state.pickupMagnetMult = 1; state.pickupValueMult = 1;
    state.cdRefundOnKill = 0; state.cdShockwave = 0;
    state.offsetY = CFG.OFFSET_Y_DEFAULT;
    spawnCounts.fill(0);
  }

  function pickCard(idx) {
    if (!state.choosingCard) return;
    const cid = state.cardChoices[idx];
    if (cid) applyCard(state, cid);
    state.choosingCard = false;
    state.wave++;
    state.waveTimer = 0;
    spawnCounts.fill(0);
    if (state.shieldMax > 0) state.shield = state.shieldMax;
  }

  function consumeEvents(cb) {
    const ev = pools.events;
    for (let i = 0; i < ev.count; i++) cb(ev.type[i], ev.a[i], ev.b[i], ev.c[i]);
    pools.clearEvents();
  }

  function step(dt, input) {
    if (state.choosingCard) return;
    if (state.wave === 0) {
      state.wave = 1; state.waveTimer = 0; spawnCounts.fill(0);
    }
    const wIdx = state.wave - 1;
    if (wIdx < WAVES.length) {
      const wCfg = WAVES[wIdx];
      state.waveTimer += dt;
      const sps = wCfg.spawns;
      for (let k = 0; k < sps.length; k++) {
        const sp = sps[k];
        if (sp.type === E_TYPE.BOSS) {
          if (spawnCounts[k] === 0 && state.waveTimer >= sp.time) {
            spawnBoss(state, pools);
            spawnCounts[k] = 1;
          }
        } else {
          while (spawnCounts[k] < sp.count && state.waveTimer >= sp.time + spawnCounts[k] * sp.interval) {
            spawnEnemyEntity(pools, sp.type, sp.x, -20);
            spawnCounts[k]++;
          }
        }
      }
      if (state.waveTimer >= wCfg.duration) {
        if (state.wave < WAVES.length) {
          pools.pushEvent(EV_TYPE.WAVE_CLEAR, state.wave, 0, 0);
          state.choosingCard = true;
          rollCards(state, rng, state.cardChoices);
          return;
        }
      }
    }

    state.prevPx = state.px; state.prevPy = state.py;
    stepVortex(state, pools, input, dt);

    const b = pools.bullets;
    for (let i = b.count - 1; i >= 0; i--) {
      if (b.state[i] !== B_STATE.CAPTURED) {
        b.prevX[i] = b.x[i]; b.prevY[i] = b.y[i];
        b.x[i] += b.vx[i] * dt; b.y[i] += b.vy[i] * dt;
        if (b.x[i] < -60 || b.x[i] > CFG.WORLD_W + 60 || b.y[i] < -60 || b.y[i] > CFG.WORLD_H + 60) {
          pools.killBullet(i);
        }
      }
    }

    const wCfg = wIdx < WAVES.length ? WAVES[wIdx] : null;
    stepEnemies(state, pools, rng, dt);
    if (wCfg && wCfg.isBoss) stepBoss(state, pools, rng, dt);
    stepCollisions(state, pools, hash, dt);
    updateMassTier(state, pools);

    const p = pools.particles;
    for (let i = p.count - 1; i >= 0; i--) {
      p.x[i] += p.vx[i] * dt; p.y[i] += p.vy[i] * dt; p.timer[i] += dt;
      if (p.timer[i] >= p.life[i]) pools.killParticle(i);
    }
  }

  return { state, pools, reset, step, pickCard, consumeEvents };
}
