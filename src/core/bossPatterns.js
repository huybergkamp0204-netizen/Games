import { CFG, TEAM, B_STATE, E_TYPE } from '../config/constants.js';

function shootBullet(pools, x, y, vx, vy, r = 4, type = 0) {
  const b = pools.spawnBullet();
  if (b < 0) return -1;
  pools.bullets.x[b] = x;
  pools.bullets.y[b] = y;
  pools.bullets.prevX[b] = x;
  pools.bullets.prevY[b] = y;
  pools.bullets.vx[b] = vx;
  pools.bullets.vy[b] = vy;
  pools.bullets.r[b] = r;
  pools.bullets.team[b] = TEAM.ENEMY;
  pools.bullets.state[b] = B_STATE.FREE;
  pools.bullets.type[b] = type;
  pools.bullets.flags[b] = 0;
  pools.bullets.timer[b] = 0;
  return b;
}

function dropTurretScrap(pools, x, y, count = 8) {
  for (let i = 0; i < count; i++) {
    const p = pools.spawnPickup();
    if (p < 0) break;
    const ang = (i / count) * Math.PI * 2;
    pools.pickups.x[p] = x;
    pools.pickups.y[p] = y;
    pools.pickups.vx[p] = Math.cos(ang) * 90;
    pools.pickups.vy[p] = Math.sin(ang) * 90;
    pools.pickups.value[p] = 5;
    pools.pickups.type[p] = 0;
  }
}

export function spawnBoss(state, pools) {
  const b = pools.spawnEnemy();
  if (b < 0) return -1;
  pools.enemies.x[b] = CFG.WORLD_W * 0.5;
  pools.enemies.y[b] = 110;
  pools.enemies.prevX[b] = pools.enemies.x[b];
  pools.enemies.prevY[b] = pools.enemies.y[b];
  pools.enemies.vx[b] = 0;
  pools.enemies.vy[b] = 0;
  pools.enemies.hp[b] = 1000;
  pools.enemies.maxHp[b] = 1000;
  pools.enemies.r[b] = 28;
  pools.enemies.type[b] = E_TYPE.BOSS;
  pools.enemies.state[b] = 0;
  pools.enemies.tier[b] = 0;
  pools.enemies.flags[b] = 0;
  pools.enemies.timer[b] = 0;

  const tl = pools.spawnEnemy();
  if (tl >= 0) {
    pools.enemies.x[tl] = pools.enemies.x[b] - 44;
    pools.enemies.y[tl] = pools.enemies.y[b] + 8;
    pools.enemies.prevX[tl] = pools.enemies.x[tl];
    pools.enemies.prevY[tl] = pools.enemies.y[tl];
    pools.enemies.vx[tl] = 0;
    pools.enemies.vy[tl] = 0;
    pools.enemies.hp[tl] = 150;
    pools.enemies.maxHp[tl] = 150;
    pools.enemies.r[tl] = 14;
    pools.enemies.type[tl] = E_TYPE.BOSS;
    pools.enemies.flags[tl] = 1;
    pools.enemies.timer[tl] = 0;
  }

  const tr = pools.spawnEnemy();
  if (tr >= 0) {
    pools.enemies.x[tr] = pools.enemies.x[b] + 44;
    pools.enemies.y[tr] = pools.enemies.y[b] + 8;
    pools.enemies.prevX[tr] = pools.enemies.x[tr];
    pools.enemies.prevY[tr] = pools.enemies.y[tr];
    pools.enemies.vx[tr] = 0;
    pools.enemies.vy[tr] = 0;
    pools.enemies.hp[tr] = 150;
    pools.enemies.maxHp[tr] = 150;
    pools.enemies.r[tr] = 14;
    pools.enemies.type[tr] = E_TYPE.BOSS;
    pools.enemies.flags[tr] = 2;
    pools.enemies.timer[tr] = 0;
  }
  return b;
}

