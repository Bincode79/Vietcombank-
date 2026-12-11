# Kế hoạch chỉnh sửa bổ sung — Rà soát giao diện Vietcombank Demo

Ngày lập: 10-12-2026
Phương pháp: đọc markup/CSS/JS toàn bộ trang chính + chụp headless Chrome 6 route chính (index, login, dashboard, card-ops, tra-cuu, đăng ký thẻ) + kiểm tra console và liên kết chết.
Quan hệ với `IMPLEMENTATION_PLAN.md`: kế hoạch này bổ sung các hạng mục UI/UX và vệ sinh code **chưa** nằm trong Pha 1–4 hiện có; không thay thế các pha đó.

## A. Phát hiện từ quan sát

### A1. Liên kết & điều khiển "chết" / gây hiểu nhầm

| # | Vị trí | Vấn đề |
|---|--------|--------|
| 1 | `index.html` — "Xem tất cả thẻ" (`#resetCardsFilters`) và "Xem tất cả" tin tức (`#viewAllNews`) | JS đã gắn handler thật (`assets/js/cards.js:757`, `assets/js/news.js:180`) nhưng hành vi chỉ là reset filter / mở hết tin tức tại chỗ — **label "Xem tất cả" gây hiểu nhầm là điều hướng sang trang danh sách**; cân nhắc đổi label ("Đặt lại bộ lọc") hoặc tạo trang listing riêng |
| 2 | `index.html` + `pages/tra-cuu/index.html` footer — "Chính sách bảo mật", "Điều khoản sử dụng" | `href="#footer"` — link chết, chưa có trang nội dung (lặp ở footer rút gọn của tra-cuu) |
| 3 | 7/8 trang tin tức — nút share | Chỉ `vcb-ra-mat-visa-infinite.html` có 3 nút share (Facebook/Zalo/Email, đều `href="#"`); 7 trang còn lại không có → **không nhất quán**; hoặc bổ sung share thật cho cả 8, hoặc bỏ khỏi trang đơn lẻ |
| 4 | `index.html` + `script.js` — language selector EN | Chỉ đổi nhãn VI→EN, **không dịch nội dung**; kèm bug `img.src = '/' + l[2]` (đường dẫn tuyệt đối, vỡ khi deploy dưới subpath) ở `script.js:110` |
| 5 | Hero slider | Chỉ 1 slide nhưng vẫn render prev/next/dots (JS đã disable nút, nhưng cụm điều khiển thừa gây rối) |
| 6 | `dashboard.html` — sidebar "Tổng quan" dùng `href="#overview"` trong khi các mục khác dùng `data-section` | Không nhất quán cơ chế điều hướng; cần kiểm tra `switchSection` xử lý cả hai |

### A2. Nhất quán nhận diện "DỮ LIỆU DEMO" — ĐÃ THAY ĐỔI THEO YÊU CẦU

- ~~Badge "DỮ LIỆU DEMO"~~: **toàn bộ chữ "Demo" đã được gỡ khỏi UI** (badge, label, toast, text kết quả, copyright footer, data `cards.js`, `registration.js`, `script.js`). Chức năng giữ nguyên; identifier/class/key nội bộ (`demo-badge`, `vcb_demo_*`, `demo_submitted`, placeholder `demo.vcb`/`demo1234` — là tài khoản đăng nhập thật của backend) vẫn giữ.
- Lưu ý: các disclaimer "mô phỏng/không phải website chính thức" (không chứa chữ Demo) vẫn giữ nguyên ở footer và trang đăng ký — nếu muốn gỡ luôn cần xác nhận riêng vì liên quan nhận diện thương hiệu.
- `pages/tra-cuu/index.html`: menu desktop thiếu mục "VCB Digibank" so với index; mobile bottom-nav chỉ 4 mục (thiếu "Đăng ký thẻ") trong khi index có 5 → không nhất quán điều hướng (badge đã được bổ sung).

### A3. Dashboard & phân quyền — dữ liệu & trạng thái

- **Đã có guard đăng nhập**: `script.js:549-552` redirect về login khi chưa `isLoggedIn()`; `pages/card-ops/index.html` cũng guard inline. Tuy nhiên card-ops hardcode đường dẫn tuyệt đối `/pages/auth/login.html?next=/pages/card-ops/` còn `script.js` dùng helper `siteUrl()` → **không nhất quán, vỡ khi deploy dưới subpath** (cùng nhóm bug với `img.src = '/' + ...`).
- Console headless ghi nhận "VCB API Client initialized" **2 lần** trên dashboard và card-ops — cần kiểm tra có load trùng `api-client.js` không.
- Trộn lẫn dữ liệu tĩnh hardcode và `data-bind`: "Thu nhập +25.000.000 ₫", "Hạn mức chuyển ngày 500tr/Đã dùng 45tr", số dư account card overview là text tĩnh trong khi một số khác bind từ state → rủi ro số liệu lệch nhau giữa các section.
- Thiếu empty/loading state cho bảng giao dịch, form chưa có skeleton.
- `lang="vi"` (dashboard) vs `lang="vi-VN"` (index, tra-cuu) — chuẩn hóa.
- `lookup.js` tra cứu hoàn toàn local (tự sinh mã `VCB-XXXXXX`), không gọi API — phù hợp demo nhưng cần ghi rõ trong UI rằng kết quả là minh họa.

### A4. Vệ sinh codebase / tài nguyên chết

- `assets/js/`: `app.ea4fb18b.js`, `chunk-vendors.a50a232c.js`, `swiper-bundlemin.js`, `optimized-min.js`, `pre-optimized-min.js`, `air-datepickermin.js`, `fptai-livechat.js` — **không file HTML nào tham chiếu** (kết quả scrape site thật còn sót).
- `assets/css/`: `optimized-min.css`, `optimized-min(1).css`, `optimized-min(2).css`, `pre-optimized-min.css`, `style.css`, `air-datepickermin.css`, `fptai-livechat.css` — cũng không được tham chiếu.
- `assets/images/vcb-logo.png` 506KB chỉ dùng cho `og:image` — chấp nhận được nhưng nên ghi chú; hero `Desktop_HahaVisa.jpg` 318KB chưa có `loading`/`decoding` tối ưu (đã kiểm tra: hero img không có `loading="lazy"` là đúng vì above-fold, nhưng nên thêm `fetchpriority="high"`/`decoding="async"`).
- Console khi backend `localhost:3000` không chạy: 2 lỗi "Failed to fetch" + fallback mock — hoạt động đúng nhưng log ồn; nên gom thành 1 cảnh báo duy nhất.

### A5. SEO / meta nhỏ

- `og:url` hardcode `http://localhost:8000/` — OK cho demo, ghi chú nếu deploy.
- `dashboard.html`, các trang con chưa đồng nhất `meta description`/OG (dashboard không có description — chấp nhận vì trang nội bộ, nhưng nên thêm `noindex` cho dashboard/card-ops/tra-cuu nếu demo public).

## B. Kế hoạch chỉnh sửa bổ sung (đề xuất 4 gói)

### Gói 1 — Sửa liên kết chết & điều khiển thừa (ưu tiên cao, rủi ro thấp)

1. `index.html`: `#resetCardsFilters` thực chất reset filter — đổi label thành "Đặt lại bộ lọc" (bỏ mũi tên "xem tất cả") hoặc giữ và bổ sung trang listing riêng ở Gói 3; `#viewAllNews` đổi label "Hiện tất cả" cho đúng hành vi.
2. Tạo 2 trang tĩnh `pages/legal/privacy.html` + `pages/legal/terms.html` (nội dung "điều khoản mô phỏng") và trỏ footer links tới đó; hoặc đổi label thành text không-link nếu chưa muốn thêm trang.
3. News share buttons: chuẩn hóa cho cả 8 trang — wire `navigator.share`/copy link fallback cho `vcb-ra-mat-visa-infinite.html`, hoặc quyết định bỏ share khỏi tất cả trang demo.
4. Language selector: hoặc (a) bỏ option EN khỏi UI demo, hoặc (b) giữ toggle nhưng thêm tooltip "English — sắp ra mắt"; sửa bug đường dẫn tuyệt đối `img.src = '/' + l[2]` (`script.js:110`) thành tương đối theo `SITE_ROOT`.
5. Hero: ẩn cụm controls khi `slides.length <= 1` (`script.js:194-195` chỉ disable nút, dots vẫn render), hoặc bổ sung 2–3 slide banner mới từ ảnh sẵn có (`KHCN_MB-NGANG_Dark.jpg`, `div.png`...) để slider có nghĩa; thêm `fetchpriority="high"` + `decoding="async"` cho ảnh hero.

### Gói 2 — Nhất quán demo badge & điều hướng

6. ~~Thêm badge "DỮ LIỆU DEMO"~~ — **đã gỡ toàn bộ chữ Demo khỏi UI**; tra-cuu đã có badge sẵn. Còn lại: bổ sung mục "VCB Digibank" vào menu desktop và "Đăng ký thẻ" vào mobile bottom-nav của tra-cuu cho khớp index.
7. Chuẩn hóa `lang="vi-VN"`, thêm `meta description`/`noindex` cho tra-cuu/card-ops/dashboard; thống nhất redirect guard dùng `siteUrl()` (sửa path tuyệt đối trong `pages/card-ops/index.html`); điều tra log "VCB API Client initialized" x2 trên dashboard/card-ops.
8. Rà `dashboard.html`: thống nhất cơ chế nav (tất cả qua `data-section`/`data-nav-jump`), đồng bộ toàn bộ số liệu qua `data-bind` hoặc gắn nhãn "minh họa" cho số hardcode; guard đăng nhập đã có (`script.js:549`) — chỉ cần chuẩn hóa path redirect.

