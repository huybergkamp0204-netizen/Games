# 05_WEB_PORTAL_RELEASE — HƯỚNG DẪN XUẤT BẢN WEB PORTALS

## 1. Tổng quan Gói Phân Phối (MVP Web-First)
- **Tên tệp lưu trữ:** `vortex-reflect-mvp-web.zip`
- **Đặc tính kỹ thuật cốt lõi:**
  - Kiến trúc: Zero-Build Native ES Modules (`<script type="module" src="./src/main.js">`).
  - Không cần biên dịch (no Webpack, Vite, Rollup, Babel), 0 thư viện npm bên ngoài.
  - Tối ưu màn hình cảm ứng Android / Web Mobile và tỉ lệ dọc `9:16` (360x800 logic px).
  - Không phụ thuộc mạng ngoài: toàn bộ sprite được nướng trước vào Canvas Offscreen, âm thanh tổng hợp trực tiếp qua Web Audio API Oscillator.

### Cấu trúc Tệp Chuẩn trong ZIP
```text
vortex-reflect-mvp-web.zip
├── index.html
└── src/
    ├── config/
    │   ├── constants.js
    │   ├── waves.json.js
    │   └── cards.json.js
    ├── core/
    │   ├── rng.js
    │   ├── math.js
    │   ├── pools.js
    │   ├── spatialHash.js
    │   ├── vortexPhysics.js
    │   ├── collisionCCD.js
    │   ├── enemyAI.js
    │   ├── bossPatterns.js
    │   ├── roguelite.js
    │   └── simulation.js
    ├── input/
    │   └── touchController.js
    ├── render/
    │   ├── spriteCache.js
    │   ├── renderer2D.js
    │   └── hudOverlay.js
    ├── audio/
    │   └── synthAudio.js
    ├── platform/
    │   └── sdkBridge.js
    └── main.js
```
*Lưu ý quan trọng:* Tệp `index.html` bắt buộc nằm ngay ở thư mục gốc của tệp ZIP, không được lồng vào thư mục cha bên trong ZIP.

### Lệnh Tạo Gói ZIP Đóng Gói Trực Tiếp
Từ thư mục gốc của kho lưu trữ:
```bash
zip -r vortex-reflect-mvp-web.zip index.html src/
```
Hoặc tải artifact trực tiếp từ luồng CI/CD GitHub Actions (`ci-pages.yml`).

---

## 2. Hướng dẫn Xuất bản lên itch.io

