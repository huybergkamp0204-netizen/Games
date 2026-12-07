# 01_GAME_SPEC — VORTEX REFLECT (EARS SPECIFICATION)

## 1. Vòng lặp Lõi & Điều khiển 1 tay Android
- KHI người chơi chạm và kéo trên màn hình, HỆ THỐNG PHẢI dịch chuyển tâm hố đen theo tỷ lệ 1:1 với độ lệch mặc định `offsetY = -64px` (chỉnh được `-80px..-48px` trong cài đặt).
- KHI người chơi đang giữ chạm VÀ trường hút không trong thời gian hồi chiêu, HỆ THỐNG PHẢI kích hoạt trạng thái `SUCK` ngay ở khung hình đầu tiên, hút đạn địch và mảnh vỡ vào vành đai quỹ đạo.
- KHI người chơi nhấc ngón tay trong trạng thái `SUCK` với >= 1 viên đạn đang giữ, HỆ THỐNG PHẢI kích hoạt **Reflect Nova** (mặc định): phóng tỏa 360 độ toàn bộ đạn theo hướng tiếp tuyến vòng xoáy (kế thừa 35% vận tốc vuốt cuối) rồi chuyển sang trạng thái `COOLDOWN`.
- KHI người chơi ở trạng thái `COOLDOWN`, HỆ THỐNG PHẢI giữ nguyên cơ chế thuần né đạn bằng lõi `6px` và nhặt mảnh vỡ (không tự bắn đạn yếu).
- KHI thời gian giữ đạn chạm 75% ngưỡng Quá tải (`T_overload`), HỆ THỐNG PHẢI thu hẹp nhẹ vành đai và nhấp nháy vòng cung Diegetic sang màu đỏ cảnh báo.
- KHI thời gian giữ đạn đạt 100% `T_overload`, HỆ THỐNG PHẢI kích hoạt `OVERLOAD`: trừ 1 tim (tối đa 3 tim), tạo sóng xung kích đẩy lùi toàn bộ đạn địch xung quanh, xóa đạn đang giữ và đặt bất tử ngắn `1.2s`.
- KHI nhận sự kiện `pointercancel` hoặc `lostpointercapture`, HỆ THỐNG PHẢI giải phóng trạng thái giữ chạm an toàn để tránh kẹt điều khiển.

## 2. Thị giác & Phản hồi Android
- Nền đấu trường tối sâu `#070B12`; đạn địch lõi trắng viền neon đỏ/tím; đạn phản đòn lõi trắng viền xanh cyan; mảnh vỡ màu vàng hổ phách.
- Thanh Quá tải và Thanh Hồi chiêu hiển thị bằng vòng cung trực quan (Diegetic Ring) ngay quanh vành đai hố đen (Xanh -> Vàng -> Đỏ).
- Nút Tạm dừng đặt ở góc trên phải trong vùng an toàn (`safe-area-inset`); 3 thẻ nâng cấp có vùng chạm >= 48dp nằm gọn trong vùng ngón cái.
- Hỗ trợ rung nhẹ (bọc an toàn Web/mobile fallback) khi gom đầy hoặc phản đòn >= 15 đạn; có công tắc **Giảm chớp sáng** và **Giảm rung màn hình** trong cài đặt.

## 3. Quy mô Nội dung MVP (10 Đợt ~ 9 phút)
- **5 Mẫu địch:**
  1. `DRONE` (Đợt 1+): Bay áp sát chậm, bắn 1 viên thẳng.
  2. `SPREADER` (Đợt 2+): Đứng tầm trung, bắn quạt 3–5 viên tạo nguồn đạn giàu cho Nova.
  3. `SPIRAL` (Đợt 4+): Xoay tại chỗ, rải chùm đạn xoắn ốc dày (mỏ điểm chuỗi).
  4. `NULLIFIER` (Đợt 6+): Bắn đạn nhiễu làm giảm tạm thời 20% bán kính hút nếu chạm vành đai (DNA Tornado Mania!).
  5. `BULWARK` (Đợt 8+): Giáp nặng di chuyển chậm, chỉ vỡ hiệu quả khi ăn cú phản đòn tích >= 10 đạn.
- **1 Trùm Đợt 10 (2 Pha — 75 giây):**
  - Pha 1 (100%–50% HP): 2 ụ pháo hai bên bắn lưới đạn chéo + đợt cầu chậm; phá ụ làm rơi nhiều mảnh vỡ.
  - Pha 2 (< 50% HP): Lộ lõi trung tâm, chuyển sang mưa đạn xoắn đôi tốc độ cao + tạo sóng ép di chuyển liên tục.
- **18 Thẻ Nâng Cấp (chia 4 nhóm, chọn 1/3 sau Đợt 1–9):**
  - *Tiến hóa Phản đòn (2 thẻ hiếm):* `Reflect Barrier` (gom chùm theo hướng vuốt cuối/địch gần nhất), `Reflect Laser` (chuyển hóa đạn hút thành tia laser định vị xuyên thấu).
  - *Tốc độ & Hồi chiêu (4 thẻ):* `Haste I (+25 Haste)`, `Haste II (+45 Haste)`, `Tốc độ Xoay +25%`, `Cắt giảm Hồi chiêu khi hạ Địch`.
  - *Quá tải & Sát thương (6 thẻ):* `Sức chứa +10 đạn`, `Sức chứa +15 đạn`, `Kéo dài Ngưỡng Nổ +0.6s`, `Xuyên giáp +1`, `Đạn Nova Nảy tường 1 lần`, `Bùng nổ Chuỗi (nổ lan khi giết bằng đạn phản đòn)`.
  - *Hố đen & Sinh tồn (6 thẻ):* `Bán kính Hút +18%`, `Lực hút Mảnh vỡ x2`, `Hồi 1 Tim + Tăng 1 Tim tối đa`, `Khiên Vỡ (chặn 1 đòn/đợt)`, `Sóng Đẩy khi kết thúc Cooldown`, `Tăng 30% Khối lượng Mảnh vỡ`.

## 4. Lưu trữ Cục bộ & SDK Hooks
- Lưu qua `localStorage` bọc `try/catch`: `bestScore`, `bestWave`, `bestChain`, `settings: { offsetY, muted, reduceFlash, reduceShake }`.
- `sdkBridge.js` cung cấp sẵn 2 móc thưởng `requestRevive()` và `requestReroll()` nhưng đặt `SDK_HOOKS_ENABLED = false` ở bản MVP.