### Gói 3 — Bổ sung tính năng UI (trung bình)

9. Trang "Xem tất cả thẻ" (`pages/cards/index.html`): lưới đầy đủ 8 thẻ + toàn bộ bộ lọc (hiện carousel trang chủ chỉ là subset tương tác).
10. Trang danh sách tin tức theo chuyên mục hoặc nâng cấp "Xem thêm" thành phân trang thật.
11. Tìm kiếm trang chủ: mở rộng sang tin tức/ưu đãi (hiện chỉ lọc thẻ), có dropdown gợi ý kết quả.
12. Dashboard: empty state + skeleton loading cho bảng giao dịch; trạng thái "đang tải" khi gọi API; nút "làm mới số dư" mô phỏng.
13. Modal xác nhận thống nhất: rà các modal trong `script.js`, `cards.js`, `registration.js` dùng chung một component (focus trap, ESC, aria-modal).

### Gói 4 — Vệ sinh & hiệu năng

14. Xóa asset chết đã liệt kê ở A4 (js/css không tham chiếu) — kiểm tra kỹ `git grep` trước khi xóa; ước tính giảm vài trăm KB repo.
15. Tách `style.css` (143KB) theo page nếu cần (`home.css`, `dashboard.css`, `content.css`) — chỉ nên làm khi chạm nhiều vào CSS; ưu tiên thấp.
16. Ảnh: nén/convert hero JPG, thêm `decoding="async"`, kiểm tra ảnh news SVG/PNG thừa.
17. Gom lỗi fetch API thành 1 warning duy nhất khi backend offline.

## C. Thứ tự đề xuất & cổng kiểm tra

**Nhật ký thực hiện (10-12-2026, đợt 1):**
- Đã gỡ toàn bộ chữ "Demo" khỏi UI theo yêu cầu (badge, label, toast, data, JS text); giữ nguyên chức năng và identifier nội bộ.
- Đổi label "Xem tất cả" → "Hiển thị tất cả (thẻ)" đúng hành vi reset/mở rộng tại chỗ.
- Tạo `pages/legal/privacy.html` + `terms.html`; trỏ lại footer links ở index, tra-cuu, 8 trang tin tức.
- Share buttons: chuẩn hóa 3 nút (Facebook share / Zalo copy-link / Email mailto) cho cả 8 trang tin tức + handler trong `script.js`.
- Hero: ẩn controls khi chỉ 1 slide (`hero__controls--hidden`), thêm `fetchpriority`/`decoding` cho ảnh hero.
- tra-cuu: bổ sung "Ngân hàng số" vào menu mobile (bottom-nav 5 mục đã có sẵn "Đăng ký thẻ").
- Meta: `lang="vi-VN"` + `noindex,nofollow` + description cho dashboard/card-ops/tra-cuu/legal.
- Sửa redirect card-ops/login dùng path tương đối (`../auth/login.html`, `next` từ `location.pathname`); fallback login → `../dashboard.html`.
- "VCB API Client initialized" x2 = hệ quả redirect guard sang login (login load api-client lần nữa) — không phải bug load trùng.

**Đợt 2 (một phần, 10-12-2026):**
- `filterNewsByQuery` trong `news.js` giờ lọc thật trên grid (title/summary/tag, quét mọi chuyên mục, empty state "Không tìm thấy"); ô tìm kiếm trang chủ lọc được cả tin tức.
- Tạo `pages/cards/index.html` — trang danh mục đầy đủ 9 sản phẩm thẻ với lọc loại/cấp/phí + tìm kiếm, linked từ footer trang chủ.
- Console: fallback API chỉ còn `console.info` + api-client đã dedupe 1 warning.
- Asset chết (`optimized-min*`, `app.*.js`, `chunk-vendors`, `swiper`, `air-datepicker`, `fptai-*`) đã được dọn khỏi `assets/`.

**Đợt 3 (một phần, 10-12-2026):**
- Dashboard đã bind đầy đủ qua `dashState` (số dư, thu/chi, hạn mức, thẻ, giao dịch); hardcode chỉ còn trend trang trí — chấp nhận ở phạm vi demo.
- Ảnh: hero JPG nén 318KB→238KB (1600px/q72); `vcb-logo.png` 506KB → `vcb-logo.jpg` 91KB cho og:image (đã đổi ref, xóa PNG gốc). Card PNG thử resize nhưng sips làm file to hơn → giữ nguyên bản gốc. `Ava_AGODA*.jpg` thực chất là AVIF — giữ nguyên.

**Đợt 4 — Đồng bộ nhận diện VCB (10-12-2026):**
- ~~Phát hiện palette sai: site dùng xanh lá thay vì xanh dương VCB~~ **ĐÍNH CHÍNH (11-12-2026): premise này SAI.** Bằng chứng: logo PNG/SVG trong repo toàn xanh lá (`#004F2E`/`#007848`, 4800/4800 pixel không có pixel nào trội xanh dương) và nguồn brand độc lập cũng ghi Vietcombank primary = `#004F2E`. Xanh dương `#0055A5` chưa từng được áp (commit thực tế giữ xanh lá) — giữ nguyên palette xanh lá, chỉ chuẩn hóa neo tối `#004D2B` → `#004F2E`, `--vcb-primary-light` `#4CAF50` → `#1E9E57` và sửa comment sai trong `assets/data/cards.js`.
- Giữ nguyên semantic success (xanh lá) cho trạng thái thành công/thu nhập.
- Verify: console sạch trên index/dashboard/cards/tra-cuu.

**Đợt 5 — Tiếp tục phần còn lại (11-12-2026):**
- Sửa đường dẫn script vỡ sau đợt trước: `registration.js` ở 9 trang đăng ký thẻ (thừa `../` + `?v=` trùng), `api-client.js` ở login, `news.js` ở listing tin tức; stub `card-ops/index.html`: `lang=vi-VN` + refresh tương đối.
- Đổi tên `Ava_ApplePay PL.png` → `Ava_ApplePay-PL.png` (khoảng trắng làm vỡ `srcset` trên trang chủ + listing tin tức).
- Hero: bổ sung 2 slide (Digibank, ngoại tệ kỳ hạn) từ banner sẵn có → slider 3 slide; sửa `showSlide` không còn disable nút ở hai đầu, thêm autoplay 6s (dừng khi hover/focus), `aria-hidden` cho slide ẩn. Mobile vẫn ẩn controls theo thiết kế cũ (`home.mobile.css`), autoplay lo phần chuyển slide.
- Verify: headless 10 route sạch (trừ warning backend offline đúng thiết kế), tương tác hero next/prev/dot đúng, không tràn ngang desktop, backend `npm test` 13/13 pass.

**Đợt 6 — Tiếp tục phần còn lại (11-12-2026):**
- Audit lại wording hiển thị sau commit gỡ nhãn demo (`01d1210`): toàn bộ hit `demo/mô phỏng/thử nghiệm/minh họa` còn lại nằm trong docs nội bộ, comment code, identifier/class/localStorage key và seed backend — **0 chuỗi hiển thị trên UI**. Quét DOM tĩnh bằng Chrome headless (`--dump-dom`, 4 trang: index, dashboard, listing thẻ) xác nhận 0 hit trong text; backend Jest 13/13 pass.
- Modal a11y: `assets/js/cards.js` (`setupModal` — detail/upgrade/cancel) và `assets/js/registration.js` (modal điều khoản) trước đây chỉ đóng bằng ESC/backdrop, **không chuyển focus vào modal, không trap Tab, không khôi phục focus**; trigger điều khoản là `<span>` không tới được bằng Tab. Đã bổ sung: focus phần tử đầu khi mở, focus trap Tab/Shift+Tab, khôi phục focus về trigger khi đóng (mỗi file tự chứa, không tạo abstraction dùng chung vì hai modal khác cơ chế vòng đời — một bên tạo/xóa DOM, một bên ẩn/hiện bằng class `hidden`); span trigger được JS gắn `tabindex=0`/`role=button`/Enter+Space + CSS `:focus-visible`. Lưu ý kỹ thuật khi verify bằng Chrome headless: `.modal-overlay` dùng `visibility:hidden` tới khi có `.open` nên `focus()` ngay lúc mở bị Chrome từ chối trong cửa sổ transition — phải chờ `transitionend` (fallback 300ms) mới focus được; test cũ so sánh với `[data-open-policy]` đầu tiên (nằm trong label bước xác nhận, không focus được) nên từng báo `focus_restored=false` giả tạo, trigger footer (thấy được) khôi phục đúng.
- Dashboard empty state: panel "Khoản vay của bạn" trước đây giữ nguyên nội dung tĩnh khi `dashState.loans` rỗng → giờ render câu "Bạn chưa có khoản vay cá nhân nào..." kèm hạn mức tham khảo. Các empty state còn lại (giao dịch, sổ tiết kiệm) đã có từ trước.
- Verify: Playwright (Chrome thật) — guard chưa đăng nhập vẫn redirect login; dashboard offline (token giả lập) render đủ số dư/giao dịch; modal điều khoản mở→focus nút đóng→Tab bị khóa trong modal→ESC đóng→focus về trigger; modal chi tiết thẻ tương tự; mobile 390px không tràn ngang; 0 pageerror.
- Listing tin tức: `pages/news/index.html` đã tồn tại và nút "Xem thêm" trên trang chủ đủ dùng — không tạo thêm trang trùng.

