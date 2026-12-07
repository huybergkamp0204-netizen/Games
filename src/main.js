import { CFG } from './config/constants.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d', { alpha: false });
const isDebug = new URLSearchParams(location.search).has('debug');

function drawSkeletonCheck() {
  const dpr = Math.min(window.devicePixelRatio || 1, CFG.MAX_DPR);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = Math.floor(w * dpr);
  canvas.height = Math.floor(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  ctx.fillStyle = CFG.COLORS.BG;
  ctx.fillRect(0, 0, w, h);

  const cx = w * 0.5;
  const cy = h * 0.5;
  ctx.strokeStyle = CFG.COLORS.PLAYER_CYAN;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, CFG.R_ORB_0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = CFG.COLORS.CORE;
  ctx.beginPath();
  ctx.arc(cx, cy, CFG.R_CORE, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#9FB4C8';
  ctx.font = '14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Vortex Reflect — S0.4 Ready (dpr=${dpr}${isDebug ? ' | DEBUG' : ''})`, cx, cy + 84);
}

window.addEventListener('resize', drawSkeletonCheck);
drawSkeletonCheck();
