# Kế hoạch bổ sung tính năng: THẺ (Cards)

## 1. Mục tiêu
Bổ sung section "Thẻ" vào trang chủ Vietcombank clone, hiển thị các loại thẻ chính (Credit, Debit, Prepaid) với tính năng:
- Carousel/slider thẻ nổi bật
- Lọc theo loại thẻ
- **3 hành động chính: Mở Thẻ Tín Dụng - Nâng Thẻ Tín Dụng - Huỷ Thẻ Tín Dụng**
- Responsive mobile-first

## 2. Vị trí trên trang
```
Header
├── Mega Menu (đã có)
├── Suggestion Bar (đã có)
├── Greeting + Search (đã có)
├── Hero Banner (đã có)
├── SECTION THẺ (MỚI - thêm ở đây)
│   ├── Carousel thẻ nổi bật
│   ├── Filter tabs (Tín dụng / Ghi nợ / Trả trước)
│   ├── Tier filter (Cao cấp / Tiêu chuẩn / Cơ bản)
│   ├── **Action Cards: Mở thẻ / Nâng thẻ / Huỷ thẻ**
│   └── CTA Tư vấn
├── Các section khác (Tin tức, Ưu đãi, Footer)
```

## 2.1. Luồng người dùng (User Flows) cho 3 hành động chính

### 2.1.1 Mở Thẻ Tín Dụng (Open Credit Card)
```
User → Chọn thẻ từ Carousel → Click "Đăng ký ngay" → Trang đăng ký online
    → Điền thông tin cá nhân (CCCD, SĐT, Email, Thu nhập)
    → Xác thực OTP → Chờ duyệt (thời gian thực: 5-15 phút)
    → Nhận kết quả qua SMS/Email → Kích hoạt thẻ qua VCB Digibank
```

### 2.1.2 Nâng Thẻ Tín Dụng (Upgrade Credit Card)
```
User → Đăng nhập VCB Digibank → Chọn thẻ hiện tại → "Nâng cấp thẻ"
    → Chọn thẻ cấp cao hơn (Classic→Gold→Platinum→Infinite)
    → Hệ thống kiểm tra: Thu nhập, Lịch sử sử dụng, Điểm tín dụng
    → Hiển thị ưu đãi nâng cấp (miễn phí năm đầu, tặng điểm)
    → Xác nhận OTP → Duyệt tự động/nhân viên
    → Thẻ mới gửi tận nhà / Active ngay trên app
```

### 2.1.3 Huỷ Thẻ Tín Dụng (Cancel Credit Card)
```
User → Đăng nhập VCB Digibank → Chọn thẻ → "Huỷ thẻ"
    → Hiển thị cảnh báo: Phí năm chưa đóng, Điểm thưởng, Hạn mức còn lại
    → Kiểm tra nợ: Phải trả hết nợ mới được huỷ
    → Xác nhận OTP + Chữ ký điện tử
    → Hủy thành công → Thẻ ngừng hoạt động ngay
    → Hoàn điểm thưởng (nếu có) về tài khoản thanh toán
```

## 3. Cấu trúc dữ liệu thẻ (static JSON)