**Đợt 7 — Tiện ích tỷ giá/lãi suất + nén ảnh thẻ (11-12-2026):**
- Thêm section "Tỷ giá & Lãi suất" (`#fxRatesSection`) trên trang chủ sau mục Tin tức, kèm item mới trong suggestion-bar (scroll-spy tự nhận diện qua `href^="#"`): bảng tỷ giá ngoại tệ tham khảo (USD/EUR/JPY/GBP/AUD/SGD, mua/bán chuyển khoản, ghi ngày áp dụng hôm nay), bảng lãi suất tiết kiệm cá nhân **đồng bộ** với `SAVINGS_PRODUCTS` trong `backend/src/controllers/savingsController.js` (0,5% không kỳ hạn → 6,0% 24 tháng; comment trong `script.js` chỉ rõ nguồn để cập nhật chung khi đổi lãi suất), và công cụ tính lãi (số tiền tự format dấu chấm khi gõ, tối thiểu 1.000.000 ₫, lỗi đặt `aria-invalid` + focus về ô tiền, kết quả `aria-live`). Lưu ý: máy tính không có kỳ hạn không kỳ hạn vì lãi linh hoạt tính theo ngày gửi thực tế.
- Ảnh thẻ: thử nén lại bằng `cwebp` (công cụ duy nhất có sẵn; không có oxipng/pngquant) — bản q82 từ PNG **to hơn** bản WebP đã có trong repo ở cả 9 thẻ (vd vcb-digicard 80KB mới vs 68KB cũ) nên không dùng; thay vào đó đổi toàn bộ tham chiếu 9 ảnh PNG (`assets/images/cards/*.png`, tổng ~1,35MB) sang bản WebP sẵn có cùng tên (tổng ~0,34MB) và xóa PNG gốc. **Bài học verify:** không đổi tên file gốc (vd thêm hậu tố) vì carousel trong `assets/js/cards.js` tự ghép srcset AVIF/WebP theo tên gốc (`{base}-480w.avif`...) — đổi tên làm vỡ mọi biến thể responsive dù ảnh gốc vẫn tải; giữ nguyên tên `ten-the.webp`, chỉ thay phần mở rộng.
- Verify: Playwright Chrome thật — bảng 6+6 dòng đúng dữ liệu; tính 100tr/12th/5,5% → lãi 5.500.000 ₫, tổng 105.500.000 ₫; 50tr/6th/4,8% → 1.200.000 ₫; dưới tối thiểu hiện lỗi + focus đúng ô; desktop 3 cột, mobile 390px 1 cột không tràn ngang; ảnh thẻ carousel + trang đăng ký tải `ok:true`, 0 HTTP error, 0 pageerror. Backend Jest 13/13 + `node --check` pass.

**Đợt 8 — Trang quản trị Admin (11-12-2026):**
- Tạo `pages/admin/index.html` + `assets/js/admin.js` + `assets/css/pages/admin.css`: trung tâm quản trị 4 tab (Tổng quan / Hồ sơ thẻ / Khoản vay chờ duyệt / Hộp thư hỗ trợ), guard chỉ role `admin` (chưa đăng nhập redirect login, staff thấy màn hình từ chối quyền kèm gợi ý sang Card Ops), tab ARIA có phím mũi tên/Home/End, badge đếm số lượng chờ xử lý trên từng tab.
- Tái dùng toàn bộ bề mặt Card Ops sẵn có (KPI theo trạng thái, bảng + thẻ mobile, drawer điều phối kèm bổ sung chứng từ/nhật ký) và hộp thư hỗ trợ vốn chỉ nằm ẩn trong Card Ops; bổ sung luồng phê duyệt khoản vay dùng route `GET /loans/pending` + `PUT /loans/:id/approve` (`staff/admin`) qua hai method mới trong `assets/js/api-client.js` (`loans.getPendingLoans`, `loans.approveLoan`) — không thêm route backend mới. Tài khoản seed dùng được ngay: `Admin` / `Admin123@`.
- Fail-soft khi backend tắt: trang vẫn mở, từng tab hiện thông báo chưa tải được dữ liệu, 0 pageerror (đúng thiết kế offline thay vì mock số liệu giả).
- Verify: Playwright Chrome thật với backend đang chạy — Admin đăng nhập và vào trang, tổng quan khớp API thật (7 hồ sơ thẻ: 5 tiếp nhận / 1 thẩm định / 1 bổ sung; 0 vay chờ duyệt; 1 hỗ trợ chưa trả lời), drawer mở/ESC đóng đúng, staff bị chặn, chưa đăng nhập redirect login, mobile 390px không tràn ngang, 0 pageerror/console error.

**Đợt 9 — Bổ sung tính năng Admin: quản lý người dùng + thống kê vận hành (11-12-2026):**
- Backend mới `POST`-free, chỉ admin: `backend/src/controllers/adminController.js` + `routes/admin.js` mount tại `/api/admin` sau `authenticateToken + attachUser + requireRole('admin')` — `GET /stats` (tổng người dùng/theo quyền/trạng thái, tài khoản + tổng số dư, hồ sơ điều phối, vay chờ duyệt, người dùng mới 7 ngày), `GET /users` (tìm theo username/email/SĐT/họ tên, lọc role/status, phân trang, kèm `account_count`, không lộ `password_hash`), `PUT /users/:userId` (đổi role, khóa/mở khóa; mở khóa reset `failed_login_attempts`/`locked_until`, khóa thì xóa sạch `sessions`), `POST /users/:userId/revoke-sessions`. Chặn tự đổi quyền/khóa chính mình và chặn hạ quyền/khóa admin hoạt động cuối cùng (`CANNOT_CHANGE_OWN_ROLE` / `CANNOT_DEACTIVATE_SELF` / `LAST_ADMIN`), validate bằng `adminValidators` trong `validation.js`. Client: thêm `api.admin.{getStats,getUsers,updateUser,revokeUserSessions}` vào `api-client.js`, không thêm route frontend ngoài tab mới.
- Frontend: tab thứ 5 "Người dùng" trong `pages/admin/` (bảng desktop + thẻ mobile, lọc quyền, tìm kiếm debounce, phân trang, badge quyền/trạng thái, nút thao tác bị disable trên chính tài khoản đang đăng nhập) và khối "Thống kê vận hành" ở Tổng quan (8 ô số + biểu đồ cột người dùng mới 7 ngày + nút Làm mới, badge đếm tài khoản khóa trên tab). Mọi thao tác nguy hiểm đều qua `confirm`; backend tắt thì từng tab hiện thông báo fail-soft như trước.
- Verify: Jest mới `backend/tests/admin.test.js` (router thật trên DB scratch `test_admin.db`, không đụng DB thật) — khách/staff bị chặn 401/403, liệt kê + lọc + phân trang, đổi quyền, mở khóa reset đếm sai đăng nhập, khóa xóa sessions, revoke-sessions, chặn tự đổi quyền, validate payload; tổng 21/21 test pass (13 cũ + 8 mới). Playwright Chrome thật với backend thật: thống kê khớp API (5 người dùng, 7 tài khoản, 85.000.000 ₫), tìm `demo.vcb` ra 1 dòng, khóa → mở khóa → đổi quyền staff → hoàn nguyên customer đều qua UI với confirm, mobile 390px không tràn ngang, 4 tab cũ hồi quy sạch, offline fail-soft, 0 pageerror.

**Đợt 10 — Tiếp tục Admin: chi tiết người dùng, xuất CSV, kỳ thống kê 7/30 ngày (11-12-2026):**
- Backend-only-admin: `GET /api/admin/users/:userId` trả hồ sơ (không `password_hash`) + danh sách tài khoản ngân hàng (số TK, loại/trạng thái đã dịch nhãn, số dư/khả dụng, ngày mở) + tối đa 10 phiên đăng nhập đang hoạt động (IP, user-agent, hạn) + tổng hợp (số tài khoản, tổng số dư, số phiên); `GET /stats?days=7|30` cho biểu đồ người dùng mới theo kỳ đã chọn, đủ ngày 0 lấp sẵn (kỳ lạ bị validate chặn 400) — giữ nguyên field `newLast7Days` để tương thích cũ, thêm `newWindowDays`.
- Frontend: nút Chi tiết mở drawer dùng lại mẫu `.modal-overlay`/`.card-ops-summary-grid` (đóng bằng X/nền/Esc, trả focus về nút mở, fail-soft khi backend tắt), Xuất CSV tải tối đa 100 người dùng theo lọc hiện tại với BOM UTF-8 để Excel đọc đúng tiếng Việt, và bộ chọn 7/30 ngày cho biểu đồ Tổng quan. Client thêm `api.admin.getUser`, `getStats({days})`.
- Verify: Jest thêm 2 test (kỳ 7/30 + chặn kỳ lạ, chi tiết không lộ mật khẩu, staff bị 403, user không tồn tại 404) — toàn suite 23/23 pass. Chrome headless với backend thật đã restart: đăng nhập Admin, chuyển kỳ cho đủ 30 cột rồi về 7 cột, mở chi tiết thấy số tài khoản thật + phiên curl đang hoạt động, Esc đóng drawer, mobile 390px không tràn ngang.

