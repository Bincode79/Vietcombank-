# Kế hoạch Nâng cấp & Hoàn thiện Website Vietcombank

## Tổng quan dự án
- **Vị trí**: `/Users/user/Vietcombank/`
- **Server**: `http://localhost:8000/` (port 8000)
- **Công nghệ**: Static HTML/CSS/JS (no build tools, no external dependencies)

## Danh sách vấn đề đã phát hiện

### 🔴 Critical (Ưu tiên cao)
1. **Homepage HTML bị polluted** - Mega menu chứa 1000+ dòng HTML duplicate từ site gốc, nhiều link trỏ ra `vietcombank.com.vn`
2. **Footer trống** - Chỉ có placeholder div
3. **Card Ops dùng CDN external** - Tailwind, Lucide, Google Fonts tải từ ngoài (vi phạm constraint no external access)
4. **Thiếu 16 trang nội bộ**:
   - 8 trang đăng ký thẻ (`/dang-ky-the/...`)
   - 8 trang chi tiết tin tức (`/tin-tuc/...`, `/uu-dai/...`, `/su-kien/...`)
5. **News "Load more" không hoạt động** - Chỉ là button dummy
6. **Dashboard các section placeholder** - 7/8 section chỉ hiển thị "Đang phát triển..."

### 🟡 High (Ưu tiên cao)
7. **Mega menu mobile chưa tối ưu** - Cấu trúc phức tạp từ site gốc chưa được cleanup
8. **CSS quá dài & lặp** - 2800+ dòng, nhiều vendor CSS duplicate
9. **Responsive dashboard chưa có** - Chỉ desktop
10. **Login page chưa đồng bộ** - login_backup.html cũ, chưa có style mới

### 🟢 Medium (Ưu tiên trung bình)
11. **Cards filter thiếu**: search by name, filter by annual fee range
12. **News pagination** - Chưa implement thực tế
13. **Dashboard section content** - Cần implement thực tế cho transfer, payments, cards, savings, loans, settings

### 🔵 Low (Ưu tiên thấp)
14. **Animation polish** - Smooth transitions, loading states
15. **Accessibility improvements** - ARIA labels, keyboard navigation
16. **Print styles** - Cho hóa đơn, biên lai

---

## Kế hoạch triển khai theo giai đoạn

### Giai đoạn 1: Cleanup & Foundation (Tuần 1)
- [x] **1.1** Dọn dẹp `index.html`: Xóa link external script/CDN, simplify navigation, fix mobile menu
- [x] **1.2** Hoàn thiện footer trên `index.html` và các trang nội bộ
- [x] **1.3** Chuẩn hóa CSS trong `style.css`: Scope Card Ops styles, bổ sung badges & print styles
- [x] **1.4** Loại bỏ CDN ngoài cho Card Ops (inline SVG icons + local CSS)
- [x] **1.5** Hoàn thiện local login page (`pages/auth/login.html`) đồng bộ style

### Giai đoạn 2: Card System Complete (Tuần 1-2)
- [x] **2.1** Tạo 8 trang đăng ký thẻ (`pages/cards/dang-ky-the/*.html`)
  - Form 5 bước: Chọn thẻ → Thông tin cá nhân → Thông tin liên hệ → Xác nhận → Kết quả
  - Validation client-side
  - Không yêu cầu PIN/CVV/OTP
  - Mock response với mã hồ sơ `VCB-xxxxxx`
- [x] **2.2** Nâng cấp Cards filter: tìm kiếm theo tên/ưu đãi, lọc theo loại, cấp thẻ và phí thường niên
- [x] **2.3** Thêm card detail view modal + modal nâng thẻ / huỷ thẻ

### Giai đoạn 3: News System Complete (Tuần 2)
- [x] **3.1** Tạo 8 trang chi tiết tin tức/ưu đãi/sự kiện (`pages/news/**`)
- [x] **3.2** Implement pagination thực tế cho nút "Xem thêm" và "Xem tất cả"
- [x] **3.3** Thêm category filter hoạt động thực tế

