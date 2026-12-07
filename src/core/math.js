// Tiện ích toán học lõi: clamp, lerp, CCD swept circle-circle
// Tuyệt đối không cấp phát rác (zero-GC) trong vòng lặp vật lý nóng

export function clamp(v, min, max) {
  return v < min ? min : (v > max ? max : v);
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

/**
 * Swept Circle-Circle Continuous Collision Detection (CCD).
 * Giải phương trình bậc hai tìm thời điểm va chạm TOI trong đoạn [0, 1].
 * Trả về -1 nếu không va chạm.
 */
export function sweptCircleTOI(x0, y0, x1, y1, rb, ex0, ey0, ex1, ey1, re) {
  const r = rb + re;
  const fx = x0 - ex0;
  const fy = y0 - ey0;
  const c = fx * fx + fy * fy - r * r;

  // Đã chạm hoặc giao nhau ngay tại biên xuất phát t = 0
  if (c <= 0) {
    return 0;
  }

  const dx = (x1 - x0) - (ex1 - ex0);
  const dy = (y1 - y0) - (ey1 - ey0);
  const a = dx * dx + dy * dy;

  // Đứng yên tương đối, không thể chạm thêm nếu ban đầu c > 0
  if (a <= 1e-12) {
    return -1;
  }

  const halfB = fx * dx + fy * dy;

  // Khoảng cách tương đối đang tăng (đang di chuyển xa nhau)
  if (halfB >= 0) {
    return -1;
  }

  const disc = halfB * halfB - a * c;
  if (disc < 0) {
    return -1;
  }

  const sqrtDisc = Math.sqrt(disc);
  const t = (-halfB - sqrtDisc) / a;

  if (t >= 0 && t <= 1) {
    return t;
  }

  // Xử lý sai số dấu phẩy động cực nhỏ ở biên t = 0 hoặc t = 1
  if (t < 0 && t >= -1e-7) {
    return 0;
  }
  if (t > 1 && t <= 1 + 1e-7) {
    return 1;
  }

  return -1;
}
