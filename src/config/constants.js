// Tầng 0: Hằng số bất biến khớp docs/01_GAME_SPEC.md & docs/02_MATH_CONTRACTS.md
export const CFG = Object.freeze({
  // Vòng lặp & Màn hình dọc Android
  DT: 1 / 60,
  MAX_FRAME_DT: 0.1,
  WORLD_W: 360,
  WORLD_H: 800,
  MAX_DPR: 2,

  // Hình học Hố đen & Công thái học 1 tay
  R_CORE: 6,
  R_ORB_0: 44,
  R_SUCT_0: 135,
  CAPTURE_MULT: 1.25,
  OFFSET_Y_DEFAULT: -64,
  OFFSET_Y_MIN: -80,
  OFFSET_Y_MAX: -48,

  // Xoáy Rankine Hai Giai đoạn (Symplectic Euler)
  EPS: 3.0,
  K_PULL: 1650,
  C_RAD: 4.5,
  K_TAN: 6.0,
  V_MAX_PULL: 950,
  GAMMA: 42000,
  OMEGA_ORB: 7.5,
  RHO_DAMP: 12.0,
  RELEASE_SPEED_MIN: 1200,
  RELEASE_SPEED_MAX: 1800,
  SWIPE_INHERIT: 0.35,

  // 4 Luật Cân bằng Chống Gãy Game
  MAX_HP: 3,
  OVERLOAD_T0: 3.6,
  OVERLOAD_PRESSURE: 1.25,
  OVERLOAD_WARN: 0.75,
  OVERLOAD_INVULN: 1.2,
  C_MAX_BASE: 40,
  CD_BASE: 3.6,
  DMG_BASE: 10,
  DMG_SCALE: 0.03,
  CHAIN_MULT: 1.5,

  // 5 Cấp độ Khối lượng & Thu phóng Camera (Hole.io)
  R_ORB_TIERS: Object.freeze([44, 54, 65, 76, 88]),
  MASS_XP_TIERS: Object.freeze([0, 30, 85, 175, 310]),
  ZOOM_MIN: 0.62,
  ZOOM_EXP: 0.55,
  SUCT_EXP: 0.85,

  // Bộ đệm Phẳng SoA TypedArrays (116,49 KB)
  MAX_BULLETS: 1024,
  MAX_ENEMIES: 256,
  MAX_PARTICLES: 1024,
  MAX_PICKUPS: 512,
  MAX_EVENTS: 256,
  HASH_BUCKETS: 4093,
  HASH_NODES: 1280,
  HASH_CELL: 64,

  // Bảng màu Tương phản cao (Sprite Cache)
  COLORS: Object.freeze({
    BG: '#070B12',
    CORE: '#FFFFFF',
    ENEMY_RED: '#FF2E63',
    ENEMY_PURPLE: '#B84DFF',
    PLAYER_CYAN: '#00F0FF',
    PICKUP_AMBER: '#FFB800',
    WARN_RED: '#FF3B30'
  }),

  // Cờ tính năng MVP
  SDK_HOOKS_ENABLED: false,
  WAVE_DURATIONS: Object.freeze([25, 30, 35, 40, 45, 45, 50, 50, 55, 75])
});

export const B_STATE = Object.freeze({ FREE: 0, PULLED: 1, CAPTURED: 2, REFLECTED: 3 });
export const TEAM = Object.freeze({ ENEMY: 0, PLAYER: 1 });
export const P_STATE = Object.freeze({ IDLE: 0, SUCK: 1, COOLDOWN: 2, OVERLOAD: 3 });
export const RELEASE_MODE = Object.freeze({ NOVA: 0, BARRIER: 1, LASER: 2 });
export const E_TYPE = Object.freeze({ DRONE: 0, SPREADER: 1, SPIRAL: 2, NULLIFIER: 3, BULWARK: 4, BOSS: 5 });
export const EV_TYPE = Object.freeze({ CAPTURE: 1, RELEASE: 2, HIT: 3, KILL: 4, OVERLOAD: 5, TIER_UP: 6, WAVE_CLEAR: 7 });