### Giai đoạn 4: Card Ops Localization (Tuần 2)
- [x] **4.1** Replace CDN: Tailwind/Lucide/Fonts → scoped local CSS + inline SVG icons
- [x] **4.2** Đồng bộ style với main project (màu `#006838`/`#074C31`, spacing, drawer)
- [x] **4.3** Tích hợp vào menu điều hướng và trang chủ

### Giai đoạn 5: Dashboard Implementation (Tuần 3)
- [x] **5.1** Implement section: Transfer (chuyển tiền VCB/Napas/SĐT-QR)
- [x] **5.2** Implement section: Payments (điện, nước, internet, nạp thẻ)
- [x] **5.3** Implement section: Cards Management (xem thẻ, khóa/mở, tăng hạn mức)
- [x] **5.4** Implement section: Savings (mở sổ tiết kiệm, tái tục, lãi suất)
- [x] **5.5** Implement section: Loans (dư nợ thẻ tín dụng, trả nợ, hạn mức vay)
- [x] **5.6** Implement section: Settings (tên hiển thị, sinh trắc học, thông báo)
- [x] **5.7** Responsive mobile & notification popover cho dashboard

### Giai đoạn 6: Polish & Testing (Tuần 3-4)
- [ ] **6.1** Full responsive test trên trình duyệt thực (Desktop, Tablet, Mobile)
- [x] **6.2** Accessibility & Print CSS: ARIA labels, Esc/keyboard close, `@media print`
- [ ] **6.3** Cross-browser test: Chrome, Firefox, Safari
- [ ] **6.4** Performance: Minify CSS/JS (tùy chọn khi deploy)
- [x] **6.5** Documentation: `README.md` hướng dẫn cấu trúc và chạy local

---

## Cấu trúc thư mục mục tiêu

```
/Users/user/Vietcombank/
├── index.html                    # Homepage (cleaned)
├── login.html                    # Login page (new, styled)
├── dashboard.html                # Dashboard (fully implemented)
├── style.css                     # Main stylesheet (optimized)
├── script.js                     # Main JS (modularized)
├── assets/
│   ├── css/
│   │   ├── vendor.css            # Vendor styles (normalized)
│   │   ├── components.css        # Reusable components
│   │   ├── layout.css            # Layout & grid
│   │   ├── pages.css             # Page-specific styles
│   │   └── card-ops.css          # Card Ops styles (local)
│   ├── js/
│   │   ├── vendor.js             # Vendor polyfills
│   │   ├── core.js               # Core utilities
│   │   ├── cards.js              # Cards system
│   │   ├── news.js               # News system
│   │   ├── dashboard.js          # Dashboard logic
│   │   ├── card-ops.js           # Card Ops logic
│   │   └── auth.js               # Auth/session
│   ├── data/
│   │   ├── cards.js
│   │   ├── news.js
│   │   └── mock-api.js           # Mock API responses
│   ├── images/
│   │   ├── cards/ (8 SVG)
│   │   ├── news/ (8 SVG)
│   │   ├── icons/ (20+ SVG)
│   │   └── fonts/ (Inter, local)
│   └── fonts/
│       └── Inter/ (local font files)
├── pages/
│   ├── cards/
│   │   ├── dang-ky-the/
│   │   │   ├── visa-infinite.html
│   │   │   ├── mastercard-world.html
│   │   │   ├── visa-platinum.html
│   │   │   ├── mastercard-gold.html
│   │   │   ├── visa-classic.html
│   │   │   ├── debit-mastercard.html
│   │   │   ├── debit-visa.html
│   │   │   └── prepaid-student.html
│   │   └── chi-tiet/
│   │       └── [card-id].html
│   ├── news/
│   │   ├── tin-tuc/
│   │   │   ├── vcb-ra-mat-visa-infinite.html
│   │   │   ├── digibank-5.0.html
│   │   │   ├── vcb-top3-brand-finance.html
│   │   │   └── vcb-green-loan.html
│   │   ├── uu-dai/
│   │   │   ├── applepay-phuclong.html
│   │   │   ├── tripcom-travel.html
│   │   │   └── mo-tk-online.html
│   │   └── su-kien/
│   │       └── hoi-thao-dau-tu-2025.html
│   ├── card-ops/
│   │   └── index.html            # Localized version
│   └── auth/
│       └── login.html
├── partials/
│   ├── header.html
│   ├── footer.html
│   ├── mega-menu.html
│   └── sidebar.html
└── README.md
```

