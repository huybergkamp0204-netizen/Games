import { CFG, B_STATE, TEAM, P_STATE, RELEASE_MODE, EV_TYPE } from '../config/constants.js';
import { clamp } from './math.js';

function triggerRelease(s, b, pvx, pvy, events) {
  let n = 0;
  const rSpdMin = CFG.RELEASE_SPEED_MIN, rSpdMax = CFG.RELEASE_SPEED_MAX, sw = CFG.SWIPE_INHERIT;
  for (let i = 0; i < b.count; i++) {
    if (b.state[i] !== B_STATE.CAPTURED) continue;
    n++;
    b.state[i] = B_STATE.REFLECTED;
    b.team[i] = TEAM.PLAYER;
    let vx = 0, vy = 0;
    if (s.releaseMode === RELEASE_MODE.BARRIER) {
      const angle = (pvx * pvx + pvy * pvy > 100) ? Math.atan2(pvy, pvx) : -Math.PI * 0.5;
      const spread = (Math.sin(i * 997) * 0.25);
      vx = Math.cos(angle + spread) * rSpdMax;
      vy = Math.sin(angle + spread) * rSpdMax;
    } else {
      const phi = b.phi[i];
      let tx = -Math.sin(phi) * (s.omegaOrb * b.rho[i]) + sw * pvx;
      let ty = Math.cos(phi) * (s.omegaOrb * b.rho[i]) + sw * pvy;
      const spd = clamp(Math.hypot(tx, ty), rSpdMin, rSpdMax);
      const inv = spd / (Math.hypot(tx, ty) || 1);
      vx = tx * inv; vy = ty * inv;
    }
    b.vx[i] = vx; b.vy[i] = vy;
  }
  if (n > 0 && events) events.pushEvent(EV_TYPE.RELEASE, n, s.releaseMode, 0);
  return n;
}

function triggerOverload(s, pools) {
  const b = pools.bullets;
  s.hp = Math.max(0, s.hp - 1);
  s.invulnTimer = CFG.OVERLOAD_INVULN;
  s.playerState = P_STATE.COOLDOWN;
  s.cdTimer = CFG.CD_BASE * (100 / (100 + (s.haste || 0)));
  s.holdTimer = 0;
  for (let i = b.count - 1; i >= 0; i--) {
    if (b.state[i] === B_STATE.CAPTURED) pools.killBullet(i);
    else if (b.state[i] === B_STATE.PULLED || b.team[i] === TEAM.ENEMY) {
      const dx = b.x[i] - s.px, dy = b.y[i] - s.py, d = Math.hypot(dx, dy) || 1;
      b.vx[i] = (dx / d) * 700; b.vy[i] = (dy / d) * 700;
      b.state[i] = B_STATE.FREE;
    }
  }
  pools.pushEvent(EV_TYPE.OVERLOAD, s.px, s.py, 0);
}