1. **Đăng nhập** tài khoản nhà phát triển trên [itch.io](https://itch.io).
2. Nhấn vào menu tài khoản chọn **Create new project**.
3. Điền thông tin cơ bản:
   - **Title:** `Vortex Reflect`
   - **Classification:** `Games`
   - **Kind of project:** Chọn `HTML` (You have a ZIP or HTML file that will be played in the browser).
4. Tải lên tệp ZIP:
   - Tại phần **Uploads**, nhấn **Upload files** và chọn `vortex-reflect-mvp-web.zip`.
   - Đánh dấu tích vào ô `This file will be played in the browser`.
5. Cấu hình khung hiển thị (Embed Options):
   - **Viewport dimensions:** `360` x `800` (hoặc bật `Auto-detect size`).
   - **Orientation:** Chọn `Portrait`.
   - Đánh dấu chọn `Mobile friendly` (hỗ trợ cử chỉ chạm màn hình).
   - Đánh dấu chọn `Automatically start on page load`.
   - Bật tùy chọn `Enable fullscreen button`.
6. Lưu và kiểm tra:
   - Đặt trạng thái là `Draft` hoặc `Restricted` để kiểm thử trải nghiệm vuốt chạm trực tiếp trên trình duyệt điện thoại di động.
   - Sau khi xác nhận vòng lặp 60/120 FPS hoạt động mượt mà, chuyển trạng thái sang `Public`.

---

## 3. Hướng dẫn Xuất bản lên CrazyGames (Basic Launch)

CrazyGames hỗ trợ các trò chơi HTML5 nhẹ, khởi động nhanh và tương thích hoàn hảo với thiết bị di động.

1. **Đăng ký / Đăng nhập** vào [CrazyGames Developer Portal](https://developer.crazygames.com).
2. Nhấn **Submit Game**:
   - **Game Title:** `Vortex Reflect`
   - **Platform:** `HTML5 (WebGL / Canvas)`
   - **Orientation:** `Portrait`
3. Tải lên gói tệp nguồn:
   - Chọn phương thức `ZIP upload` và tải lên `vortex-reflect-mvp-web.zip`.
4. Cấu hình SDK & Móc phần thưởng:
   - Tại bản phát hành MVP, hệ thống sử dụng cờ mặc định `CFG.SDK_HOOKS_ENABLED = false` trong `src/config/constants.js`. Mô-đun `src/platform/sdkBridge.js` đã tích hợp sẵn phương thức `gameplayStart()` và `gameplayStop()` tương thích hoàn toàn với CrazyGames SDK Lifecycle.
   - Khi CrazyGames QA yêu cầu chèn SDK ads:
     1. Bật thẻ SDK trong `<head>` của `index.html`:
        ```html
        <script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>
        ```
     2. Đổi `CFG.SDK_HOOKS_ENABLED = true` trong `src/config/constants.js`.
     3. `sdkBridge.js` sẽ tự kích hoạt `window.CrazyGames.SDK.ad.requestAd('rewarded')` cho `requestRevive` và `requestReroll`.
5. Kiểm thử Sandbox:
   - Sử dụng công cụ CrazyGames Sandbox để kiểm tra kích thước an toàn (`safe-area`), tốc độ khung hình và phản hồi khi tắt/bật tab (`visibilitychange`).

---

## 4. Hướng dẫn Xuất bản lên Poki

Poki yêu cầu tiêu chuẩn trải nghiệm người dùng cao, khởi động dưới 3 giây và phản hồi tức thì.

1. **Gửi trò chơi xét duyệt** qua [Poki for Developers](https://developers.poki.com).
2. Điền thông tin thông số kỹ thuật:
   - **Technology:** `HTML5 Canvas 2D Native ES Modules` (Zero dependencies, Zero bundle).
   - **Screen Orientation:** `Portrait`.
   - **Aspect Ratio:** `9:16` responsive.
3. Chuẩn bị bản thử nghiệm Poki Inspector:
   - Tải `vortex-reflect-mvp-web.zip` lên công cụ QA Inspector của Poki.
   - Kiểm tra chính sách nạp âm thanh Web Audio API: Vortex Reflect chỉ phát âm thanh sau cú chạm đầu tiên của người chơi thông qua `unlock()` trong `src/audio/synthAudio.js`, tuân thủ 100% chính sách Autoplay Policy của Poki.
4. Móc SDK Poki:
   - Cấu trúc `sdkBridge.js` được thiết kế sẵn cho vòng đời Poki:
     - `gameplayStart()` tương ứng `PokiSDK.gameplayStart()`.
     - `gameplayStop()` tương ứng `PokiSDK.gameplayStop()`.
     - Quảng cáo thưởng hồi sinh/đổi thẻ tương ứng `PokiSDK.rewardedBreak()`.

---

## 5. Danh Sách Kiểm Tra Cuối Cùng (Pre-flight Checklist)

Trước khi gửi gói `vortex-reflect-mvp-web.zip` lên bất kỳ cổng game nào, Kỹ sư Lõi cần xác nhận các tiêu chí sau:

- [x] **Kiểm thử tự động:** Chạy lệnh `node --test tests/core.test.js` đạt `1..33` pass 100% (không lỗi AssertionError, không lỗi hồi quy).
- [x] **Zero Cấp phát Rác (Zero-GC):** Toàn bộ thực thể chạy qua mảng tĩnh TypedArray SoA (`pools.js`), không tạo đối tượng `{}` hay mảng `[]` trong vòng lặp khung hình 60 Hz.
- [x] **Độ trễ cảm ứng & Vùng bấm:** Thao tác vuốt 1:1 mượt mà, bù trừ ngón cái `offsetY = -64px`, thẻ nâng cấp chuẩn vùng bấm `>= 48dp`.
- [x] **Chế độ Ngoại tuyến & Lưu trữ:** Tự động fallback vào bộ nhớ RAM khi `localStorage` bị chặn ở chế độ trình duyệt ẩn danh (`incognito/iframe sandbox`).
- [x] **Cờ gỡ lỗi mặc định:** Đảm bảo khi chạy bình thường không nạp Eruda hay PerfHUD; chỉ mở khi có tham số URL `?debug=true`.