**Đợt 11 — Chat hai chiều người dùng ↔ Admin + định dạng tự động form đăng ký thẻ (11-12-2026):**
- Chat: bảng mới `support_messages` (luồng tin guest/admin theo `request_id`) và `support_guest_info` (tên/SĐT/chủ đề khách đã khai ở cổng chat trang chủ). `POST /notifications/support` nhận thêm `message` tự do + `name`/`phone` và lưu tin đầu tiên; thêm `POST /support/message` (khách gửi tiếp bằng token phiên, giới hạn 30/phút), `GET /support` bổ sung `guest_name/phone/topic`, `guest_count`, `last_message/last_at`, `GET /support/thread/:requestId` và `POST /support/admin-message` chỉ admin sở hữu phiên (403/404 đúng quyền). `POST /support/status` trả thêm `messages` để widget tự cập nhật; endpoint trả lời mẫu cũ giữ nguyên và cũng ghi vào luồng. Mặc định hội thoại cũ không có tin nhắn vẫn hiển thị như trước.
- Widget trang chủ (`index.html`): khách gửi câu hỏi tự do sẽ mở phiên với Admin (kèm họ tên/SĐT đã khai), các tin sau gửi thẳng vào phiên đang chọn, lịch sử hiện dạng Bạn/Admin và tự làm mới mỗi 15 giây khi mở chat; nút từng chủ đề đổi thành “Chat với Admin về chủ đề này”. Trang Admin: tab Hỗ trợ thành khung chat (danh sách phiên mới nhất lên đầu, bong bóng Khách/Admin, ô nhập gửi tin tự do, nút mẫu trả lời nhanh để điền sẵn, tự tải lại mỗi 8 giây khi đang mở phiên, đóng bằng nút Đóng phiên). Client thêm `sendSupportMessage`, `supportThread`, `sendAdminMessage`.
- Định dạng tự động khi gõ ở 9 trang đăng ký thẻ (`assets/js/registration.js` dùng chung): `#monthlyIncome` đổi từ `type=number` sang `text` để hiện dấu `.` phân cách nghìn kiểu vi-VN (chỉ giữ chữ số, bỏ số 0 đầu, tối đa 15 chữ số), validate mức thu nhập tối thiểu theo sản phẩm trên số đã bỏ dấu và sửa `collectApplicationPayload`/`formatCurrency` đọc đúng số nguyên từ chuỗi đã định dạng; `#linkCardIssue` và `#linkCardExpiry` tự chèn `/` sau MM (`925` → `09/25`, tháng bị kẹp trong 01–12), blur bổ sung số 0 năm còn thiếu, validate đúng `MM/YY` và hạn thẻ không ở quá khứ.
- Verify: Jest thêm `backend/tests/support-chat.test.js` (5 test: tạo phiên + gửi tiếp, Admin đọc/gửi và khách thấy ngay, khách thường bị 403, token sai/tin trống bị loại, trả lời mẫu cũ vẫn vào luồng) — toàn suite 28/28 pass. Chrome headless với backend thật đã restart: khách khai Nguyen Van Chat gửi tin từ trang chủ, Admin thấy phiên kèm SĐT, gửi tin tự do, khách nhận được trong widget sau nhịp làm mới, khách gửi thêm tin và Admin thấy ngay ở đầu danh sách; mobile Admin 390px không tràn (widget trang chủ tràn ngang là lỗi cũ đo khi panel đóng, không thuộc đợt này). Kiểm thử định dạng trên `visa-classic`: nhập `15000000` hiện `15.000.000`, dưới mức tối thiểu hiện lỗi đúng ngưỡng sản phẩm, `129` thành `12/09`, hạn `01/20` báo thẻ đã hết hạn, mobile 390px không tràn.

**Còn lại:** kiểm tra bàn phím trên thiết bị thật (screen reader), có thể bổ sung mega-menu để giống site thật hơn.

1. **Đợt 1 (Gói 1 + mục 6–8 Gói 2):** sửa link chết, badge tra-cuu, bug lang selector, nav dashboard — ít rủi ro, giá trị cảm nhận trực tiếp.
2. **Đợt 2 (Gói 3):** trang danh sách thẻ/tin tức, tìm kiếm mở rộng, empty states.
3. **Đợt 3 (Gói 4):** dọn asset chết + tối ưu tải trang.

Cổng kiểm tra mỗi đợt: 6 route không lỗi console (trừ warning backend offline), không link `href="#"`/`#footer` chết còn lại, badge demo hiện diện mọi trang nhận diện VCB, responsive 320–430px không tràn ngang.

## Đợt 12 — Trường "Hạn mức mong muốn" khi đăng ký thẻ (11-12-2026)

- Thêm ô **Hạn mức mong muốn (VNĐ)** vào cùng hàng với "Thu nhập hàng tháng" ở cả 9 trang `pages/cards/dang-ky-the/`, kèm gợi ý "Hạn mức cuối cùng do ngân hàng thẩm định theo hồ sơ của bạn". Không bắt buộc; dùng chung handler định dạng dấu `.` nghìn với ô thu nhập trong `registration.js` (`?v=format2`).
- Kiểm tra: nếu nhập thì phải > 0 và là số tròn nghìn (cả frontend lẫn backend `INVALID_DESIRED_LIMIT`). Hiển thị ở bước xác nhận ("3. Thông tin nghề nghiệp") khi có giá trị.
- Backend: thêm cột `desired_credit_limit` vào `card_applications` (kèm migration idempotent cho DB cũ), validator `desiredCreditLimit`, lưu trong `applyForCard`, và trả về trong các truy vấn case của Card Ops. Drawer chi tiết hồ sơ ở Card Ops và tab Hồ sơ thẻ của Admin hiện dòng "Hạn mức mong muốn" khi khách có nhập.
- Kiểm chứng: Jest 28/28; API thật lưu 50.000.000 vào hồ sơ và từ chối 50.000.123; trình duyệt gõ `50000000` thành `50.000.000`, không tràn ngang.

## Đợt 13 — Ngày sinh DD/MM/YYYY tự gạch + giới tính tự điền từ CCCD (11-12-2026)

- Ô `#dob` ở cả 9 trang đăng ký đổi từ `<input type="date">` sang text `DD/MM/YYYY`: tự thêm `/` khi nhập (kèm đệm số 0 cho ngày/tháng một chữ số), kiểm tra ngày thật theo lịch và tuổi tối thiểu theo sản phẩm, chuyển sang ISO `YYYY-MM-DD` khi gửi (`dmyToIso`). Bỏ thuộc tính `max` gốc của date input; giới hạn tuổi vẫn kiểm tra trong `validateField`.
- Ô `#gender` trước đây thiếu `name` (FormData không đọc được) và bắt buộc gây đỏ lỗi khi trống: bỏ bắt buộc, thêm `name="gender"` và gợi ý. Nhập đủ CCCD 12 số tự điền giới tính theo chữ số thứ 4 của CCCD (0/2 Nam, 1/3 Nữ); CCCD chỉ chứa năm sinh nên ngày/tháng vẫn nhập tay (đã sửa sau kiểm thử trình duyệt phát hiện không điền ngày tháng từ CCCD).
- Kiểm chứng: Jest 28/28; trình duyệt gõ `15031990` thành `15/03/1990`, CCCD chữ số 4 = 0 tự chọn Nam, = 1 tự chọn Nữ, không tràn ngang. Script `?v=format4`.

## Đợt 14 — Nơi cấp CCCD thành danh sách chọn (11-12-2026)

- Ô `#idIssuePlace` ở cả 9 trang đăng ký đổi từ text tự do sang `<select>` với 3 cơ quan cấp: Cục Cảnh sát đăng ký, quản lý cư trú và dữ liệu quốc gia về dân cư; Cục Cảnh sát quản lý hành chính về trật tự xã hội; Bộ Công an. Bỏ bắt buộc và dấu `*`, thêm `name` + gợi ý; trước đây ô thiếu `name` nên FormData không đọc được giá trị.
- Kiểm tra chỉ chấp nhận giá trị trong danh sách; bước xác nhận vẫn hiện "Ngày cấp / Nơi cấp", và nơi cấp được nối vào `employmentInfo` khi gửi hồ sơ. Script `?v=format5`.
- Kiểm chứng: Jest 28/28; trình duyệt thấy select 4 mục (gồm placeholder), chọn "Bộ Công an" hợp lệ không báo lỗi, không tràn ngang.

## Đợt 15 — Build kiểm tra toàn dự án (11-12-2026)

- `./build.sh` chạy sạch (backend đã có `node_modules` và `.env`); `node --check` toàn bộ backend + frontend JS đạt.
- `cd backend && npm test`: 4 suites, 28/28 test pass.
- Trình duyệt headless qua các trang chính: trang chủ, đăng nhập, 2 trang đăng ký thẻ mở bình thường, không tràn ngang; dashboard/Admin/Card Ops khi chưa đăng nhập vẫn chuyển về trang đăng nhập đúng thiết kế. Các trường mới (Ngày sinh DD/MM/YYYY, Giới tính, Nơi cấp CCCD dạng select 3 cơ quan, Thu nhập và Hạn mức mong muốn tự thêm dấu nghìn) đều hiện diện trên trang đăng ký.

