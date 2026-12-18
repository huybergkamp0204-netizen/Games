import { CFG, TEAM, E_TYPE } from '../config/constants.js';

function makeCanvas(w, h) {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }
  return { width: w, height: h, getContext: () => null };
}

function bakeBullet(neonColor, rCore, glowBlur) {
  const size = Math.ceil((rCore + glowBlur) * 2 + 8);
  const cv = makeCanvas(size, size);
  const ctx = cv.getContext('2d');
  const cx = size / 2, cy = size / 2;
  if (ctx) {
    ctx.shadowColor = neonColor;
    ctx.shadowBlur = glowBlur;
    ctx.fillStyle = neonColor;
    ctx.beginPath();
    ctx.arc(cx, cy, rCore + 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = CFG.COLORS.CORE;
    ctx.beginPath();
    ctx.arc(cx, cy, rCore, 0, Math.PI * 2);
    ctx.fill();
  }
  return { canvas: cv, cx, cy, w: size, h: size };
}

function drawPoly(ctx, cx, cy, pts, stroke, fill, glow) {
  ctx.save();
  if (glow) {
    ctx.shadowColor = glow;
    ctx.shadowBlur = 12;
  }
  ctx.beginPath();
  ctx.moveTo(cx + pts[0], cy + pts[1]);
  for (let i = 2; i < pts.length; i += 2) ctx.lineTo(cx + pts[i], cy + pts[i + 1]);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2.5; ctx.stroke(); }
  ctx.restore();
}

function bakeEnemy(type) {
  const red = CFG.COLORS.ENEMY_RED;
  const purp = CFG.COLORS.ENEMY_PURPLE;
  let size = 56;
  if (type === E_TYPE.NULLIFIER) size = 64;
  if (type === E_TYPE.BULWARK) size = 76;
  if (type === E_TYPE.BOSS) size = 150;
  const cv = makeCanvas(size, size);
  const ctx = cv.getContext('2d');
  const cx = size / 2, cy = size / 2;
  if (!ctx) return { canvas: cv, cx, cy, w: size, h: size };

  if (type === E_TYPE.DRONE) {
    drawPoly(ctx, cx, cy, [0, -16, 13, 14, 0, 8, -13, 14], red, '#180B14', red);
  } else if (type === E_TYPE.SPREADER) {
    drawPoly(ctx, cx, cy, [0, -18, 17, 0, 0, 18, -17, 0], red, '#180B14', red);
    drawPoly(ctx, cx, cy, [0, -8, 8, 0, 0, 8, -8, 0], null, red, null);
  } else if (type === E_TYPE.SPIRAL) {
    ctx.save();
    ctx.shadowColor = purp;
    ctx.shadowBlur = 10;
    ctx.strokeStyle = purp;
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * 9, cy + Math.sin(a) * 9, 8, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  } else if (type === E_TYPE.NULLIFIER) {
    ctx.save();
    ctx.shadowColor = purp;
    ctx.shadowBlur = 12;
    ctx.strokeStyle = purp;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy, 18, 0.4, 2.7); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, 18, 3.5, 5.8); ctx.stroke();
    ctx.fillStyle = CFG.COLORS.CORE;
    ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  } else if (type === E_TYPE.BULWARK) {
    const pts = [0, -25, 22, -12, 22, 12, 0, 25, -22, 12, -22, -12];
    drawPoly(ctx, cx, cy, pts, red, '#1C0B12', red);
    drawPoly(ctx, cx, cy, [0, -12, 11, -6, 11, 6, 0, 12, -11, 6, -11, -6], red, null, null);
  } else if (type === E_TYPE.BOSS) {
    const bPts = [0, -42, 34, -20, 54, 24, 30, 42, 0, 24, -30, 42, -54, 24, -34, -20];
    drawPoly(ctx, cx, cy, bPts, red, '#12050B', red);
    ctx.save();
    ctx.shadowColor = purp;
    ctx.shadowBlur = 14;
    ctx.strokeStyle = purp;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy, 16, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = CFG.COLORS.CORE;
    ctx.beginPath(); ctx.arc(cx, cy, 8, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  return { canvas: cv, cx, cy, w: size, h: size };
}

function bakeVortexGlow() {
  const size = 320;
  const cv = makeCanvas(size, size);
  const ctx = cv.getContext('2d');
  const cx = size / 2, cy = size / 2;
  if (ctx) {
    const grad = ctx.createRadialGradient(cx, cy, 12, cx, cy, 150);
    grad.addColorStop(0, 'rgba(0, 240, 255, 0.42)');
    grad.addColorStop(0.35, 'rgba(184, 77, 255, 0.25)');
    grad.addColorStop(0.75, 'rgba(0, 240, 255, 0.08)');
    grad.addColorStop(1, 'rgba(7, 11, 18, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, 150, 0, Math.PI * 2);
    ctx.fill();
  }
  return { canvas: cv, cx, cy, w: size, h: size };
}

export function createSpriteCache() {
  const bullets = [
    [
      bakeBullet(CFG.COLORS.ENEMY_RED, 4.0, 9),
      bakeBullet(CFG.COLORS.ENEMY_PURPLE, 4.5, 10),
      bakeBullet(CFG.COLORS.PICKUP_AMBER, 5.5, 12)
    ],
    [
      bakeBullet(CFG.COLORS.PLAYER_CYAN, 4.5, 10),
      bakeBullet(CFG.COLORS.PLAYER_CYAN, 6.0, 14)
    ]
  ];

  const enemies = [
    bakeEnemy(E_TYPE.DRONE),
    bakeEnemy(E_TYPE.SPREADER),
    bakeEnemy(E_TYPE.SPIRAL),
    bakeEnemy(E_TYPE.NULLIFIER),
    bakeEnemy(E_TYPE.BULWARK),
    bakeEnemy(E_TYPE.BOSS)
  ];

  const vortexGlow = bakeVortexGlow();

  return {
    getBullet(team, type) {
      const t = team === TEAM.PLAYER ? 1 : 0;
      const row = bullets[t];
      return (type >= 0 && type < row.length) ? row[type] : row[0];
    },
    getEnemy(type) {
      return (type >= 0 && type < enemies.length) ? enemies[type] : enemies[0];
    },
    getVortexGlow() {
      return vortexGlow;
    }
  };
}
