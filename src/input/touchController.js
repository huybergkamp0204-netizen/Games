import { CFG, clamp } from '../core/math.js';

// Touch & Pointer Controller 1 tay cho Vortex Reflect
// Tỷ lệ 1:1, Pointer Capture, bù trừ ngón cái getOffset, Zero-GC trong poll
export function createTouchController(canvas, getOffset) {
  let activePointerId = -1;
  let isDown = false;

  let curX = CFG.WORLD_W * 0.5;
  let curY = CFG.WORLD_H * 0.75;
  let prevX = curX;
  let prevY = curY;
  let lastMoveTime = 0;

  let vx = 0;
  let vy = 0;

  function getActiveOffset() {
    if (typeof getOffset === 'function') {
      const val = getOffset();
      if (Number.isFinite(val)) return val;
    }
    return CFG.OFFSET_Y_DEFAULT;
  }

  function toWorld(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = rect.width > 0 ? CFG.WORLD_W / rect.width : 1;
    const scaleY = rect.height > 0 ? CFG.WORLD_H / rect.height : 1;
    const wx = (clientX - rect.left) * scaleX;
    const wy = (clientY - rect.top) * scaleY + getActiveOffset();
    return {
      x: clamp(wx, 0, CFG.WORLD_W),
      y: clamp(wy, 0, CFG.WORLD_H)
    };
  }

  function onPointerDown(e) {
    if (activePointerId !== -1) return;
    activePointerId = e.pointerId;
    isDown = true;

    try {
      canvas.setPointerCapture(e.pointerId);
    } catch (_) {}

    const w = toWorld(e.clientX, e.clientY);
    curX = w.x;
    curY = w.y;
    prevX = curX;
    prevY = curY;
    lastMoveTime = e.timeStamp || performance.now();
    vx = 0;
    vy = 0;
  }

  function onPointerMove(e) {
    if (e.pointerId !== activePointerId) return;

    const now = e.timeStamp || performance.now();
    const dt = (now - lastMoveTime) * 0.001;
    const w = toWorld(e.clientX, e.clientY);

    if (dt > 0.002) {
      const instVx = (w.x - prevX) / dt;
      const instVy = (w.y - prevY) / dt;
      // EMA lọc nhiễu tần số cao của màn hình cảm ứng
      vx = vx * 0.4 + instVx * 0.6;
      vy = vy * 0.4 + instVy * 0.6;
      prevX = w.x;
      prevY = w.y;
      lastMoveTime = now;
    }

    curX = w.x;
    curY = w.y;
  }

  function resetTouch(e) {
    if (e && e.pointerId !== activePointerId) return;
    if (activePointerId !== -1) {
      try {
        if (canvas.hasPointerCapture && canvas.hasPointerCapture(activePointerId)) {
          canvas.releasePointerCapture(activePointerId);
        }
      } catch (_) {}
    }
    isDown = false;
    activePointerId = -1;
  }

  const opts = { passive: false };
  canvas.addEventListener('pointerdown', onPointerDown, opts);
  canvas.addEventListener('pointermove', onPointerMove, opts);
  canvas.addEventListener('pointerup', resetTouch, opts);
  canvas.addEventListener('pointercancel', resetTouch, opts);
  canvas.addEventListener('lostpointercapture', resetTouch, opts);

  return {
    poll(outInput) {
      outInput.active = isDown;
      outInput.x = curX;
      outInput.y = curY;
      outInput.vx = vx;
      outInput.vy = vy;

      // Giảm dần vận tốc vuốt khi đã nhấc ngón tay để phản đòn không bị trôi vĩnh viễn
      if (!isDown) {
        vx *= 0.85;
        vy *= 0.85;
      }
    },

    destroy() {
      resetTouch();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', resetTouch);
      canvas.removeEventListener('pointercancel', resetTouch);
      canvas.removeEventListener('lostpointercapture', resetTouch);
    }
  };
}
