import { CFG, RELEASE_MODE, E_TYPE, EV_TYPE } from '../src/config/constants.js';
import { createRng } from '../src/core/rng.js';
import { clamp, lerp, sweptCircleTOI } from '../src/core/math.js';
import { createPools } from '../src/core/pools.js';
import { createSpatialHash } from '../src/core/spatialHash.js';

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
      retrieved.push(id);
    });

    assert.equal(retrieved.length, 5);
    for (let i = 0; i < ids.length; i++) {
      assert.ok(retrieved.includes(ids[i]));
    }
  });
}

if (typeof process !== 'undefined' && process.versions?.node) {
  const { test } = await import('node:test');
  const assert = await import('node:assert/strict');
  runCoreTests(test, assert.default ?? assert);
}
