import { CFG, RELEASE_MODE, E_TYPE } from '../src/config/constants.js';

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
}

if (typeof process !== 'undefined' && process.versions?.node) {
  const { test } = await import('node:test');
  const assert = await import('node:assert/strict');
  runCoreTests(test, assert.default ?? assert);
}
