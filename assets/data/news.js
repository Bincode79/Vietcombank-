// Vietcombank News & Promotions Data (DEMO)
// Today: 2026-12-10. All promos dated before 2026 are archived.

const NEWS_DATA = [
  {
    id: 'news-1',
    title: 'Vietcombank ra mắt thẻ Visa Infinite mới nhất với ưu đãi độc quyền',
    summary: 'Thẻ tín dụng cao cấp nhất mang lại trải nghiệm đẳng cấp: Priority Pass, bảo hiểm 500 triệu, hoàn tiền 5% mọi giao dịch.',
    category: 'news',
    image: 'assets/images/news/news-visa-infinite-launch.svg',
    date: '2025-01-15',
    link: '/pages/news/tin-tuc/vcb-ra-mat-visa-infinite.html',
    tag: 'Mới',
    archived: false
  },
  {
    id: 'news-2',
    title: 'Chương trình "Chạm Apple Pay tại Phúc Long - Nhận hoàn tiền 105.000 VNĐ"',
    summary: 'Thanh toán qua Apple Pay tại Phúc Long từ 01/01 - 31/03/2025 được hoàn 10% đơn hàng, tối đa 105.000 VNĐ/tháng.',
    category: 'promo',
    image: 'assets/images/news/promo-applepay-phuclong.svg',
    date: '2025-01-10',
    link: '/pages/news/uu-dai/applepay-phuclong.html',
    tag: 'Hot',
    archived: true,
    endDate: '2025-03-31'
  },
  {
    id: 'news-3',
    title: 'VCB Digibank cập nhật phiên bản 5.0: Giao diện mới, tính năng thông minh',
    summary: 'Đăng nhập FaceID, quản lý thẻ trực quan, phân tích chi tiêu AI, chuyển tiền chỉ bằng số điện thoại.',
    category: 'news',
    image: 'assets/images/news/news-digibank-5.svg',
    date: '2025-01-08',
    link: '/pages/news/tin-tuc/digibank-5.0.html',
    tag: 'Cập nhật',
    archived: false
  },
  {
    id: 'news-4',
    title: 'Ưu đãi du lịch cùng Trip.com: Giảm ngay 15% vé máy bay, khách sạn',
    summary: 'Thanh toán thẻ Visa/Mastercard Vietcombank trên Trip.com được giảm 15%, tối đa 2.000.000 VNĐ/đơn.',
    category: 'promo',
    image: 'assets/images/news/promo-tripcom.svg',
    date: '2025-01-05',
    link: '/pages/news/uu-dai/tripcom-travel.html',
    tag: 'Du lịch',
    archived: true,
    endDate: '2025-03-31'
  },
  {
    id: 'news-5',
    title: 'Hội thảo "Đầu tư an toàn trong bến đỗ Vietcombank" - TP.HCM 20/01',
    summary: 'Chuyên gia tài chính chia sẻ xu hướng 2025, chiến lược phân bổ tài sản, giới thiệu quỹ VCBF Bond.',
    category: 'event',
    image: 'assets/images/news/event-investment.svg',
    date: '2025-01-03',
    link: '/pages/news/su-kien/hoi-thao-dau-tu-2025.html',
    tag: 'Sự kiện',
    archived: false
  },
  {
    id: 'news-6',
    title: 'Vietcombank đứng Top 3 ngân hàng uy tín nhất Việt Nam năm 2024',
    summary: 'Theo xếp hạng Brand Finance, VCB giữ vị trí dẫn đầu về giá trị thương hiệu ngân hàng Việt Nam.',
    category: 'news',
    image: 'assets/images/news/news-brand-finance.svg',
    date: '2024-12-28',
    link: '/pages/news/tin-tuc/vcb-top3-brand-finance.html',
    tag: 'Thành tích',
    archived: false
  },
  {
    id: 'news-7',
    title: 'Mở tài khoản online 3 phút - Tặng 200.000 VNĐ cho khách hàng mới',
    summary: 'Đăng ký qua VCB Digibank, eKYC 3 phút, nhận ngay 200k nạp vào tài khoản. Áp dụng till 31/03/2025.',
    category: 'promo',
    image: 'assets/images/news/promo-open-account.svg',
    date: '2024-12-25',
    link: '/pages/news/uu-dai/mo-tk-online.html',
    tag: 'Mở tài khoản',
    archived: true,
    endDate: '2025-03-31'
  },
  {
    id: 'news-8',
    title: 'Ra mắt VCB Green Loan - Vay xanh cho dự án năng lượng tái tạo',
    summary: 'Hạn mức lên đến 50 tỷ VNĐ, lãi suất ưu đãi từ 6.5%/năm, thời gian đến 10 năm. Hỗ trợ doanh nghiệp chuyển đổi xanh.',
    category: 'news',
    image: 'assets/images/news/news-green-loan.svg',
    date: '2024-12-20',
    link: '/pages/news/tin-tuc/vcb-green-loan.html',
    tag: 'Vay xanh',
    archived: false
  }
];

window.NEWS_DATA = NEWS_DATA;