```javascript
// assets/data/cards.js
const CARDS_DATA = [
  {
    id: 'vcb-visa-infinite',
    name: 'Visa Infinite',
    type: 'credit',
    tier: 'premium',
    image: 'assets/images/cards/visa-infinite.png',
    shortDesc: 'Thẻ tín dụng cao cấp nhất, hạn mức lên đến 5 tỷ VNĐ',
    benefits: ['Lounge Priority Pass', 'Bảo hiểm du lịch 500 triệu', 'Hoàn tiền 5%'],
    annualFee: '4.000.000 VNĐ/năm',
    promo: 'Miễn phí năm đầu',
    ctaText: 'Đăng ký ngay',
    ctaLink: '/dang-ky-the/visa-infinite',
    badge: 'Hot'
  },
  {
    id: 'vcb-mastercard-world',
    name: 'Mastercard World',
    type: 'credit',
    tier: 'premium',
    image: 'assets/images/cards/mastercard-world.png',
    shortDesc: 'Thẻ tín dụng quốc tế, ưu đãi du lịch & mua sắm',
    benefits: ['Lounge Key', 'Bảo hiểm 300 triệu', 'Hoàn tiền 3%'],
    annualFee: '2.500.000 VNĐ/năm',
    promo: 'Miễn phí năm đầu',
    ctaText: 'Đăng ký ngay',
    ctaLink: '/dang-ky-the/mastercard-world',
    badge: 'Mới'
  },
  {
    id: 'vcb-visa-platinum',
    name: 'Visa Platinum',
    type: 'credit',
    tier: 'standard',
    image: 'assets/images/cards/visa-platinum.png',
    shortDesc: 'Thẻ tín dụng bạc, phù hợp doanh nhân',
    benefits: ['Lounge国内', 'Bảo hiểm 200 triệu', 'Hoàn tiền 2%'],
    annualFee: '1.200.000 VNĐ/năm',
    promo: 'Tặng 500k điểm thưởng',
    ctaText: 'Đăng ký ngay',
    ctaLink: '/dang-ky-the/visa-platinum',
    badge: null
  },
  {
    id: 'vcb-mastercard-gold',
    name: 'Mastercard Gold',
    type: 'credit',
    tier: 'standard',
    image: 'assets/images/cards/mastercard-gold.png',
    shortDesc: 'Thẻ tín dụng vàng, hạn mức linh hoạt',
    benefits: ['Ưu đãi ăn uống', 'Bảo hiểm 100 triệu', 'Hoàn tiền 1.5%'],
    annualFee: '600.000 VNĐ/năm',
    promo: 'Miễn phí năm đầu',
    ctaText: 'Đăng ký ngay',
    ctaLink: '/dang-ky-the/mastercard-gold',
    badge: null
  },
  {
    id: 'vcb-visa-classic',
    name: 'Visa Classic',
    type: 'credit',
    tier: 'basic',
    image: 'assets/images/cards/visa-classic.png',
    shortDesc: 'Thẻ tín dụng cơ bản, dễ duyệt',
    benefits: ['An toàn 3D Secure', 'Hạn mức tới 100 triệu', 'Quản trị online'],
    annualFee: '300.000 VNĐ/năm',
    promo: 'Miễn phí trọn đời khi active',
    ctaText: 'Đăng ký ngay',
    ctaLink: '/dang-ky-the/visa-classic',
    badge: 'Best seller'
  },
  {
    id: 'vcb-debit-mastercard',
    name: 'Debit Mastercard',
    type: 'debit',
    tier: 'standard',
    image: 'assets/images/cards/debit-mastercard.png',
    shortDesc: 'Thẻ ghi nợ quốc tế, chi tiêu trực tiếp tài khoản',
    benefits: ['Rút tiền toàn cầu', 'Mua online an toàn', 'Không phí năm'],
    annualFee: 'Miễn phí',
    promo: 'Tặng 50k khi mở thẻ đầu tiên',
    ctaText: 'Mở thẻ ngay',
    ctaLink: '/dang-ky-the/debit-mastercard',
    badge: 'Miễn phí'
  },
  {
    id: 'vcb-debit-visa',
    name: 'Debit Visa',
    type: 'debit',
    tier: 'standard',
    image: 'assets/images/cards/debit-visa.png',
    shortDesc: 'Thẻ ghi nợ Visa, liên kết tài khoản VCB Digibank',
    benefits: ['Thanh toán không tiếp xúc', 'Quản lý qua app', 'An toàn OTP'],
    annualFee: 'Miễn phí',
    promo: 'Hoàn 1% giao dịch online',
    ctaText: 'Mở thẻ ngay',
    ctaLink: '/dang-ky-the/debit-visa',
    badge: null
  },
  {
    id: 'vcb-prepaid-student',
    name: 'Thẻ Prepaid Sinh viên',
    type: 'prepaid',
    tier: 'basic',
    image: 'assets/images/cards/prepaid-student.png',
    shortDesc: 'Thẻ trả trước cho sinh viên, không cần chứng minh thu nhập',
    benefits: ['Mở online 5 phút', 'Chi tiêu kiểm soát', 'Ưu đãi học tập'],
    annualFee: '50.000 VNĐ/năm',
    promo: 'Tặng 100k điểm mở thẻ',
    ctaText: 'Làm thẻ ngay',
    ctaLink: '/dang-ky-the/prepaid-student',
    badge: 'Sinh viên'
  }
];

const CARD_TYPES = [
  { value: 'all', label: 'Tất cả', icon: 'assets/images/icons/all-cards.svg' },
  { value: 'credit', label: 'Tín dụng', icon: 'assets/images/icons/credit-card.svg' },
  { value: 'debit', label: 'Ghi nợ', icon: 'assets/images/icons/debit-card.svg' },
  { value: 'prepaid', label: 'Trả trước', icon: 'assets/images/icons/prepaid-card.svg' }
];

const CARD_TIERS = [
  { value: 'all', label: 'Tất cả' },
  { value: 'premium', label: 'Cao cấp (Platinum+)', color: '#074C31' },
  { value: 'standard', label: 'Tiêu chuẩn (Gold)', color: '#A1C038' },
  { value: 'basic', label: 'Cơ bản (Classic)', color: '#666' }
];
```

## 4. Giao diện (UI Components)

### 4.1 Section Wrapper
```html
<section class="home-cards" id="cardsSection" aria-labelledby="cardsTitle">
  <div class="container-xxl">
    <!-- Header section -->
    <header class="section-header">
      <h2 id="cardsTitle" class="section-title">
        <span class="section-icon"><img src="assets/images/icons/cards-section.svg" alt="" width="28" height="28"></span>
        Thẻ Vietcombank
      </h2>
      <p class="section-subtitle">Đa dạng loại thẻ, ưu đãi độc quyền, đăng ký online 5 phút</p>
      <a href="/the-tin-dung" class="section-view-all">Xem tất cả thẻ <i class="icon-arrow-right"></i></a>
    </header>

    <!-- Filter tabs -->
    <div class="cards-filter" role="tablist" aria-label="Lọc loại thẻ">
      <button role="tab" class="filter-tab active" data-type="all" aria-selected="true">
        <img src="assets/images/icons/all-cards.svg" alt="" width="20" height="20">
        <span>Tất cả</span>
      </button>
      <button role="tab" class="filter-tab" data-type="credit" aria-selected="false">
        <img src="assets/images/icons/credit-card.svg" alt="" width="20" height="20">
        <span>Tín dụng</span>
        <span class="filter-count" data-count-credit>6</span>
      </button>
      <button role="tab" class="filter-tab" data-type="debit" aria-selected="false">
        <img src="assets/images/icons/debit-card.svg" alt="" width="20" height="20">
        <span>Ghi nợ</span>
        <span class="filter-count" data-count-debit>2</span>
      </button>
      <button role="tab" class="filter-tab" data-type="prepaid" aria-selected="false">
        <img src="assets/images/icons/prepaid-card.svg" alt="" width="20" height="20">
        <span>Trả trước</span>
        <span class="filter-count" data-count-prepaid>1</span>
      </button>
    </div>

    <!-- Tier filter (mobile: dropdown, desktop: pills) -->
    <div class="cards-tier-filter" role="group" aria-label="Lọc cấp thẻ">
      <label class="tier-label">Cấp thẻ:</label>
      <select id="tierFilter" class="tier-select" aria-label="Chọn cấp thẻ">
        <option value="all">Tất cả cấp độ</option>
        <option value="premium">Cao cấp (Platinum+)</option>
        <option value="standard">Tiêu chuẩn (Gold)</option>
        <option value="basic">Cơ bản (Classic)</option>
      </select>
      <div class="tier-pills d-none d-lg-flex" role="radiogroup" aria-label="Cấp thẻ">
        <label class="tier-pill"><input type="radio" name="tier" value="all" checked><span>Tất cả</span></label>
        <label class="tier-pill" style="--tier-color:#074C31"><input type="radio" name="tier" value="premium"><span>Cao cấp</span></label>
        <label class="tier-pill" style="--tier-color:#A1C038"><input type="radio" name="tier" value="standard"><span>Tiêu chuẩn</span></label>
        <label class="tier-pill" style="--tier-color:#666"><input type="radio" name="tier" value="basic"><span>Cơ bản</span></label>
      </div>
    </div>

    <!-- Cards carousel/grid -->
    <div class="cards-carousel-wrapper">
      <div class="cards-carousel" id="cardsCarousel" role="list" aria-label="Danh sách thẻ">
        <!-- Cards injected by JS -->
      </div>
      <!-- Navigation arrows -->
      <button class="carousel-btn carousel-prev" aria-label="Thẻ trước" disabled>
        <i class="icon-arrow-left"></i>
      </button>
      <button class="carousel-btn carousel-next" aria-label="Thẻ sau">
        <i class="icon-arrow-right"></i>
      </button>
      <!-- Dots indicator -->
      <div class="carousel-dots" role="tablist" aria-label="Chọn thẻ"></div>
    </div>

    <!-- CTA banner -->
    <div class="cards-cta-banner">
      <div class="cta-content">
        <h3>Chưa tìm thấy thẻ phù hợp?</h3>
        <p>Tư vấn chuyên viên VCB giúp bạn chọn thẻ tối ưu nhất</p>
      </div>
      <a href="/tu-van-the" class="btn btn-outline-primary">Tư vấn miễn phí</a>
    </div>
  </div>
</section>
```