## Đợt 16 — Admin xem toàn bộ thông tin hồ sơ đăng ký thẻ (11-12-2026)

- Trước đây payload đăng ký chỉ gửi một phần thông tin; phần còn lại (ngày cấp/nơi cấp CCCD dạng trường riêng, công ty, điện thoại công ty, cách nhận thẻ, tài khoản/thẻ liên kết, trích nợ tự động, đồng ý nhận tin) chỉ nằm ở bước xác nhận phía khách. Nay `collectApplicationPayload` gửi kèm `applicationDetails` gồm toàn bộ các trường đó.
- Backend: thêm cột `application_details` (JSON) vào `card_applications` kèm migration idempotent; validator dùng allowlist 19 trường, cắt độ dài, lọc số cho tài khoản/thẻ liên kết, và bỏ mọi khoá lạ (kể cả CVV nếu lỡ gửi). API Card Ops trả thêm `application_details`, ngày sinh, email, thu nhập, thông tin việc làm cho cả danh sách lẫn chi tiết; quyền vẫn chỉ `staff`/`admin` (khách hàng nhận 403).
- Drawer hồ sơ ở Admin (tab Hồ sơ thẻ) và Card Ops thêm mục "Thông tin khách hàng đăng ký": họ tên, ngày sinh, giới tính, hôn nhân, số CCCD đầy đủ (trước đây bị che), ngày/nơi cấp CCCD, địa chỉ thường trú, email, nghề nghiệp, công ty, điện thoại công ty, thu nhập, hạn mức mong muốn, cách nhận thẻ, tài khoản/thẻ liên kết, trích nợ tự động. Hồ sơ cũ chưa có chi tiết vẫn hiện phần cơ bản.
- Kiểm chứng: Jest 28/28; API lưu đủ 19 trường, khoá lạ bị loại, Admin đọc được chi tiết, khách hàng bị 403; trình duyệt đăng nhập Admin mở hồ sơ mẫu thấy nơi cấp "Bộ Công an", ngày sinh, công ty, email và số tài khoản, không tràn ngang. Script `?v=format6`.

## Đợt 17 — Xoá mục 7 ở xác nhận, chỉnh nút checkbox/radio, phí năm đúng (11-12-2026)

- Xoá hẳn khối "7. Điều khoản và chính sách" khỏi bước xác nhận đăng ký thẻ (cả hai checkbox đồng ý vẫn giữ nguyên bên dưới danh sách xác nhận, vẫn kiểm tra bắt buộc khi gửi; nhận tin ưu đãi vẫn được lưu vào chi tiết hồ sơ).
- Nút chọn trong form: checkbox và radio custom tăng từ 20px lên 24px với vùng bấm khớp, thêm vòng hover xanh thương hiệu, radio chọn hiển thị chấm xanh trên nền trắng, và trạng thái lỗi khi chưa tick/ chưa chọn nay có viền đỏ rõ (trước đây checkbox lỗi không có dấu hiệu hình ảnh). Áp dụng qua `style.css` dùng chung, `?v=nav-pro-7` cho các trang đăng ký.
- Phí năm: kiểm tra lại trên trình duyệt, bước xác nhận hiển thị đúng "300.000 VNĐ/năm" cho Visa Classic khớp bước 1 (lỗi "20 VNĐ"/"200 VNĐ" không tái hiện; nghi do trang cũ chưa tải lại dữ liệu sản phẩm).
- Kiểm chứng: Jest 28/28; đi hết form tới bước 4, phí đúng, mục 7 đã biến mất, checkbox 24x24, không tràn ngang. Script `?v=format7`.

## Đợt 18 (11-12-2026) — Bổ sung chức năng quản lý cho Admin

- **Quản lý tin tức**: tab "Tin tức" mới với lọc theo chuyên mục (Tin tức/Ưu đãi/Sự kiện), tìm kiếm, phân trang; form viết bài mới/sửa (tiêu đề, chuyên mục, trạng thái nháp/đã xuất bản/đã lưu trữ, tóm tắt, ảnh đại diện, tác giả, nội dung), nút Sửa/Xóa (xóa có hỏi xác nhận). API admin-only: `GET/POST /api/admin/articles`, `PUT/DELETE /api/admin/articles/:articleId`; đường dẫn bài viết tự sinh từ tiêu đề (bỏ dấu, chống trùng bằng hậu tố số), bài xuất bản có `published_at` và hiện qua API tin tức công khai hiện có. Controller mới `backend/src/controllers/adminNewsController.js`.
- **Thông báo hệ thống**: tab "Thông báo hệ thống" với form tiêu đề/loại (Thông tin/Cảnh báo/Thành công/Ưu đãi)/đối tượng nhận (Tất cả/Khách hàng/Nhân viên và quản trị viên) kèm dòng xem trước nhóm nhận và hộp xác nhận trước khi gửi. API `POST /api/admin/notifications/broadcast` tạo một thông báo cho từng người dùng đang hoạt động đúng nhóm, trả về số người đã nhận; khách hàng thấy trong mục thông báo trên Digibank.
- **Nhật ký hoạt động**: bảng mới `admin_audit_logs` (migration idempotent trong `database.js`); mọi thao tác đổi quyền/trạng thái người dùng, thu hồi phiên, tạo/sửa/xóa bài viết và gửi thông báo đều được ghi kèm tài khoản quản trị viên thực hiện. Tab "Nhật ký hoạt động" có lọc theo loại thao tác + tìm kiếm + phân trang; API `GET /api/admin/audit-logs`.
- Client `api.admin` thêm `getArticles/createArticle/updateArticle/deleteArticle/broadcastNotification/getAuditLogs`; CSS thêm form/bage cho `assets/css/pages/admin.css?v=admin2`. Kiểm thử: Jest 31/31 (thêm 3 test tin tức/broadcast/nhật ký), kiểm thử trực tiếp trên Admin bằng Chrome headless: tạo bài viết "Thông báo mẫu từ Admin" (đã xuất bản, hiện ở đầu danh sách), gửi thông báo bảo trì tới 3 khách hàng, nhật ký ghi đúng 2 mục; desktop và mobile (390px) không tràn ngang.

## Đợt 19 (11-12-2026) — Admin đăng nhập thay người dùng

- Tab Người dùng trong Admin có thêm nút "Đăng nhập thay" cho từng tài khoản đang hoạt động (kể cả khách hàng và staff). Bấm nút sẽ hỏi xác nhận, gọi API rồi chuyển thẳng vào VCB Digibank (`dashboard.html`) với phiên của người dùng đó; nút bị khóa kèm tooltip khi là chính tài khoản Admin đang đăng nhập, quản trị viên khác, hoặc tài khoản bị khóa/tạm ngưng.
- Backend admin-only: `POST /api/admin/users/:userId/impersonate` tạo cặp token mới đúng quyền của người dùng đích, lưu phiên refresh như một lần đăng nhập bình thường, và ghi nhật ký `user.impersonate` kèm tài khoản Admin thực hiện. Chặn bằng mã lỗi riêng: `CANNOT_IMPERSONATE_SELF`, `CANNOT_IMPERSONATE_ADMIN`, `ACCOUNT_INACTIVE`, không tồn tại trả 404, staff/khách gọi vào trả 403. Phiên Admin ở tab/trình duyệt khác không bị ảnh hưởng (đăng nhập thay chỉ đổi `localStorage` của tab hiện tại).
- Client `api.admin.impersonateUser` lưu token + current user của người dùng đích trước khi điều hướng, dùng chung cơ chế phiên với đăng nhập thường.
- Kiểm chứng: Jest 33/33 (thêm 2 test impersonation thành công/ghi nhật ký và chặn các trường hợp không hợp lệ); Chrome headless với backend thật đã restart: Admin bấm "Đăng nhập thay" cho khách `cust25948729`, vào dashboard với `vcb_current_user` là khách hàng đó, nhật ký ghi đúng `user.impersonate`; mobile 320/390/430px không tràn ngang, 0 pageerror.

## Đợt 20 (11-12-2026) — Admin quản lý tài khoản ngân hàng và xem giao dịch toàn hệ thống

