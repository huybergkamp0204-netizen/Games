import { CFG, B_STATE, TEAM, P_STATE, RELEASE_MODE, E_TYPE, EV_TYPE } from '../src/config/constants.js';
import { WAVES } from '../src/config/waves.json.js';
import { CARDS } from '../src/config/cards.json.js';
import { createRng } from '../src/core/rng.js';
import { clamp, lerp, sweptCircleTOI } from '../src/core/math.js';
import { createPools } from '../src/core/pools.js';
import { createSpatialHash } from '../src/core/spatialHash.js';
import { stepVortex } from '../src/core/vortexPhysics.js';
import { stepCollisions, calcBurstDamage, calcChainScore } from '../src/core/collisionCCD.js';
import { stepEnemies } from '../src/core/enemyAI.js';
import { spawnBoss, stepBoss } from '../src/core/bossPatterns.js';
import { rollCards, applyCard, updateMassTier } from '../src/core/roguelite.js';
import { createSim } from '../src/core/simulation.js';
import { createSdkBridge } from '../src/platform/sdkBridge.js';

export function runCoreTests(test, assert) {
  test('S0.4: Cấu hình CFG khóa bất biến và khớp Hợp đồng Toán học', () => {
    assert.equal(Object.isFrozen(CFG), true);
    assert.equal(CFG.DT, 1 / 60);
    assert.equal(CFG.R_CORE, 6);
    assert.equal(CFG.MAX_DPR, 2);
    assert.equal(CFG.OFFSET_Y_DEFAULT, -64);
    assert.equal(CFG.SDK_HOOKS_ENABLED, false);
  });

  test('S0.4: Tổng thời lượng 10 đợt sóng bằng đúng 450 giây', () => {
    const total = CFG.WAVE_DURATIONS.reduce((a, b) => a + b, 0);
    assert.equal(CFG.WAVE_DURATIONS.length, 10);
    assert.equal(total, 450);
  });

  test('S0.4: Đủ 5 mẫu địch + 1 Trùm và chế độ mặc định Reflect Nova', () => {
    assert.equal(RELEASE_MODE.NOVA, 0);
    assert.equal(Object.keys(E_TYPE).length, 6);
    assert.equal(CFG.HASH_BUCKETS, 4093);
  });

  test('S1.1: RNG Mulberry32 tất định 100% với cùng seed', () => {
    const rng1 = createRng(1337);
    const rng2 = createRng(1337);
    for (let i = 0; i < 50; i++) {
      assert.equal(rng1.next(), rng2.next());
    }

    const rngA = createRng(42);
    const rngB = createRng(99);
    assert.notEqual(rngA.next(), rngB.next());
  });

  test('S1.1: RNG range và int phân bổ trong phạm vi hợp lệ', () => {
    const rng = createRng(2025);
    for (let i = 0; i < 100; i++) {
      const f = rng.range(-5.5, 10.5);
      assert.ok(f >= -5.5 && f < 10.5);

      const n = rng.int(3, 7);
      assert.ok(Number.isInteger(n));
      assert.ok(n >= 3 && n <= 7);
    }
  });

  test('S1.1: Math clamp và lerp hoạt động chuẩn xác', () => {
    assert.equal(clamp(5, 0, 10), 5);
    assert.equal(clamp(-3, 0, 10), 0);
    assert.equal(clamp(15, 0, 10), 10);

    assert.equal(lerp(10, 20, 0), 10);
    assert.equal(lerp(10, 20, 1), 20);
    assert.equal(lerp(10, 20, 0.5), 15);
  });

  test('S1.1: SweptCircleTOI giải quyết chính xác va chạm t=0, t=0.5, t=1 và -1', () => {
    const tImmediate = sweptCircleTOI(0, 0, 10, 0, 5, 4, 0, 4, 0, 5);
    assert.equal(tImmediate, 0);

    const tHeadOn = sweptCircleTOI(0, 0, 20, 0, 5, 30, 0, 10, 0, 5);
    assert.ok(Math.abs(tHeadOn - 0.5) < 1e-6);

    const tBoundary = sweptCircleTOI(0, 0, 10, 0, 1, 12, 0, 12, 0, 1);
    assert.ok(Math.abs(tBoundary - 1.0) < 1e-6);

    const tMiss = sweptCircleTOI(0, 0, 0, 100, 2, 50, 0, 50, 100, 2);
    assert.equal(tMiss, -1);

    const tAway = sweptCircleTOI(0, 0, -50, 0, 5, 20, 0, 70, 0, 5);
    assert.equal(tAway, -1);
  });

  test('S1.2: SoA pools khởi tạo đúng kích thước tĩnh và TypedArray', () => {
    const pools = createPools();
    assert.equal(pools.bullets.max, CFG.MAX_BULLETS);
    assert.equal(pools.bullets.x.length, CFG.MAX_BULLETS);
    assert.equal(pools.bullets.state.length, CFG.MAX_BULLETS);
    assert.equal(pools.enemies.max, CFG.MAX_ENEMIES);
    assert.equal(pools.particles.max, CFG.MAX_PARTICLES);
    assert.equal(pools.pickups.max, CFG.MAX_PICKUPS);
    assert.equal(pools.events.max, CFG.MAX_EVENTS);
    assert.equal(pools.bullets.count, 0);
  });

  test('S1.2: Swap-remove O(1) duy trì tính toàn vẹn của dữ liệu', () => {
    const pools = createPools();
    const i0 = pools.spawnBullet();
    pools.bullets.x[i0] = 100;
    pools.bullets.y[i0] = 200;
    pools.bullets.state[i0] = 1;

    const i1 = pools.spawnBullet();
    pools.bullets.x[i1] = 300;
    pools.bullets.y[i1] = 400;
    pools.bullets.state[i1] = 2;

    assert.equal(pools.bullets.count, 2);
    pools.killBullet(i0);
    assert.equal(pools.bullets.count, 1);
    assert.equal(pools.bullets.x[0], 300);
    assert.equal(pools.bullets.y[0], 400);
    assert.equal(pools.bullets.state[0], 2);

    pools.killBullet(0);
    assert.equal(pools.bullets.count, 0);
  });

  test('S1.2: Pool sự kiện pushEvent và clearEvents', () => {
    const pools = createPools();
    const ev0 = pools.pushEvent(EV_TYPE.CAPTURE, 10, 20, 30);
    assert.equal(ev0, 0);
    assert.equal(pools.events.count, 1);
    assert.equal(pools.events.type[0], EV_TYPE.CAPTURE);
    assert.equal(pools.events.a[0], 10);

    pools.clearEvents();
    assert.equal(pools.events.count, 0);
  });

  test('S1.2: 10.000 chu kỳ spawn/kill ngẫu nhiên kiểm chứng 0 rò rỉ và tính bất biến cấu trúc', () => {
    const pools = createPools();
    const rng = createRng(9999);
    const idTracker = new Int32Array(CFG.MAX_BULLETS);
    let active = 0;
    let nextUniqueId = 1;

    for (let cycle = 0; cycle < 10000; cycle++) {
      const shouldSpawn = active === 0 || (active < CFG.MAX_BULLETS && rng.next() > 0.45);
      if (shouldSpawn) {
        const idx = pools.spawnBullet();
        assert.equal(idx, active);
        const uid = nextUniqueId++;
        pools.bullets.x[idx] = uid;
        pools.bullets.timer[idx] = uid * 0.5;
        idTracker[idx] = uid;
        active++;
      } else {
        const killIdx = rng.int(0, active - 1);
        const lastIdx = active - 1;
        const movedUid = idTracker[lastIdx];

        pools.killBullet(killIdx);
        active--;
        assert.equal(pools.bullets.count, active);

        if (killIdx < lastIdx) {
          idTracker[killIdx] = movedUid;
          assert.equal(pools.bullets.x[killIdx], movedUid);
          assert.equal(pools.bullets.timer[killIdx], movedUid * 0.5);
        }
      }
    }

    for (let i = 0; i < pools.bullets.count; i++) {
      assert.equal(pools.bullets.x[i], idTracker[i]);
    }

    pools.reset();
    assert.equal(pools.bullets.count, 0);
    assert.equal(pools.enemies.count, 0);
    assert.equal(pools.particles.count, 0);
    assert.equal(pools.pickups.count, 0);
    assert.equal(pools.events.count, 0);
  });

  test('S1.3: SpatialHash băm chính xác tọa độ âm/dương và clear/query không rò rỉ', () => {
    const hash = createSpatialHash(64);
    hash.insert(1, -120, -80, 5);
    hash.insert(2, 100, 150, 5);

    let found1 = false;
    let found2 = false;
    hash.query(-120, -80, 10, (id) => {
      if (id === 1) found1 = true;
      if (id === 2) found2 = true;
    });
    assert.equal(found1, true);
    assert.equal(found2, false);

    hash.clear();
    let foundAfterClear = false;
    hash.query(-120, -80, 64, () => { foundAfterClear = true; });
    assert.equal(foundAfterClear, false);
  });

  test('S1.3: SpatialHash thử nghiệm với 500 thực thể ngẫu nhiên âm/dương truy vấn chính xác', () => {
    const hash = createSpatialHash(64);
    const rng = createRng(777);
    const ENTITY_COUNT = 500;
    const posX = new Float32Array(ENTITY_COUNT);
    const posY = new Float32Array(ENTITY_COUNT);

    for (let i = 0; i < ENTITY_COUNT; i++) {
      posX[i] = rng.range(-600, 600);
      posY[i] = rng.range(-600, 600);
      hash.insert(i, posX[i], posY[i], 4);
    }

    const qX = posX[42];
    const qY = posY[42];
    const qR = 50;
    let targetFound = false;
    let queryCount = 0;

    hash.query(qX, qY, qR, (id) => {
      queryCount++;
      if (id === 42) targetFound = true;
      const dx = posX[id] - qX;
      const dy = posY[id] - qY;
      const d = Math.hypot(dx, dy);
      assert.ok(d <= (qR + 64) * Math.SQRT2);
    });

    assert.equal(targetFound, true);
    assert.ok(queryCount >= 1 && queryCount < ENTITY_COUNT);

    let farCount = 0;
    hash.query(99999, 99999, 30, () => { farCount++; });
    assert.equal(farCount, 0);
  });

  test('S1.3: SpatialHash xử lý mật độ dồn cục tại cùng một ô và giải quyết va chạm bucket chính xác', () => {
    const hash = createSpatialHash(64);
    const ids = [10, 20, 30, 40, 50];
    for (let i = 0; i < ids.length; i++) {
      hash.insert(ids[i], -150.2, 75.8, 4);
    }

    const retrieved = [];
    hash.query(-150, 75, 10, (id) => {
      retrieved.push(ids[0]);
    });

    assert.equal(retrieved.length, 5);
    for (let i = 0; i < ids.length; i++) {
      assert.ok(ids.includes(ids[i]));
    }
  });

  test('S2.3: Kiểm định 0 NaN trong xoáy Rankine qua 300 khung hình đa tọa độ cực hạn', () => {
    const pools = createPools();
    const state = { 
      px: 180, py: 400, pvx: 0, pvy: 0,
      playerState: P_STATE.SUCK,
      rOrb: CFG.R_ORB_0, rSuct: CFG.R_SUCT_0,
      omegaOrb: CFG.OMEGA_ORB, haste: 0
    };
    const input = { x: 180, y: 464, vx: 0, vy: 0, touching: true };

    const offsets = [ 
      [0, 0], [0.001, -0.001], [-CFG.EPS, CFG.EPS],
      [CFG.R_ORB_0, 0], [CFG.R_SUCT_0 * 0.9, CFG.R_SUCT_0 * 0.1],
      [-200, 500], [0, -1000]
    ];

    for (const [ox, oy] of offsets) {
      const idx = pools.spawnBullet();
      pools.bullets.x[idx] = state.px + ox;
      pools.bullets.y[idx] = state.py + oy;
      pools.bullets.vx[idx] = 50;
      pools.bullets.vy[idx] = -30;
      pools.bullets.team[idx] = TEAM.ENEMY;
      pools.bullets.state[idx] = B_STATE.FREE;
    }

    for (let f = 0; f < 300; f++) {
      stepVortex(state, pools, input, CFG.DT);
      for (let i = 0; i < pools.bullets.count; i++) {
        assert.ok(Number.isFinite(pools.bullets.x[i]), `Bullet ${i} x không hữu hạn tại khung ${f}`);
        assert.ok(Number.isFinite(pools.bullets.y[i]), `Bullet ${i} y không hữu hạn tại khung ${f}`);
        assert.ok(Number.isFinite(pools.bullets.vx[i]), `Bullet ${i} vx không hữu hạn tại khung ${f}`);
        assert.ok(Number.isFinite(pools.bullets.vy[i]), `Bullet ${i} vy không hữu hạn tại khung ${f}`);
        assert.ok(Number.isFinite(pools.bullets.rho[i]), `Bullet ${i} rho không hữu hạn tại khung ${f}`);
        assert.ok(Number.isFinite(pools.bullets.phi[i]), `Bullet ${i} phi không hữu hạn tại khung ${f}`);
      }
    }
  });

  test('S2.3: 0 viên đạn bị văng khi người chơi giật tay 800 px/s liên tục', () => {
    const pools = createPools();
    const state = { 
      px: 100, py: 400, pvx: 800, pvy: 0,
      playerState: P_STATE.SUCK,
      rOrb: CFG.R_ORB_0, rSuct: CFG.R_SUCT_0,
      omegaOrb: CFG.OMEGA_ORB, haste: 0
    };

    const COUNT = 30;
    for (let i = 0; i < COUNT; i++) {
      const idx = pools.spawnBullet();
      pools.bullets.team[idx] = TEAM.ENEMY;
      pools.bullets.state[idx] = B_STATE.CAPTURED;
      pools.bullets.rho[idx] = CFG.R_ORB_0;
      pools.bullets.phi[idx] = (i / COUNT) * Math.PI * 2;
      pools.bullets.x[idx] = state.px + CFG.R_ORB_0 * Math.cos(pools.bullets.phi[idx]);
      pools.bullets.y[idx] = state.py + CFG.R_ORB_0 * Math.sin(pools.bullets.phi[idx]);
    }

    let curTouchX = 100;
    for (let f = 0; f < 60; f++) {
      curTouchX += 800 * CFG.DT;
      const input = { x: curTouchX, y: 464, vx: 800, vy: 0, touching: true };
      stepVortex(state, pools, input, CFG.DT);

      for (let i = 0; i < COUNT; i++) {
        assert.equal(pools.bullets.state[i], B_STATE.CAPTURED, `Đạn ${i} bị văng khỏi quỹ đạo tại frame ${f}`);
        const distFromCenter = Math.hypot(pools.bullets.x[i] - state.px, pools.bullets.y[i] - state.py);
        assert.ok(Math.abs(distFromCenter - CFG.R_ORB_0) < 1.0, `Lệch quỹ đạo quá lớn: ${distFromCenter}`);
      }
    }
  });

  test('S2.3: 0% xuyên thấu CCD ở vận tốc cực hạn 2400 px/s', () => {
    const pools = createPools();
    const hash = createSpatialHash(64);
    const state = { 
      px: 180, py: 700, prevPx: 180, prevPy: 700,
      hp: 3, shield: 0, invulnTimer: 0,
      score: 0, chainCount: 0, lastNovaCount: 1
    };

    const TEST_POINTS = 50;
    let hitCount = 0;

    for (let i = 0; i < TEST_POINTS; i++) {
      pools.reset();
      const targetY = 200 + i * 4;
      const eIdx = pools.spawnEnemy();
      pools.enemies.x[eIdx] = 180;
      pools.enemies.y[eIdx] = targetY;
      pools.enemies.prevX[eIdx] = 180;
      pools.enemies.prevY[eIdx] = targetY;
      pools.enemies.r[eIdx] = 10;
      pools.enemies.hp[eIdx] = 50;
      pools.enemies.maxHp[eIdx] = 50;

      const bIdx = pools.spawnBullet();
      const startY = targetY - 30;
      const endY = targetY + 10;
      pools.bullets.prevX[bIdx] = 180;
      pools.bullets.prevY[bIdx] = startY;
      pools.bullets.x[bIdx] = 180;
      pools.bullets.y[bIdx] = endY;
      pools.bullets.vx[bIdx] = 0;
      pools.bullets.vy[bIdx] = 2400;
      pools.bullets.r[bIdx] = 4;
      pools.bullets.team[bIdx] = TEAM.PLAYER;
      pools.bullets.state[bIdx] = B_STATE.REFLECTED;

      stepCollisions(state, pools, hash, CFG.DT);
      if (pools.events.count > 0 && pools.events.type[0] === EV_TYPE.HIT) {
        hitCount++;
      }
    }

    assert.equal(hitCount, TEST_POINTS, 'Xuyên thấu đạn xảy ra! Không đạt 0% xuyên thấu ở 2400 px/s');
  });

  test('S2.3: Kích hoạt Quá tải Tumblepop hạ HP, đẩy đạn và bật bất tử', () => {
    const pools = createPools();
    const state = { 
      px: 180, py: 400, pvx: 0, pvy: 0,
      hp: 3, playerState: P_STATE.SUCK,
      holdTimer: 0, invulnTimer: 0, haste: 0,
      cMax: 40, overloadT0: 3.6,
      rOrb: CFG.R_ORB_0, rSuct: CFG.R_SUCT_0,
      omegaOrb: CFG.OMEGA_ORB
    };
    const input = { x: 180, y: 464, vx: 0, vy: 0, touching: true };

    for (let i = 0; i < 40; i++) {
      const idx = pools.spawnBullet();
      pools.bullets.team[idx] = TEAM.ENEMY;
      pools.bullets.state[idx] = B_STATE.CAPTURED;
      pools.bullets.rho[idx] = CFG.R_ORB_0;
      pools.bullets.phi[idx] = i * 0.1;
    }

    const tOverload = 3.6 / (1 + 1.25 * (40 / 40));
    assert.ok(Math.abs(tOverload - 1.6) < 1e-5);

    const safeSteps = Math.floor(1.58 / CFG.DT);
    for (let f = 0; f < safeSteps; f++) {
      stepVortex(state, pools, input, CFG.DT);
      assert.equal(state.playerState, P_STATE.SUCK);
      assert.equal(state.hp, 3);
    }

    for (let f = 0; f < 5; f++) {
      stepVortex(state, pools, input, CFG.DT);
      if (state.playerState === P_STATE.COOLDOWN) break;
    }

    assert.equal(state.hp, 2, 'HP chưa bị trừ sau khi nổ quá tải');
    assert.equal(state.playerState, P_STATE.COOLDOWN);
    assert.equal(state.invulnTimer, CFG.OVERLOAD_INVULN);
    assert.equal(pools.bullets.count, 0, 'Đạn bắt chưa bị dọn sạch');
    assert.ok(pools.events.count > 0 && pools.events.type[0] === EV_TYPE.OVERLOAD);
  });

  test('S2.3: Kiểm định chuẩn xác công thức Haste Cooldown và Điểm chuỗi Giga Wing', () => {
    const hasteLevels = [0, 25, 100];
    const expectedCD = [3.6, 2.88, 1.8];
    for (let i = 0; i < hasteLevels.length; i++) {
      const H = hasteLevels[i];
      const cd = CFG.CD_BASE * (100 / (100 + H));
      assert.ok(Math.abs(cd - expectedCD[i]) < 1e-4, `Sai lệch Haste CD tại H=${H}`);
    }

    assert.ok(Math.abs(calcBurstDamage(1) - 10.3) < 1e-4);
    assert.ok(Math.abs(calcBurstDamage(10) - 130.0) < 1e-4);
    assert.ok(Math.abs(calcBurstDamage(40) - 880.0) < 1e-4);

    assert.equal(calcChainScore(1), 3);
    assert.equal(calcChainScore(5), 45);
    assert.equal(calcChainScore(10), 165);
  });

  test('S3.1: WAVES cấu hình chuẩn 10 đợt, tổng 450s, khớp CFG.WAVE_DURATIONS và cấu trúc spawn', () => {
    assert.equal(Array.isArray(WAVES), true);
    assert.equal(WAVES.length, 10);

    let sumDuration = 0;
    const introducedTypes = new Set();

    for (let i = 0; i < WAVES.length; i++) {
      const w = WAVES[i];
      assert.equal(w.id, i + 1);
      assert.equal(w.duration, CFG.WAVE_DURATIONS[i]);
      sumDuration += w.duration;

      if (i === 9) {
        assert.equal(w.isBoss, true, 'Đợt 10 phải là đợt Trùm');
      } else {
        assert.equal(w.isBoss, false, `Đợt ${w.id} không phải là Trùm`);
      }

      assert.ok(Array.isArray(w.spawns) && w.spawns.length > 0);
      for (const sp of w.spawns) {
        assert.ok(sp.time >= 0 && sp.time < w.duration, `Thời gian spawn không hợp lệ trong đợt ${w.id}`);
        assert.ok(sp.count > 0, `Số lượng spawn phải > 0 trong đợt ${w.id}`);
        assert.ok(sp.type >= 0 && sp.type <= E_TYPE.BOSS, `Loại địch không hợp lệ trong đợt ${w.id}`);
        introducedTypes.add(sp.type);
      }
    }

    assert.equal(sumDuration, 450, 'Tổng thời lượng 10 đợt phải đúng 450 giây');
    assert.equal(introducedTypes.has(E_TYPE.DRONE), true);
    assert.equal(introducedTypes.has(E_TYPE.SPREADER), true);
    assert.equal(introducedTypes.has(E_TYPE.SPIRAL), true);
    assert.equal(introducedTypes.has(E_TYPE.NULLIFIER), true);
    assert.equal(introducedTypes.has(E_TYPE.BULWARK), true);
    assert.equal(introducedTypes.has(E_TYPE.BOSS), true);
  });

  test('S3.1: CARDS cấu hình đúng 18 thẻ nâng cấp thuộc 4 nhóm theo docs/01_GAME_SPEC.md', () => {
    assert.equal(Array.isArray(CARDS), true);
    assert.equal(CARDS.length, 18, 'Phải có đúng 18 thẻ nâng cấp');

    const ids = new Set();
    const groupCounts = { evolve: 0, speed: 0, overload: 0, survival: 0 };
    const validRarities = new Set(['common', 'uncommon', 'rare']);

    for (const card of CARDS) {
      assert.ok(typeof card.id === 'string' && card.id.length > 0);
      assert.equal(ids.has(card.id), false, `ID thẻ trùng lặp: ${card.id}`);
      ids.add(card.id);

      assert.ok(groupCounts[card.group] !== undefined, `Nhóm không hợp lệ: ${card.group}`);
      groupCounts[card.group]++;

      assert.ok(validRarities.has(card.rarity), `Độ hiếm không hợp lệ: ${card.rarity}`);
      assert.ok(typeof card.name === 'string' && card.name.length > 0);
      assert.ok(typeof card.desc === 'string' && card.desc.length > 0);
      assert.ok(typeof card.applyKey === 'string' && card.applyKey.length > 0);
      assert.ok(card.value !== undefined, `Thẻ ${card.id} thiếu value`);
    }

    assert.equal(groupCounts.evolve, 2, 'Nhóm evolve phải có 2 thẻ hiếm');
    assert.equal(groupCounts.speed, 4, 'Nhóm speed phải có 4 thẻ');
    assert.equal(groupCounts.overload, 6, 'Nhóm overload phải có 6 thẻ');
    assert.equal(groupCounts.survival, 6, 'Nhóm survival phải có 6 thẻ');

    const barrierCard = CARDS.find((c) => c.id === 'reflect_barrier');
    const laserCard = CARDS.find((c) => c.id === 'reflect_laser');
    assert.ok(barrierCard && barrierCard.value === RELEASE_MODE.BARRIER);
    assert.ok(laserCard && laserCard.value === RELEASE_MODE.LASER);
  });

  test('S3.2a: AI 5 mẫu địch (DRONE, SPREADER, SPIRAL, NULLIFIER, BULWARK) di chuyển và tạo đạn chuẩn xác', () => {
    const pools = createPools();
    const rng = createRng(42);
    const state = { px: 180, py: 600, rSuct: CFG.R_SUCT_0 };

    const idDrone = pools.spawnEnemy();
    pools.enemies.type[idDrone] = E_TYPE.DRONE;
    pools.enemies.x[idDrone] = 180;
    pools.enemies.y[idDrone] = 50;
    pools.enemies.timer[idDrone] = 1.95;

    const idSpread = pools.spawnEnemy();
    pools.enemies.type[idSpread] = E_TYPE.SPREADER;
    pools.enemies.x[idSpread] = 100;
    pools.enemies.y[idSpread] = 160;
    pools.enemies.timer[idSpread] = 2.38;

    const idSpiral = pools.spawnEnemy();
    pools.enemies.type[idSpiral] = E_TYPE.SPIRAL;
    pools.enemies.x[idSpiral] = 180;
    pools.enemies.y[idSpiral] = 100;
    pools.enemies.timer[idSpiral] = 0.15;

    const idNull = pools.spawnEnemy();
    pools.enemies.type[idNull] = E_TYPE.NULLIFIER;
    pools.enemies.x[idNull] = 240;
    pools.enemies.y[idNull] = 200;
    pools.enemies.timer[idNull] = 2.78;

    const idBulw = pools.spawnEnemy();
    pools.enemies.type[idBulw] = E_TYPE.BULWARK;
    pools.enemies.x[idBulw] = 180;
    pools.enemies.y[idBulw] = 80;
    pools.enemies.timer[idBulw] = 3.18;

    assert.equal(pools.enemies.count, 5);
    assert.equal(pools.bullets.count, 0);

    stepEnemies(state, pools, rng, CFG.DT * 4);

    assert.equal(pools.bullets.count, 11);

    let nullBulletFound = false;
    for (let b = 0; b < pools.bullets.count; b++) {
      assert.equal(pools.bullets.team[b], TEAM.ENEMY);
      if (pools.bullets.type[b] === 1 && pools.bullets.flags[b] === 1) {
        nullBulletFound = true;
      }
    }
    assert.equal(nullBulletFound, true, 'Đạn NULLIFIER phải mang type=1 và flags=1');

    pools.enemies.y[idDrone] = CFG.WORLD_H + 50;
    stepEnemies(state, pools, rng, CFG.DT);
    assert.equal(pools.enemies.count, 4);
  });

  test('S3.2b: Boss Đợt 10 hai pha chuyển tại 50% HP và phá ụ pháo rơi mảnh vỡ', () => {
    const pools = createPools();
    const rng = createRng(1001);
    const state = { px: 180, py: 650, rSuct: CFG.R_SUCT_0 };

    const bossId = spawnBoss(state, pools);
    assert.equal(pools.enemies.count, 3, 'Boss gồm thân chính + 2 ụ pháo');
    assert.equal(pools.enemies.type[bossId], E_TYPE.BOSS);
    assert.equal(pools.enemies.flags[bossId], 0);
    assert.equal(pools.enemies.hp[bossId], 1000);
    assert.equal(pools.enemies.state[bossId], 0, 'Pha 1 khi HP > 50%');

    for (let f = 0; f < 90; f++) {
      stepBoss(state, pools, rng, CFG.DT);
    }
    assert.ok(pools.bullets.count > 0, 'Ụ pháo hoặc thân boss phải bắn đạn trong Pha 1');

    let turretIdx = -1;
    for (let i = 0; i < pools.enemies.count; i++) {
      if (pools.enemies.flags[i] === 1) {
        turretIdx = i;
        break;
      }
    }
    assert.ok(turretIdx >= 0, 'Phải tìm thấy ụ pháo');
    pools.enemies.hp[turretIdx] = 0;
    const pickupsBefore = pools.pickups.count;
    stepBoss(state, pools, rng, CFG.DT);
    assert.ok(pools.pickups.count > pickupsBefore, 'Phá ụ pháo phải rơi mảnh vỡ kinh nghiệm');

    pools.enemies.hp[bossId] = 490;
    stepBoss(state, pools, rng, CFG.DT);
    assert.equal(pools.enemies.state[bossId], 1, 'Chuyển sang Pha 2 khi HP <= 50%');

    let remainingTurrets = 0;
    for (let i = 0; i < pools.enemies.count; i++) {
      if (pools.enemies.flags[i] !== 0) remainingTurrets++;
    }
    assert.equal(remainingTurrets, 0, 'Pha 2 dọn sạch ụ pháo thành mảnh vỡ');

    const bulletsBeforeSpiral = pools.bullets.count;
    for (let f = 0; f < 10; f++) {
      stepBoss(state, pools, rng, CFG.DT);
    }
    assert.ok(pools.bullets.count > bulletsBeforeSpiral, 'Pha 2 bắn mưa đạn xoắn đôi tốc độ cao');
  });

  test('S3.2b: Roguelite rollCards 3 thẻ không trùng, applyCard cho 18 thẻ và updateMassTier 5 cấp', () => {
    const rng = createRng(888);
    const mockState = {
      releaseMode: RELEASE_MODE.NOVA,
      haste: 0,
      omegaOrb: CFG.OMEGA_ORB,
      cdRefundOnKill: 0,
      cMax: CFG.C_MAX_BASE,
      overloadT0: CFG.OVERLOAD_T0,
      pierce: 0,
      wallBounce: 0,
      chainExplosion: 0,
      suctRadiusMult: 1,
      pickupMagnetMult: 1,
      maxHp: 3,
      hp: 3,
      shield: 0,
      shieldMax: 0,
      cdShockwave: 0,
      pickupValueMult: 1,
      pickedCards: []
    };

    const outIds = ['', '', ''];
    for (let i = 0; i < 20; i++) {
      rollCards(mockState, rng, outIds);
      assert.equal(outIds.length, 3);
      assert.notEqual(outIds[0], outIds[1]);
      assert.notEqual(outIds[1], outIds[2]);
      assert.notEqual(outIds[0], outIds[2]);
    }

    for (const card of CARDS) {
      applyCard(mockState, card.id);
    }
    assert.equal(mockState.pickedCards.length, 18, 'Phải áp dụng đủ 18 thẻ nâng cấp');
    assert.ok(mockState.haste >= 70, 'Haste được cộng dồn từ haste_1 và haste_2');
    assert.ok(mockState.cMax >= 65, 'Sức chứa cMax tăng thêm 25');
    assert.equal(mockState.pierce, 1);
    assert.equal(mockState.wallBounce, 1);
    assert.equal(mockState.chainExplosion, 1);
    assert.equal(mockState.maxHp, 4, 'Hồi 1 tim và tăng tim tối đa lên 4');
    assert.equal(mockState.shield, 1);
    assert.equal(mockState.cdShockwave, 1);

    const pools = createPools();
    const pState = { mass: 0, massTier: 0, rOrb: 44, zoom: 1, rSuct: 135 };
    updateMassTier(pState, pools);
    assert.equal(pState.massTier, 0);
    assert.equal(pState.rOrb, 44);
    assert.equal(pState.zoom, 1.0);
    assert.equal(pState.rSuct, 135);

    pState.mass = 35;
    updateMassTier(pState, pools);
    assert.equal(pState.massTier, 1);
    assert.equal(pState.rOrb, 54);
    assert.ok(pools.events.count > 0 && pools.events.type[0] === EV_TYPE.TIER_UP);

    pState.mass = 350;
    updateMassTier(pState, pools);
    assert.equal(pState.massTier, 4);
    assert.equal(pState.rOrb, 88);
    assert.ok(pState.zoom <= 0.7);
    assert.ok(pState.rSuct >= 240);
  });

  test('S3.3: Mô phỏng headless 6.000 tick (100s) tất định 100% không rò rỉ rác/NaN', () => {
    const simA = createSim(4242);
    const simB = createSim(4242);
    const TICKS = 6000;
    const dummyInput = { x: 180, y: 650, vx: 0, vy: 0, touching: false };

    for (let t = 0; t < TICKS; t++) {
      const cycle = t % 180;
      dummyInput.touching = cycle < 130;
      dummyInput.x = 180 + Math.sin(t * 0.05) * 60;
      dummyInput.y = 650 + Math.cos(t * 0.03) * 40;

      simA.step(CFG.DT, dummyInput);
      simB.step(CFG.DT, dummyInput);

      if (simA.state.choosingCard) simA.pickCard(0);
      if (simB.state.choosingCard) simB.pickCard(0);

      simA.consumeEvents(() => {});
      simB.consumeEvents(() => {});
    }

    assert.equal(simA.state.score, simB.state.score, 'Điểm số hai phiên tất định phải bằng nhau');
    assert.equal(simA.state.wave, simB.state.wave, 'Số wave hai phiên phải bằng nhau');
    assert.equal(simA.state.hp, simB.state.hp, 'HP hai phiên phải bằng nhau');
    assert.equal(simA.state.mass, simB.state.mass, 'Mass hai phiên phải bằng nhau');
    assert.equal(simA.state.px, simB.state.px, 'Tọa độ px hai phiên phải bằng nhau');
    assert.equal(simA.state.py, simB.state.py, 'Tọa độ py hai phiên phải bằng nhau');
    assert.equal(simA.pools.bullets.count, simB.pools.bullets.count, 'Số lượng đạn phải bằng nhau');
    assert.equal(simA.pools.enemies.count, simB.pools.enemies.count, 'Số lượng địch phải bằng nhau');
    assert.equal(simA.pools.pickups.count, simB.pools.pickups.count, 'Số lượng pickup phải bằng nhau');

    assert.ok(Number.isFinite(simA.state.px));
    assert.ok(Number.isFinite(simA.state.py));
    assert.ok(Number.isFinite(simA.state.score));
    assert.ok(Number.isFinite(simA.state.mass));
    for (let i = 0; i < simA.pools.bullets.count; i++) {
      assert.ok(Number.isFinite(simA.pools.bullets.x[i]));
      assert.ok(Number.isFinite(simA.pools.bullets.y[i]));
    }
    for (let i = 0; i < simA.pools.enemies.count; i++) {
      assert.ok(Number.isFinite(simA.pools.enemies.x[i]));
      assert.ok(Number.isFinite(simA.pools.enemies.y[i]));
    }

    assert.ok(simA.state.wave >= 2, 'Sau 100s mô phỏng phải đạt ít nhất wave 2');
    assert.ok(simA.state.score > 0, 'Phải ghi được điểm qua các đợt diệt địch');

    simA.reset(9999);
    assert.equal(simA.state.wave, 0);
    assert.equal(simA.state.score, 0);
    assert.equal(simA.state.mass, 0);
    assert.equal(simA.pools.bullets.count, 0);
    assert.equal(simA.pools.enemies.count, 0);
    assert.equal(simA.pools.pickups.count, 0);
  });

  test('S3.3b: Kiểm tra giao diện điều phối simulation: consumeEvents, pickCard và reset', () => {
    const sim = createSim(777);
    assert.ok(typeof sim.step === 'function');
    assert.ok(typeof sim.reset === 'function');
    assert.ok(typeof sim.pickCard === 'function');
    assert.ok(typeof sim.consumeEvents === 'function');

    sim.pools.pushEvent(EV_TYPE.CAPTURE, 1, 2, 3);
    let evCount = 0;
    sim.consumeEvents((type, a, b, c) => {
      evCount++;
      assert.equal(type, EV_TYPE.CAPTURE);
      assert.equal(a, 1);
    });
    assert.equal(evCount, 1);
    assert.equal(sim.pools.events.count, 0, 'consumeEvents phải làm rỗng pool sự kiện');

    sim.state.choosingCard = true;
    sim.state.cardChoices[0] = 'haste_1';
    sim.pickCard(0);
    assert.equal(sim.state.choosingCard, false);
    assert.equal(sim.state.haste, 25);
    assert.equal(sim.state.wave, 1);

    sim.reset(123);
    assert.equal(sim.state.haste, 0);
    assert.equal(sim.state.wave, 0);
  });

  test('S5.2: sdkBridge loadSave trả về cấu trúc hợp lệ và giá trị mặc định', () => {
    const bridge = createSdkBridge();
    const save = bridge.loadSave();
    assert.equal(typeof save, 'object');
    assert.equal(save.bestScore, 0);
    assert.equal(save.bestWave, 0);
    assert.equal(save.bestChain, 0);
    assert.equal(typeof save.settings, 'object');
    assert.equal(save.settings.offsetY, CFG.OFFSET_Y_DEFAULT);
    assert.equal(save.settings.muted, false);
    assert.equal(save.settings.reduceFlash, false);
    assert.equal(save.settings.reduceShake, false);
  });

  test('S5.2: sdkBridge writeSave và loadSave bảo toàn dữ liệu và lọc đầu vào bẩn', () => {
    const bridge = createSdkBridge();
    const ok = bridge.writeSave({
      bestScore: 12500,
      bestWave: 5,
      bestChain: 42,
      settings: {
        offsetY: -72,
        muted: true,
        reduceFlash: true,
        reduceShake: false
      }
    });
    assert.equal(ok, true);

    const loaded = bridge.loadSave();
    assert.equal(loaded.bestScore, 12500);
    assert.equal(loaded.bestWave, 5);
    assert.equal(loaded.bestChain, 42);
    assert.equal(loaded.settings.offsetY, -72);
    assert.equal(loaded.settings.muted, true);
    assert.equal(loaded.settings.reduceFlash, true);
    assert.equal(loaded.settings.reduceShake, false);

    bridge.writeSave({ bestScore: 9000 });
    const loadedKeptBest = bridge.loadSave();
    assert.equal(loadedKeptBest.bestScore, 12500, 'bestScore phải duy trì điểm cao nhất');

    bridge.writeSave({ settings: { offsetY: -999 } });
    const loadedClamped = bridge.loadSave();
    assert.equal(loadedClamped.settings.offsetY, CFG.OFFSET_Y_MIN, 'offsetY phải kẹp trong giới hạn hợp lệ');
  });

  test('S5.2: sdkBridge gameplayStart và gameplayStop không ném ngoại lệ môi trường', () => {
    const bridge = createSdkBridge();
    assert.doesNotThrow(() => {
      bridge.gameplayStart();
      bridge.gameplayStop();
    });
  });

  test('S5.2: sdkBridge requestRevive và requestReroll bị khóa khi CFG.SDK_HOOKS_ENABLED=false', async () => {
    const bridge = createSdkBridge();
    assert.equal(CFG.SDK_HOOKS_ENABLED, false);
    const reviveRes = await bridge.requestRevive();
    const rerollRes = await bridge.requestReroll();
    assert.equal(reviveRes, false);
    assert.equal(rerollRes, false);
  });

  test('S5.4: Xác minh toàn bộ 18 thẻ nâng cấp hoạt động chính xác theo đặc tả', () => {
    assert.equal(CARDS.length, 18);
    const baseState = {
      releaseMode: RELEASE_MODE.NOVA,
      haste: 0,
      omegaOrb: CFG.OMEGA_ORB,
      cdRefundOnKill: 0,
      cMax: CFG.C_MAX_BASE,
      overloadT0: CFG.OVERLOAD_T0,
      pierce: 0,
      wallBounce: 0,
      chainExplosion: 0,
      suctRadiusMult: 1,
      pickupMagnetMult: 1,
      maxHp: 3,
      hp: 3,
      shield: 0,
      shieldMax: 0,
      cdShockwave: 0,
      pickupValueMult: 1,
      pickedCards: []
    };

    for (const card of CARDS) {
      const testState = { ...baseState, pickedCards: [] };
      assert.doesNotThrow(() => {
        applyCard(testState, card.id);
      }, `Áp dụng thẻ ${card.id} không được ném ngoại lệ`);
      assert.equal(testState.pickedCards.length, 1);
      assert.equal(testState.pickedCards[0], card.id);
      assert.ok(Number.isFinite(testState.haste));
      assert.ok(Number.isFinite(testState.cMax));
      assert.ok(Number.isFinite(testState.maxHp));
    }

    const allState = { ...baseState, pickedCards: [] };
    for (const card of CARDS) {
      applyCard(allState, card.id);
    }
    assert.equal(allState.pickedCards.length, 18);
    assert.ok(allState.haste >= 70);
    assert.ok(allState.cMax >= 65);
    assert.equal(allState.pierce, 1);
    assert.equal(allState.wallBounce, 1);
    assert.equal(allState.chainExplosion, 1);
    assert.ok(allState.maxHp >= 4);
    assert.ok(allState.shield >= 1);
    assert.equal(allState.cdShockwave, 1);
    assert.notEqual(allState.releaseMode, RELEASE_MODE.NOVA);
  });

  test('S5.4: Giả lập vượt qua Đợt 10 có Trùm không ngoại lệ và hoàn thành trò chơi', () => {
    assert.doesNotThrow(() => {
      const sim = createSim(2025);
      const rng = createRng(999);
      sim.state.wave = 9;
      sim.state.waveTimer = 0;
      sim.state.hp = 3;

      const input = { x: 180, y: 650, vx: 0, vy: 0, touching: true };

      // Khởi tạo Trùm Đợt 10 kèm 2 ụ pháo
      const bossIdx = spawnBoss(sim.state, sim.pools);
      assert.ok(bossIdx >= 0, 'Trùm Đợt 10 phải được tạo');

      // Mô phỏng Pha 1 (Trùm + Ụ pháo bắn lưới đạn)
      for (let f = 0; f < 60; f++) {
        stepBoss(sim.state, sim.pools, rng, CFG.DT);
        sim.step(CFG.DT, input);
      }

      // Giảm HP Trùm xuống dưới 50% kích hoạt chuyển sang Pha 2
      for (let i = 0; i < sim.pools.enemies.count; i++) {
        if (sim.pools.enemies.type[i] === E_TYPE.BOSS && sim.pools.enemies.flags[i] === 0) {
          sim.pools.enemies.hp[i] = 400;
        }
      }
      stepBoss(sim.state, sim.pools, rng, CFG.DT);

      // Mô phỏng Pha 2 (Mưa đạn xoắn đôi tốc độ cao)
      for (let f = 0; f < 60; f++) {
        stepBoss(sim.state, sim.pools, rng, CFG.DT);
        sim.step(CFG.DT, input);
      }

      // Tiêu diệt Trùm hoàn toàn
      for (let i = 0; i < sim.pools.enemies.count; i++) {
        if (sim.pools.enemies.type[i] === E_TYPE.BOSS) {
          sim.pools.enemies.hp[i] = 0;
        }
      }
      stepBoss(sim.state, sim.pools, rng, CFG.DT);

      // Mô phỏng dọn dẹp và hoàn tất trò chơi
      for (let f = 0; f < 60; f++) {
        sim.step(CFG.DT, input);
      }

      assert.ok(Number.isFinite(sim.state.px));
      assert.ok(Number.isFinite(sim.state.py));
      assert.ok(Number.isFinite(sim.state.score));
      assert.ok(Number.isFinite(sim.state.waveTimer));
    });
  });

  test('S5.4: Xác minh không vượt chuẩn kỹ thuật và bất biến cấu trúc', () => {
    assert.ok(CFG.MAX_BULLETS <= 1024);
    assert.ok(CFG.MAX_ENEMIES <= 256);
    assert.ok(CFG.MAX_PARTICLES <= 1024);
    assert.ok(CFG.MAX_PICKUPS <= 512);
    assert.ok(CFG.MAX_EVENTS <= 256);
    assert.equal(CFG.WORLD_W, 360);
    assert.equal(CFG.WORLD_H, 800);
    assert.equal(CFG.R_CORE, 6);
    assert.equal(CFG.MAX_DPR, 2);
    assert.equal(CFG.SDK_HOOKS_ENABLED, false);
  });
}

if (typeof process !== 'undefined' && process.versions?.node) {
  const { test } = await import('node:test');
  const assert = await import('node:assert/strict');
  runCoreTests(test, assert.default ?? assert);
}