### 4.2 Card Item Template
```html
<article class="card-item" role="listitem" data-type="credit" data-tier="premium" data-id="vcb-visa-infinite">
  <div class="card-inner">
    <!-- Badge -->
    <div class="card-badge" data-badge="Hot">Hot</div>

    <!-- Card visual -->
    <div class="card-visual">
      <img src="assets/images/cards/visa-infinite.png" alt="Visa Infinite" loading="lazy">
      <div class="card-network"><img src="assets/images/icons/visa-logo.svg" alt="Visa"></div>
      <div class="card-tier-indicator premium"></div>
    </div>

    <!-- Card info -->
    <div class="card-info">
      <h3 class="card-name">Visa Infinite</h3>
      <p class="card-desc">Thẻ tín dụng cao cấp nhất, hạn mức lên đến 5 tỷ VNĐ</p>

      <!-- Benefits -->
      <ul class="card-benefits">
        <li><i class="icon-check"></i> Lounge Priority Pass</li>
        <li><i class="icon-check"></i> Bảo hiểm du lịch 500 triệu</li>
        <li><i class="icon-check"></i> Hoàn tiền 5%</li>
      </ul>

      <!-- Fee & Promo -->
      <div class="card-meta">
        <div class="card-fee">
          <span class="fee-label">Phí năm</span>
          <span class="fee-value">4.000.000 VNĐ</span>
        </div>
        <div class="card-promo">Miễn phí năm đầu</div>
      </div>

      <!-- CTA Group: 3 hành động chính -->
      <div class="card-actions">
        <a href="/dang-ky-the/visa-infinite" class="card-cta btn btn-primary" data-action="open">
          <i class="icon-plus-card"></i> Mở thẻ
        </a>
        <button class="card-cta btn btn-secondary" data-action="upgrade" data-card-id="vcb-visa-infinite">
          <i class="icon-upgrade"></i> Nâng thẻ
        </button>
        <button class="card-cta btn btn-outline" data-action="cancel" data-card-id="vcb-visa-infinite">
          <i class="icon-close-card"></i> Huỷ thẻ
        </button>
      </div>
    </div>
  </div>
</article>
```

## 5. CSS (thêm vào style.css)