export function stepBoss(state, pools, rng, dt) {
  let bossIdx = -1;
  for (let i = 0; i < pools.enemies.count; i++) {
    if (pools.enemies.type[i] === E_TYPE.BOSS && pools.enemies.flags[i] === 0) {
      bossIdx = i;
      break;
    }
  }
  if (bossIdx < 0) return;

  const bHp = pools.enemies.hp[bossIdx];
  const bMaxHp = pools.enemies.maxHp[bossIdx];
  if (pools.enemies.state[bossIdx] === 0 && bHp <= bMaxHp * 0.5) {
    pools.enemies.state[bossIdx] = 1;
    for (let i = pools.enemies.count - 1; i >= 0; i--) {
      if (pools.enemies.type[i] === E_TYPE.BOSS && pools.enemies.flags[i] !== 0) {
        dropTurretScrap(pools, pools.enemies.x[i], pools.enemies.y[i], 8);
        pools.killEnemy(i);
      }
    }
    bossIdx = -1;
    for (let i = 0; i < pools.enemies.count; i++) {
      if (pools.enemies.type[i] === E_TYPE.BOSS && pools.enemies.flags[i] === 0) {
        bossIdx = i;
        break;
      }
    }
    if (bossIdx < 0) return;
  }

  const prevT = pools.enemies.timer[bossIdx];
  const t = prevT + dt;
  pools.enemies.timer[bossIdx] = t;
  const bx = CFG.WORLD_W * 0.5 + Math.sin(t * 1.4) * 65;
  const by = 115 + Math.cos(t * 0.7) * 20;
  pools.enemies.prevX[bossIdx] = pools.enemies.x[bossIdx];
  pools.enemies.prevY[bossIdx] = pools.enemies.y[bossIdx];
  pools.enemies.x[bossIdx] = bx;
  pools.enemies.y[bossIdx] = by;

  for (let i = pools.enemies.count - 1; i >= 0; i--) {
    if (pools.enemies.type[i] === E_TYPE.BOSS && pools.enemies.flags[i] !== 0) {
      if (pools.enemies.hp[i] <= 0) {
        dropTurretScrap(pools, pools.enemies.x[i], pools.enemies.y[i], 8);
        pools.killEnemy(i);
        continue;
      }
      const side = pools.enemies.flags[i] === 1 ? -1 : 1;
      pools.enemies.prevX[i] = pools.enemies.x[i];
      pools.enemies.prevY[i] = pools.enemies.y[i];
      pools.enemies.x[i] = bx + side * 44;
      pools.enemies.y[i] = by + 8;
      pools.enemies.timer[i] += dt;
      if (pools.enemies.timer[i] >= 1.4) {
        pools.enemies.timer[i] = 0;
        const baseAng = side < 0 ? Math.PI * 0.35 : Math.PI * 0.65;
        for (let k = -1; k <= 1; k++) {
          const ang = baseAng + k * 0.22;
          shootBullet(pools, pools.enemies.x[i], pools.enemies.y[i], Math.cos(ang) * 175, Math.sin(ang) * 175, 4);
        }
      }
    }
  }

  if (pools.enemies.state[bossIdx] === 0) {
    if (Math.floor(t / 2.2) !== Math.floor(prevT / 2.2)) {
      const dx = state.px - bx;
      const dy = state.py - by;
      const dist = Math.hypot(dx, dy) || 1;
      shootBullet(pools, bx, by + 16, (dx / dist) * 85, (dy / dist) * 85, 8);
    }
  } else {
    if (Math.floor(t / 0.08) !== Math.floor(prevT / 0.08)) {
      const spiralAng = t * 4.2;
      shootBullet(pools, bx, by, Math.cos(spiralAng) * 220, Math.sin(spiralAng) * 220, 4);
      shootBullet(pools, bx, by, Math.cos(spiralAng + Math.PI) * 220, Math.sin(spiralAng + Math.PI) * 220, 4);
    }
    if (Math.floor(t / 2.6) !== Math.floor(prevT / 2.6)) {
      for (let k = 0; k < 8; k++) {
        const ang = Math.PI * 0.2 + (k / 7) * Math.PI * 0.6;
        shootBullet(pools, bx, by, Math.cos(ang) * 190, Math.sin(ang) * 190, 5);
      }
    }
  }
}
