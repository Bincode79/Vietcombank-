# Vietcombank Web Demo (Static HTML/CSS/JS)

Giao diện mô phỏng website **Vietcombank** và **VCB Digibank** chạy hoàn toàn cục bộ bằng HTML/CSS/JS thuần, không phụ thuộc CDN hay công cụ build.

> **Lưu ý:** Đây là bản demo giao diện tĩnh dùng dữ liệu giả lập (mock data), không kết nối hệ thống ngân hàng thật. Không nhập mật khẩu, mã PIN hay OTP thật.

## Chạy cục bộ

Khởi động static server tại thư mục dự án:

```bash
python3 -m http.server 8000
```

Sau đó truy cập:
- Trang chủ: `http://localhost:8000/`
- Đăng nhập Demo: `http://localhost:8000/pages/auth/login.html`
- Dashboard VCB Digital: `http://localhost:8000/dashboard.html` (sau khi đăng nhập demo)
- Hệ thống Điều phối Thẻ (Card Ops): `http://localhost:8000/pages/card-ops/`

## Cấu trúc chính

```text
/Users/user/Vietcombank/
├── index.html                  # Trang chủ (Hero, Thẻ, Tin tức & Ưu đãi, Footer)
├── dashboard.html              # Dashboard VCB Digital 8 phân mục tương tác
├── script.js                   # Điều hướng mobile, slider, login demo, dashboard logic
├── style.css                   # Stylesheet dùng chung (bao gồm Card Ops & @media print)
├── assets/
│   ├── data/
│   │   ├── cards.js            # Dữ liệu 8 sản phẩm thẻ (CARDS_DATA)
│   │   └── news.js             # Dữ liệu 8 bài viết tin tức/ưu đãi/sự kiện (NEWS_DATA)
│   ├── js/
│   │   ├── cards.js            # Carousel, lọc loại/cấp/phí/tìm kiếm, modal chi tiết/nâng/huỷ thẻ
│   │   ├── news.js             # Lọc chuyên mục & phân trang "Xem thêm"
│   │   └── registration.js     # Form đăng ký mở thẻ 5 bước + validation
│   └── images/                 # Ảnh SVG thẻ, tin tức và icon cục bộ
└── pages/
    ├── auth/login.html         # Đăng nhập VCB Digibank (chế độ Demo)
    ├── card-ops/index.html     # Điều phối trạng thái hồ sơ thẻ (nội bộ)
    ├── cards/dang-ky-the/      # 8 trang đăng ký mở thẻ trực tuyến
    └── news/                   # 8 trang chi tiết tin tức, ưu đãi và sự kiện
```

## Tính năng chính

- **Trang chủ (`index.html`)**: Slider banner, gợi ý truy cập nhanh, lời chào theo giờ, tìm kiếm thẻ, carousel 8 loại thẻ với lọc theo loại/cấp độ/phí năm, modal xem chi tiết/nâng thẻ/huỷ thẻ, tin tức phân trang theo chuyên mục.
- **Đăng ký thẻ 5 bước (`pages/cards/dang-ky-the/*.html`)**: Kiểm tra tuổi (>= 18), CCCD 12 số, SĐT 10–11 số, email, chi nhánh nhận thẻ, màn hình xác nhận thoát HTML an toàn và mã hồ sơ giả lập `VCB-xxxxxx`.
- **VCB Digibank Demo (`pages/auth/login.html` → `dashboard.html`)**: Nút điền nhanh tài khoản thử nghiệm (`demo.vcb`), quản lý tài khoản, chuyển tiền 24/7, thanh toán hóa đơn/nạp thẻ, khóa/mở & chỉnh hạn mức thẻ, mở sổ tiết kiệm, trả dư nợ thẻ, cài đặt và hộp thông báo.
- **Card Ops (`pages/card-ops/index.html`)**: Thống kê KPI 4 trạng thái, lọc & tìm kiếm theo mã hồ sơ/tên/SĐT/CCCD, drawer cập nhật trạng thái & nhật ký điều phối.
