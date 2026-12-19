import { CFG, P_STATE, EV_TYPE } from '../config/constants.js';

function lerp(a, b, t) { return a + (b - a) * t; }

export function createRenderer2D(canvas, sprites) {
  const ctx = canvas.getContext('2d', { alpha: false, desynchronized: true }) || canvas.getContext('2d', { alpha: false });
  let dpr = 1, viewW = 0, viewH = 0, scale = 1, offX = 0, offY = 0;
  let trauma = 0, hitstop = 0, flash = 0, time = 0, lastNow = 0;

  function resize() {
    dpr = Math.min(typeof window !== 'undefined' ? (window.devicePixelRatio || 1) : 1, CFG.MAX_DPR);
    viewW = canvas.parentElement ? canvas.parentElement.clientWidth : (typeof window !== 'undefined' ? window.innerWidth : CFG.WORLD_W);
    viewH = canvas.parentElement ? canvas.parentElement.clientHeight : (typeof window !== 'undefined' ? window.innerHeight : CFG.WORLD_H);
    canvas.width = Math.floor(viewW * dpr);
    canvas.height = Math.floor(viewH * dpr);
    canvas.style.width = viewW + 'px';
    canvas.style.height = viewH + 'px';
  }

  function render(sim, alpha, settings) {
    const now = typeof performance !== 'undefined' ? performance.now() : 0;
    const dt = lastNow ? Math.min((now - lastNow) * 0.001, CFG.MAX_FRAME_DT) : CFG.DT;
    lastNow = now;
    time += dt;

    const ev = sim.pools.events;
    for (let i = 0; i < ev.count; i++) {
      const t = ev.type[i];
      if (t === EV_TYPE.HIT) { trauma = Math.min(1, trauma + 0.35); hitstop = 0.05; flash = 0.35; }
      else if (t === EV_TYPE.OVERLOAD) { trauma = 1.0; hitstop = 0.12; flash = 0.7; }
      else if (t === EV_TYPE.KILL) { trauma = Math.min(1, trauma + 0.12); }
    }

    trauma = Math.max(0, trauma - dt * 1.5);
    hitstop = Math.max(0, hitstop - dt);
    flash = Math.max(0, flash - dt * 2.5);

    ctx.save();
    ctx.fillStyle = CFG.COLORS.BG;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.scale(dpr, dpr);

    const st = sim.state;
    const zoom = Math.max(CFG.ZOOM_MIN, Math.pow(CFG.R_ORB_0 / Math.max(1, st.rOrb), CFG.ZOOM_EXP));
    const baseScale = Math.min(viewW / CFG.WORLD_W, viewH / CFG.WORLD_H);
    scale = baseScale * zoom;

    const shake = (settings && settings.reduceShake ? 0 : trauma * trauma) * 16;
    const sx = Math.sin(time * 48) * shake;
    const sy = Math.cos(time * 62) * shake;

    offX = (viewW - CFG.WORLD_W * scale) * 0.5 + sx;
    offY = (viewH - CFG.WORLD_H * scale) * 0.5 + sy;

    ctx.translate(offX, offY);
    ctx.scale(scale, scale);

    const px = lerp(st.prevPx, st.px, alpha);
    const py = lerp(st.prevPy, st.py, alpha);

    // Vùng hút & Phát sáng Hố đen
    const glow = sprites.getVortexGlow();
    const gScale = (st.rOrb / CFG.R_ORB_0) * 0.65;
    const gw = glow.w * gScale, gh = glow.h * gScale;
    ctx.drawImage(glow.canvas, px - gw * 0.5, py - gh * 0.5, gw, gh);

    if (st.pState === P_STATE.SUCK) {
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.2)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(px, py, st.rSuct, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Vòng Quỹ đạo rOrb & Diegetic Quá tải / Hồi chiêu
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(px, py, st.rOrb, 0, Math.PI * 2);
    ctx.stroke();

    if (st.pState === P_STATE.SUCK && st.overloadMax > 0) {
      const pct = Math.min(1, st.suckTimer / st.overloadMax);
      let ringCol = CFG.COLORS.PLAYER_CYAN;
      if (pct >= CFG.OVERLOAD_WARN) {
        const blink = (!settings || !settings.reduceFlash) && Math.sin(time * 26) > 0;
        ringCol = blink ? CFG.COLORS.CORE : CFG.COLORS.WARN_RED;
      } else if (pct >= 0.5) {
        ringCol = CFG.COLORS.PICKUP_AMBER;
      }
      ctx.strokeStyle = ringCol;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(px, py, st.rOrb + 4, -Math.PI * 0.5, -Math.PI * 0.5 + pct * Math.PI * 2);
      ctx.stroke();
    } else if (st.pState === P_STATE.COOLDOWN && st.cdMax > 0) {
      const pct = 1 - Math.min(1, st.cdTimer / st.cdMax);
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.45)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(px, py, st.rOrb + 4, -Math.PI * 0.5, -Math.PI * 0.5 + pct * Math.PI * 2);
      ctx.stroke();
    }

    // Lõi hố đen
    ctx.fillStyle = '#03060A';
    ctx.beginPath();
    ctx.arc(px, py, CFG.R_CORE + 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = CFG.COLORS.CORE;
    ctx.beginPath();
    ctx.arc(px, py, CFG.R_CORE, 0, Math.PI * 2);
    ctx.fill();

    // Mảnh vỡ (Pickups)
    const pks = sim.pools.pickups;
    ctx.fillStyle = CFG.COLORS.PICKUP_AMBER;
    for (let i = 0; i < pks.count; i++) {
      ctx.beginPath();
      ctx.arc(pks.x[i], pks.y[i], 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Địch (Enemies)
    const ens = sim.pools.enemies;
    for (let i = 0; i < ens.count; i++) {
      const ex = lerp(ens.prevX[i], ens.x[i], alpha);
      const ey = lerp(ens.prevY[i], ens.y[i], alpha);
      const spr = sprites.getEnemy(ens.type[i]);
      ctx.drawImage(spr.canvas, ex - spr.cx, ey - spr.cy);
    }

    // Đạn (Bullets)
    const bls = sim.pools.bullets;
    for (let i = 0; i < bls.count; i++) {
      const bx = lerp(bls.prevX[i], bls.x[i], alpha);
      const by = lerp(bls.prevY[i], bls.y[i], alpha);
      const spr = sprites.getBullet(bls.team[i], bls.type[i]);
      ctx.drawImage(spr.canvas, bx - spr.cx, by - spr.cy);
    }

    // Hạt hiệu ứng (Particles)
    const pts = sim.pools.particles;
    for (let i = 0; i < pts.count; i++) {
      const lifeRatio = 1 - pts.life[i] / pts.maxLife[i];
      ctx.fillStyle = pts.type[i] === 1 ? CFG.COLORS.PLAYER_CYAN : CFG.COLORS.WARN_RED;
      const sz = Math.max(1, pts.size[i] * (1 - lifeRatio));
      ctx.beginPath();
      ctx.arc(pts.x[i], pts.y[i], sz, 0, Math.PI * 2);
      ctx.fill();
    }

    // Chớp sáng đỏ cảnh báo Overload/Hit
    if (flash > 0 && (!settings || !settings.reduceFlash)) {
      ctx.fillStyle = 'rgba(255, 46, 99, ' + (flash * 0.45).toFixed(3) + ')';
      ctx.fillRect(0, 0, CFG.WORLD_W, CFG.WORLD_H);
    }

    ctx.restore();
  }

  resize();
  return { resize, render };
}
