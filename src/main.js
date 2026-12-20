import { CFG } from './config/constants.js';
import { createSim } from './core/simulation.js';
import { createTouchController } from './input/touchController.js';
import { createSpriteCache } from './render/spriteCache.js';
import { createRenderer2D } from './render/renderer2D.js';
import { createHudOverlay } from './render/hudOverlay.js';
import { createAudioEngine } from './audio/synthAudio.js';
import { createSdkBridge } from './platform/sdkBridge.js';

if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('debug') === 'true') {
  const s = document.createElement('script');
  s.src = 'https://cdn.jsdelivr.net/npm/eruda';
  s.onload = () => window.eruda?.init();
  document.head.appendChild(s);
}

const canvas = document.getElementById('game-canvas');
const hudRoot = document.getElementById('hud-root');

const sdk = createSdkBridge();
const save = sdk.loadSave();
const audio = createAudioEngine();
audio.setMuted(save.settings.muted);

const sprites = createSpriteCache();
const renderer = createRenderer2D(canvas, sprites);
const sim = createSim(Date.now() & 0xffffffff);
const touch = createTouchController(canvas, () => save.settings.offsetY);

Object.defineProperty(sim.state, 'hpMax', { get() { return this.maxHp; } });
Object.defineProperty(sim.state, 'waveIndex', { get() { return Math.max(0, this.wave - 1); } });

let paused = false;
let gameOver = false;
let wasChoosing = false;

const input = { active: false, x: CFG.WORLD_W * 0.5, y: CFG.WORLD_H * 0.75, vx: 0, vy: 0 };
const evPayload = { type: 0, a: 0, b: 0, c: 0 };

function onSimEvent(type, a, b, c) {
  evPayload.type = type;
  evPayload.a = a;
  evPayload.b = b;
  evPayload.c = c;
  audio.onEvent(evPayload);
}

function endGame(victory) {
  gameOver = true;
  sdk.gameplayStop();
  save.bestScore = Math.max(save.bestScore, sim.state.score);
  save.bestWave = Math.max(save.bestWave, sim.state.wave);
  save.bestChain = Math.max(save.bestChain, sim.state.chainCount);
  sdk.writeSave(save);
  hud.showEnd({
    victory,
    score: sim.state.score,
    waveIndex: sim.state.waveIndex,
    bestChain: sim.state.chainCount
  });
}

function restartGame() {
  sim.reset((performance.now() * 1000) & 0xffffffff);
  gameOver = false;
  paused = false;
  wasChoosing = false;
  sdk.gameplayStart();
}

const hud = createHudOverlay(hudRoot, {
  onPause(isPaused) {
    paused = isPaused;
  },
  onSelectCard(idx) {
    sim.pickCard(idx);
  },
  onRestart() {
    restartGame();
  },
  onSettingChange(key, val) {
    save.settings[key] = val;
    if (key === 'muted') audio.setMuted(val);
    sdk.writeSave(save);
  }
});

window.addEventListener('resize', () => renderer.resize());
window.addEventListener('pointerdown', () => audio.unlock(), { once: true });
window.addEventListener('keydown', () => audio.unlock(), { once: true });

document.addEventListener('visibilitychange', () => {
  if (document.hidden && !paused && !gameOver) {
    paused = true;
    const pBtn = document.getElementById('v-pause');
    if (pBtn) pBtn.click();
  }
});

sdk.gameplayStart();

let lastTime = performance.now();
let accumulator = 0;

function loop(now) {
  requestAnimationFrame(loop);
  let dt = (now - lastTime) * 0.001;
  lastTime = now;
  if (dt > CFG.MAX_FRAME_DT) dt = CFG.MAX_FRAME_DT;

  if (!paused && !gameOver) {
    accumulator += dt;
    while (accumulator >= CFG.DT) {
      touch.poll(input);
      sim.step(CFG.DT, input);
      sim.consumeEvents(onSimEvent);

      if (sim.state.choosingCard && !wasChoosing) {
        hud.showCards(sim.state.cardChoices);
      }
      wasChoosing = sim.state.choosingCard;

      if (sim.state.hp <= 0 && !gameOver) {
        endGame(false);
        break;
      } else if (sim.state.wave >= 10 && sim.state.waveTimer >= 75 && !gameOver) {
        endGame(true);
        break;
      }

      accumulator -= CFG.DT;
    }
  }

  const alpha = paused || gameOver ? 1 : accumulator / CFG.DT;
  renderer.render(sim, alpha, save.settings);
  hud.sync(sim, save.settings);
}

requestAnimationFrame(loop);
