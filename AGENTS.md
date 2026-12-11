# AGENTS.md — hướng dẫn cho AI trong dự án này

## Tổng quan

- Dự án: **Vietcombank Web Demo** — mô phỏng website Vietcombank và VCB Digibank chạy hoàn toàn cục bộ: frontend HTML/CSS/JS tĩnh thuần (không framework, không bundler, không CDN) + backend API Express tùy chọn.
- Stack: HTML/CSS/JS thuần cho frontend; Node.js >= 20, Express 4, SQLite (sqlite + sqlite3), JWT (jsonwebtoken + bcryptjs), helmet, cors, express-rate-limit cho backend (`backend/`, ESM `"type": "module"`).
- Đây là **demo giao diện với dữ liệu giả lập**, không kết nối hệ thống ngân hàng thật. Không bao giờ nhập/lưu mật khẩu, PIN hay OTP thật, và không thêm chữ khẳng định đây là website chính thức.

## Chạy dự án

Frontend tĩnh (đủ để xem mọi trang, kể cả dashboard ở chế độ offline):

```bash
python3 -m http.server 8000   # từ thư mục gốc repo
# http://localhost:8000/  ·  dashboard: /dashboard.html
```

Backend API (tùy chọn, cổng 3000):

```bash
cd backend
cp .env.example .env   # nếu chưa có .env (đừng commit .env)
npm ci                 # chỉ lần đầu / khi lockfile đổi
npm run db:migrate     # tạo/bổ sung schema SQLite
npm run db:seed        # dữ liệu mẫu (đăng nhập demo bên dưới)
npm run dev            # node --watch, hoặc: npm start
# http://localhost:3000/api/health
```

- Tài khoản demo sau seed: `demo.vcb` / `demo1234` (khách hàng), `ops.vcb` / `Ops@1234` (Card Ops). Chỉ dùng cho demo cục bộ.
- Build/đóng gói: không có bước build cho frontend. `./build.sh` chỉ cài backend + tạo `backend/.env` từ mẫu; production dùng Docker Compose đọc `.env` ở **thư mục gốc repo** (tạo từ `.env.example` ở gốc, đặt `JWT_SECRET` thật và `CORS_ORIGIN` đúng origin frontend) rồi `docker compose up -d --build` (backend :3000 + nginx phục vụ tĩnh :80, proxy `/api/` sang backend; `FRONTEND_PORT`/`BACKEND_PORT` đổi cổng host khi bị trùng). Dockerfile backend: `node:20-alpine`, `npm ci --only=production`, gồm cả `database/migrate.js`/`seed.js`.

## Cấu trúc thư mục

- `index.html` — trang chủ (hero slider, carousel thẻ, tin tức, footer).
- `dashboard.html` — VCB Digibank sau đăng nhập (8 phân mục). Cần đăng nhập; guard trong `assets/js/dashboard.js` redirect về login khi chưa có phiên.
- `assets/js/runtime.js` (tiện ích dùng chung `siteUrl`/`escapeHtml`/`showToast` cho mọi trang) + `assets/js/main.js` (logic trang chủ và trang nội dung: điều hướng mobile, hero slider, tìm kiếm, form đăng nhập) + `assets/js/dashboard.js` (toàn bộ VCB Digibank: `dashState`, `loadDashboardData`, `renderDashboardState`, chế độ offline `seedOfflineDashboardData()`). Cả ba phải nạp theo đúng thứ tự này; `main.js`/`dashboard.js` lấy tiện ích từ `window.__VCB_RUNTIME`. File `script.js` gốc đã tách và xóa ở đợt 24.
- `assets/css/{base,cards,modal-news,dashboard,registration,content,login,cardops,bem,mobile}.css` — stylesheet dùng chung, tách từ `style.css` gốc theo khối chức năng ở đợt 24 (thứ tự link: base → cards → modal-news → dashboard → registration → content → login → cardops → bem → mobile; ghép nối đúng thứ tự này cho ra đúng nội dung file gốc). Mọi trang nạp đủ 10 file theo đúng thứ tự; kiểm tra `<link>` trước khi sửa file CSS. Mọi `?v=` của CSS/JS dùng chung một version `20261211` trên toàn repo (đợt 21) — đổi asset thì tăng số này ở mọi trang.
- `assets/css/pages/*.mobile.css` — CSS mobile theo nhóm trang (`home.`, `app.`, `content.`, `cardops.mobile.css`).
- `assets/js/` — `api-client.js` (client API, lưu token/user ở localStorage `vcb_access_token`, `vcb_refresh_token`, `vcb_current_user`/`vcb_user`), `cards.js`, `news.js`, `lookup.js`, `registration.js`.
- `assets/data/cards.js`, `assets/data/news.js` — dữ liệu mẫu `CARDS_DATA`, `NEWS_DATA` dùng bởi carousel và trang danh mục.
- `assets/images/` — ảnh thẻ/banners/tin tức/icon cục bộ. Tên file có khoảng trắng đã từng làm vỡ `srcset` — giữ tên file không khoảng trắng.
- `pages/auth/login.html` — đăng nhập. `pages/cards/` danh mục thẻ + `dang-ky-the/index.html` (một trang đăng ký 5 bước hợp nhất cho mọi sản phẩm, chỉ UI mô phỏng không gửi API; sản phẩm truyền qua `?cardId=vcb-<slug>`, `assets/js/registration.js` tự điền summary/step1/ràng buộc thu nhập từ `CARDS_DATA`; `debit-visa.html` và `visa-classic.html` là bản rút gọn riêng theo sản phẩm). `pages/news/` (listing + trang chi tiết theo `tin-tuc/`, `uu-dai/`, `su-kien/`). `pages/tra-cuu/index.html` tra cứu hồ sơ. `pages/card-ops/index.html` Hệ thống Điều phối Thẻ (nội bộ). `pages/legal/privacy.html` + `terms.html`. `card-ops/index.html` ở gốc chỉ là trang chuyển hướng sang `pages/card-ops/`.
- `backend/src/` — `index.js` (Express app, mount routes, helmet, CORS theo `CORS_ORIGIN`, rate limit), `config/` (`env.js`, `database.js`), `routes/`, `controllers/`, `models/`, `middleware/`, `utils/`. Route gốc: `/api/auth`, `/api/cards`, `/api/accounts`, `/api/payments`, `/api/savings`, `/api/loans`, `/api/card-ops`, `/api/news`, `/api/notifications`. Hầu hết route bảo vệ bằng JWT (`authenticateToken` + `attachUser`).
- `backend/database/` — `migrate.js`, `seed.js`, file SQLite `vietcombank.db` (đã gitignore qua `backend/database/*.db*`). Schema nằm tại đây; không có thư mục `backend/migrations/` (đã gỡ ở đợt 21).
- `backend/tests/` — Jest (`auth.test.js`, `transfer.test.js`), cấu hình `backend/jest.config.mjs`.
- Tài liệu kế hoạch: `UI_REVIEW_PLAN.md` (nhật ký thực hiện các đợt UI, đọc trước khi sửa UI diện rộng). Ba file kế hoạch cũ (`IMPLEMENTATION_PLAN.md`, `IMPROVEMENT_PLAN.md`, `PLAN_THE.md`) đã gỡ ở đợt 21 (lịch sử vẫn xem được qua `git log`).

