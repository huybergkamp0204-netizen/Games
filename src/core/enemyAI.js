import { CFG, B_STATE, TEAM, E_TYPE } from '../config/constants.js';

function fireBullet(pools, x, y, vx, vy, type = 0, flags = 0) {
  const idx = pools.spawnBullet();
  if (idx === -1) return -1;
  pools.bullets.x[idx] = x;
  pools.bullets.y[idx] = y;
  pools.bullets.prevX[idx] = x;
  pools.bullets.prevY[idx] = y;
  pools.bullets.vx[idx] = vx;
  pools.bullets.vy[idx] = vy;
  pools.bullets.rho[idx] = 0;
  pools.bullets.phi[idx] = 0;
  pools.bullets.r[idx] = type === 1 ? 5 : 4;
  pools.bullets.timer[idx] = 0;
  pools.bullets.state[idx] = B_STATE.FREE;
  pools.bullets.team[idx] = TEAM.ENEMY;
  pools.bullets.type[idx] = type;
  pools.bullets.flags[idx] = flags;
  return idx;
}

export function stepEnemies(state, pools, rng, dt) {
  const enemies = pools.enemies;
  const px = state.px;
  const py = state.py;
  let i = 0;

  while (i < enemies.count) {
    const type = enemies.type[i];
    if (type === E_TYPE.BOSS) {
      i++;
      continue;
    }

    enemies.prevX[i] = enemies.x[i];
    enemies.prevY[i] = enemies.y[i];
    enemies.timer[i] += dt;

    let ex = enemies.x[i];
    let ey = enemies.y[i];
    let vx = enemies.vx[i];
    let vy = enemies.vy[i];

    if (type === E_TYPE.DRONE) {
      const dx = px - ex;
      const dy = py - ey;
      const d = Math.hypot(dx, dy) || 1;
      vx += (dx / d * 45 - vx) * (dt * 2);
      vy += (75 - vy) * (dt * 1.5);
      ex += vx * dt;
      ey += vy * dt;
      if (enemies.timer[i] >= 2.0) {
        enemies.timer[i] = 0;
        fireBullet(pools, ex, ey + 10, (dx / d) * 160, (dy / d) * 160, 0, 0);
      }
    } else if (type === E_TYPE.SPREADER) {
      if (ey < 180) {
        vy = 90;
      } else {
        vy = 0;
        vx = Math.sin(enemies.timer[i] * 1.8) * 60;
      }
      ex += vx * dt;
      ey += vy * dt;
      if (enemies.timer[i] >= 2.4 && ey >= 150) {
        enemies.timer[i] = 0;
        const baseAngle = Math.atan2(py - ey, px - ex);
        for (let k = -2; k <= 2; k++) {
          const a = baseAngle + k * 0.16;
          fireBullet(pools, ex, ey + 12, Math.cos(a) * 175, Math.sin(a) * 175, 0, 0);
        }
      }
    } else if (type === E_TYPE.SPIRAL) {
      if (ey < 140) vy = 70; else vy = 0;
      ex += vx * dt;
      ey += vy * dt;
      if (enemies.timer[i] >= 0.16) {
        enemies.timer[i] = 0;
        enemies.tier[i] = (enemies.tier[i] + 1) & 63;
        const a = enemies.tier[i] * 0.42;
        fireBullet(pools, ex, ey, Math.cos(a) * 140, Math.sin(a) * 140, 0, 0);
      }
    } else if (type === E_TYPE.NULLIFIER) {
      vy = 55;
      vx = Math.cos(enemies.timer[i] * 2.2) * 80;
      ex += vx * dt;
      ey += vy * dt;
      if (enemies.timer[i] >= 2.8) {
        enemies.timer[i] = 0;
        const dx = px - ex;
        const dy = py - ey;
        const d = Math.hypot(dx, dy) || 1;
        fireBullet(pools, ex, ey + 14, (dx / d) * 150, (dy / d) * 150, 1, 1);
      }
    } else if (type === E_TYPE.BULWARK) {
      vy = 30;
      ex += vx * dt;
      ey += vy * dt;
      if (enemies.timer[i] >= 3.2) {
        enemies.timer[i] = 0;
        for (let k = -1; k <= 1; k++) {
          const a = Math.PI * 0.5 + k * 0.3;
          fireBullet(pools, ex + k * 12, ey + 18, Math.cos(a) * 120, Math.sin(a) * 120, 0, 0);
        }
      }
    }

    enemies.x[i] = ex;
    enemies.y[i] = ey;
    enemies.vx[i] = vx;
    enemies.vy[i] = vy;

    if (ey > CFG.WORLD_H + 40 || ex < -50 || ex > CFG.WORLD_W + 50) {
      pools.killEnemy(i);
    } else {
      i++;
    }
  }
}