```css
/* ---------- CARDS SECTION ---------- */
.home-cards {
  padding: 60px 0;
  background: #fff;
}

.section-header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 32px;
}

.section-title {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 26px;
  font-weight: 700;
  color: #074C31;
  margin: 0;
}

.section-icon img {
  width: 28px;
  height: 28px;
}

.section-subtitle {
  font-size: 15px;
  color: #666;
  margin: 4px 0 0;
}

.section-view-all {
  font-size: 14px;
  font-weight: 500;
  color: #074C31;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.section-view-all:hover {
  color: #A1C038;
}

/* Filter tabs */
.cards-filter {
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
  overflow-x: auto;
  padding-bottom: 8px;
  scrollbar-width: none;
}

.cards-filter::-webkit-scrollbar { display: none; }

.filter-tab {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  background: #fafafa;
  border: 1px solid #eee;
  border-radius: 24px;
  font-size: 14px;
  font-weight: 500;
  color: #333;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.2s;
}

.filter-tab:hover {
  border-color: #074C31;
  color: #074C31;
}

.filter-tab.active {
  background: linear-gradient(86.7deg, #074C31 0.85%, #A1C038 98.94%);
  border-color: transparent;
  color: #fff;
}

.filter-tab.active .filter-count {
  background: rgba(255,255,255,0.2);
  color: #fff;
}

.filter-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 20px;
  height: 20px;
  padding: 0 6px;
  background: #e7f3ec;
  border-radius: 10px;
  font-size: 12px;
  font-weight: 600;
  color: #074C31;
}

/* Tier filter */
.cards-tier-filter {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 24px;
  flex-wrap: wrap;
}

.tier-label {
  font-size: 14px;
  font-weight: 500;
  color: #333;
  white-space: nowrap;
}

.tier-select {
  flex: 1;
  max-width: 220px;
  padding: 10px 14px;
  border: 1px solid #ddd;
  border-radius: 8px;
  font-size: 14px;
  color: #333;
  background: #fff;
  cursor: pointer;
}

.tier-pills {
  display: flex;
  gap: 8px;
}

.tier-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  background: #fafafa;
  border: 1px solid #eee;
  border-radius: 20px;
  font-size: 13px;
  font-weight: 500;
  color: #555;
  cursor: pointer;
  transition: all 0.2s;
}

.tier-pill:hover {
  border-color: var(--tier-color, #074C31);
}

.tier-pill input { display: none; }

.tier-pill input:checked + span {
  background: var(--tier-color, #074C31);
  color: #fff;
}

/* Carousel */
.cards-carousel-wrapper {
  position: relative;
  margin: 0 -10px;
  padding: 0 10px 20px;
}

.cards-carousel {
  display: flex;
  gap: 20px;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  scrollbar-width: none;
  padding: 0 10px 10px;
}

.cards-carousel::-webkit-scrollbar { display: none; }

.card-item {
  flex: 0 0 300px;
  scroll-snap-align: start;
}

@media (max-width: 992px) {
  .card-item { flex: 0 0 260px; }
}

@media (max-width: 480px) {
  .card-item { flex: 0 0 240px; }
}

/* Card item */
.card-item {
  perspective: 1000px;
}

.card-inner {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: #fff;
  border: 1px solid #eee;
  border-radius: 16px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0,0,0,0.04);
  transition: all 0.3s;
}

.card-inner:hover {
  border-color: #074C31;
  box-shadow: 0 8px 24px rgba(7,76,49,0.12);
  transform: translateY(-4px);
}

.card-badge {
  position: absolute;
  top: 12px;
  right: 12px;
  z-index: 2;
  padding: 4px 10px;
  border-radius: 12px;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.card-badge[data-badge="Hot"] { background: #fee2e2; color: #dc2626; }
.card-badge[data-badge="Mới"] { background: #dcfce7; color: #16a34a; }
.card-badge[data-badge="Best seller"] { background: #fef3c7; color: #d97706; }
.card-badge[data-badge="Miễn phí"] { background: #e7f3ec; color: #074C31; }
.card-badge[data-badge="Sinh viên"] { background: #e0e7ff; color: #4f46e5; }

.card-visual {
  position: relative;
  height: 160px;
  background: linear-gradient(135deg, #074C31 0%, #A1C038 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.card-visual img {
  max-width: 100%;
  max-height: 100%;
  filter: drop-shadow(0 8px 16px rgba(0,0,0,0.2));
}

.card-network {
  position: absolute;
  top: 16px;
  right: 16px;
  width: 40px;
  height: 24px;
}

.card-network img { width: 100%; height: 100%; object-fit: contain; }

.card-tier-indicator {
  position: absolute;
  bottom: 12px;
  left: 16px;
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.card-tier-indicator.premium { background: #ffd700; box-shadow: 0 0 8px #ffd700; }
.card-tier-indicator.standard { background: #c0c0c0; box-shadow: 0 0 8px #c0c0c0; }
.card-tier-indicator.basic { background: #cd7f32; box-shadow: 0 0 8px #cd7f32; }

.card-info {
  display: flex;
  flex-direction: column;
  flex: 1;
  padding: 20px;
  gap: 12px;
}

.card-name {
  font-size: 18px;
  font-weight: 700;
  color: #074C31;
  margin: 0;
  line-height: 1.3;
}

.card-desc {
  font-size: 13px;
  color: #666;
  margin: 0;
  line-height: 1.5;
}

.card-benefits {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 0;
  margin: 0;
}

.card-benefits li {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: #444;
}

.card-benefits .icon-check {
  flex-shrink: 0;
  width: 16px;
  height: 16px;
  color: #A1C038;
}

.card-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 8px;
  border-top: 1px solid #f0f0f0;
  margin-top: auto;
}

.card-fee {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.fee-label { font-size: 11px; color: #999; text-transform: uppercase; }
.fee-value { font-size: 14px; font-weight: 600; color: #333; }

.card-promo {
  font-size: 12px;
  font-weight: 500;
  color: #074C31;
  background: #e7f3ec;
  padding: 4px 10px;
  border-radius: 12px;
}

/* Card Actions - 3 hành động chính */
.card-actions {
  display: flex;
  gap: 8px;
  margin-top: auto;
  padding-top: 8px;
  border-top: 1px solid #f0f0f0;
}

.card-actions .card-cta {
  flex: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 10px 8px;
  font-size: 12px;
  font-weight: 600;
  border-radius: 8px;
  white-space: nowrap;
  transition: all 0.2s;
}

.card-actions .card-cta i {
  font-size: 14px;
}

.card-cta.btn-primary {
  background: linear-gradient(86.7deg, #074C31 0.85%, #A1C038 98.94%);
  border: none;
  color: #fff;
}

.card-cta.btn-primary:hover {
  box-shadow: 0 4px 12px rgba(7,76,49,0.4);
  transform: translateY(-1px);
}

.card-cta.btn-secondary {
  background: #fff;
  border: 1px solid #074C31;
  color: #074C31;
}

.card-cta.btn-secondary:hover {
  background: #074C31;
  color: #fff;
}

.card-cta.btn-outline {
  background: transparent;
  border: 1px solid #ddd;
  color: #666;
}

.card-cta.btn-outline:hover {
  border-color: #dc2626;
  color: #dc2626;
  background: #fff5f5;
}

/* Mobile: stack actions vertically */
@media (max-width: 480px) {
  .card-actions {
    flex-direction: column;
  }
  .card-actions .card-cta {
    padding: 12px;
    font-size: 13px;
  }
}

/* Carousel buttons */
.carousel-btn {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  width: 44px;
  height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #fff;
  border: 1px solid #ddd;
  border-radius: 50%;
  box-shadow: 0 2px 8px rgba(0,0,0,0.08);
  cursor: pointer;
  z-index: 10;
  transition: all 0.2s;
}

.carousel-btn:hover:not(:disabled) {
  background: #074C31;
  border-color: #074C31;
  color: #fff;
}

.carousel-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.carousel-prev { left: -12px; }
.carousel-next { right: -12px; }

.carousel-btn i { font-size: 18px; }

/* Dots */
.carousel-dots {
  display: flex;
  justify-content: center;
  gap: 8px;
  margin-top: 16px;
}

.carousel-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #ddd;
  border: none;
  cursor: pointer;
  transition: all 0.2s;
}

.carousel-dot.active {
  background: linear-gradient(86.7deg, #074C31 0.85%, #A1C038 98.94%);
  width: 24px;
  border-radius: 5px;
}

/* CTA Banner */
.cards-cta-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  padding: 32px;
  background: linear-gradient(86.7deg, #074C31 0.85%, #A1C038 98.94%);
  border-radius: 16px;
  margin-top: 32px;
}

.cta-content h3 {
  font-size: 20px;
  font-weight: 700;
  color: #fff;
  margin: 0 0 8px;
}

.cta-content p {
  font-size: 14px;
  color: rgba(255,255,255,0.9);
  margin: 0;
}

.btn-outline-primary {
  display: inline-flex;
  align-items: center;
  padding: 12px 24px;
  background: transparent;
  border: 2px solid #fff;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  color: #fff;
  white-space: nowrap;
  transition: all 0.2s;
}

.btn-outline-primary:hover {
  background: #fff;
  color: #074C31;
}

/* Mobile adjustments */
@media (max-width: 992px) {
  .home-cards { padding: 40px 0; }
  .section-title { font-size: 22px; }
  .cards-carousel-wrapper { margin: 0 -12px; padding: 0 12px 16px; }
  .card-item { flex: 0 0 260px; }
  .carousel-prev { left: 0; }
  .carousel-next { right: 0; }
  .cards-cta-banner { flex-direction: column; text-align: center; padding: 24px; }
  .tier-pills { display: none !important; }
  .tier-select { max-width: 100%; }
}

@media (max-width: 480px) {
  .card-item { flex: 0 0 240px; }
  .filter-tab { padding: 8px 12px; font-size: 13px; }
  .filter-tab span { display: none; }
  .filter-tab img { margin: 0; }
}
```