## Quy ước

- Frontend thuần: không thêm framework, bundler hay CDN. JS mới đặt đúng chỗ theo trang (dùng chung vào `assets/js/main.js` hoặc thêm module mới trong `assets/js/`, dữ liệu mẫu vào `assets/data/`).
- Đường dẫn tài nguyên phải tương đối theo vị trí trang (trang trong `pages/` dùng `../../`). Đã từng vỡ vì thừa `../`, thiếu đổi `?v=` trùng và path tuyệt đối `/...` khi deploy dưới subpath — kiểm tra `<script src>`/`<link>` sau khi thêm trang.
- URL API lấy từ `window.VCB_API_BASE` nếu có, mặc định `http://localhost:3000/api` (trong `assets/js/api-client.js` và `assets/js/dashboard.js`). CORS backend mặc định cho phép `localhost:8000` và `127.0.0.1:8000`.
- Chế độ offline là thiết kế chính thức: khi backend không phản hồi, trang chủ/cards/news dùng mock data cục bộ và dashboard dùng `seedOfflineDashboardData()`. Loader phụ fail-soft bằng `console.info`, không được làm vỡ trang hay hiện panel lỗi trống. Guard đăng nhập vẫn phải giữ nguyên.
- Màu thương hiệu là **xanh lá VCB**, giữ nguyên theo logo trong repo: `--vcb-primary: #006838`, neo tối `--vcb-primary-dark: #004F2E` (định nghĩa ở đầu `assets/css/base.css`). Không đổi sang xanh dương — premise đó đã bị đính chính sai trong `UI_REVIEW_PLAN.md` đợt 4. Ưu tiên dùng token `var(--vcb-...)` thay vì hex cứng.
- Ngôn ngữ UI: tiếng Việt. Chuẩn `lang="vi-VN"`. Trang nội bộ (`dashboard`, `card-ops`, `tra-cuu`, `legal`) dùng `noindex,nofollow`.
- Toàn bộ chữ "Demo" và các disclaimer "mô phỏng/thử nghiệm/minh họa" đã được gỡ khỏi UI (11-12-2026) để giao diện như ứng dụng thật; footer chỉ còn "© 2026 Vietcombank". Identifier nội bộ (`demo.vcb`, `demo1234`, class `demo-badge` trong CSS) giữ nguyên vì là cơ chế đăng nhập/lưu phiên, không hiển thị. Không thêm lại nhãn demo/mô phỏng lên UI.
- Logo: file trong `assets/images/brands/` có ghi nguồn/giấy phép ở `assets/images/brands/README.md`; chỉ dùng cho demo cục bộ.
- Không sửa file ngoài phạm vi yêu cầu; không refactor kèm. Không commit `.env*`, secret, file DB (`*.db`, `*.db-wal`, `*.db-shm`), `node_modules/`, `.DS_Store`. Backend lockfile là runtime dependency thật (sqlite3, bcryptjs nằm ở `dependencies`, không chuyển sang dev).
- Commit theo kiểu repo đã dùng: `feat(scope): ...` / `fix(scope): ...` viết bằng tiếng Việt, một commit một việc.

## Kiểm tra trước khi báo xong

1. Backend (khi chạm backend): `cd backend && npm test` (Jest, hiện 13 test) và `node --check` các file vừa sửa. Đừng chạy test ghi đè DB thật — test dùng DB scratch riêng.
2. Mở trang liên quan trên static server (`python3 -m http.server 8000`), xem console: không pageerror, không lỗi đỏ (warning backend offline ở chế độ tĩnh là đúng thiết kế). Kiểm tra cả khi backend tắt hẳn (dashboard vẫn render số liệu offline) và khi chưa đăng nhập (vẫn redirect login).
3. Kiểm tra responsive mobile (320–430px) không tràn ngang cho thay đổi UI.
4. `git status` sạch phần ngoài phạm vi trước khi commit; commit riêng từng việc.

## Báo cáo

Tiếng Việt, ngắn: Kết quả · Đã làm · Cần người dùng làm · Lưu ý.
