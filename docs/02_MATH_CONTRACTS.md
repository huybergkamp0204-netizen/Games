# 02_MATH_CONTRACTS — VORTEX REFLECT

## 1. Tham số Vòng lặp & Hệ tọa độ
- Bước thời gian cố định: `DT = 1 / 60` (s), kẹp `frameTime <= 0.1` (s), đặt lại `acc = 0` khi `visibilitychange`.
- Khung logic chuẩn dọc: `WORLD_W = 360`, `WORLD_H = 800` (tự thích ứng tỷ lệ màn hình dọc/ngang qua camera căn giữa).
- Lõi chết hố đen: `R_CORE = 6` px. Bán kính vành đai gốc `R_ORB_0 = 44` px, bán kính hút gốc `R_SUCT_0 = 135` px.

## 2. Bộ giải Xoáy Rankine Hai Giai đoạn (Symplectic Euler)
- Làm mềm lõi tránh chia 0: `eps = 3.0`, `r = Math.hypot(dx, dy, eps)`.
- Giai đoạn 1 (`1.25 * R_orb < r <= R_suct`): Tính trong hệ quy chiếu tương đối `v_rel = v_b - v_p`.
  - `a_rad = K_pull * (0.5 + 1.2 * (1 - r / R_suct)) - c_r * v_rad` (`K_pull = 1650`, `c_r = 4.5`).
  - `a_tan = k_t * (v_theta_target(r) - v_tan)` (`k_t = 6.0`, `v_theta_target` theo xoáy Rankine).
  - Cập nhật `v` trước (kẹp `|v| <= 950`), sau đó `x += v * DT`.
- Giai đoạn 2 (`r <= 1.25 * R_orb`): Chuyển sang `CAPTURED`, khóa theo tọa độ cực `(rho, phi)` gắn tâm hố đen động `p(t)`:
  - `rho_next = rho + (R_orb + delta_i - rho) * (1 - Math.exp(-12 * DT))` (`delta_i` trong `[-5, +7]` px).
  - `phi_next = phi + omega_orb * DT` (`omega_orb = 7.5` rad/s).
  - Phản đòn **Reflect Nova** mặc định khi thả tay: `v_release = omega_orb * rho * (-sin(phi), cos(phi)) + 0.35 * v_p`, chuẩn hóa tốc độ phóng trong `[1200, 1800]` px/s.

## 3. Va chạm Liên tục Quét Vòng tròn (Swept Circle-Circle CCD)
- Quy đổi tổng Minkowski: `R = r_b + r_e`, `f = x0 - e0`, `d = (x1 - x0) - (e1 - e0)`.
- Giải phương trình bậc hai `(d·d)t^2 + 2(f·d)t + (f·f - R^2) = 0` tìm nghiệm nhỏ nhất `t` thuộc `[0, 1]`.
- Nếu `f·f - R^2 <= 0` trả `t = 0`. Trả `-1` nếu không va chạm. Sắp xếp ứng viên va chạm theo `t` tăng dần.

## 4. Hệ phương trình Cân bằng (4 Luật Chống Gãy Game)
- Quá tải Tumblepop (`T_0 = 3.60s`, `C_max = 40`): `T_overload(n) = T_0 / (1 + 1.25 * (n / C_max))`.
- Sát thương & Điểm chuỗi Giga Wing (`d_0 = 10`): `D_burst(n) = n * d_0 * (1 + 0.03 * n)`; `S_chain(n) = 1.5 * n * (n + 1)`.
- Thu phóng Hole.io qua 5 Cấp Mass (`R_orb`: 44 -> 88 px): `zoom = Math.max(0.62, Math.pow(R_0 / R_orb, 0.55))`; `R_suct = R_suct_0 * Math.pow(R_orb / R_0, 0.85)`.
- Hồi chiêu Kháng Lạm dụng (`T_base = 3.60s`): `T_cd(H) = T_base * (100 / (100 + H))`.
- Đợt sóng 10 mức (tổng 450s chiến đấu): `[25, 30, 35, 40, 45, 45, 50, 50, 55, 75]` giây.

## 5. Bộ đệm Phẳng SoA TypedArrays (116,49 KB tĩnh)
- `bullets` (1024): 10×`Float32Array` + 4×`Uint8Array` (44 B/mục = 44.00 KB).
- `enemies` (256): 10×`Float32Array` + 4×`Uint8Array` (44 B/mục = 11.00 KB).
- `particles` (1024): 7×`Float32Array` + 2×`Uint8Array` (30 B/mục = 30.00 KB).
- `pickups` (512): 5×`Float32Array` + 1×`Uint8Array` (21 B/mục = 10.50 KB).
- `spatialHash`: `cellHead = Int32Array(4093)` + `next = Int32Array(1280)` (20.99 KB), hàm băm `Math.imul(cx, 73856093) ^ Math.imul(cy, 19349663)`.
