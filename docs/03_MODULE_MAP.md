# 03_MODULE_MAP — ACYCLIC DAG & EXPORT CONTRACTS (24 FILES)

## Tầng 0: Cấu hình & Dữ liệu (0 phụ thuộc)
- `index.html` (~45 LOC): Viewport `viewport-fit=cover`, canvas `touch-action: none`, nạp `./src/main.js`.
- `src/config/constants.js` (~75 LOC): `export const CFG, B_STATE, TEAM, P_STATE, RELEASE_MODE, E_TYPE, EV_TYPE`.
- `src/config/waves.json.js` (~95 LOC): `export const WAVES = [ { id, duration, spawns, isBoss } ]`.
- `src/config/cards.json.js` (~140 LOC): `export const CARDS = [ { id, group, rarity, name, desc, applyKey, value } ]` (18 thẻ).

## Tầng 1: Tiện ích Thuần & Bộ đệm Dữ liệu
- `src/core/rng.js` (~35 LOC): `export function createRng(seed) -> { next(), range(a,b), int(a,b) }`.
- `src/core/math.js` (~80 LOC): `export function clamp(v,a,b)`, `lerp(a,b,t)`, `sweptCircleTOI(x0,y0,x1,y1,rb,ex0,ey0,ex1,ey1,re)`.
- `src/core/pools.js` (~150 LOC): `export function createPools() -> { bullets, enemies, particles, pickups, events, spawnBullet, killBullet, spawnEnemy, killEnemy, spawnParticle, killParticle, spawnPickup, killPickup, pushEvent, clearEvents, reset }`.
- `src/core/spatialHash.js` (~95 LOC): `export function createSpatialHash(cellSize) -> { clear(), insert(id,x,y,r), query(x,y,r,cb) }`.

## Tầng 2: Luật Chơi & Vật lý Headless (Chỉ đọc Tầng 0–1)
- `src/core/vortexPhysics.js` (~135 LOC): `export function stepVortex(state, pools, input, dt)`.
- `src/core/collisionCCD.js` (~125 LOC): `export function stepCollisions(state, pools, hash, dt)`.
- `src/core/enemyAI.js` (~145 LOC): `export function stepEnemies(state, pools, rng, dt)`.
- `src/core/bossPatterns.js` (~125 LOC): `export function spawnBoss(state, pools)`, `export function stepBoss(state, pools, rng, dt)`.
- `src/core/roguelite.js` (~120 LOC): `export function rollCards(state, rng, outIds)`, `export function applyCard(state, cardId)`, `export function updateMassTier(state, pools)`.

## Tầng 3: Điều phối Lõi & Kiểm thử
- `src/core/simulation.js` (~130 LOC): `export function createSim(seed) -> { state, pools, reset(seed), step(dt, input), pickCard(idx), consumeEvents(cb) }`.
- `tests/core.test.js`: Bộ test đơn vị `node --test` + export `runCoreTests(test, assert)`.
- `tests/runner.html`: Trình chạy kiểm thử lõi trực quan trên Chrome Android qua GitHub Pages.

## Tầng 4: Giao tiếp Android/Web (I/O), SDK & CI
- `src/input/touchController.js` (~115 LOC): `export function createTouchController(canvas, getOffset) -> { poll(outInput), destroy() }`.
- `src/render/spriteCache.js` (~110 LOC): `export function createSpriteCache() -> { getBullet(team,type), getEnemy(type), getVortexGlow() }`.
- `src/render/renderer2D.js` (~165 LOC): `export function createRenderer2D(canvas, sprites) -> { resize(), render(sim, alpha, settings) }`.
- `src/render/hudOverlay.js` (~135 LOC): `export function createHudOverlay(root, callbacks) -> { sync(sim, settings), showCards(ids), showEnd(stats) }`.
- `src/audio/synthAudio.js` (~145 LOC): `export function createAudioEngine() -> { unlock(), loadBank(manifest), onEvent(ev), setMuted(flag), triggerHaptic(level) }`.
- `src/platform/sdkBridge.js` (~95 LOC): `export function createSdkBridge() -> { loadSave(), writeSave(data), gameplayStart(), gameplayStop(), requestRevive(), requestReroll() }`.
- `src/main.js` (~105 LOC): Vòng lặp Fixed Timestep + nội suy 120 Hz + `visibilitychange` + Eruda/PerfHUD khi `?debug=true`.
- `.github/workflows/ci-pages.yml` & `.github/workflows/gemini-factory.yml`: CI/CD + Nhà máy Gemini Tự hành.