- Tab "Tài khoản" mới trong Admin: liệt kê toàn bộ tài khoản của mọi người dùng (số tài khoản, chủ tài khoản kèm tên đăng nhập, loại, trạng thái, số dư, ngày mở) với lọc theo loại tài khoản, tìm kiếm theo số tài khoản/tên đăng nhập/họ tên/email/SĐT và phân trang. Mỗi hàng có thao tác Phong tỏa / Mở phong tỏa / Đóng tài khoản, luôn hỏi xác nhận trước khi thực hiện.
- API admin-only: `GET /api/admin/accounts` (lọc `type`, `status`, `search`), `GET /api/admin/accounts/:accountId` (chi tiết kèm 10 giao dịch gần nhất và tổng vào/ra/số giao dịch), `PUT /api/admin/accounts/:accountId/status` đổi trạng thái. Đóng tài khoản còn số dư: hệ thống tự hoàn toàn bộ số dư về một tài khoản tiết kiệm khác (chưa đóng) của cùng khách và ghi hai bút toán đối ứng trong lịch sử giao dịch của cả hai tài khoản; nếu khách không có tài khoản tiết kiệm khác thì từ chối đóng với mã `BALANCE_NOT_ZERO`. Tài khoản đã đóng không đổi trạng thái được nữa (`ACCOUNT_CLOSED`). Mọi thao tác ghi nhật ký `account.freeze` / `account.unfreeze` / `account.close`.
- Tab "Giao dịch" mới: xem giao dịch của toàn hệ thống với lọc theo loại giao dịch (8 loại), tìm kiếm theo nội dung/số tài khoản/tên khách hàng/tên đăng nhập/đối tác, lọc thêm theo khoảng ngày và theo một tài khoản cụ thể (API); cột số tiền tô xanh lá kèm dấu `+` cho khoản vào và đỏ kèm `−` cho khoản ra; dòng tổng hợp "Tổng vào / Tổng ra" luôn tính theo đúng bộ lọc hiện tại. API `GET /api/admin/transactions`.
- Nhãn nhật ký trong Admin bổ sung `user.impersonate` và ba action tài khoản ở trên.
- Kiểm chứng: Jest 38/38 (thêm 5 test quản lý tài khoản đóng/phong tỏa và giao dịch toàn hệ thống); Chrome headless với backend thật: tab Tài khoản hiển thị 7 tài khoản, phong tỏa rồi mở phong tỏa thành công với thông báo đúng, tab Giao dịch hiển thị 15 giao dịch với tổng vào 29.625.000 ₫ / tổng ra 17.250.000 ₫ khớp dữ liệu, lọc theo loại hoạt động; mobile 320/390/430px không tràn ngang, 0 pageerror. (Sửa luôn lỗi `h is not defined` cũ ở các hàm phân trang Người dùng/Tin tức/Nhật ký vốn chỉ lộ ra khi kết quả vượt quá 1 trang.)

## Đợt 21 (11-12-2026) — Chuẩn hóa quyền Card Ops, chốt JWT production và dọn dẹp sau rà soát toàn dự án

- **Card Ops:** gỡ 5 khối tự kiểm tra vai trò lặp trong `cardOpsController.js`, thay bằng một dòng `router.use(requireRole('staff', 'admin'))` ngay sau `attachUser` trong `routes/cardOps.js` (nhất quán với Admin và Loans). Kiểm chứng bằng Express thật trên DB scratch: khách hàng gọi `/api/card-ops/stats` nhận 403, staff và admin nhận 200, chưa đăng nhập nhận 401.
- **JWT production:** `config/env.js` ném lỗi và từ chối khởi động khi `NODE_ENV=production` mà `JWT_SECRET` trống, bằng đúng secret mặc định công khai, hoặc ngắn hơn 32 ký tự. Đã kiểm chứng cả ba tình huống (thiếu -> từ chối, đủ 32 ký tự -> khởi động, development không secret -> vẫn chạy); secret trong `.env` hiện tại dài 55 ký tự nên đạt chuẩn.
- **Version assets:** toàn bộ 90 tham chiếu `?v=` trên mọi trang HTML đồng bộ về một version chung `20261211` (trước đây có tới 3 phiên bản `style.css` và nhiều version JS khác nhau). Quy ước mới ghi trong `AGENTS.md`: đổi asset thì tăng số này ở mọi trang. Diff của các file HTML chỉ gồm thay đổi `?v=`.
- **Dọn code chết:** xóa `assets/css/style.css` (bản scrape cũ, không trang nào tham chiếu), hàm `api.admin.getAccount` chưa được dùng, thư mục trống `backend/migrations/`, và ba file kế hoạch cũ ở gốc (`IMPLEMENTATION_PLAN.md`, `IMPROVEMENT_PLAN.md`, `PLAN_THE.md`; lịch sử vẫn xem được qua `git log`). Đổi 5 `console.log` sót ở frontend (`cards.js`, `news.js`, `api-client.js`) sang `console.info`.
- Kiểm chứng: Jest 38/38; `node --check` các file JS sửa đều đạt; backend đã restart và `/api/health` trả 200; `test-headless.mjs` 6 route chính OK, mobile 320-430px không tràn ngang. Chưa làm ở đợt này: gộp 9 trang đăng ký thẻ về một mẫu, tách `style.css`/`script.js`, bật CSP helmet, nâng cấp gói `tar`/`uuid` (gợi ý ở đợt rà soát, chờ đợt riêng).

## Đợt 22 (11-12-2026) — Gộp trang đăng ký thẻ, bật CSP cho API và vá lỗ hổng gói production

Hoàn tất ba mục còn tồn từ đợt rà soát toàn dự án:

- **Gộp 9 trang đăng ký thẻ về một mẫu:** `pages/cards/dang-ky-the/` trước đây có 9 file (~690 dòng mỗi file) giống nhau tới 95%, chỉ khác tên thẻ, ảnh, phí và vài dòng điều kiện. Nay còn 3 file: `index.html` hợp nhất cho mọi sản phẩm (sản phẩm truyền qua `?cardId=vcb-<slug>`, `registration.js` tự điền khối tóm tắt, bước 1 và ràng buộc thu nhập từ `CARDS_DATA` — cơ chế này vốn đã có sẵn trong JS), cộng hai bản rút gọn `debit-visa.html` và `visa-classic.html` giữ nguyên URL cũ. Xóa 7 file còn lại (lịch sử trong `git log`). Toàn bộ liên kết trong HTML, `assets/data/cards.js`, `backend cardsController`, `script.js` và fallback ở trang danh mục thẻ đổi sang URL hợp nhất; chuyển sản phẩm trong trang cập nhật `?cardId=` thay vì đổi file. Thêm `test-reg-unified.mjs` kiểm thử tự động bằng Playwright (14 mục đều đạt: mặc định Visa Infinite, platinum qua cardId đủ phí/thu nhập/điều kiện, đổi debit trong trang tắt bắt buộc thu nhập và đổi URL, trang cũ vẫn đúng, mobile 320/390/430 không tràn ngang, không pageerror). `test-headless.mjs` vẫn đạt 6 route và mobile.
- **Bật CSP của helmet cho API:** trước đây `contentSecurityPolicy: false`. Nay đặt `default-src 'none'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'` (helmet bổ sung các directive mặc định còn lại). Chính sách này chỉ đi kèm phản hồi JSON của backend nên không ảnh hưởng frontend tĩnh (do nginx phục vụ riêng); đã kiểm chứng header thật trên `/api/health` và Jest 38/38.
- **Vá lỗ hổng gói production:** `uuid` là dependency thừa (không file nguồn nào dùng) nên gỡ khỏi cây production; `tar` bị hai bản cũ 7.5.24 của `sqlite3`/`node-gyp` kéo xuống (cả hai đều khóa range `^7.5.x`, trong khi advisory phủ tới 8.0.1) nên chốt bằng `overrides` ép `tar` 7.5.24 ở mọi nơi và `uuid` 11.1.1 ở devDependencies. `npm audit --omit=dev` nay chỉ còn 1 lỗ hổng high của chính `tar <=8.0.1` chờ upstream phát hành bản vượt advisory; metadata của tar bị npm chặn khi cài production nên không còn đường thực thi lúc chạy. Jest 38/38 sau khi đổi cây phụ thuộc; backend đã restart, `/api/health` 200 kèm CSP. Lưu ý cho đợt sau: nâng `tar` khi có bản vá, và tách dần `style.css`/`script.js` vẫn chưa làm.

## Đợt 23 (11-12-2026) — Gửi thông báo Admin cho người dùng cụ thể

- **Backend:** `POST /api/admin/notifications/broadcast` nhận thêm `audience: 'selected'` kèm `userIds` (tối đa 200). Chỉ gửi tới tài khoản đang hoạt động; id trùng được khử, id không tồn tại hoặc đã khóa/đóng bị bỏ qua, không còn người nhận nào thì trả `NO_RECIPIENTS`. Validator bắt buộc có ít nhất một `userIds` khi chọn chế độ này. Nhánh theo nhóm cũ (all/customers/staff) giữ nguyên. Nhật ký ghi thêm hậu tố "(chọn cụ thể)" để phân biệt trong tab Nhật ký.
- **Frontend:** tab Thông báo hệ thống có thêm tùy chọn "Người dùng cụ thể" trong ô Gửi tới. Khi chọn, hiện ô tìm kiếm (debounce 350ms, gọi lại `getUsers`) và danh sách checkbox tải tối đa 100 người dùng kèm vai trò/trạng thái; lựa chọn được giữ lại khi lọc tìm kiếm, dòng hint và preview cập nhật theo số người đã chọn, hộp xác nhận liệt kê tên người nhận. Gửi xong xóa lựa chọn và tải lại danh sách từ đầu.
- **Kiểm chứng:** Jest 41/41 (thêm 3 test trong `admin.test.js`: gửi đúng người đã chọn và bỏ id trùng/không tồn tại kèm kiểm tra nhật ký, chọn người đã khóa bị từ chối, thiếu `userIds` bị validator chặn). Script mới `test-admin-broadcast-selected.mjs` dùng Playwright với Admin và khách `demo.vcb` thật đạt toàn bộ 14 mục: đăng nhập, mở tab, tải danh sách, tìm kiếm, tick chọn, hint/preview đúng, gửi thành công, phía khách nhận đúng thông báo riêng, mobile 320/390/430 không tràn ngang, không pageerror. `test-headless.mjs` vẫn đạt 6 route và mobile.
- Lưu ý kỹ thuật: username Admin trong DB là `Admin` (không phải `admin.vcb` như ghi chú cũ ở các phiên trước); script kiểm thử đợt này đã dùng đúng tài khoản này.

