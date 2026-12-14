import { E_TYPE } from './constants.js';

// 10 đợt sóng cân bằng theo docs/01_GAME_SPEC.md & docs/02_MATH_CONTRACTS.md (tổng 450s)
export const WAVES = Object.freeze([
  {
    id: 1,
    duration: 25,
    isBoss: false,
    spawns: Object.freeze([
      { time: 1.5, type: E_TYPE.DRONE, count: 2, interval: 2.0, x: 90 },
      { time: 7.0, type: E_TYPE.DRONE, count: 3, interval: 1.8, x: 270 },
      { time: 14.0, type: E_TYPE.DRONE, count: 4, interval: 1.5, x: 180 },
      { time: 20.0, type: E_TYPE.DRONE, count: 3, interval: 1.0, x: 135 }
    ])
  },
  {
    id: 2,
    duration: 30,
    isBoss: false,
    spawns: Object.freeze([
      { time: 1.0, type: E_TYPE.DRONE, count: 3, interval: 1.5, x: 180 },
      { time: 6.0, type: E_TYPE.SPREADER, count: 1, interval: 0, x: 90 },
      { time: 12.0, type: E_TYPE.SPREADER, count: 1, interval: 0, x: 270 },
      { time: 17.0, type: E_TYPE.DRONE, count: 4, interval: 1.2, x: 180 },
      { time: 23.0, type: E_TYPE.SPREADER, count: 2, interval: 2.5, x: 180 }
    ])
  },
  {
    id: 3,
    duration: 35,
    isBoss: false,
    spawns: Object.freeze([
      { time: 1.0, type: E_TYPE.SPREADER, count: 2, interval: 3.0, x: 120 },
      { time: 8.0, type: E_TYPE.DRONE, count: 5, interval: 1.0, x: 240 },
      { time: 16.0, type: E_TYPE.SPREADER, count: 2, interval: 2.0, x: 180 },
      { time: 24.0, type: E_TYPE.DRONE, count: 6, interval: 1.0, x: 180 }
    ])
  },
  {
    id: 4,
    duration: 40,
    isBoss: false,
    spawns: Object.freeze([
      { time: 1.0, type: E_TYPE.SPIRAL, count: 1, interval: 0, x: 180 },
      { time: 8.0, type: E_TYPE.DRONE, count: 4, interval: 1.2, x: 90 },
      { time: 15.0, type: E_TYPE.SPREADER, count: 2, interval: 2.0, x: 270 },
      { time: 22.0, type: E_TYPE.SPIRAL, count: 1, interval: 0, x: 120 },
      { time: 30.0, type: E_TYPE.DRONE, count: 5, interval: 1.0, x: 240 }
    ])
  },
  {
    id: 5,
    duration: 45,
    isBoss: false,
    spawns: Object.freeze([
      { time: 1.0, type: E_TYPE.SPIRAL, count: 2, interval: 4.0, x: 100 },
      { time: 10.0, type: E_TYPE.SPREADER, count: 3, interval: 2.0, x: 260 },
      { time: 20.0, type: E_TYPE.SPIRAL, count: 2, interval: 3.0, x: 180 },
      { time: 30.0, type: E_TYPE.DRONE, count: 6, interval: 1.0, x: 180 },
      { time: 38.0, type: E_TYPE.SPREADER, count: 2, interval: 1.5, x: 120 }
    ])
  },
  {
    id: 6,
    duration: 45,
    isBoss: false,
    spawns: Object.freeze([
      { time: 1.0, type: E_TYPE.NULLIFIER, count: 1, interval: 0, x: 180 },
      { time: 8.0, type: E_TYPE.SPIRAL, count: 2, interval: 3.0, x: 90 },
      { time: 18.0, type: E_TYPE.NULLIFIER, count: 1, interval: 0, x: 270 },
      { time: 26.0, type: E_TYPE.SPREADER, count: 3, interval: 1.8, x: 180 },
      { time: 36.0, type: E_TYPE.NULLIFIER, count: 2, interval: 3.5, x: 150 }
    ])
  },
  {
    id: 7,
    duration: 50,
    isBoss: false,
    spawns: Object.freeze([
      { time: 1.0, type: E_TYPE.NULLIFIER, count: 2, interval: 3.0, x: 100 },
      { time: 10.0, type: E_TYPE.SPIRAL, count: 2, interval: 2.5, x: 260 },
      { time: 20.0, type: E_TYPE.DRONE, count: 8, interval: 0.8, x: 180 },
      { time: 30.0, type: E_TYPE.SPREADER, count: 3, interval: 2.0, x: 180 },
      { time: 40.0, type: E_TYPE.NULLIFIER, count: 2, interval: 2.0, x: 180 }
    ])
  },
  {
    id: 8,
    duration: 50,
    isBoss: false,
    spawns: Object.freeze([
      { time: 1.0, type: E_TYPE.BULWARK, count: 1, interval: 0, x: 180 },
      { time: 8.0, type: E_TYPE.SPREADER, count: 2, interval: 2.0, x: 90 },
      { time: 18.0, type: E_TYPE.BULWARK, count: 1, interval: 0, x: 270 },
      { time: 26.0, type: E_TYPE.NULLIFIER, count: 2, interval: 2.5, x: 120 },
      { time: 36.0, type: E_TYPE.SPIRAL, count: 2, interval: 3.0, x: 240 },
      { time: 42.0, type: E_TYPE.BULWARK, count: 1, interval: 0, x: 180 }
    ])
  },
  {
    id: 9,
    duration: 55,
    isBoss: false,
    spawns: Object.freeze([
      { time: 1.0, type: E_TYPE.BULWARK, count: 2, interval: 4.0, x: 100 },
      { time: 10.0, type: E_TYPE.SPIRAL, count: 3, interval: 2.0, x: 260 },
      { time: 20.0, type: E_TYPE.NULLIFIER, count: 3, interval: 2.0, x: 180 },
      { time: 30.0, type: E_TYPE.BULWARK, count: 2, interval: 3.0, x: 180 },
      { time: 40.0, type: E_TYPE.SPREADER, count: 4, interval: 1.5, x: 180 },
      { time: 48.0, type: E_TYPE.DRONE, count: 10, interval: 0.5, x: 180 }
    ])
  },
  {
    id: 10,
    duration: 75,
    isBoss: true,
    spawns: Object.freeze([
      { time: 0.5, type: E_TYPE.BOSS, count: 1, interval: 0, x: 180 },
      { time: 25.0, type: E_TYPE.DRONE, count: 4, interval: 1.2, x: 90 },
      { time: 45.0, type: E_TYPE.SPREADER, count: 2, interval: 2.0, x: 270 }
    ])
  }
]);
