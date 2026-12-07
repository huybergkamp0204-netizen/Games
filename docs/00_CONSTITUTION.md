# 00_CONSTITUTION — VORTEX REFLECT (MVP WEB-FIRST)

## 1. Phạm vi & Triết lý Vận hành
- Mô hình: Solo Dev + AI + Điện thoại Android (GitHub Web + GitHub Pages + GitHub Actions).
- Kiến trúc lõi: Zero-Build Native ES Modules (`type="module"`), 0 trình đóng gói cục bộ, 0 thư viện ngoài.
- Kênh phát hành ưu tiên: Thuần Web Portals (GitHub Pages -> itch.io -> CrazyGames / Poki / YouTube Playables). Chưa đóng gói Google Play ở MVP.

## 2. Giới hạn Kỹ thuật Bắt buộc (Hard Constraints)
- Ngân sách tệp: Mỗi tệp mã nguồn trong `src/` tối đa 180 dòng (LOC). Vượt 180 dòng phải rút gọn hoặc tách hàm.
- Ngân sách phiên: Mỗi phiên làm việc tối đa 30 phút và phạm vi kiểm soát gọn theo từng mô-đun DAG.
- Không cấp phát rác (Zero-GC): Cấm tạo object `{}`, mảng `[]`, hoặc closure `() => {}` trong vòng lặp nóng 60 Hz (`src/core/` và `src/render/`).
- Tất định tuyệt đối: Cấm dùng `Math.random()` và `Date.now()` trong `src/core/`. Chỉ dùng `rng.js` (Mulberry32).
- Tách lõi Headless: Thư mục `src/core/` không được phép truy cập `window`, `document`, `canvas`, hay `localStorage`.
- Chuẩn hiệu năng sàn Android tầm trung (test trên máy 120 Hz):
  - Kẹp `dpr = Math.min(window.devicePixelRatio || 1, 2)`.
  - Khởi tạo Canvas 2D với `{ alpha: false }`.
  - Cấm `ctx.shadowBlur` trong vòng lặp khung hình; mọi phát sáng vẽ trước vào `spriteCache.js`.
  - Lớp kết xuất chỉ đọc một chiều từ mảng SoA để sẵn sàng thay bằng WebGL2 hậu MVP.

## 3. Cổng Kiểm thử & Triển khai
- Mọi thay đổi trong `src/core/` phải vượt qua `node --test tests/core.test.js` trên GitHub Actions và kiểm chứng được trên `tests/runner.html` qua Chrome Android.
- Cờ gỡ lỗi `?debug=true` nạp Eruda + PerfHUD; bản mặc định sạch tuyệt đối.