## 6. JavaScript (thêm vào script.js hoặc file riêng assets/js/cards.js)

```javascript
// assets/js/cards.js
(function() {
  'use strict';

  // Load cards data (inline or fetch from assets/data/cards.js)
  const CARDS_DATA = window.CARDS_DATA || [];

  const state = {
    currentType: 'all',
    currentTier: 'all',
    currentSlide: 0,
    cardsPerView: 4
  };

  function init() {
    renderFilterTabs();
    renderTierFilter();
    renderCarousel();
    bindEvents();
    updateCarousel();
  }

  function getFilteredCards() {
    return CARDS_DATA.filter(card => {
      const typeMatch = state.currentType === 'all' || card.type === state.currentType;
      const tierMatch = state.currentTier === 'all' || card.tier === state.currentTier;
      return typeMatch && tierMatch;
    });
  }

  function renderFilterTabs() {
    const container = document.querySelector('.cards-filter');
    if (!container) return;

    const types = [
      { value: 'all', label: 'Tất cả', icon: 'assets/images/icons/all-cards.svg' },
      { value: 'credit', label: 'Tín dụng', icon: 'assets/images/icons/credit-card.svg' },
      { value: 'debit', label: 'Ghi nợ', icon: 'assets/images/icons/debit-card.svg' },
      { value: 'prepaid', label: 'Trả trước', icon: 'assets/images/icons/prepaid-card.svg' }
    ];

    const counts = {};
    CARDS_DATA.forEach(c => counts[c.type] = (counts[c.type] || 0) + 1);

    container.innerHTML = types.map(t => `
      <button role="tab" class="filter-tab ${t.value === 'all' ? 'active' : ''}" data-type="${t.value}" aria-selected="${t.value === 'all'}">
        <img src="${t.icon}" alt="" width="20" height="20">
        <span>${t.label}</span>
        ${counts[t.value] ? `<span class="filter-count" data-count-${t.value}>${counts[t.value]}</span>` : ''}
      </button>
    `).join('');
  }

  function renderTierFilter() {
    const pills = document.query('.tier-pills');
    if (pills) {
      pills.innerHTML = `
        <label class="tier-pill"><input type="radio" name="tier" value="all" checked><span>Tất cả</span></label>
        <label class="tier-pill" style="--tier-color:#074C31"><input type="radio" name="tier" value="premium"><span>Cao cấp</span></label>
        <label class="tier-pill" style="--tier-color:#A1C038"><input type="radio" name="tier" value="standard"><span>Tiêu chuẩn</span></label>
        <label class="tier-pill" style="--tier-color:#666"><input type="radio" name="tier" value="basic"><span>Cơ bản</span></label>
      `;
    }
  }

  function renderCarousel() {
    const carousel = document.getElementById('cardsCarousel');
    const dots = document.querySelector('.carousel-dots');
    if (!carousel) return;

    const cards = getFilteredCards();

    carousel.innerHTML = cards.map(card => `
      <article class="card-item" role="listitem" data-type="${card.type}" data-tier="${card.tier}" data-id="${card.id}">
        <div class="card-inner">
          ${card.badge ? `<div class="card-badge" data-badge="${card.badge}">${card.badge}</div>` : ''}
          <div class="card-visual">
            <img src="${card.image}" alt="${card.name}" loading="lazy">
            <div class="card-network"><img src="assets/images/icons/${card.type}-logo.svg" alt="${card.type}"></div>
            <div class="card-tier-indicator ${card.tier}"></div>
          </div>
          <div class="card-info">
            <h3 class="card-name">${card.name}</h3>
            <p class="card-desc">${card.shortDesc}</p>
            <ul class="card-benefits">
              ${card.benefits.slice(0,3).map(b => `<li><i class="icon-check"></i> ${b}</li>`).join('')}
            </ul>
            <div class="card-meta">
              <div class="card-fee">
                <span class="fee-label">Phí năm</span>
                <span class="fee-value">${card.annualFee}</span>
              </div>
              <div class="card-promo">${card.promo}</div>
            </div>
            <!-- 3 hành động chính -->
            <div class="card-actions">
              <a href="${card.ctaLink}" class="card-cta btn btn-primary" data-action="open">
                <i class="icon-plus-card"></i> Mở thẻ
              </a>
              <button class="card-cta btn btn-secondary" data-action="upgrade" data-card-id="${card.id}">
                <i class="icon-upgrade"></i> Nâng thẻ
              </button>
              <button class="card-cta btn btn-outline" data-action="cancel" data-card-id="${card.id}">
                <i class="icon-close-card"></i> Huỷ thẻ
              </button>
            </div>
          </div>
        </div>
      </article>
    `).join('');

    // Render dots
    const totalSlides = Math.ceil(cards.length / state.cardsPerView);
    if (dots) {
      dots.innerHTML = Array.from({ length: totalSlides }, (_, i) =>
        `<button class="carousel-dot ${i === 0 ? 'active' : ''}" role="tab" aria-label="Slide ${i+1}" data-slide="${i}"></button>`
      ).join('');
    }

    // Bind action buttons after render
    bindActionButtons();
    updateCarousel();
  }

  function bindActionButtons() {
    // Mở thẻ - link trực tiếp, không cần JS thêm
    
    // Nâng thẻ
    document.querySelectorAll('[data-action="upgrade"]').forEach(btn => {
      btn.addEventListener('click', function(e) {
        e.preventDefault();
        const cardId = this.dataset.cardId;
        openUpgradeModal(cardId);
      });
    });

    // Huỷ thẻ
    document.querySelectorAll('[data-action="cancel"]').forEach(btn => {
      btn.addEventListener('click', function(e) {
        e.preventDefault();
        const cardId = this.dataset.cardId;
        openCancelModal(cardId);
      });
    });
  }

  function openUpgradeModal(cardId) {
    const card = CARDS_DATA.find(c => c.id === cardId);
    if (!card) return;

    // Tìm thẻ cấp cao hơn
    const tierOrder = ['basic', 'standard', 'premium'];
    const currentTierIndex = tierOrder.indexOf(card.tier);
    const higherTiers = tierOrder.slice(currentTierIndex + 1);
    const upgradeOptions = CARDS_DATA.filter(c => 
      c.type === 'credit' && higherTiers.includes(c.tier)
    );

    const modalHtml = `
      <div class="modal-overlay" id="upgradeModal" role="dialog" aria-modal="true" aria-labelledby="upgradeTitle">
        <div class="modal-container">
          <header class="modal-header">
            <h2 id="upgradeTitle">Nâng cấp thẻ ${card.name}</h2>
            <button class="modal-close" aria-label="Đóng"><i class="icon-close"></i></button>
          </header>
          <div class="modal-body">
            <p class="modal-notice">Chọn thẻ cấp cao hơn để nâng cấp. Phí năm đầu miễn phí cho thẻ mới.</p>
            <div class="upgrade-options">
              ${upgradeOptions.map(opt => `
                <label class="upgrade-option" data-target-id="${opt.id}">
                  <input type="radio" name="upgradeTarget" value="${opt.id}">
                  <div class="option-visual">
                    <img src="${opt.image}" alt="${opt.name}" width="60" height="38">
                  </div>
                  <div class="option-info">
                    <strong>${opt.name}</strong>
                    <span class="option-tier ${opt.tier}">${getTierLabel(opt.tier)}</span>
                    <div class="option-benefits">${opt.benefits.slice(0,2).join(', ')}</div>
                  </div>
                  <div class="option-fee">Phí năm: ${opt.annualFee}</div>
                </label>
              `).join('')}
            </div>
            <div class="upgrade-conditions">
              <h4>Điều kiện nâng cấp:</h4>
              <ul>
                <li>Sử dụng thẻ hiện tại ≥ 6 tháng</li>
                <li>Không nợ xấu, trả nợ đúng hạn</li>
                <li>Thu nhập đáp ứng yêu cầu thẻ mới</li>
                <li>Điểm tín dụng CIC tốt</li>
              </ul>
            </div>
          </div>
          <footer class="modal-footer">
            <button class="btn btn-secondary modal-close-btn">Hủy</button>
            <button class="btn btn-primary" id="confirmUpgrade">Xác nhận nâng cấp</button>
          </footer>
        </div>
      </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHtml);
    setupModal('upgradeModal', () => confirmUpgrade(cardId));
  }

  function openCancelModal(cardId) {
    const card = CARDS_DATA.find(c => c.id === cardId);
    if (!card) return;

    const modalHtml = `
      <div class="modal-overlay" id="cancelModal" role="dialog" aria-modal="true" aria-labelledby="cancelTitle">
        <div class="modal-container">
          <header class="modal-header">
            <h2 id="cancelTitle">Huỷ thẻ ${card.name}</h2>
            <button class="modal-close" aria-label="Đóng"><i class="icon-close"></i></button>
          </header>
          <div class="modal-body">
            <div class="warning-banner">
              <i class="icon-warning"></i>
              <div>
                <strong>Lưu ý quan trọng:</strong> Việc huỷ thẻ không thể hoàn tác.
              </div>
            </div>
            <div class="cancel-checklist">
              <h4>Trước khi huỷ, vui lòng kiểm tra:</h4>
              <label><input type="checkbox" required> Đã thanh toán hết số dư nợ (kể cả giao dịch chờ duyệt)</label>
              <label><input type="checkbox" required> Đã đổi điểm thưởng (nếu có) - điểm sẽ bị mất khi huỷ</label>
              <label><input type="checkbox" required> Đã hủy các thanh toán tự động liên kết thẻ này</label>
              <label><input type="checkbox" required> Hiểu rằng phí năm đã thu không hoàn lại</label>
            </div>
            <div class="cancel-reason">
              <label>Lý do huỷ thẻ:</label>
              <select id="cancelReason">
                <option value="">Chọn lý do</option>
                <option value="fee">Phí năm cao</option>
                <option value="limit">Hạn mức thấp</option>
                <option value="benefits">Ưu đãi không phù hợp</option>
                <option value="switch">Chuyển sang ngân hàng/thẻ khác</option>
                <option value="other">Lý do khác</option>
              </select>
            </div>
            <p class="cancel-note">Sau khi xác nhận, thẻ sẽ ngừng hoạt động ngay lập tức. Thẻ vật lý vui lòng cắt hủy (cắt chip, dải từ).</p>
          </div>
          <footer class="modal-footer">
            <button class="btn btn-secondary modal-close-btn">Giữ thẻ</button>
            <button class="btn btn-danger" id="confirmCancel" disabled>Xác nhận huỷ thẻ</button>
          </footer>
        </div>
      </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHtml);
    setupCancelModal('cancelModal', cardId);
  }

  function setupModal(modalId, onConfirm) {
    const modal = document.getElementById(modalId);
    if (!modal) return;

    const closeBtn = modal.querySelector('.modal-close, .modal-close-btn');
    const confirmBtn = modal.querySelector('#confirmUpgrade');

    function close() {
      modal.classList.add('closing');
      setTimeout(() => modal.remove(), 200);
      document.body.style.overflow = '';
    }

    closeBtn?.addEventListener('click', close);
    modal.addEventListener('click', e => { if (e.target === modal) close(); });
    document.addEventListener('keydown', function esc(e) { if (e.key === 'Escape') { close(); document.removeEventListener('keydown', esc); }});

    confirmBtn?.addEventListener('click', () => { onConfirm(); close(); });
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(() => modal.classList.add('open'));
  }

  function setupCancelModal(modalId, cardId) {
    const modal = document.getElementById(modalId);
    if (!modal) return;

    const checkboxes = modal.querySelectorAll('.cancel-checklist input[type="checkbox"]');
    const confirmBtn = modal.querySelector('#confirmCancel');

    function checkAllChecked() {
      const allChecked = Array.from(checkboxes).every(cb => cb.checked);
      const reasonSelected = modal.querySelector('#cancelReason').value;
      confirmBtn.disabled = !(allChecked && reasonSelected);
    }

    checkboxes.forEach(cb => cb.addEventListener('change', checkAllChecked));
    modal.querySelector('#cancelReason').addEventListener('change', checkAllChecked);

    setupModal(modalId, () => confirmCancel(cardId));
  }

  function confirmUpgrade(cardId) {
    // Giả lập gọi API
    showToast('Đã gửi yêu cầu nâng cấp thẻ. Chuyên viên sẽ liên hệ trong 24h.', 'success');
    // Track event
    console.log('[Cards] Upgrade requested:', cardId);
  }

  function confirmCancel(cardId) {
    // Giả lập gọi API
    showToast('Thẻ đã được huỷ thành công. Thẻ vật lý vui lòng cắt hủy.', 'success');
    // Track event
    console.log('[Cards] Cancel confirmed:', cardId);
  }

  function getTierLabel(tier) {
    const labels = { premium: 'Cao cấp', standard: 'Tiêu chuẩn', basic: 'Cơ bản' };
    return labels[tier] || tier;
  }

  function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `<i class="icon-${type === 'success' ? 'check-circle' : 'info-circle'}"></i><span>${message}</span>`;
    document.body.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add('show'));
    setTimeout(() => { toast.classList.remove('show'); setTimeout(() => toast.remove(), 200); }, 3000);
  }

  function updateCarousel() {
    const carousel = document.getElementById('cardsCarousel');
    const prevBtn = document.querySelector('.carousel-prev');
    const nextBtn = document.querySelector('.carousel-next');
    const dots = document.querySelectorAll('.carousel-dot');

    if (!carousel) return;

    const cards = carousel.querySelectorAll('.card-item');
    const cardWidth = cards[0]?.offsetWidth + 20 || 320;
    const visibleCount = Math.floor(carousel.offsetWidth / cardWidth);
    state.cardsPerView = Math.max(1, visibleCount);

    const maxSlide = Math.max(0, cards.length - state.cardsPerView);
    state.currentSlide = Math.min(state.currentSlide, maxSlide);

    const translateX = -state.currentSlide * cardWidth;
    carousel.style.transform = `translateX(${translateX}px)`;

    if (prevBtn) prevBtn.disabled = state.currentSlide === 0;
    if (nextBtn) nextBtn.disabled = state.currentSlide >= maxSlide;

    dots.forEach((dot, i) => dot.classList.toggle('active', i === state.currentSlide));
  }

  function bindEvents() {
    // Filter tabs
    document.querySelectorAll('.filter-tab').forEach(btn => {
      btn.addEventListener('click', function() {
        state.currentType = this.dataset.type;
        state.currentSlide = 0;
        document.querySelectorAll('.filter-tab').forEach(b => {
          b.classList.toggle('active', b === this);
          b.setAttribute('aria-selected', b === this);
        });
        renderCarousel();
      });
    });

    // Tier pills
    document.querySelectorAll('.tier-pill input').forEach(input => {
      input.addEventListener('change', function() {
        if (this.checked) {
          state.currentTier = this.value;
          state.currentSlide = 0;
          renderCarousel();
        }
      });
    });

    // Tier select (mobile)
    const tierSelect = document.getElementById('tierFilter');
    if (tierSelect) {
      tierSelect.addEventListener('change', function() {
        state.currentTier = this.value;
        state.currentSlide = 0;
        document.querySelectorAll('.tier-pill input').forEach(i => {
          i.checked = i.value === this.value;
        });
        renderCarousel();
      });
    }

    // Carousel navigation
    const prevBtn = document.querySelector('.carousel-prev');
    const nextBtn = document.querySelector('.carousel-next');
    const carousel = document.getElementById('cardsCarousel');

    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        if (state.currentSlide > 0) {
          state.currentSlide--;
          updateCarousel();
        }
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        const cards = carousel?.querySelectorAll('.card-item');
        const maxSlide = Math.max(0, (cards?.length || 0) - state.cardsPerView);
        if (state.currentSlide < maxSlide) {
          state.currentSlide++;
          updateCarousel();
        }
      });
    }

    // Dots
    document.querySelectorAll('.carousel-dot').forEach(dot => {
      dot.addEventListener('click', function() {
        state.currentSlide = parseInt(this.dataset.slide, 10);
        updateCarousel();
      });
    });

    // Touch swipe
    let touchStartX = 0;
    if (carousel) {
      carousel.addEventListener('touchstart', e => { touchStartX = e.touches[0].clientX; }, { passive: true });
      carousel.addEventListener('touchend', e => {
        const dx = e.changedTouches[0].clientX - touchStartX;
        if (Math.abs(dx) > 50) {
          if (dx < 0) nextBtn?.click();
          else prevBtn?.click();
        }
      }, { passive: true });
    }

    // Resize handler
    window.addEventListener('resize', debounce(updateCarousel, 150));
  }

  function debounce(fn, ms) {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), ms);
    };
  }

  // Initialize when DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
```

## 7. Assets cần chuẩn bị

| File | Kích thước | Ghi chú |
|------|-----------|---------|
| `assets/images/cards/visa-infinite.png` | 300x190 | Thẻ Visa Infinite |
| `assets/images/cards/mastercard-world.png` | 300x190 | Thẻ Mastercard World |
| `assets/images/cards/visa-platinum.png` | 300x190 | Thẻ Visa Platinum |
| `assets/images/cards/mastercard-gold.png` | 300x190 | Thẻ Mastercard Gold |
| `assets/images/cards/visa-classic.png` | 300x190 | Thẻ Visa Classic |
| `assets/images/cards/debit-mastercard.png` | 300x190 | Thẻ Debit Mastercard |
| `assets/images/cards/debit-visa.png` | 300x190 | Thẻ Debit Visa |
| `assets/images/cards/prepaid-student.png` | 300x190 | Thẻ Prepaid Sinh viên |
| `assets/images/icons/all-cards.svg` | 24x24 | Icon filter "Tất cả" |
| `assets/images/icons/credit-card.svg` | 24x24 | Icon filter "Tín dụng" |
| `assets/images/icons/debit-card.svg` | 24x24 | Icon filter "Ghi nợ" |
| `assets/images/icons/prepaid-card.svg` | 24x24 | Icon filter "Trả trước" |
| `assets/images/icons/visa-logo.svg` | 40x24 | Logo Visa trên thẻ |
| `assets/images/icons/mastercard-logo.svg` | 40x24 | Logo Mastercard trên thẻ |
| `assets/images/icons/cards-section.svg` | 28x28 | Icon section header |
| `assets/images/icons/plus-card.svg` | 20x20 | Icon "Mở thẻ" |
| `assets/images/icons/upgrade.svg` | 20x20 | Icon "Nâng thẻ" |
| `assets/images/icons/close-card.svg` | 20x20 | Icon "Huỷ thẻ" |
| `assets/images/icons/warning.svg` | 20x20 | Icon cảnh báo modal huỷ |
| `assets/images/icons/check-circle.svg` | 20x20 | Icon toast success |
| `assets/images/icons/info-circle.svg` | 20x20 | Icon toast info |

## 8. Checklist triển khai

- [ ] Tạo file `assets/data/cards.js` với dữ liệu 8 thẻ
- [ ] Tạo 8 file ảnh thẻ + 10 file icon SVG trong `assets/images/`
- [ ] Thêm HTML section vào `index.html` (sau hero-banner)
- [ ] Thêm CSS section vào `style.css` (bao gồm modal, toast, card-actions)
- [ ] Tạo file `assets/js/cards.js` và include vào `index.html`
- [ ] Test responsive: desktop (4 cột), tablet (2-3 cột), mobile (1 cột + swipe)
- [ ] Test filter tabs: Tín dụng / Ghi nợ / Trả trước
- [ ] Test tier filter: Cao cấp / Tiêu chuẩn / Cơ bản
- [ ] Test carousel: prev/next, dots, touch swipe
- [ ] Test **Mở thẻ**: link chuyển trang đăng ký
- [ ] Test **Nâng thẻ**: modal hiển thị, chọn thẻ cao hơn, xác nhận
- [ ] Test **Huỷ thẻ**: modal cảnh báo, checklist, lý do, xác nhận
- [ ] Test toast notifications
- [ ] Verify all images load (HTTP 200)
- [ ] Verify accessibility: ARIA labels, keyboard nav, focus states, modal trap focus

## 9. Ưu tiên

| Phase | Nội dung | Ưu tiên |
|-------|----------|---------|
| 1 | Dữ liệu + HTML + CSS cơ bản (static grid, card-actions) | Cao |
| 2 | Carousel JS + filter tabs + tier filter | Cao |
| 3 | Modal Nâng thẻ + Huỷ thẻ + Toast | Cao |
| 4 | Responsive polish + accessibility | Trung bình |
| 5 | Animation polish + placeholder ảnh thật | Thấp |

## 10. Ghi chú

- Dữ liệu thẻ là **static** - không gọi API thật (tuân thủ constraint no external access)
- Ảnh thẻ có thể dùng placeholder SVG gradient màu xanh VCB nếu chưa có ảnh thật
- Section thiết kế **mobile-first**: carousel swipe tự nhiên, filter tabs cuộn ngang
- Màu sắc tuân thủ brand VCB: `#074C31`, `#A1C038`, gradient header
- **3 hành động chính** là core value: Mở thẻ (conversion), Nâng thẻ (retention/upsell), Huỷ thẻ (compliance)
- Modal dùng vanilla JS, không dependency, focus trap cho accessibility
- Toast notification tái sử dụng cho các section khác