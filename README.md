# Vietcombank Web Demo (Static HTML/CSS/JS)

Giao diện mô phỏng website **Vietcombank** và **VCB Digibank** chạy hoàn toàn cục bộ bằng HTML/CSS/JS thuần, không phụ thuộc CDN hay công cụ build.

> **Lưu ý:** Đây là bản demo giao diện tĩnh dùng dữ liệu giả lập (mock data), không kết nối hệ thống ngân hàng thật. Không nhập mật khẩu, mã PIN hay OTP thật. (Dòng lưu ý này chỉ nằm trong README cho người phát triển, không hiển thị trên giao diện.)

> **Logo:** Bản vector trong `assets/images/brands/` được ghi nguồn và giấy phép trong [README tài sản](assets/images/brands/README.md). Đây là nhãn hiệu Vietcombank; giấy phép artwork không thay thế quyền sử dụng nhãn hiệu. Chỉ dùng cho demo cục bộ, cần chấp thuận bằng văn bản trước khi phát hành công khai hoặc thương mại.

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
- Tra cứu trạng thái hồ sơ: `http://localhost:8000/pages/tra-cuu/`

## Cấu trúc chính

```text
/Users/user/Vietcombank/
├── index.html                  # Trang chủ (Hero, Thẻ, Tin tức & Ưu đãi, Footer)
├── dashboard.html              # Dashboard VCB Digital 8 phân mục tương tác
├── assets/js/runtime.js + main.js + dashboard.js  # Tiện ích dùng chung + logic trang chủ/nội dung + VCB Digibank
├── assets/css/{base,cards,modal-news,dashboard,registration,content,login,cardops,bem,mobile}.css  # Stylesheet dùng chung tách theo khối (đợt 24)
├── assets/
│   ├── data/
│   │   ├── cards.js            # Dữ liệu 8 sản phẩm thẻ (CARDS_DATA)
│   │   └── news.js             # Dữ liệu 8 bài viết tin tức/ưu đãi/sự kiện (NEWS_DATA)
│   ├── js/
│   │   ├── cards.js            # Carousel, lọc loại/cấp/phí/tìm kiếm, modal chi tiết/nâng/huỷ thẻ
│   │   ├── news.js             # Lọc chuyên mục & phân trang "Xem thêm"
│   │   ├── lookup.js           # Tra cứu trạng thái hồ sơ: validation + render hồ sơ minh họa
│   │   └── registration.js     # Form đăng ký mở thẻ 5 bước + validation
│   └── images/                 # Ảnh SVG thẻ, tin tức và icon cục bộ
└── pages/
    ├── auth/login.html         # Đăng nhập VCB Digibank (chế độ Demo)
    ├── tra-cuu/index.html      # Tra cứu & kiểm tra trạng thái hồ sơ mở thẻ (khách hàng)
    ├── card-ops/index.html     # Điều phối trạng thái hồ sơ thẻ (nội bộ)
    ├── legal/                  # Chính sách bảo mật & điều khoản sử dụng (tham khảo)
    ├── cards/index.html        # Danh mục đầy đủ sản phẩm thẻ + bộ lọc
    ├── cards/dang-ky-the/      # 8 trang đăng ký mở thẻ trực tuyến
    └── news/                   # 8 trang chi tiết tin tức, ưu đãi và sự kiện
```

## Tính năng chính

- **Trang chủ (`index.html`)**: Slider banner, gợi ý truy cập nhanh, lời chào theo giờ, tìm kiếm thẻ, carousel 8 loại thẻ với lọc theo loại/cấp độ/phí năm, modal xem chi tiết/nâng thẻ/huỷ thẻ, tin tức phân trang theo chuyên mục.
- **Đăng ký thẻ 5 bước (`pages/cards/dang-ky-the/*.html`)**: Luồng UI thử nghiệm dùng dữ liệu giả lập, xác nhận/chỉnh sửa trước khi hoàn tất; không gửi dữ liệu cá nhân tới API và không tạo mã hồ sơ. Không nhập thông tin định danh, liên hệ, tài khoản hay thẻ thật.
- **VCB Digibank Demo (`pages/auth/login.html` → `dashboard.html`)**: Nút điền nhanh tài khoản thử nghiệm (`demo.vcb`), quản lý tài khoản, chuyển tiền 24/7, thanh toán hóa đơn/nạp thẻ, khóa/mở & chỉnh hạn mức thẻ, mở sổ tiết kiệm, trả dư nợ thẻ, cài đặt và hộp thông báo.
- **Card Ops (`pages/card-ops/index.html`)**: Thống kê KPI 5 trạng thái, lọc & tìm kiếm theo mã hồ sơ/tên/SĐT/CCCD, drawer cập nhật trạng thái, yêu cầu bổ sung chứng từ/hạn chót và ghi nhận nhật ký điều phối.
- **Tra cứu hồ sơ (`pages/tra-cuu/index.html`)**: Kiểm tra trạng thái hồ sơ mở thẻ theo số điện thoại, số CCCD hoặc mã hồ sơ; hiển thị badge 5 trạng thái (tiếp nhận/thẩm định/bổ sung/phê duyệt/từ chối), timeline tiến trình, danh sách chứng từ cần bổ sung kèm hạn chót và lý do từ chối.
