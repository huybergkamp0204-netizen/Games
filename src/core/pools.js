import { CFG } from '../config/constants.js';

function swapEntities(f32s, u8s, idx, last) {
  for (let k = 0; k < f32s.length; k++) f32s[k][idx] = f32s[k][last];
  for (let k = 0; k < u8s.length; k++) u8s[k][idx] = u8s[k][last];
}

export function createPools() {
  const bF32 = [
    new Float32Array(CFG.MAX_BULLETS), new Float32Array(CFG.MAX_BULLETS),
    new Float32Array(CFG.MAX_BULLETS), new Float32Array(CFG.MAX_BULLETS),
    new Float32Array(CFG.MAX_BULLETS), new Float32Array(CFG.MAX_BULLETS),
    new Float32Array(CFG.MAX_BULLETS), new Float32Array(CFG.MAX_BULLETS),
    new Float32Array(CFG.MAX_BULLETS), new Float32Array(CFG.MAX_BULLETS)
  ];
  const bU8 = [
    new Uint8Array(CFG.MAX_BULLETS), new Uint8Array(CFG.MAX_BULLETS),
    new Uint8Array(CFG.MAX_BULLETS), new Uint8Array(CFG.MAX_BULLETS)
  ];
  const bullets = {
    count: 0, max: CFG.MAX_BULLETS,
    x: bF32[0], y: bF32[1], vx: bF32[2], vy: bF32[3],
    prevX: bF32[4], prevY: bF32[5], rho: bF32[6], phi: bF32[7],
    r: bF32[8], timer: bF32[9],
    state: bU8[0], team: bU8[1], type: bU8[2], flags: bU8[3]
  };

  const eF32 = [
    new Float32Array(CFG.MAX_ENEMIES), new Float32Array(CFG.MAX_ENEMIES),
    new Float32Array(CFG.MAX_ENEMIES), new Float32Array(CFG.MAX_ENEMIES),
    new Float32Array(CFG.MAX_ENEMIES), new Float32Array(CFG.MAX_ENEMIES),
    new Float32Array(CFG.MAX_ENEMIES), new Float32Array(CFG.MAX_ENEMIES),
    new Float32Array(CFG.MAX_ENEMIES), new Float32Array(CFG.MAX_ENEMIES)
  ];
  const eU8 = [
    new Uint8Array(CFG.MAX_ENEMIES), new Uint8Array(CFG.MAX_ENEMIES),
    new Uint8Array(CFG.MAX_ENEMIES), new Uint8Array(CFG.MAX_ENEMIES)
  ];
  const enemies = {
    count: 0, max: CFG.MAX_ENEMIES,
    x: eF32[0], y: eF32[1], vx: eF32[2], vy: eF32[3],
    prevX: eF32[4], prevY: eF32[5], hp: eF32[6], maxHp: eF32[7],
    timer: eF32[8], r: eF32[9],
    type: eU8[0], state: eU8[1], tier: eU8[2], flags: eU8[3]
  };

  const ptF32 = [
    new Float32Array(CFG.MAX_PARTICLES), new Float32Array(CFG.MAX_PARTICLES),
    new Float32Array(CFG.MAX_PARTICLES), new Float32Array(CFG.MAX_PARTICLES),
    new Float32Array(CFG.MAX_PARTICLES), new Float32Array(CFG.MAX_PARTICLES),
    new Float32Array(CFG.MAX_PARTICLES)
  ];
  const ptU8 = [
    new Uint8Array(CFG.MAX_PARTICLES), new Uint8Array(CFG.MAX_PARTICLES)
  ];
  const particles = {
    count: 0, max: CFG.MAX_PARTICLES,
    x: ptF32[0], y: ptF32[1], vx: ptF32[2], vy: ptF32[3],
    life: ptF32[4], maxLife: ptF32[5], size: ptF32[6],
    type: ptU8[0], flags: ptU8[1]
  };

  const pkF32 = [
    new Float32Array(CFG.MAX_PICKUPS), new Float32Array(CFG.MAX_PICKUPS),
    new Float32Array(CFG.MAX_PICKUPS), new Float32Array(CFG.MAX_PICKUPS),
    new Float32Array(CFG.MAX_PICKUPS)
  ];
  const pkU8 = [new Uint8Array(CFG.MAX_PICKUPS)];
  const pickups = {
    count: 0, max: CFG.MAX_PICKUPS,
    x: pkF32[0], y: pkF32[1], vx: pkF32[2], vy: pkF32[3], value: pkF32[4],
    type: pkU8[0]
  };

  const events = {
    count: 0, max: CFG.MAX_EVENTS,
    type: new Uint8Array(CFG.MAX_EVENTS),
    a: new Float32Array(CFG.MAX_EVENTS),
    b: new Float32Array(CFG.MAX_EVENTS),
    c: new Float32Array(CFG.MAX_EVENTS)
  };

  function spawnBullet() {
    if (bullets.count >= CFG.MAX_BULLETS) return -1;
    return bullets.count++;
  }
  function killBullet(idx) {
    if (idx < 0 || idx >= bullets.count) return;
    const last = --bullets.count;
    if (idx < last) swapEntities(bF32, bU8, idx, last);
  }

  function spawnEnemy() {
    if (enemies.count >= CFG.MAX_ENEMIES) return -1;
    return enemies.count++;
  }
  function killEnemy(idx) {
    if (idx < 0 || idx >= enemies.count) return;
    const last = --enemies.count;
    if (idx < last) swapEntities(eF32, eU8, idx, last);
  }

  function spawnParticle() {
    if (particles.count >= CFG.MAX_PARTICLES) return -1;
    return particles.count++;
  }
  function killParticle(idx) {
    if (idx < 0 || idx >= particles.count) return;
    const last = --particles.count;
    if (idx < last) swapEntities(ptF32, ptU8, idx, last);
  }

  function spawnPickup() {
    if (pickups.count >= CFG.MAX_PICKUPS) return -1;
    return pickups.count++;
  }
  function killPickup(idx) {
    if (idx < 0 || idx >= pickups.count) return;
    const last = --pickups.count;
    if (idx < last) swapEntities(pkF32, pkU8, idx, last);
  }

  function pushEvent(type, a = 0, b = 0, c = 0) {
    if (events.count >= CFG.MAX_EVENTS) return -1;
    const idx = events.count++;
    events.type[idx] = type;
    events.a[idx] = a;
    events.b[idx] = b;
    events.c[idx] = c;
    return idx;
  }

  function clearEvents() {
    events.count = 0;
  }

  function reset() {
    bullets.count = 0;
    enemies.count = 0;
    particles.count = 0;
    pickups.count = 0;
    events.count = 0;
  }

  return {
    bullets, enemies, particles, pickups, events,
    spawnBullet, killBullet,
    spawnEnemy, killEnemy,
    spawnParticle, killParticle,
    spawnPickup, killPickup,
    pushEvent, clearEvents, reset
  };
}
