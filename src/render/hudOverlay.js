import { CARDS } from '../config/cards.json.js';
import { CFG } from '../config/constants.js';

const CSS = `
.v-hud{position:absolute;inset:0;pointer-events:none;font-family:monospace;color:#fff;user-select:none}
.v-top{position:absolute;top:env(safe-area-inset-top,8px);left:12px;right:12px;display:flex;justify-content:space-between;align-items:center}
.v-btn{pointer-events:auto;min-height:48px;min-width:48px;padding:8px 16px;background:#0d1527;border:1px solid #00f0ff;color:#00f0ff;font-weight:bold;border-radius:6px;cursor:pointer}
.v-btn:active{background:#00f0ff;color:#070b12}
.v-modal{position:absolute;inset:0;background:rgba(7,11,18,0.88);display:none;flex-direction:column;align-items:center;justify-content:center;pointer-events:auto;gap:12px;padding:16px}
.v-cards{justify-content:flex-end;padding-bottom:calc(env(safe-area-inset-bottom,16px) + 24px);background:rgba(7,11,18,0.8)}
.v-card{width:100%;max-width:320px;min-height:56px;padding:12px;background:#0d1b2a;border:1px solid #415a77;border-radius:8px;text-align:left;color:#e0e1dd;cursor:pointer}
.v-card[data-rarity="rare"]{border-color:#ffb800}.v-card[data-rarity="uncommon"]{border-color:#00f0ff}
.v-row{display:flex;justify-content:space-between;width:100%;max-width:280px;align-items:center;font-size:14px}
`;

export function createHudOverlay(root, callbacks = {}) {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);

  root.innerHTML = `
  <div class="v-hud">
    <div class="v-top">
      <div id="v-stats">HP: 3/3 | W: 1 | S: 0</div>
      <button class="v-btn" id="v-pause" aria-label="Pause">❚❚</button>
    </div>
    <div class="v-modal" id="v-settings">
      <h2 style="color:#00f0ff;margin:0 0 8px 0">CÀI ĐẶT</h2>
      <div class="v-row">Offset Y: <span id="v-off-val">-64</span>px</div>
      <input type="range" id="v-offset" min="${CFG.OFFSET_Y_MIN}" max="${CFG.OFFSET_Y_MAX}" value="${CFG.OFFSET_Y_DEFAULT}" style="width:280px">
      <label class="v-row"><input type="checkbox" id="v-mute"> Tắt âm thanh</label>
      <label class="v-row"><input type="checkbox" id="v-flash"> Giảm chớp sáng</label>
      <label class="v-row"><input type="checkbox" id="v-shake"> Giảm rung màn hình</label>
      <button class="v-btn" id="v-resume" style="margin-top:12px;width:160px">TIẾP TỤC</button>
    </div>
    <div class="v-modal v-cards" id="v-cards-modal"></div>
    <div class="v-modal" id="v-end">
      <h2 id="v-end-title" style="color:#ff2e63;margin:0">KẾT THÚC</h2>
      <div id="v-end-stats" style="line-height:1.6;text-align:center"></div>
      <button class="v-btn" id="v-restart" style="margin-top:12px;min-width:180px">CHƠI LẠI (0.5s)</button>
    </div>
  </div>`;

  const q = (id) => root.querySelector(id);
  const [eStats, pModal, cModal, endModal] = [q('#v-stats'), q('#v-settings'), q('#v-cards-modal'), q('#v-end')];
  const [sOff, sOffV, sMute, sFlash, sShake] = [q('#v-offset'), q('#v-off-val'), q('#v-mute'), q('#v-flash'), q('#v-shake')];
  const [btnRestart, endStats, endTitle] = [q('#v-restart'), q('#v-end-stats'), q('#v-end-title')];

  let lastHp = -1, lastMaxHp = -1, lastWave = -1, lastScore = -1, restartReadyTime = 0;

  q('#v-pause').onclick = () => { pModal.style.display = 'flex'; callbacks.onPause?.(true); };
  q('#v-resume').onclick = () => { pModal.style.display = 'none'; callbacks.onPause?.(false); };

  sOff.oninput = (e) => { sOffV.textContent = e.target.value; callbacks.onSettingChange?.('offsetY', +e.target.value); };
  sMute.onchange = (e) => callbacks.onSettingChange?.('muted', e.target.checked);
  sFlash.onchange = (e) => callbacks.onSettingChange?.('reduceFlash', e.target.checked);
  sShake.onchange = (e) => callbacks.onSettingChange?.('reduceShake', e.target.checked);

  btnRestart.onclick = () => {
    if (Date.now() >= restartReadyTime) {
      endModal.style.display = 'none';
      callbacks.onRestart?.();
    }
  };

  return {
    sync(sim, settings) {
      if (!sim) return;
      const { hp, hpMax, waveIndex, score } = sim.state;
      if (hp !== lastHp || hpMax !== lastMaxHp || waveIndex !== lastWave || score !== lastScore) {
        lastHp = hp; lastMaxHp = hpMax; lastWave = waveIndex; lastScore = score;
        const hearts = '♥'.repeat(Math.max(0, hp)) + '♡'.repeat(Math.max(0, hpMax - hp));
        eStats.textContent = `${hearts} | W:${waveIndex + 1} | S:${score}`;
      }
      if (settings && sOff.value !== String(settings.offsetY)) {
        sOff.value = sOffV.textContent = settings.offsetY;
        sMute.checked = !!settings.muted;
        sFlash.checked = !!settings.reduceFlash;
        sShake.checked = !!settings.reduceShake;
      }
    },
    showCards(ids) {
      cModal.innerHTML = '<h3 style="color:#00f0ff;margin:0 0 8px 0">CHỌN TIẾN HÓA</h3>';
      ids.forEach((id, idx) => {
        const card = CARDS.find((c) => c.id === id);
        if (!card) return;
        const btn = document.createElement('button');
        btn.className = 'v-btn v-card';
        btn.dataset.rarity = card.rarity;
        btn.innerHTML = `<div style="font-size:15px;color:#fff">${card.name}</div><div style="font-size:12px;opacity:0.8">${card.desc}</div>`;
        btn.onclick = () => { cModal.style.display = 'none'; callbacks.onSelectCard?.(idx); };
        cModal.appendChild(btn);
      });
      cModal.style.display = 'flex';
    },
    showEnd(stats = {}) {
      endTitle.textContent = stats.victory ? 'CHIẾN THẮNG!' : 'HOÀN TOÀN BỊ DIỆT';
      endTitle.style.color = stats.victory ? '#00f0ff' : '#ff2e63';
      endStats.innerHTML = `Điểm: <b>${stats.score ?? 0}</b><br>Đợt sóng: <b>${(stats.waveIndex ?? 0) + 1}</b><br>Kỷ lục chuỗi: <b>${stats.bestChain ?? 0}</b>`;
      restartReadyTime = Date.now() + 500;
      btnRestart.textContent = 'CHỜ (0.5s)...';
      btnRestart.disabled = true;
      setTimeout(() => {
        btnRestart.textContent = 'CHƠI LẠI';
        btnRestart.disabled = false;
      }, 500);
      endModal.style.display = 'flex';
    }
  };
}