export function stepVortex(s, pools, input, dt) {
  if (s.invulnTimer > 0) s.invulnTimer = Math.max(0, s.invulnTimer - dt);
  if (input) {
    s.px = input.x; s.py = input.y + (s.offsetY || CFG.OFFSET_Y_DEFAULT);
    s.pvx = input.vx || 0; s.pvy = input.vy || 0;
  }
  const b = pools.bullets, pk = pools.pickups, isTouching = input && input.touching;

  if (s.playerState === P_STATE.COOLDOWN) {
    s.cdTimer -= dt;
    if (s.cdTimer <= 0) { s.cdTimer = 0; s.playerState = P_STATE.IDLE; }
  } else if (isTouching && s.playerState !== P_STATE.COOLDOWN) {
    s.playerState = P_STATE.SUCK;
  } else if (!isTouching && s.playerState === P_STATE.SUCK) {
    const released = triggerRelease(s, b, s.pvx, s.pvy, pools);
    s.playerState = released > 0 ? P_STATE.COOLDOWN : P_STATE.IDLE;
    if (released > 0) s.cdTimer = CFG.CD_BASE * (100 / (100 + (s.haste || 0)));
    s.holdTimer = 0;
  }

  let heldCount = 0;
  for (let i = 0; i < b.count; i++) if (b.state[i] === B_STATE.CAPTURED) heldCount++;
  s.heldCount = heldCount;

  if (s.playerState === P_STATE.SUCK && heldCount > 0) {
    s.holdTimer += dt;
    const cMax = s.cMax || CFG.C_MAX_BASE;
    const tOverload = (s.overloadT0 || CFG.OVERLOAD_T0) / (1 + CFG.OVERLOAD_PRESSURE * (heldCount / cMax));
    if (s.holdTimer >= tOverload) { triggerOverload(s, pools); return; }
  } else if (s.playerState !== P_STATE.SUCK) {
    s.holdTimer = 0;
  }

  const isSucking = s.playerState === P_STATE.SUCK;
  const rOrb = s.rOrb || CFG.R_ORB_0, rSuct = s.rSuct || CFG.R_SUCT_0;
  const capDist = CFG.CAPTURE_MULT * rOrb, damp = 1 - Math.exp(-CFG.RHO_DAMP * dt);

  for (let i = 0; i < b.count; i++) {
    if (b.state[i] === B_STATE.CAPTURED) {
      b.rho[i] += (rOrb - b.rho[i]) * damp;
      b.phi[i] += (s.omegaOrb || CFG.OMEGA_ORB) * dt;
      b.prevX[i] = b.x[i]; b.prevY[i] = b.y[i];
      b.x[i] = s.px + b.rho[i] * Math.cos(b.phi[i]);
      b.y[i] = s.py + b.rho[i] * Math.sin(b.phi[i]);
      continue;
    }
    if (b.state[i] === B_STATE.REFLECTED) continue;

    const dx = b.x[i] - s.px, dy = b.y[i] - s.py;
    const r = Math.hypot(dx, dy, CFG.EPS);

    if (isSucking && b.team[i] === TEAM.ENEMY && r <= rSuct) {
      if (r <= capDist) {
        b.state[i] = B_STATE.CAPTURED;
        b.rho[i] = r; b.phi[i] = Math.atan2(dy, dx);
        pools.pushEvent(EV_TYPE.CAPTURE, i, b.rho[i], b.phi[i]);
        continue;
      }
      b.state[i] = B_STATE.PULLED;
      const rx = dx / r, ry = dy / r, tx = -ry, ty = rx;
      const vRelX = b.vx[i] - s.pvx, vRelY = b.vy[i] - s.pvy;
      const vRad = vRelX * rx + vRelY * ry, vTan = vRelX * tx + vRelY * ty;
      const aRad = CFG.K_PULL * (0.5 + 1.2 * (1 - r / rSuct)) - CFG.C_RAD * vRad;
      const vTheta = CFG.GAMMA / (6.2831853 * r);
      const aTan = CFG.K_TAN * (vTheta - vTan);
      b.vx[i] += (-aRad * rx + aTan * tx) * dt;
      b.vy[i] += (-aRad * ry + aTan * ty) * dt;
      const spd = Math.hypot(b.vx[i], b.vy[i]);
      if (spd > CFG.V_MAX_PULL) {
        const scl = CFG.V_MAX_PULL / spd;
        b.vx[i] *= scl; b.vy[i] *= scl;
      }
    } else if (b.state[i] === B_STATE.PULLED) {
      b.state[i] = B_STATE.FREE;
    }
  }

  for (let i = pk.count - 1; i >= 0; i--) {
    const dx = s.px - pk.x[i], dy = s.py - pk.y[i], dist = Math.hypot(dx, dy);
    if (dist <= CFG.R_CORE + 12) {
      s.xp = (s.xp || 0) + (pk.value[i] || 1);
      pools.killPickup(i);
      continue;
    }
    const pullR = (s.playerState === P_STATE.SUCK ? rSuct : rOrb) * (s.pickupPullMult || 1.2);
    if (dist <= pullR) {
      const spd = 480 * (1 - dist / pullR) + 120;
      pk.vx[i] = (dx / (dist || 1)) * spd;
      pk.vy[i] = (dy / (dist || 1)) * spd;
      pk.x[i] += pk.vx[i] * dt; pk.y[i] += pk.vy[i] * dt;
    }
  }
}
