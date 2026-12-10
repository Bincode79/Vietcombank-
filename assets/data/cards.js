// Vietcombank Cards Data - Static demo catalog for homepage & registration pages
// Màu sắc brand: #074C31 (xanh đậm), #A1C038 (xanh nhạt)
// Lưu ý: Thông tin phí, hạn mức và ưu đãi mang tính chất tham khảo mô phỏng (Demo).

const CARDS_DATA = [
  {
    id: 'vcb-visa-infinite',
    slug: 'visa-infinite',
    name: 'Visa Infinite',
    type: 'credit',
    typeLabel: 'Thẻ tín dụng quốc tế',
    tier: 'premium',
    tierLabel: 'Cao cấp',
    image: 'assets/images/cards/visa-infinite.png',
    shortDesc: 'Thẻ tín dụng cao cấp nhất với đặc quyền sân bay, bảo hiểm du lịch và hoàn tiền.',
    benefits: [
      'Đặc quyền phòng chờ sân bay Priority Pass (tham khảo demo)',
      'Bảo hiểm du lịch quốc tế mức tham khảo tới 500 triệu VNĐ',
      'Hoàn tiền chi tiêu thẻ tới 5% theo thể lệ demo'
    ],
    annualFee: '4.000.000 VNĐ/năm',
    highlights: [{ label: 'HOÀN TIỀN CHI TIÊU', value: 'Đến 5%' }, { label: 'MIỄN LÃI', value: 'Đến 55 ngày' }],
    promo: 'Miễn phí năm đầu (Demo)',
    minAge: 21,
    requireIncome: true,
    minIncome: 50000000,
    conditions: [
      'Công dân Việt Nam hoặc người nước ngoài cư trú hợp pháp, từ 21 tuổi trở lên',
      'Thu nhập bình quân tham khảo từ 50.000.000 VNĐ/tháng trở lên',
      'Có CCCD 12 số còn hiệu lực và lịch sử tín dụng tốt'
    ],
    feeDetails: [
      { label: 'Phí thường niên (tham khảo)', value: '4.000.000 VNĐ/năm' },
      { label: 'Ưu đãi mở thẻ (demo)', value: 'Miễn phí năm đầu theo điều kiện áp dụng' },
      { label: 'Hạn mức tham khảo (demo)', value: 'Tùy thẩm định hồ sơ thực tế' }
    ],
    ctaText: 'Mở thẻ ngay',
    ctaLink: '/pages/cards/dang-ky-the/visa-infinite.html',
    badge: 'Hot'
  },
  {
    id: 'vcb-mastercard-world',
    slug: 'mastercard-world',
    name: 'Mastercard World',
    type: 'credit',
    typeLabel: 'Thẻ tín dụng quốc tế',
    tier: 'premium',
    tierLabel: 'Cao cấp',
    image: 'assets/images/cards/mastercard-world.png',
    shortDesc: 'Thẻ tín dụng quốc tế ưu đãi du lịch, mua sắm và phòng chờ thương gia.',
    benefits: [
      'Truy cập phòng chờ Lounge Key (tham khảo demo)',
      'Bảo hiểm du lịch mức tham khảo 300 triệu VNĐ',
      'Hoàn tiền giao dịch quốc tế tới 3% (tham khảo demo)'
    ],
    annualFee: '2.500.000 VNĐ/năm',
    highlights: [{ label: 'HOÀN TIỀN CHI TIÊU', value: 'Đến 3%' }, { label: 'MIỄN LÃI', value: 'Đến 55 ngày' }],
    promo: 'Miễn phí năm đầu (Demo)',
    minAge: 21,
    requireIncome: true,
    minIncome: 30000000,
    conditions: [
      'Khách hàng từ 21 tuổi trở lên có năng lực hành vi dân sự đầy đủ',
      'Thu nhập bình quân tham khảo từ 30.000.000 VNĐ/tháng trở lên',
      'Có CCCD 12 số còn hiệu lực'
    ],
    feeDetails: [
      { label: 'Phí thường niên (tham khảo)', value: '2.500.000 VNĐ/năm' },
      { label: 'Ưu đãi mở thẻ (demo)', value: 'Miễn phí năm đầu theo điều kiện áp dụng' },
      { label: 'Hạn mức tham khảo (demo)', value: 'Tùy thẩm định hồ sơ thực tế' }
    ],
    ctaText: 'Mở thẻ ngay',
    ctaLink: '/pages/cards/dang-ky-the/mastercard-world.html',
    badge: 'Mới'
  },
  {
    id: 'vcb-visa-platinum',
    slug: 'visa-platinum',
    name: 'Visa Platinum',
    type: 'credit',
    typeLabel: 'Thẻ tín dụng quốc tế',
    tier: 'standard',
    tierLabel: 'Bạch kim',
    image: 'assets/images/cards/visa-platinum.png',
    shortDesc: 'Thẻ tín dụng hạng Bạch kim phù hợp khách hàng thường xuyên công tác và giao dịch.',
    benefits: [
      'Ưu đãi phòng chờ nội địa (tham khảo demo)',
      'Bảo hiểm du lịch mức tham khảo 200 triệu VNĐ',
      'Tích điểm / hoàn tiền tới 2% (tham khảo demo)'
    ],
    annualFee: '1.200.000 VNĐ/năm',
    highlights: [{ label: 'HOÀN TIỀN CHI TIÊU', value: 'Đến 2%' }, { label: 'MIỄN LÃI', value: 'Đến 55 ngày' }],
    promo: 'Quà tặng điểm thưởng (Demo)',
    minAge: 18,
    requireIncome: true,
    minIncome: 15000000,
    conditions: [
      'Khách hàng từ 18 tuổi trở lên',
      'Thu nhập bình quân tham khảo từ 15.000.000 VNĐ/tháng trở lên',
      'Có CCCD 12 số còn hiệu lực'
    ],
    feeDetails: [
      { label: 'Phí thường niên (tham khảo)', value: '1.200.000 VNĐ/năm' },
      { label: 'Ưu đãi mở thẻ (demo)', value: 'Tặng điểm thưởng khi kích hoạt (mô phỏng)' },
      { label: 'Hạn mức tham khảo (demo)', value: 'Tùy thẩm định hồ sơ thực tế' }
    ],
    ctaText: 'Mở thẻ ngay',
    ctaLink: '/pages/cards/dang-ky-the/visa-platinum.html',
    badge: null
  },
  {
    id: 'vcb-mastercard-gold',
    slug: 'mastercard-gold',
    name: 'Mastercard Gold',
    type: 'credit',
    typeLabel: 'Thẻ tín dụng quốc tế',
    tier: 'standard',
    tierLabel: 'Tiêu chuẩn (Gold)',
    image: 'assets/images/cards/mastercard-gold.png',
    shortDesc: 'Thẻ tín dụng hạng Vàng cân bằng giữa phí thường niên và ưu đãi chi tiêu hằng ngày.',
    benefits: [
      'Ưu đãi ẩm thực & mua sắm tại đối tác (tham khảo demo)',
      'Bảo hiểm giao dịch thẻ mức tham khảo 100 triệu VNĐ',
      'Hoàn tiền chi tiêu tới 1.5% (tham khảo demo)'
    ],
    annualFee: '600.000 VNĐ/năm',
    highlights: [{ label: 'HOÀN TIỀN CHI TIÊU', value: 'Đến 1,5%' }, { label: 'MIỄN LÃI', value: 'Đến 45 ngày' }],
    promo: 'Miễn phí năm đầu (Demo)',
    minAge: 18,
    requireIncome: true,
    minIncome: 8000000,
    conditions: [
      'Khách hàng từ 18 tuổi trở lên',
      'Thu nhập bình quân tham khảo từ 8.000.000 VNĐ/tháng trở lên',
      'Có CCCD 12 số còn hiệu lực'
    ],
    feeDetails: [
      { label: 'Phí thường niên (tham khảo)', value: '600.000 VNĐ/năm' },
      { label: 'Ưu đãi mở thẻ (demo)', value: 'Miễn phí năm đầu theo điều kiện áp dụng' },
      { label: 'Hạn mức tham khảo (demo)', value: 'Tùy thẩm định hồ sơ thực tế' }
    ],
    ctaText: 'Mở thẻ ngay',
    ctaLink: '/pages/cards/dang-ky-the/mastercard-gold.html',
    badge: null
  },
  {
    id: 'vcb-visa-classic',
    slug: 'visa-classic',
    name: 'Visa Classic',
    type: 'credit',
    typeLabel: 'Thẻ tín dụng quốc tế',
    tier: 'basic',
    tierLabel: 'Cơ bản (Classic)',
    image: 'assets/images/cards/visa-classic.png',
    shortDesc: 'Thẻ tín dụng phổ thông cho nhu cầu chi tiêu, thanh toán trực tuyến và trả góp.',
    benefits: [
      'Bảo mật thanh toán trực tuyến 3D Secure',
      'Quản lý hạn mức và khóa/mở thẻ trên VCB Digibank',
      'Thanh toán linh hoạt trong nước và quốc tế'
    ],
    annualFee: '300.000 VNĐ/năm',
    highlights: [{ label: 'HOÀN TIỀN CHI TIÊU', value: 'Đến 1%' }, { label: 'MIỄN LÃI', value: 'Đến 45 ngày' }],
    promo: 'Ưu đãi phí năm đầu (Demo)',
    minAge: 18,
    requireIncome: true,
    minIncome: 5000000,
    conditions: [
      'Khách hàng từ 18 tuổi trở lên',
      'Thu nhập bình quân tham khảo từ 5.000.000 VNĐ/tháng trở lên',
      'Có CCCD 12 số còn hiệu lực'
    ],
    feeDetails: [
      { label: 'Phí thường niên (tham khảo)', value: '300.000 VNĐ/năm' },
      { label: 'Ưu đãi mở thẻ (demo)', value: 'Ưu đãi phí phát hành/năm đầu (mô phỏng)' },
      { label: 'Hạn mức tham khảo (demo)', value: 'Tùy thẩm định hồ sơ thực tế' }
    ],
    ctaText: 'Mở thẻ ngay',
    ctaLink: '/pages/cards/dang-ky-the/visa-classic.html',
    badge: 'Best seller'
  },
  {
    id: 'vcb-debit-mastercard',
    slug: 'debit-mastercard',
    name: 'Debit Mastercard',
    type: 'debit',
    typeLabel: 'Thẻ ghi nợ quốc tế',
    tier: 'standard',
    tierLabel: 'Ghi nợ quốc tế',
    image: 'assets/images/cards/debit-mastercard.png',
    shortDesc: 'Thẻ ghi nợ quốc tế liên kết trực tiếp tài khoản thanh toán VND.',
    benefits: [
      'Chi tiêu trực tiếp từ số dư tài khoản thanh toán',
      'Rút tiền và thanh toán quốc tế qua mạng lưới Mastercard',
      'Không yêu cầu chứng minh thu nhập'
    ],
    annualFee: 'Miễn phí',
    highlights: [{ label: 'THANH TOÁN', value: 'Toàn cầu' }, { label: 'RÚT TIỀN ATM', value: 'Miễn phí' }],
    promo: 'Quà mở thẻ lần đầu (Demo)',
    minAge: 18,
    requireIncome: false,
    minIncome: 0,
    conditions: [
      'Khách hàng từ 18 tuổi trở lên có tài khoản thanh toán VND (hoặc mở mới)',
      'Không yêu cầu chứng minh thu nhập',
      'Có CCCD 12 số còn hiệu lực'
    ],
    feeDetails: [
      { label: 'Phí thường niên (tham khảo)', value: 'Miễn phí theo chính sách demo' },
      { label: 'Chứng minh thu nhập', value: 'Không bắt buộc' },
      { label: 'Nguồn chi tiêu', value: 'Sử dụng số dư khả dụng trong tài khoản' }
    ],
    ctaText: 'Mở thẻ ngay',
    ctaLink: '/pages/cards/dang-ky-the/debit-mastercard.html',
    badge: 'Miễn phí'
  },
  {
    id: 'vcb-debit-visa',
    slug: 'debit-visa',
    name: 'Debit Visa',
    type: 'debit',
    typeLabel: 'Thẻ ghi nợ quốc tế',
    tier: 'standard',
    tierLabel: 'Ghi nợ quốc tế',
    image: 'assets/images/cards/debit-visa.png',
    shortDesc: 'Thẻ ghi nợ Visa thanh toán không tiếp xúc, liên kết VCB Digibank.',
    benefits: [
      'Thanh toán không tiếp xúc Contactless và Apple Pay/ví điện tử',
      'Quản lý giao dịch và cài đặt hạn mức ngày qua ứng dụng',
      'Không yêu cầu chứng minh thu nhập'
    ],
    annualFee: 'Miễn phí',
    highlights: [{ label: 'THANH TOÁN', value: 'Toàn cầu' }, { label: 'RÚT TIỀN ATM', value: 'Miễn phí' }],
    promo: 'Ưu đãi giao dịch online (Demo)',
    minAge: 18,
    requireIncome: false,
    minIncome: 0,
    conditions: [
      'Khách hàng từ 18 tuổi trở lên',
      'Không yêu cầu chứng minh thu nhập',
      'Có CCCD 12 số còn hiệu lực'
    ],
    feeDetails: [
      { label: 'Phí thường niên (tham khảo)', value: 'Miễn phí theo chính sách demo' },
      { label: 'Chứng minh thu nhập', value: 'Không bắt buộc' },
      { label: 'Nguồn chi tiêu', value: 'Sử dụng số dư khả dụng trong tài khoản' }
    ],
    ctaText: 'Mở thẻ ngay',
    ctaLink: '/pages/cards/dang-ky-the/debit-visa.html',
    badge: null
  },
  {
    id: 'vcb-digicard',
    slug: 'vcb-digicard',
    name: 'VCB DigiCard',
    type: 'debit',
    typeLabel: 'Thẻ ghi nợ quốc tế',
    tier: 'standard',
    tierLabel: 'Ghi nợ quốc tế',
    image: 'assets/images/cards/vcb-digicard.png',
    shortDesc: 'Thẻ ghi nợ Visa thế hệ số, phát hành nhanh trên VCB Digibank, thanh toán không tiếp xúc.',
    benefits: [
      'Đăng ký và kích hoạt hoàn toàn trên VCB Digibank',
      'Thanh toán không tiếp xúc Contactless và ví điện tử',
      'Quản lý giao dịch, khóa/mở thẻ tức thì trên ứng dụng'
    ],
    annualFee: 'Miễn phí',
    highlights: [{ label: 'PHÁT HÀNH', value: 'Trực tuyến' }, { label: 'PHÍ NĂM', value: 'Miễn phí' }],
    promo: 'Phát hành thẻ số nhanh (Demo)',
    minAge: 18,
    requireIncome: false,
    minIncome: 0,
    conditions: [
      'Khách hàng từ 18 tuổi trở lên',
      'Không yêu cầu chứng minh thu nhập',
      'Có CCCD 12 số còn hiệu lực'
    ],
    feeDetails: [
      { label: 'Phí thường niên (tham khảo)', value: 'Miễn phí theo chính sách demo' },
      { label: 'Chứng minh thu nhập', value: 'Không bắt buộc' },
      { label: 'Nguồn chi tiêu', value: 'Sử dụng số dư khả dụng trong tài khoản' }
    ],
    ctaText: 'Mở thẻ ngay',
    ctaLink: '/pages/cards/dang-ky-the/vcb-digicard.html',
    badge: 'Mới'
  },
  {
    id: 'vcb-prepaid-student',
    slug: 'prepaid-student',
    name: 'Visa ĐHQG-HCM',
    type: 'prepaid',
    typeLabel: 'Thẻ trả trước quốc tế',
    tier: 'basic',
    tierLabel: 'Sinh viên / Trả trước',
    image: 'assets/images/cards/prepaid-student.png',
    shortDesc: 'Thẻ trả trước dành cho sinh viên, chủ động nạp tiền và kiểm soát chi tiêu.',
    benefits: [
      'Không cần chứng minh thu nhập hay tài khoản trả lương',
      'Chi tiêu giới hạn trong số tiền đã nạp vào thẻ',
      'Phù hợp thanh toán học phí, mua sách và dịch vụ trực tuyến'
    ],
    annualFee: '50.000 VNĐ/năm',
    highlights: [{ label: 'ƯU ĐÃI', value: 'Sinh viên' }, { label: 'PHÍ NĂM', value: '50.000đ' }],
    promo: 'Ưu đãi dành cho sinh viên (Demo)',
    minAge: 18,
    requireIncome: false,
    minIncome: 0,
    conditions: [
      'Khách hàng từ 18 tuổi trở lên (ưu tiên sinh viên đại học/cao đẳng)',
      'Không yêu cầu chứng minh thu nhập',
      'Có CCCD 12 số còn hiệu lực'
    ],
    feeDetails: [
      { label: 'Phí thường niên (tham khảo)', value: '50.000 VNĐ/năm' },
      { label: 'Chứng minh thu nhập', value: 'Không yêu cầu' },
      { label: 'Cơ chế sử dụng', value: 'Nạp tiền trước, chi tiêu trong phạm vi số dư thẻ' }
    ],
    ctaText: 'Mở thẻ ngay',
    ctaLink: '/pages/cards/dang-ky-the/prepaid-student.html',
    badge: 'Sinh viên'
  }
];

window.CARDS_DATA = CARDS_DATA;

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

window.CARD_TYPES = CARD_TYPES;
window.CARD_TIERS = CARD_TIERS;
