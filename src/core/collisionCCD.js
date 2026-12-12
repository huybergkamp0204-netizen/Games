import { CFG, B_STATE, TEAM, EV_TYPE } from '../config/constants.js';
import { sweptCircleTOI, clamp } from './math.js';

export function calcBurstDamage(n) {
  return n * CFG.DMG_BASE * (1 + CFG.DMG_SCALE * n);
}

export function calcChainScore(n) {
  return CFG.CHAIN_MULT * n * (n + 1);
}

let bestT = 2.0;
let bestEnemy = -1;
let curBx = 0, curBy = 0, curBpx = 0, curBpy = 0, curBr = 0;
let refEnemies = null;

function findEarliestEnemy(eIdx) {
  const e = refEnemies;
  const toi = sweptCircleTOI(
    curBpx, curBpy, curBx, curBy, curBr,
    e.prevX[eIdx], e.prevY[eIdx], e.x[eIdx], e.y[eIdx], e.r[eIdx]
  );
  if (toi >= 0 && toi < bestT) {
    bestT = toi;
    bestEnemy = eIdx;
  }
}

function explodeAt(state, pools, x, y, radius, dmg) {
  const e = pools.enemies;
  const r2 = radius * radius;
  for (let i = e.count - 1; i >= 0; i--) {
    const dx = e.x[i] - x, dy = e.y[i] - y;
    if (dx * dx + dy * dy <= r2) {
      e.hp[i] -= dmg;
      pools.pushEvent(EV_TYPE.HIT, i, dmg, 0);
      if (e.hp[i] <= 0) killEnemyEntity(state, pools, i, 1);
    }
  }
}

function killEnemyEntity(state, pools, eIdx, chainInc) {
  const e = pools.enemies;
  const ex = e.x[eIdx], ey = e.y[eIdx];
  pools.pushEvent(EV_TYPE.KILL, eIdx, ex, ey);
  pools.killEnemy(eIdx);
  state.chainCount = (state.chainCount || 0) + chainInc;
  state.score = (state.score || 0) + calcChainScore(state.chainCount);
  const pk = pools.spawnPickup();
  if (pk >= 0) {
    pools.pickups.x[pk] = ex;
    pools.pickups.y[pk] = ey;
    pools.pickups.vx[pk] = 0;
    pools.pickups.vy[pk] = 40;
    pools.pickups.value[pk] = 10;
  }
}

export function stepCollisions(state, pools, hash, dt) {
  const px = state.px !== undefined ? state.px : (state.x || 0);
  const py = state.py !== undefined ? state.py : (state.y || 0);
  const ppx = state.prevPx !== undefined ? state.prevPx : px;
  const ppy = state.prevPy !== undefined ? state.prevPy : py;
  const b = pools.bullets;
  const e = pools.enemies;
  const p = pools.pickups;

  // 1. Đạn ENEMY va chạm Lõi Hố Đen (R_CORE = 6px)
  if ((state.invulnTimer || 0) <= 0) {
    for (let i = b.count - 1; i >= 0; i--) {
      if (b.team[i] !== TEAM.ENEMY || b.state[i] === B_STATE.CAPTURED) continue;
      const toi = sweptCircleTOI(b.prevX[i], b.prevY[i], b.x[i], b.y[i], b.r[i], ppx, ppy, px, py, CFG.R_CORE);
      if (toi >= 0) {
        pools.killBullet(i);
        if ((state.shield || 0) > 0) {
          state.shield--;
        } else {
          state.hp = Math.max(0, (state.hp || CFG.MAX_HP) - 1);
          pools.pushEvent(EV_TYPE.HIT, -1, 1, 0);
        }
        state.invulnTimer = CFG.OVERLOAD_INVULN;
        break;
      }
    }
  }

  // 2. Chèn Enemies vào SpatialHash
  hash.clear();
  for (let i = 0; i < e.count; i++) hash.insert(i, e.x[i], e.y[i], e.r[i]);

  // 3. Đạn Phản Đòn (PLAYER / REFLECTED) va chạm Enemies (CCD TOI tăng dần)
  refEnemies = e;
  const burstDmg = calcBurstDamage(Math.max(1, state.lastNovaCount || 1));
  const pierceCap = state.pierce || 0;

  for (let i = b.count - 1; i >= 0; i--) {
    if (b.team[i] !== TEAM.PLAYER && b.state[i] !== B_STATE.REFLECTED) continue;

    curBx = b.x[i]; curBy = b.y[i];
    curBpx = b.prevX[i]; curBpy = b.prevY[i];
    curBr = b.r[i];
    bestT = 2.0; bestEnemy = -1;

    const queryR = curBr + 32;
    hash.query(curBx, curBy, queryR, findEarliestEnemy);

    if (bestEnemy >= 0 && bestT <= 1.0) {
      const hitE = bestEnemy;
      e.hp[hitE] -= burstDmg;
      pools.pushEvent(EV_TYPE.HIT, hitE, burstDmg, 0);

      if (e.hp[hitE] <= 0) {
        killEnemyEntity(state, pools, hitE, 1);
        if (state.chainExplode) explodeAt(state, pools, curBx, curBy, 70, burstDmg * 0.5);
      }

      b.flags[i] = (b.flags[i] || 0) + 1;
      if (b.flags[i] > pierceCap) {
        pools.killBullet(i);
        continue;
      }
    }

    // Nảy tường (Wall Bounce)
    if (state.wallBounce && (b.timer[i] || 0) < 1) {
      if (b.x[i] <= curBr && b.vx[i] < 0) { b.vx[i] = -b.vx[i]; b.timer[i] = 1; }
      else if (b.x[i] >= CFG.WORLD_W - curBr && b.vx[i] > 0) { b.vx[i] = -b.vx[i]; b.timer[i] = 1; }
    }
  }

  // 4. Nhặt Mảnh Vỡ (Pickups)
  const collectR = (state.rOrb || CFG.R_ORB_0) * 0.9;
  const cR2 = collectR * collectR;
  for (let i = p.count - 1; i >= 0; i--) {
    const dx = p.x[i] - px, dy = p.y[i] - py;
    if (dx * dx + dy * dy <= cR2) {
      state.mass = (state.mass || 0) + (p.value[i] || 10);
      state.score = (state.score || 0) + (p.value[i] || 10);
      pools.killPickup(i);
    }
  }
}
