import { EV_TYPE } from '../config/constants.js';

// Tầng 4: Bộ tổng hợp Web Audio API thuần + Haptic bọc an toàn
export function createAudioEngine() {
  let ctx = null;
  let masterGain = null;
  let compressor = null;
  let isMuted = false;
  let killStreak = 0;
  let lastKillTime = 0;
  const soundBank = new Map();

  function initContext() {
    if (ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    ctx = new AudioCtx();
    compressor = ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-24, ctx.currentTime);
    compressor.knee.setValueAtTime(28, ctx.currentTime);
    compressor.ratio.setValueAtTime(12, ctx.currentTime);
    compressor.attack.setValueAtTime(0.003, ctx.currentTime);
    compressor.release.setValueAtTime(0.25, ctx.currentTime);

    masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(isMuted ? 0 : 0.6, ctx.currentTime);

    compressor.connect(masterGain);
    masterGain.connect(ctx.destination);
  }

  function playTone(freqStart, freqEnd, duration, type, gainVal) {
    if (!ctx || isMuted || ctx.state === 'suspended') return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t0 + duration);

    g.gain.setValueAtTime(gainVal, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

    osc.connect(g);
    g.connect(compressor);
    osc.start(t0);
    osc.stop(t0 + duration);
  }

  function unlock() {
    initContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  }

  function setMuted(flag) {
    isMuted = !!flag;
    if (masterGain && ctx) {
      masterGain.gain.setValueAtTime(isMuted ? 0 : 0.6, ctx.currentTime);
    }
  }

  function triggerHaptic(level = 1) {
    if (typeof navigator === 'undefined' || !navigator.vibrate) return;
    try {
      if (level === 1) navigator.vibrate(14);
      else if (level === 2) navigator.vibrate(32);
      else if (level >= 3) navigator.vibrate([45, 30, 70]);
    } catch (_) {}
  }

  async function loadBank(manifest) {
    initContext();
    if (!ctx || !manifest) return;
    const keys = Object.keys(manifest);
    for (let i = 0; i < keys.length; i++) {
      const key = keys[i];
      try {
        const res = await fetch(manifest[key]);
        const buf = await res.arrayBuffer();
        const audioBuf = await ctx.decodeAudioData(buf);
        soundBank.set(key, audioBuf);
      } catch (_) {}
    }
  }

  function onEvent(ev) {
    if (!ctx) return;
    const type = ev.type;
    const now = ctx.currentTime;

    if (type === EV_TYPE.CAPTURE) {
      // Tiếng rít hút tăng tần số
      playTone(280, 720, 0.07, 'sine', 0.15);
    } else if (type === EV_TYPE.RELEASE) {
      // Nổ Reflect Nova (xung trầm quét nhanh)
      playTone(260, 42, 0.35, 'triangle', 0.45);
      playTone(180, 30, 0.28, 'sawtooth', 0.25);
      triggerHaptic(2);
    } else if (type === EV_TYPE.HIT) {
      playTone(180, 80, 0.05, 'square', 0.12);
    } else if (type === EV_TYPE.KILL) {
      // Chuỗi điểm tăng tông
      if (now - lastKillTime > 1.2) killStreak = 0;
      killStreak = Math.min(killStreak + 1, 16);
      lastKillTime = now;
      const pitch = 380 * Math.pow(1.05946, killStreak);
      playTone(pitch, pitch * 1.08, 0.11, 'triangle', 0.22);
      triggerHaptic(1);
    } else if (type === EV_TYPE.OVERLOAD) {
      // Cảnh báo quá tải gay gắt
      playTone(110, 45, 0.55, 'sawtooth', 0.5);
      playTone(90, 30, 0.6, 'square', 0.35);
      triggerHaptic(3);
    } else if (type === EV_TYPE.TIER_UP) {
      playTone(440, 880, 0.22, 'sine', 0.3);
      triggerHaptic(2);
    } else if (type === EV_TYPE.WAVE_CLEAR) {
      playTone(523.25, 1046.5, 0.4, 'triangle', 0.32);
      triggerHaptic(2);
    }
  }

  return {
    unlock,
    loadBank,
    onEvent,
    setMuted,
    triggerHaptic
  };
}