## Đợt 24 (11-12-2026) — Tách hai file lớn `script.js` và `style.css` theo khối chức năng

- **`script.js` (1.721 dòng, một IIFE) tách thành 3 file**, giữ nguyên logic và thứ tự nạp: `assets/js/runtime.js` (82 dòng: `SITE_ROOT` suy từ vị trí file `assets/js/runtime.js`, `siteUrl`/`escapeHtml`/`showToast`, gắn `window.__VCB_RUNTIME`, kèm handler nút chia sẻ bài viết dùng chung), `assets/js/main.js` (638 dòng: điều hướng mobile, header, chọn ngôn ngữ, hero slider, tìm kiếm, form đăng nhập; lấy tiện ích qua destructure từ `window.__VCB_RUNTIME`), `assets/js/dashboard.js` (1.021 dòng: toàn bộ VCB Digibank gồm `dashState`, `loadDashboardData`, `renderDashboardState`, chế độ offline `seedOfflineDashboardData()`, guard đăng nhập). Mọi trang thay thẻ `<script src="...script.js?v=20261211">` bằng 3 thẻ runtime/main/dashboard đúng thứ tự; file gốc xóa bằng `git rm`. Hai lỗi phát sinh khi tách đã sửa trong đợt: thiếu dòng gắn `window.__VCB_RUNTIME` trong runtime.js (dashboard không chạy) và `SITE_ROOT` suy từ regex `script.js$` nên redirect sai (`.../assets/js/runtime.jspages/auth/login.html`) — nay suy từ `new URL('../../', src)` của chính runtime.js giống mẫu các module khác.
- **`style.css` (8.166 dòng) tách thành 10 file** trong `assets/css/` theo đúng các khối section có sẵn, cắt tại ranh giới comment banner: `base.css` (816, tokens/base/header/mega menu/login group/hero/footer/responsive đầu), `cards.css` (690), `modal-news.css` (575), `dashboard.css` (818), `registration.css` (1.256), `content.css` (382, trang chi tiết tin tức), `login.css` (394), `cardops.css` (804), `bem.css` (1.741, SHARED BEM LAYOUT), `mobile.css` (690, MOBILE-FIRST LAYER đến hết file). Kiểm chứng bằng ghép nối: nối 10 file theo thứ tự cho ra đúng 100% nội dung file gốc (diff trống), mỗi file cân bằng ngoặc nhọn. Cả 21 trang HTML thay một thẻ link `style.css?v=20261211` bằng 10 thẻ link đúng thứ tự với tiền tố tương đối theo độ sâu trang; file gốc xóa bằng `git rm`. Thứ tự nạp quan trọng vì CSS cascade theo thứ tự file nên giữ nguyên thứ tự khối cũ.
- **Script kiểm thử mới `test-dashboard-split.mjs`** (Playwright): guard chưa đăng nhập redirect login, đăng nhập khách `demo.vcb` thật qua API rồi vào dashboard, render đúng tên "Nguyễn Văn Demo" và số dư, chuyển phân mục qua `data-section` (kiểm tra `.dashboard-section.active === section-accounts`), chặn API thì dashboard vẫn render số liệu offline (157.500.000 ₫), mobile 320/390/430px không tràn ngang, không pageerror. Lưu ý kỹ thuật khi viết test: token phải seed ở một trang cùng origin trước rồi mới `goto` dashboard (seed sau khi `reload` từ trang login sẽ bị guard đẩy ngược về login), và các phân mục dashboard là overview/accounts/transfer/payments/cards/savings/loans/settings (không có mục "transactions" riêng).
- **Kiểm chứng hồi quy đợt 24:** Jest 41/41; `test-headless.mjs` 6 route chính OK + mobile 320-430px không tràn ngang; `test-reg-unified.mjs`, `test-admin-broadcast-selected.mjs`, `test-dashboard-split.mjs` đều TẤT CẢ ĐẠT với backend thật. Một lần chạy hồi quy liên tiếp dính rate limit đăng nhập của backend (429, giới hạn in-memory 100 req/15 phút); restart backend từ thư mục `backend/` (chạy từ thư mục gốc sẽ lỗi `SQLITE_CANTOPEN` vì đường dẫn DB tương đối) là reset được cửa sổ giới hạn, không phải lỗi của đợt tách file.
- Cập nhật `AGENTS.md` (guard dashboard ở `assets/js/dashboard.js`, quy ước nạp 3 file JS và 10 file CSS theo thứ tự, token thương hiệu ở đầu `assets/css/base.css`) và cây thư mục trong `README.md`.

## Đợt 25 (11-12-2026) — Nâng gói `tar` production lên bản đã vá, rà soát tồn đọng

- **Nâng `tar`:** bản mới nhất trên npm là 8.1.7, đã vượt advisory cũ (`tar <= 8.0.1` ở đợt 22). `backend/package.json` đổi dependency `tar` từ `7.5.24` lên `8.1.7` và thêm `overrides: { tar: "8.1.7" }` để ép cả hai cây con cũ (`sqlite3@6.0.1` khóa `^7.5.10`, `node-gyp@12.4.0` khóa `^7.5.4`) dùng chung bản 8.1.7 (cây đã kiểm chứng: một bản `tar@8.1.7 deduped` duy nhất). Lý do nơi dùng tar duy nhất là lúc cài đặt: `node-gyp/lib/install.js` gọi `tar.extract` khi tải header của Node (chỉ chạy trong `npm install`/`npm rebuild` của môi trường build native), còn code ứng dụng trong `src/` không import tar chỗ nào. Đã smoke-test đúng API đó với tar 8 (`tar.create` + `tar.extract` ghi/đọc lại file qua `.tgz`) đạt, nên không có đường vỡ lúc cài lại native binding. `npm audit --omit=dev` nay trả **0 vulnerabilities** (trước đợt còn 1 high của chính `tar <=8.0.1`).
- **Rà soát mục tra-cuu còn ghi tồn ở đầu nhật ký:** đã kiểm tra trực tiếp `pages/tra-cuu/index.html` — menu desktop đã có mục "VCB Digibank" (`../auth/login.html`), mobile menu và bottom-nav đã có "Đăng ký thẻ" (`../cards/dang-ky-the/index.html?cardId=vcb-visa-classic`), nên mục này thực chất đã xong từ các đợt trước mà dòng tồn chưa được gạch; không sửa thêm. Mục "kiểm tra bàn phím/screen reader trên thiết bị thật" vẫn để nguyên vì cần thiết bị thật của người dùng.
- **Kiểm chứng:** Jest 41/41; backend restart từ thư mục `backend/` với cây mới, `/api/health` 200 và đăng nhập `demo.vcb` qua API 200; `test-headless.mjs` 6 route chính OK + mobile 320-430px không tràn ngang; `test-dashboard-split.mjs` TẤT CẢ ĐẠT. Lưu ý: lần kiểm tra đầu đợt, health trả 429 `RATE_LIMIT_EXCEEDED` do cửa sổ giới hạn in-memory của phiên chạy trước chưa hết (100 req/15 phút dùng chung cả static lẫn API qua cùng tiến trình test); restart backend là hết, không liên quan thay đổi gói.
- Cập nhật ghi chú ở đợt 22 trong nhật ký này: tồn "nâng tar khi có bản vá" nay đã đóng.

## Đợt 26 (11-12-2026) — Sửa link đăng ký thẻ cũ sót sau đợt 22, kiểm tra bàn phím bằng Playwright

