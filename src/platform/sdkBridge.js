import { CFG } from '../config/constants.js';

const STORAGE_KEY = 'vortex_reflect_save_v1';

function getStorage() {
  try {
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
      const probe = '__probe__';
      globalThis.localStorage.setItem(probe, '1');
      globalThis.localStorage.removeItem(probe);
      return globalThis.localStorage;
    }
  } catch {}
  return null;
}

function cloneDefault() {
  return {
    bestScore: 0,
    bestWave: 0,
    bestChain: 0,
    settings: {
      offsetY: CFG.OFFSET_Y_DEFAULT,
      muted: false,
      reduceFlash: false,
      reduceShake: false
    }
  };
}

export function createSdkBridge() {
  const storage = getStorage();
  let memCache = cloneDefault();

  function sanitize(parsed) {
    const res = cloneDefault();
    if (!parsed || typeof parsed !== 'object') return res;
    if (typeof parsed.bestScore === 'number' && Number.isFinite(parsed.bestScore)) {
      res.bestScore = Math.max(0, Math.floor(parsed.bestScore));
    }
    if (typeof parsed.bestWave === 'number' && Number.isFinite(parsed.bestWave)) {
      res.bestWave = Math.max(0, Math.floor(parsed.bestWave));
    }
    if (typeof parsed.bestChain === 'number' && Number.isFinite(parsed.bestChain)) {
      res.bestChain = Math.max(0, Math.floor(parsed.bestChain));
    }
    if (parsed.settings && typeof parsed.settings === 'object') {
      const s = parsed.settings;
      if (typeof s.offsetY === 'number' && Number.isFinite(s.offsetY)) {
        res.settings.offsetY = Math.max(CFG.OFFSET_Y_MIN, Math.min(CFG.OFFSET_Y_MAX, s.offsetY));
      }
      if (typeof s.muted === 'boolean') res.settings.muted = s.muted;
      if (typeof s.reduceFlash === 'boolean') res.settings.reduceFlash = s.reduceFlash;
      if (typeof s.reduceShake === 'boolean') res.settings.reduceShake = s.reduceShake;
    }
    return res;
  }

  function loadSave() {
    if (storage) {
      try {
        const raw = storage.getItem(STORAGE_KEY);
        if (raw) {
          memCache = sanitize(JSON.parse(raw));
          return sanitize(memCache);
        }
      } catch {}
    }
    return sanitize(memCache);
  }

  function writeSave(data) {
    if (!data || typeof data !== 'object') return false;
    const cur = loadSave();
    if (typeof data.bestScore === 'number' && Number.isFinite(data.bestScore)) {
      cur.bestScore = Math.max(cur.bestScore, Math.floor(data.bestScore));
    }
    if (typeof data.bestWave === 'number' && Number.isFinite(data.bestWave)) {
      cur.bestWave = Math.max(cur.bestWave, Math.floor(data.bestWave));
    }
    if (typeof data.bestChain === 'number' && Number.isFinite(data.bestChain)) {
      cur.bestChain = Math.max(cur.bestChain, Math.floor(data.bestChain));
    }
    if (data.settings && typeof data.settings === 'object') {
      const s = data.settings;
      if (typeof s.offsetY === 'number' && Number.isFinite(s.offsetY)) cur.settings.offsetY = s.offsetY;
      if (typeof s.muted === 'boolean') cur.settings.muted = s.muted;
      if (typeof s.reduceFlash === 'boolean') cur.settings.reduceFlash = s.reduceFlash;
      if (typeof s.reduceShake === 'boolean') cur.settings.reduceShake = s.reduceShake;
    }
    memCache = sanitize(cur);
    if (storage) {
      try {
        storage.setItem(STORAGE_KEY, JSON.stringify(memCache));
        return true;
      } catch {
        return false;
      }
    }
    return true;
  }

  function gameplayStart() {
    try {
      if (typeof globalThis !== 'undefined' && globalThis.CrazyGames?.SDK?.game?.gameplayStart) {
        globalThis.CrazyGames.SDK.game.gameplayStart();
      }
    } catch {}
  }

  function gameplayStop() {
    try {
      if (typeof globalThis !== 'undefined' && globalThis.CrazyGames?.SDK?.game?.gameplayStop) {
        globalThis.CrazyGames.SDK.game.gameplayStop();
      }
    } catch {}
  }

  async function requestRevive() {
    if (!CFG.SDK_HOOKS_ENABLED) {
      return false;
    }
    return false;
  }

  async function requestReroll() {
    if (!CFG.SDK_HOOKS_ENABLED) {
      return false;
    }
    return false;
  }

  return {
    loadSave,
    writeSave,
    gameplayStart,
    gameplayStop,
    requestRevive,
    requestReroll
  };
}
