import { RELEASE_MODE } from './constants.js';

// 18 thẻ nâng cấp thuộc 4 nhóm theo docs/01_GAME_SPEC.md
export const CARDS = Object.freeze([
  // Nhóm 1: Tiến hóa Phản đòn (2 thẻ hiếm)
  {
    id: 'reflect_barrier',
    group: 'evolve',
    rarity: 'rare',
    name: 'Reflect Barrier',
    desc: 'Gom chùm đạn phản đòn theo hướng vuốt cuối hoặc địch gần nhất',
    applyKey: 'releaseMode',
    value: RELEASE_MODE.BARRIER
  },
  {
    id: 'reflect_laser',
    group: 'evolve',
    rarity: 'rare',
    name: 'Reflect Laser',
    desc: 'Chuyển hóa đạn hút thành chùm tia laser định vị xuyên thấu',
    applyKey: 'releaseMode',
    value: RELEASE_MODE.LASER
  },

  // Nhóm 2: Tốc độ & Hồi chiêu (4 thẻ)
  {
    id: 'haste_1',
    group: 'speed',
    rarity: 'common',
    name: 'Haste I',
    desc: 'Tăng 25 điểm Haste (giảm hồi chiêu trường hút)',
    applyKey: 'haste',
    value: 25
  },
  {
    id: 'haste_2',
    group: 'speed',
    rarity: 'uncommon',
    name: 'Haste II',
    desc: 'Tăng 45 điểm Haste (giảm hồi chiêu trường hút)',
    applyKey: 'haste',
    value: 45
  },
  {
    id: 'spin_speed',
    group: 'speed',
    rarity: 'common',
    name: 'Tốc độ Xoay +25%',
    desc: 'Tăng 25% tốc độ xoay quanh vành đai quỹ đạo',
    applyKey: 'spinSpeed',
    value: 0.25
  },
  {
    id: 'kill_cd_refund',
    group: 'speed',
    rarity: 'uncommon',
    name: 'Hạ Địch Giảm CD',
    desc: 'Cắt giảm 0.3s hồi chiêu mỗi khi tiêu diệt một kẻ địch',
    applyKey: 'cdRefundOnKill',
    value: 0.3
  },

  // Nhóm 3: Quá tải & Sát thương (6 thẻ)
  {
    id: 'capacity_10',
    group: 'overload',
    rarity: 'common',
    name: 'Sức chứa +10 đạn',
    desc: 'Tăng sức chứa đạn tối đa thêm 10 viên',
    applyKey: 'cMax',
    value: 10
  },
  {
    id: 'capacity_15',
    group: 'overload',
    rarity: 'uncommon',
    name: 'Sức chứa +15 đạn',
    desc: 'Tăng sức chứa đạn tối đa thêm 15 viên',
    applyKey: 'cMax',
    value: 15
  },
  {
    id: 'overload_time',
    group: 'overload',
    rarity: 'uncommon',
    name: 'Kéo dài Ngưỡng Nổ',
    desc: 'Kéo dài ngưỡng nổ quá tải thêm 0.6 giây',
    applyKey: 'overloadT0',
    value: 0.6
  },
  {
    id: 'pierce_1',
    group: 'overload',
    rarity: 'uncommon',
    name: 'Xuyên giáp +1',
    desc: 'Đạn phản đòn có thể xuyên thêm 1 mục tiêu',
    applyKey: 'pierce',
    value: 1
  },
  {
    id: 'wall_bounce',
    group: 'overload',
    rarity: 'common',
    name: 'Đạn Nova Nảy Tường',
    desc: 'Đạn phản đòn Nova nảy tường 1 lần khi chạm biên giới',
    applyKey: 'wallBounce',
    value: 1
  },
  {
    id: 'chain_explosion',
    group: 'overload',
    rarity: 'rare',
    name: 'Bùng nổ Chuỗi',
    desc: 'Gây vụ nổ lan bán kính rộng khi tiêu diệt địch bằng đạn phản đòn',
    applyKey: 'chainExplosion',
    value: 1
  },

  // Nhóm 4: Hố đen & Sinh tồn (6 thẻ)
  {
    id: 'suct_radius',
    group: 'survival',
    rarity: 'common',
    name: 'Bán kính Hút +18%',
    desc: 'Mở rộng 18% bán kính vùng hút đạn của hố đen',
    applyKey: 'suctRadiusMult',
    value: 0.18
  },
  {
    id: 'pickup_pull',
    group: 'survival',
    rarity: 'common',
    name: 'Lực hút Mảnh vỡ x2',
    desc: 'Gấp đôi tốc độ và tầm hút mảnh vỡ kinh nghiệm',
    applyKey: 'pickupMagnetMult',
    value: 2.0
  },
  {
    id: 'heart_up',
    group: 'survival',
    rarity: 'rare',
    name: 'Hồi 1 Tim + Tăng Tim',
    desc: 'Hồi phục ngay 1 tim và tăng 1 tim tối đa (tối đa 4 tim)',
    applyKey: 'hpMax',
    value: 1
  },
  {
    id: 'shield_wave',
    group: 'survival',
    rarity: 'uncommon',
    name: 'Khiên Vỡ',
    desc: 'Cung cấp khiên hấp thụ hoàn toàn 1 đòn sát thương mỗi đợt',
    applyKey: 'shieldWave',
    value: 1
  },
  {
    id: 'cd_shockwave',
    group: 'survival',
    rarity: 'uncommon',
    name: 'Sóng Đẩy Cooldown',
    desc: 'Tạo sóng xung kích đẩy lùi đạn khi kết thúc thời gian hồi chiêu',
    applyKey: 'cdShockwave',
    value: 1
  },
  {
    id: 'pickup_mass_up',
    group: 'survival',
    rarity: 'common',
    name: 'Khối lượng Mảnh vỡ +30%',
    desc: 'Tăng 30% kinh nghiệm và điểm số thu được từ mảnh vỡ',
    applyKey: 'pickupValueMult',
    value: 0.3
  }
]);