---

## Quy tắc code

### HTML
- Semantic HTML5 tags
- BEM naming cho CSS classes
- ARIA labels cho accessibility
- No inline styles (trừ dynamic values)
- Meta tags đầy đủ: viewport, charset, description, OG tags

### CSS
- CSS Custom Properties cho theming
- Mobile-first responsive
- Container queries where supported
- No `!important` trừ utility classes
- Consistent spacing scale: 4, 8, 12, 16, 24, 32, 48, 64

### JavaScript
- IIFE modules pattern
- Event delegation cho dynamic content
- Debounce/throttle cho resize, scroll, input
- Error boundaries cho async operations
- No external dependencies (vanilla JS only)

### Assets
- SVG cho icons, illustrations (scalable, small)
- WebP cho photos (nếu có)
- Local fonts only (Inter variable font)
- Optimize SVG: remove metadata, minify paths

---

## Mock API Specification

### Auth
```
POST /api/auth/login
Request: { username, password, rememberMe }
Response: { success, token, user, expiresIn }

POST /api/auth/logout
Response: { success }

GET /api/auth/me
Response: { user, accounts, cards }
```

### Cards
```
GET /api/cards
Query: type, tier, feeRange, search, sort, page, limit
Response: { data: Card[], pagination }

GET /api/cards/:id
Response: CardDetail

POST /api/cards/applications
Request: { cardId, personalInfo, contactInfo }
Response: { applicationId, status, estimatedTime }
```

### Applications (Card Ops)
```
GET /api/applications
Query: status, search, page, limit
Response: { data: Application[], pagination }

PATCH /api/applications/:id
Request: { status, note, missingDocs, deadline }
Response: { success, application }

GET /api/applications/:id/logs
Response: { logs: LogEntry[] }
```

### News
```
GET /api/news
Query: category, page, limit
Response: { data: NewsItem[], pagination }

GET /api/news/:slug
Response: NewsDetail
```

### Dashboard
```
GET /api/dashboard/overview
Response: { balance, stats, recentTransactions, accounts }

GET /api/accounts
Response: { accounts: Account[] }

GET /api/transactions
Query: accountId, type, dateFrom, dateTo, page, limit
Response: { data: Transaction[], pagination }

POST /api/transfer
Request: { fromAccount, toAccount, amount, note, method }
Response: { transactionId, status, fee }
```

---

## Checklist hoàn thiện (Definition of Done)

### Mỗi trang phải:
- [ ] HTML valid (W3C validator)
- [ ] Responsive: 320px, 768px, 1024px, 1440px
- [ ] Keyboard navigable (Tab, Enter, Escape)
- [ ] Screen reader friendly (ARIA labels, landmarks)
- [ ] Color contrast ≥ 4.5:1 (WCAG AA)
- [ ] No console errors
- [ ] Load < 3s on 3G simulation
- [ ] Print stylesheet works

### Mỗi component phải:
- [ ] Reusable (không hardcode content)
- [ ] State management rõ ràng
- [ ] Error handling (empty, loading, error states)
- [ ] Unit testable (pure functions tách riêng)

### Documentation:
- [ ] README.md: Setup, run, structure
- [ ] API_SPEC.md: Mock API contracts
- [ ] COMPONENTS.md: Component library
- [ ] DEPLOYMENT.md: Static hosting guide

---

## Ghi chú triển khai

1. **Không dùng build tools** - Giữ nguyên static files, có thể dùng script đơn giản để concat/minify nếu cần
2. **Local-first** - Tất cả assets (fonts, icons, CSS frameworks) phải local
3. **Progressive enhancement** - Core functionality works without JS, JS enhances UX
4. **Backward compatibility** - Hỗ trợ IE11+ (polyfills nếu cần)
5. **Security** - No sensitive data in localStorage, sanitize all user input, CSP headers khi deploy

---

## Bắt đầu ngay

**Task đầu tiên**: Cleanup `index.html` - Xóa external links, simplify mega-menu, fix footer.

Tôi sẽ bắt đầu triển khai ngay bây giờ.