- **Quét link nội bộ toàn repo** (885 `href`/`src`/`srcset` nội bộ trong 22 file HTML, córesolve theo độ sâu trang): còn 15 link chết ở 3 trang đăng ký thẻ (`index.html`, `debit-visa.html`, `visa-classic.html` trong `pages/cards/dang-ky-the/`) trỏ tới các file đã xóa ở đợt 22 (`visa-infinite.html`, `visa-platinum.html`, `prepaid-student.html`) ở mobile menu và cột footer "Sản phẩm thẻ". Đã đổi sang URL hợp nhất `index.html?cardId=vcb-visa-infinite` / `vcb-visa-platinum` / `vcb-prepaid-student` (slug khớp `assets/data/cards.js`; riêng `visa-classic.html` vẫn là file thật nên giữ nguyên). Quét lại: 0 link vỡ (ngoài một data-URI 1px inline được nhận diện nhầm lúc quét bằng regex).
- **`nginx.conf`:** thêm `location ~ ^/pages/cards/dang-ky-the/([a-z0-9-]+)\.html$` trả 301 về `index.html?cardId=vcb-$1` để bookmark/link cũ từ bên ngoài không bị 404 ở bản production. Máy chạy đợt này không có binary `nginx` nên chưa test cú pháp bằng `nginx -t`; khối location dùng cú pháp chuẩn và chỉ thêm, không đụng các location cũ.
- **Script mới `test-keyboard-a11y.mjs`** (Playwright, thay cho tồn "kiểm tra bàn phím trên thiết bị thật/screen reader" vì máy không có thiết bị thật và Browser Bridge chưa kết nối): Tab đầu trên trang chủ tới được phần tử tương tác; modal chi tiết thẻ (`cards.js`) mở bằng nút dữ liệu thật, focus vào nút đóng, Tab bị giam 12 lần không thoát (focus trap), Esc đóng và gỡ DOM; modal điều khoản (`#regPolicyModal`, `registration.js`) trigger footer focus được, Enter mở, focus vào nút Đóng, Esc trả focus về đúng trigger; Admin: tab Người dùng focus được và Enter kích hoạt (mở bằng phím thật thay vì `.click()`), nút Chi tiết focus được, Enter mở drawer, focus vào `#user-drawer-container`, Esc đóng. Cả 3 lỗi gặp lúc viết test đều nằm ở phía script kiểm thử chứ không phải ứng dụng: trigger điều khoản đầu trong DOM thuộc bước form đang ẩn (phải chọn phần tử nhìn thấy được), Admin tải bảng người dùng bất đồng bộ (phải `waitForSelector` nút chi tiết), và đăng nhập Admin bị 429 khi chạy dồn (restart backend từ thư mục `backend/` để reset rate limit in-memory).
- **Kiểm chứng:** Jest 41/41; `test-reg-unified.mjs` TẤT CẢ ĐẠT (các link footer/mobile mới trỏ đúng trang hợp nhất); `test-headless.mjs` 6 route OK + mobile 320-430px không tràn ngang; `test-keyboard-a11y.mjs` TẤT CẢ ĐẠT (16 mục), 0 pageerror.
- **Chưa làm trong đợt này (giữ nguyên trạng):** push 8 commit lên `bincode/main` (nhánh đang ahead 8, remote `origin` là repo khác `NgHVu/Vietcombank`); kiểm tra Docker production vì daemon qua colima chưa chạy (`docker info` lỗi) nên không build thử được `docker-compose`; kiểm tra screen reader thật vẫn cần thiết bị của người dùng (phần bàn phím/focus đã tự động hóa được bằng Playwright ở trên).

## Đợt 27 (11-12-2026) — Chốt cấu hình production Docker/nginx và kiểm thử container thật

- **Bỏ secret/CORS mặc định nguy hiểm trong `docker-compose.yml`:** trước đây Compose đặt `JWT_SECRET=${JWT_SECRET:-your-super-secret-jwt-key-change-in-production-min-32-chars}` và `CORS_ORIGIN=*`, trong khi `config/env.js` chỉ cấm đúng chuỗi `dev-secret-change-me` nên secret mẫu 59 ký tự của Compose vẫn được production chấp nhận. Nay Compose đọc `.env` ở thư mục gốc repo qua `env_file`, bắt buộc `JWT_SECRET` và `CORS_ORIGIN` bằng cú pháp `${VAR:?...}` (thiếu biến thì `docker compose up` dừng ngay), thêm `.env.example` ở gốc để tạo `.env` cục bộ, và cho phép đổi cổng host bằng `FRONTEND_PORT`/`BACKEND_PORT` cho máy đã có dịch vụ khác chiếm 80/3000. Backend cũng chặn cả hai secret mẫu đã công khai (chuỗi trong `.env.example` và secret dev đang nằm trong `backend/.env` phát triển) cùng `CORS_ORIGIN=*` khi `NODE_ENV=production`; development không secret vẫn chạy như cũ.
- **`backend/Dockerfile` + `.dockerignore`:** image trước đây chỉ copy `src/` nên container volume trống không có `database/migrate.js`/`seed.js` để khởi tạo dữ liệu mẫu (chỉ `initDb()` tự tạo bảng). Dockerfile nay copy cả `database/`; `.dockerignore` đổi từ loại toàn bộ `database` thành chỉ loại `database/*.db*` để giữ lại hai script nhưng không đóng gói DB runtime vào image. `src/index.js` sửa `initDb()` thành `await initDb()` để server chỉ mở cổng sau khi DB sẵn sàng và lỗi khởi tạo đi qua handler sẵn có thay vì unhandled rejection.
- **`docker-compose.yml` healthcheck:** backend có healthcheck `wget` tới `/api/health`, frontend `depends_on: condition: service_healthy` nên nginx chỉ khởi động khi API thật sự sẵn sàng.
- **`nginx.conf`:** chặn tải trực tiếp các file nhạy cảm mà root repo đang vô tình phục vụ (trước đợt này `/.env`, `/.git/config`, `/backend/.env`, `/backend/database/*.db`, `/docker-compose.yml`, `/nginx.conf` đều tải được): mọi đường dẫn chứa segment bắt đầu bằng `.` và các file cấu hình/DB/`backend/` đều trả 404. Đồng thời sửa regex redirect đăng ký thẻ cũ để loại trừ `index.html`: lỗi này được phát hiện khi test container thật, vì URL hợp nhất `index.html?cardId=vcb-visa-platinum` cũng bị khớp và chuyển thành `cardId=vcb-index`.
- **Kiểm thử Docker thật qua Colima:** `docker info` ở host lỗi vì socket macOS không thông tới daemon, nhưng daemon trong guest Colima thực ra đang chạy (kiểm chứng qua SSH `lima-colima`, Docker 29.5.2, Compose v5.1.4). Vì guest đang có Chatwoot chiếm cổng 80/3000 nên đợt này chạy Compose với `FRONTEND_PORT=18080`, `BACKEND_PORT=13000` và `.env` gốc cục bộ sinh secret ngẫu nhiên 64 ký tự (file đã gitignore, không commit). Kết quả: `docker compose config -q` đạt, `nginx -t` trong container đạt, build backend thành công, backend `healthy`, health qua nginx proxy 200, seed trong container (`demo.vcb`, `ops.vcb`) thành công, đăng nhập `demo.vcb` qua proxy 200, CORS preflight trả đúng origin cấu hình. Probe HTTP: trang chủ 200; URL cũ `visa-classic`/`debit-visa`/`visa-infinite`/`visa-platinum` đều 301 về `index.html?cardId=vcb-<slug>`; URL hợp nhất trả 200; `/.env`, `/.git/config`, `/backend/.env`, `/backend/database/vietcombank.db`, `/docker-compose.yml`, `/nginx.conf` đều 404.
- **Kiểm chứng hồi quy:** Jest 41/41; guard production đã kiểm chứng cả bốn tình huống (secret mẫu Compose, secret dev trong repo, secret ngắn, CORS `*` đều bị từ chối khởi động; secret thật 40 ký tự và development không secret đều qua). Năm script Playwright đều ĐẠT (`test-headless`, `test-reg-unified`, `test-dashboard-split`, `test-keyboard-a11y` gồm cả phần Admin, `test-admin-broadcast-selected`); lần chạy đầu dính rate-limit đăng nhập 429 của backend host sau nhiều lần đăng nhập liên tiếp (in-memory 100 req/15 phút) khiến phần Admin bị bỏ qua/timeout, restart backend host từ `backend/` rồi chạy lại hai test Admin đều đạt trọn vẹn, không phải lỗi của đợt này. Cập nhật `AGENTS.md` và `build.sh` đồng bộ quy trình `.env` ở thư mục gốc cho Compose.
- **Chưa làm trong đợt này (giữ nguyên trạng):** push lên remote (nhánh đang ahead 9 trước đợt này, đợt này thêm 1 commit sẽ thành ahead 10; remote `origin` là repo khác `NgHVu/Vietcombank`, cần xác nhận push vào `bincode`); kiểm tra screen reader thật vẫn cần thiết bị của người dùng (phần bàn phím/focus đã tự động hóa được bằng Playwright ở đợt 26).

## Đợt 28 (12-12-2026) — Dọn tồn production sót sau đợt 27: bỏ `version` lỗi thời trong Compose, xóa volume test

- **`docker-compose.yml`:** bỏ thuộc tính `version: '3.8'` đã lỗi thời (Compose v5 bỏ qua thuộc tính này và in cảnh báo “obsolete” mỗi lần chạy `docker compose`). Đã kiểm chứng trong guest Colima: `docker compose config -q` đạt và không còn cảnh báo obsolete nào, các service/volume/healthcheck giữ nguyên. Chỉ sửa file Compose, không đổi hành vi chạy.
- **Môi trường test Docker:** xóa volume DB test `vietcombank_backend-database` trong guest Colima (container `vcb-*` đã `down` từ đợt 27 nên không còn tiến trình nào dùng volume này); image `vietcombank-backend:latest` đã build vẫn giữ trong cache để lần `up` sau nhanh hơn, không xóa. Kiểm tra lại: không còn volume nào mang tiền tố `vietcombank_`.
- **Kiểm chứng:** `docker compose config -q` trong Colima đạt, không warning obsolete; Jest và health host được kiểm lại trước khi commit.
- **Chưa làm trong đợt này (giữ nguyên trạng):** push lên remote (sau đợt này nhánh ahead 11 so với `bincode/main`; remote `origin` là repo khác `NgHVu/Vietcombank`, cần xác nhận push vào `bincode`); kiểm tra screen reader thật trên thiết bị người dùng (phần bàn phím/focus đã tự động hóa được bằng Playwright ở đợt 26).
