import crypto from 'crypto';
import { getDb } from '../config/database.js';

// Card catalog - matches frontend data
const CARD_CATALOG = [
  {
    id: 'vcb-visa-infinite',
    slug: 'visa-infinite',
    name: 'Visa Infinite',
    type: 'credit',
    typeLabel: 'Thẻ tín dụng quốc tế',
    tier: 'premium',
    tierLabel: 'Thượng hạng',
    image: '/assets/images/cards/visa-infinite.webp',
    shortDesc: 'Thẻ tín dụng cao cấp nhất với đặc quyền sân bay, bảo hiểm du lịch và hoàn tiền.',
    benefits: [
      'Đặc quyền phòng chờ sân bay Priority Pass toàn cầu',
      'Bảo hiểm du lịch toàn diện tới 2 tỷ VNĐ',
      'Hoàn tiền chi tiêu thẻ tới 5%',
      'Không giới hạn giao dịch quốc tế',
      'Hỗ trợ 24/7 công đoàn Visa Infinite'
    ],
    annualFee: '4.000.000 VNĐ/năm',
    promo: 'Miễn phí năm đầu',
    minAge: 21,
    requireIncome: true,
    minIncome: 50000000,
    conditions: [
      'Từ 21 tuổi trở lên',
      'Có CCCD 12 số còn hiệu lực',
      'Thu nhập từ 50 triệu VNĐ/tháng',
      'Lịch sử tín dụng tốt'
    ],
    feeDetails: [
      { label: 'Phí thường niên', value: '4.000.000 VNĐ/năm' },
      { label: 'Ưu đãi mở thẻ', value: 'Miễn phí năm đầu' },
      { label: 'Phí rút tiền mặt', value: '4% (tối thiểu 50.000 VNĐ)' },
      { label: 'Phí giao dịch quốc tế', value: 'Miễn phí' },
      { label: 'Lãi suất vay tiêu dùng', value: '1.95%/tháng' }
    ],
    ctaText: 'Mở thẻ ngay',
    ctaLink: '/pages/cards/dang-ky-the/index.html?cardId=vcb-visa-infinite',
    badge: 'Hot'
  },
  {
    id: 'vcb-visa-platinum',
    slug: 'visa-platinum',
    name: 'Visa Platinum',
    type: 'credit',
    typeLabel: 'Thẻ tín dụng quốc tế',
    tier: 'premium',
    tierLabel: 'Thượng hạng',
    image: '/assets/images/cards/visa-platinum.webp',
    shortDesc: 'Thẻ Platinum với ưu đãi phòng chờ nội địa, tích điểm và hoàn tiền hấp dẫn.',
    benefits: [
      'Ưu đãi phòng chờ nội địa tại 15 sân bay',
      'Tích điểm / hoàn tiền tới 2%',
      'Bảo hiểm du lịch tới 1 tỷ VNĐ',
      'Hạn mức linh hoạt tùy thẩm định',
      'Chuyển đổi điểm thưởng đa dạng'
    ],
    annualFee: '1.500.000 VNĐ/năm',
    promo: 'Tặng điểm thưởng khi kích hoạt',
    minAge: 21,
    requireIncome: true,
    minIncome: 20000000,
    conditions: [
      'Từ 21 tuổi trở lên',
      'Có CCCD 12 số còn hiệu lực',
      'Thu nhập từ 20 triệu VNĐ/tháng',
      'Lịch sử tín dụng tốt'
    ],
    feeDetails: [
      { label: 'Phí thường niên', value: '1.500.000 VNĐ/năm' },
      { label: 'Ưu đãi mở thẻ', value: 'Tặng 50.000 điểm thưởng' },
      { label: 'Phí rút tiền mặt', value: '4% (tối thiểu 50.000 VNĐ)' },
      { label: 'Phí giao dịch quốc tế', value: '1.5%' },
      { label: 'Lãi suất vay tiêu dùng', value: '2.1%/tháng' }
    ],
    ctaText: 'Mở thẻ ngay',
    ctaLink: '/pages/cards/dang-ky-the/index.html?cardId=vcb-visa-platinum',
    badge: 'Mới'
  },
  {
    id: 'vcb-visa-classic',
    slug: 'visa-classic',
    name: 'Visa Classic',
    type: 'credit',
    typeLabel: 'Thẻ tín dụng quốc tế',
    tier: 'basic',
    tierLabel: 'Cơ bản',
    image: '/assets/images/cards/visa-classic.webp',
    shortDesc: 'Thẻ tín dụng Visa cơ bản, dễ duyệt, phù hợp người mới bắt đầu.',
    benefits: [
      'Được chấp nhận tại 44 triệu điểm trên toàn cầu',
      'Ưu đãi phí năm đầu hấp dẫn',
      'Quản lý chi tiêu qua VCB Digibank',
      'Bảo vệ giao dịch 3D Secure',
      'Hỗ trợ khách hàng 24/7'
    ],
    annualFee: '200.000 VNĐ/năm',
    promo: 'Ưu đãi phí phát hành/năm đầu',
    minAge: 18,
    requireIncome: true,
    minIncome: 5000000,
    conditions: [
      'Từ 18 tuổi trở lên',
      'Có CCCD 12 số còn hiệu lực',
      'Thu nhập từ 5 triệu VNĐ/tháng'
    ],
    feeDetails: [
      { label: 'Phí thường niên', value: '200.000 VNĐ/năm' },
      { label: 'Ưu đãi mở thẻ', value: 'Miễn phí năm đầu' },
      { label: 'Phí rút tiền mặt', value: '4% (tối thiểu 50.000 VNĐ)' },
      { label: 'Phí giao dịch quốc tế', value: '2.75%' },
      { label: 'Lãi suất vay tiêu dùng', value: '2.5%/tháng' }
    ],
    ctaText: 'Mở thẻ ngay',
    ctaLink: '/pages/cards/dang-ky-the/index.html?cardId=vcb-visa-classic',
    badge: 'Best seller'
  },
  {
    id: 'vcb-mastercard-gold',
    slug: 'mastercard-gold',
    name: 'Mastercard Gold',
    type: 'credit',
    typeLabel: 'Thẻ tín dụng quốc tế',
    tier: 'standard',
    tierLabel: 'Tiêu chuẩn',
    image: '/assets/images/cards/mastercard-gold.webp',
    shortDesc: 'Thẻ Gold cân bằng giữa quyền lợi và chi phí, phù hợp người đi làm.',
    benefits: [
      'Hoàn tiền chi tiêu tại siêu thị, xăng dầu',
      'Bảo hiểm tai nạn du lịch 500 triệu VNĐ',
      'Ưu đãi ẩm thực, mua sắm tại đối tác',
      'Hạn mức tín dụng lên tới 200 triệu',
      'Chuyển đổi điểm thưởng quy đổi tiền mặt'
    ],
    annualFee: '600.000 VNĐ/năm',
    promo: 'Miễn phí năm đầu',
    minAge: 21,
    requireIncome: true,
    minIncome: 10000000,
    conditions: [
      'Từ 21 tuổi trở lên',
      'Có CCCD 12 số còn hiệu lực',
      'Thu nhập từ 10 triệu VNĐ/tháng'
    ],
    feeDetails: [
      { label: 'Phí thường niên', value: '600.000 VNĐ/năm' },
      { label: 'Ưu đãi mở thẻ', value: 'Miễn phí năm đầu' },
      { label: 'Phí rút tiền mặt', value: '4% (tối thiểu 50.000 VNĐ)' },
      { label: 'Phí giao dịch quốc tế', value: '2%' },
      { label: 'Lãi suất vay tiêu dùng', value: '2.3%/tháng' }
    ],
    ctaText: 'Mở thẻ ngay',
    ctaLink: '/pages/cards/dang-ky-the/index.html?cardId=vcb-mastercard-gold',
    badge: 'Miễn phí'
  },
  {
    id: 'vcb-mastercard-world',
    slug: 'mastercard-world',
    name: 'Mastercard World',
    type: 'credit',
    typeLabel: 'Thẻ tín dụng quốc tế',
    tier: 'premium',
    tierLabel: 'Thượng hạng',
    image: '/assets/images/cards/mastercard-world.webp',
    shortDesc: 'Mastercard cao cấp với Lounge Key toàn cầu và hoàn tiền giao dịch quốc tế.',
    benefits: [
      'Truy cập phòng chờ Lounge Key toàn cầu',
      'Hoàn tiền giao dịch quốc tế tới 3%',
      'Bảo hiểm du lịch cao cấp 2 tỷ VNĐ',
      'Hỗ trợ khẩn cấp Mastercard Global Service',
      'Ưu đãi golf, spa, resort đối tác'
    ],
    annualFee: '3.000.000 VNĐ/năm',
    promo: 'Miễn phí năm đầu',
    minAge: 21,
    requireIncome: true,
    minIncome: 40000000,
    conditions: [
      'Từ 21 tuổi trở lên',
      'Có CCCD 12 số còn hiệu lực',
      'Thu nhập từ 40 triệu VNĐ/tháng'
    ],
    feeDetails: [
      { label: 'Phí thường niên', value: '3.000.000 VNĐ/năm' },
      { label: 'Ưu đãi mở thẻ', value: 'Miễn phí năm đầu' },
      { label: 'Phí rút tiền mặt', value: '4% (tối thiểu 50.000 VNĐ)' },
      { label: 'Phí giao dịch quốc tế', value: 'Miễn phí' },
      { label: 'Lãi suất vay tiêu dùng', value: '2.0%/tháng' }
    ],
    ctaText: 'Mở thẻ ngay',
    ctaLink: '/pages/cards/dang-ky-the/index.html?cardId=vcb-mastercard-world',
    badge: 'Hot'
  },
  {
    id: 'vcb-debit-visa',
    slug: 'debit-visa',
    name: 'Debit Visa',
    type: 'debit',
    typeLabel: 'Thẻ ghi nợ quốc tế',
    tier: 'standard',
    tierLabel: 'Tiêu chuẩn',
    image: '/assets/images/cards/debit-visa.webp',
    shortDesc: 'Thẻ ghi nợ Visa dùng trực tiếp tiền trong tài khoản, an toàn, tiện lợi.',
    benefits: [
      'Rút tiền mặt miễn phí tại ATM Vietcombank',
      'Thanh toán toàn cầu qua mạng lưới Visa',
      'Không phí thường niên',
      'Kiểm soát chi tiêu tự động',
      'An toàn với chip EMV và OTP'
    ],
    annualFee: 'Miễn phí',
    promo: 'Ưu đãi giao dịch online',
    minAge: 15,
    requireIncome: false,
    minIncome: 0,
    conditions: [
      'Từ 15 tuổi trở lên (dưới 18 cần đồng ý cha mẹ)',
      'Có CCCD 12 số còn hiệu lực',
      'Mở tài khoản thanh toán tại Vietcombank'
    ],
    feeDetails: [
      { label: 'Phí thường niên', value: 'Miễn phí' },
      { label: 'Phí phát hành thẻ', value: '50.000 VNĐ (lần đầu)' },
      { label: 'Rút tiền ATM Vietcombank', value: 'Miễn phí' },
      { label: 'Rút tiền ATM ngân hàng khác', value: '1.100 VNĐ/giao dịch' },
      { label: 'Phí giao dịch quốc tế', value: '2.75%' }
    ],
    ctaText: 'Mở thẻ ngay',
    ctaLink: '/pages/cards/dang-ky-the/index.html?cardId=vcb-debit-visa',
    badge: 'Miễn phí'
  },
  {
    id: 'vcb-debit-mastercard',
    slug: 'debit-mastercard',
    name: 'Debit Mastercard',
    type: 'debit',
    typeLabel: 'Thẻ ghi nợ quốc tế',
    tier: 'standard',
    tierLabel: 'Tiêu chuẩn',
    image: '/assets/images/cards/debit-mastercard.webp',
    shortDesc: 'Thẻ ghi nợ Mastercard chấp nhận toàn cầu, phù hợp du lịch, mua sắm online.',
    benefits: [
      'Thanh toán toàn cầu qua mạng lưới Mastercard',
      'Rút tiền mặt tại 2 triệu ATM trên thế giới',
      'Không phí thường niên',
      'Kiểm soát chi tiêu real-time',
      'Bảo mật 3D Secure 2.0'
    ],
    annualFee: 'Miễn phí',
    promo: 'Quà mở thẻ lần đầu',
    minAge: 15,
    requireIncome: false,
    minIncome: 0,
    conditions: [
      'Từ 15 tuổi trở lên (dưới 18 cần đồng ý cha mẹ)',
      'Có CCCD 12 số còn hiệu lực',
      'Mở tài khoản thanh toán tại Vietcombank'
    ],
    feeDetails: [
      { label: 'Phí thường niên', value: 'Miễn phí' },
      { label: 'Phí phát hành thẻ', value: '50.000 VNĐ (lần đầu)' },
      { label: 'Rút tiền ATM Vietcombank', value: 'Miễn phí' },
      { label: 'Rút tiền ATM ngân hàng khác', value: '1.100 VNĐ/giao dịch' },
      { label: 'Phí giao dịch quốc tế', value: '2.5%' }
    ],
    ctaText: 'Mở thẻ ngay',
    ctaLink: '/pages/cards/dang-ky-the/index.html?cardId=vcb-debit-mastercard',
    badge: 'Mới'
  },
  {
    id: 'vcb-digicard',
    slug: 'vcb-digicard',
    name: 'VCB DigiCard',
    type: 'debit',
    typeLabel: 'Thẻ ghi nợ quốc tế',
    tier: 'standard',
    tierLabel: 'Tiêu chuẩn',
    image: '/assets/images/cards/vcb-digicard.webp',
    shortDesc: 'Thẻ ghi nợ Visa thế hệ số, phát hành nhanh trên VCB Digibank, thanh toán không tiếp xúc.',
    benefits: [
      'Đăng ký và kích hoạt hoàn toàn trên VCB Digibank',
      'Thanh toán không tiếp xúc Contactless và ví điện tử',
      'Quản lý giao dịch, khóa/mở thẻ tức thì trên ứng dụng',
      'Không phí thường niên',
      'An toàn với chip EMV và OTP'
    ],
    annualFee: 'Miễn phí',
    promo: 'Phát hành thẻ số nhanh',
    minAge: 18,
    requireIncome: false,
    minIncome: 0,
    conditions: [
      'Từ 18 tuổi trở lên',
      'Có CCCD 12 số còn hiệu lực',
      'Mở tài khoản thanh toán tại Vietcombank'
    ],
    feeDetails: [
      { label: 'Phí thường niên', value: 'Miễn phí' },
      { label: 'Phí phát hành thẻ', value: 'Miễn phí' },
      { label: 'Rút tiền ATM Vietcombank', value: 'Miễn phí' },
      { label: 'Phí giao dịch quốc tế', value: '2.75%' }
    ],
    ctaText: 'Mở thẻ ngay',
    ctaLink: '/pages/cards/dang-ky-the/index.html?cardId=vcb-vcb-digicard',
    badge: 'Mới'
  },
  {
    id: 'vcb-prepaid-student',
    slug: 'prepaid-student',
    name: 'Visa ĐHQG-HCM',
    type: 'prepaid',
    typeLabel: 'Thẻ trả trước',
    tier: 'basic',
    tierLabel: 'Cơ bản',
    image: '/assets/images/cards/prepaid-student.webp',
    shortDesc: 'Thẻ trả trước dành cho sinh viên, không cần thu nhập, kiểm soát chi tiêu tốt.',
    benefits: [
      'Không cần chứng minh thu nhập',
      'Nạp tiền dễ dàng qua VCB Digibank',
      'Ưu đãi dành riêng sinh viên',
      'Không rủi ro nợ thẻ',
      'Phát hành nhanh trong ngày'
    ],
    annualFee: 'Miễn phí',
    promo: 'Ưu đãi dành cho sinh viên',
    minAge: 16,
    requireIncome: false,
    minIncome: 0,
    conditions: [
      'Từ 16 tuổi trở lên',
      'Có CCCD 12 số còn hiệu lực',
      'Chứng minh sinh viên (thẻ SV, giấy giới thiệu)'
    ],
    feeDetails: [
      { label: 'Phí thường niên', value: 'Miễn phí' },
      { label: 'Phí phát hành thẻ', value: '30.000 VNĐ' },
      { label: 'Nạp tiền', value: 'Miễn phí' },
      { label: 'Rút tiền ATM', value: '1.100 VNĐ/giao dịch' },
      { label: 'Hạn mức giao dịch/ngày', value: '10.000.000 VNĐ' }
    ],
    ctaText: 'Mở thẻ ngay',
    ctaLink: '/pages/cards/dang-ky-the/index.html?cardId=vcb-prepaid-student',
    badge: 'Sinh viên'
  }
];

export async function getCardCatalog(req, res) {
  try {
    const { type, tier, fee } = req.query;
    
    let cards = [...CARD_CATALOG];
    
    if (type && type !== 'all') {
      cards = cards.filter(c => c.type === type);
    }
    
    if (tier && tier !== 'all') {
      cards = cards.filter(c => c.tier === tier);
    }
    
    if (fee === 'free') {
      cards = cards.filter(c => c.annualFee === 'Miễn phí' || c.annualFee.includes('0 VNĐ'));
    } else if (fee === 'paid') {
      cards = cards.filter(c => c.annualFee !== 'Miễn phí' && !c.annualFee.includes('0 VNĐ'));
    }
    
    res.json({
      success: true,
      data: { cards }
    });
  } catch (error) {
    console.error('Get card catalog error:', error);
    res.status(500).json({
      success: false,
      error: 'SERVER_ERROR',
      message: 'Lỗi máy chủ'
    });
  }
}

export async function getCardById(req, res) {
  try {
    const { id } = req.params;
    const card = CARD_CATALOG.find(c => c.id === id || c.slug === id);
    
    if (!card) {
      return res.status(404).json({
        success: false,
        error: 'CARD_NOT_FOUND',
        message: 'Không tìm thấy sản phẩm thẻ'
      });
    }
    
    res.json({
      success: true,
      data: { card }
    });
  } catch (error) {
    console.error('Get card by id error:', error);
    res.status(500).json({
      success: false,
      error: 'SERVER_ERROR',
      message: 'Lỗi máy chủ'
    });
  }
}

export async function applyForCard(req, res) {
  try {
    const userId = req.currentUser?.id;
    const {
      cardProductId,
      fullName,
      dateOfBirth,
      cccd,
      phone,
      email,
      address,
      monthlyIncome,
      desiredCreditLimit,
      employmentInfo,
      branchCode,
      applicationDetails
    } = req.body;

    const db = await getDb();
    const cardProduct = CARD_CATALOG.find(c => c.id === cardProductId || c.slug === cardProductId);
    
    if (!cardProduct) {
      return res.status(404).json({
        success: false,
        error: 'INVALID_PRODUCT',
        message: 'Sản phẩm thẻ không hợp lệ'
      });
    }

    // Validate age
    const birthDate = new Date(dateOfBirth);
    const today = new Date();
    const age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      // age--;
    }
    
    if (age < cardProduct.minAge) {
      return res.status(400).json({
        success: false,
        error: 'AGE_REQUIREMENT_NOT_MET',
        message: `Yêu cầu tối thiểu ${cardProduct.minAge} tuổi`
      });
    }

    // Validate income if required
    if (cardProduct.requireIncome && (!monthlyIncome || monthlyIncome < cardProduct.minIncome)) {
      return res.status(400).json({
        success: false,
        error: 'INCOME_REQUIREMENT_NOT_MET',
        message: `Yêu cầu thu nhập tối thiểu ${cardProduct.minIncome.toLocaleString('vi-VN')} VNĐ/tháng`
      });
    }

    const parsedDesiredLimit = Number(desiredCreditLimit);
    const desired = Number.isFinite(parsedDesiredLimit) && parsedDesiredLimit > 0 ? parsedDesiredLimit : null;
    if (desiredCreditLimit !== undefined && desiredCreditLimit !== null && desiredCreditLimit !== '') {
      if (!Number.isFinite(parsedDesiredLimit) || parsedDesiredLimit <= 0) {
        return res.status(400).json({ success: false, error: 'INVALID_DESIRED_LIMIT', message: 'Hạn mức mong muốn phải là số lớn hơn 0' });
      }
      if (parsedDesiredLimit % 1000 !== 0) {
        return res.status(400).json({ success: false, error: 'INVALID_DESIRED_LIMIT', message: 'Hạn mức mong muốn phải là số tròn nghìn VNĐ' });
      }
    }

    // Check duplicate CCCD
    const existingCCCD = await db.get('SELECT id FROM card_applications WHERE cccd = ? AND status IN (?, ?, ?)', cccd, 'submitted', 'under_review', 'approved');
    if (existingCCCD) {
      return res.status(409).json({
        success: false,
        error: 'DUPLICATE_APPLICATION',
        message: 'Đã có hồ sơ đăng ký thẻ với CCCD này đang xử lý'
      });
    }

    // Create application
    const applicationId = crypto.randomUUID();
    const referenceId = 'VCB-' + Date.now().toString().slice(-6) + Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    const now = new Date().toISOString();

    await db.run(`
      INSERT INTO card_applications (
        id, user_id, card_product_id, card_product_name,
        full_name, date_of_birth, cccd, phone, email, address,
        branch_code, monthly_income, desired_credit_limit, employment_info, application_details,
        status, reference_id, submitted_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'submitted', ?, ?)
    `, applicationId, userId, cardProductId, cardProduct.name,
      fullName, dateOfBirth, cccd, phone, email, address,
      branchCode || null, monthlyIncome || null, desired, employmentInfo || null, applicationDetails ? JSON.stringify(applicationDetails) : null,
      referenceId, now);

    // Create card ops case
    const caseId = crypto.randomUUID();
    await db.run(`
      INSERT INTO card_ops_cases (id, application_id, customer_name, customer_phone, customer_cccd, card_product, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, 'received', ?, ?)
    `, caseId, applicationId, fullName, phone, cccd, cardProduct.name, now, now);

    // Add initial log
    const logId = crypto.randomUUID();
    await db.run(`
      INSERT INTO card_ops_logs (id, case_id, action, old_status, new_status, note, operator, created_at)
      VALUES (?, ?, 'create', NULL, 'received', 'Hồ sơ mới được tạo từ đăng ký trực tuyến', 'system', ?)
    `, logId, caseId, now);

    res.status(201).json({
      success: true,
      message: 'Gửi hồ sơ đăng ký thẻ thành công',
      data: {
        applicationId,
        referenceId,
        status: 'submitted',
        submittedAt: now
      }
    });
  } catch (error) {
    console.error('Apply for card error:', error);
    res.status(500).json({
      success: false,
      error: 'SERVER_ERROR',
      message: 'Lỗi máy chủ'
    });
  }
}

export async function lookupApplication(req, res) {
  try {
    const query = String(req.query.query || '').trim().toUpperCase();
    if (!query) {
      return res.status(400).json({ success: false, error: 'QUERY_REQUIRED', message: 'Thiếu thông tin tra cứu' });
    }
    const db = await getDb();
    const rows = await db.all(`
      SELECT id, card_product_name, status, reference_id, submitted_at, reviewed_at, review_notes
      FROM card_applications
      WHERE UPPER(reference_id) = ? OR phone = ? OR cccd = ?
      ORDER BY submitted_at DESC
    `, query, query, query);
    const applications = rows.map((r) => ({
      id: r.reference_id,
      product: r.card_product_name,
      status: r.status,
      submittedAt: r.submitted_at,
      updatedAt: r.reviewed_at || r.submitted_at,
      note: r.review_notes || ''
    }));
    res.json({ success: true, data: { applications } });
  } catch (error) {
    console.error('Lookup application error:', error);
    res.status(500).json({ success: false, error: 'SERVER_ERROR', message: 'Lỗi máy chủ' });
  }
}

export async function getUserApplications(req, res) {
  try {
    if (!req.currentUser) {
      return res.status(401).json({
        success: false,
        error: 'UNAUTHORIZED',
        message: 'Chưa đăng nhập'
      });
    }

    const db = await getDb();
    const applications = await db.all(`
      SELECT id, card_product_id, card_product_name, status, reference_id, submitted_at, reviewed_at, review_notes
      FROM card_applications WHERE user_id = ?
      ORDER BY submitted_at DESC
    `, req.currentUser.id);

    res.json({
      success: true,
      data: { applications }
    });
  } catch (error) {
    console.error('Get user applications error:', error);
    res.status(500).json({
      success: false,
      error: 'SERVER_ERROR',
      message: 'Lỗi máy chủ'
    });
  }
}

export async function getUserCards(req, res) {
  try {
    if (!req.currentUser) {
      return res.status(401).json({
        success: false,
        error: 'UNAUTHORIZED',
        message: 'Chưa đăng nhập'
      });
    }

    const db = await getDb();
    const cards = await db.all(`
      SELECT id, card_number_masked, card_type, card_tier, card_brand, card_name,
             expiry_date, status, credit_limit, available_limit, annual_fee,
             issued_at, activated_at, expires_at
      FROM cards WHERE user_id = ? AND status != 'cancelled'
      ORDER BY issued_at DESC
    `, req.currentUser.id);

    res.json({
      success: true,
      data: { cards }
    });
  } catch (error) {
    console.error('Get user cards error:', error);
    res.status(500).json({
      success: false,
      error: 'SERVER_ERROR',
      message: 'Lỗi máy chủ'
    });
  }
}

export async function toggleCardStatus(req, res) {
  try {
    if (!req.currentUser) {
      return res.status(401).json({
        success: false,
        error: 'UNAUTHORIZED',
        message: 'Chưa đăng nhập'
      });
    }

    const { cardId } = req.params;
    const { action, status } = req.body; // action: 'block' | 'unblock'; status: 'active' | 'blocked' | 'pending'
    const db = await getDb();

    const card = await db.get('SELECT * FROM cards WHERE id = ? AND user_id = ?', cardId, req.currentUser.id);
    if (!card) {
      return res.status(404).json({
        success: false,
        error: 'CARD_NOT_FOUND',
        message: 'Không tìm thấy thẻ'
      });
    }

    const newStatus = status || (action === 'block' ? 'blocked' : 'active');
    if (card.status === newStatus) {
      return res.status(400).json({
        success: false,
        error: 'INVALID_ACTION',
        message: `Thẻ đã ở trạng thái ${newStatus === 'blocked' ? 'đã khóa' : 'hoạt động'}`
      });
    }

    await db.run('UPDATE cards SET status = ?, updated_at = datetime(\'now\') WHERE id = ?', newStatus, cardId);

    res.json({
      success: true,
      message: `Thẻ đã được ${newStatus === 'blocked' ? 'khóa' : 'mở khóa'} thành công`,
      data: { status: newStatus }
    });
  } catch (error) {
    console.error('Toggle card status error:', error);
    res.status(500).json({
      success: false,
      error: 'SERVER_ERROR',
      message: 'Lỗi máy chủ'
    });
  }
}

export async function setCardLimit(req, res) {
  try {
    if (!req.currentUser) {
      return res.status(401).json({
        success: false,
        error: 'UNAUTHORIZED',
        message: 'Chưa đăng nhập'
      });
    }

    const { cardId } = req.params;
    const { dailyLimit, monthlyLimit, atmLimit, posLimit, onlineLimit, contactlessLimit } = req.body;
    const db = await getDb();

    const card = await db.get('SELECT * FROM cards WHERE id = ? AND user_id = ?', cardId, req.currentUser.id);
    if (!card) {
      return res.status(404).json({
        success: false,
        error: 'CARD_NOT_FOUND',
        message: 'Không tìm thấy thẻ'
      });
    }

    // In a real system, these limits would be stored in a separate card_limits table
    // For now, we just acknowledge the request
    res.json({
      success: true,
      message: 'Cập nhật hạn mức thành công',
      data: {
        dailyLimit,
        monthlyLimit,
        atmLimit,
        posLimit,
        onlineLimit,
        contactlessLimit
      }
    });
  } catch (error) {
    console.error('Set card limit error:', error);
    res.status(500).json({
      success: false,
      error: 'SERVER_ERROR',
      message: 'Lỗi máy chủ'
    });
  }
}

export async function repayCreditCard(req, res) {
  try {
    if (!req.currentUser) {
      return res.status(401).json({
        success: false,
        error: 'UNAUTHORIZED',
        message: 'Chưa đăng nhập'
      });
    }

    const { cardId } = req.params;
    const { fromAccountId, amount, paymentType } = req.body; // paymentType: 'minimum' | 'full' | 'custom'
    const db = await getDb();

    const card = await db.get('SELECT * FROM cards WHERE id = ? AND user_id = ?', cardId, req.currentUser.id);
    if (!card) {
      return res.status(404).json({
        success: false,
        error: 'CARD_NOT_FOUND',
        message: 'Không tìm thấy thẻ tín dụng'
      });
    }

    if (card.card_type !== 'credit') {
      return res.status(400).json({
        success: false,
        error: 'NOT_CREDIT_CARD',
        message: 'Chỉ thẻ tín dụng mới có tính năng trả dư nợ'
      });
    }

    const account = await db.get('SELECT * FROM accounts WHERE id = ? AND user_id = ?', fromAccountId, req.currentUser.id);
    if (!account) {
      return res.status(404).json({
        success: false,
        error: 'ACCOUNT_NOT_FOUND',
        message: 'Không tìm thấy tài khoản thanh toán'
      });
    }

    // Calculate payment amount
    let paymentAmount = amount;
    if (paymentType === 'minimum') {
      paymentAmount = Math.max(card.credit_limit * 0.05, 50000); // 5% or 50k minimum
    } else if (paymentType === 'full') {
      paymentAmount = card.credit_limit - card.available_limit;
    }

    if (account.available_balance < paymentAmount) {
      return res.status(400).json({
        success: false,
        error: 'INSUFFICIENT_BALANCE',
        message: 'Số dư không đủ để thanh toán'
      });
    }

    // Process payment
    const transactionId = crypto.randomUUID();
    const now = new Date().toISOString();

    // Update account balance
    const newBalance = account.balance - paymentAmount;
    const newAvailableBalance = account.available_balance - paymentAmount;
    await db.run('UPDATE accounts SET balance = ?, available_balance = ?, updated_at = datetime(\'now\') WHERE id = ?', newBalance, newAvailableBalance, fromAccountId);

    // Update card available limit
    const newAvailableLimit = card.available_limit + paymentAmount;
    await db.run('UPDATE cards SET available_limit = ?, updated_at = datetime(\'now\') WHERE id = ?', newAvailableLimit, cardId);

    // Record transaction
    await db.run(`
      INSERT INTO transactions (id, account_id, type, amount, currency, balance_after, description, reference_id, category, status, created_at, processed_at)
      VALUES (?, ?, 'payment', ?, 'VND', ?, 'Trả dư nợ thẻ ' || ?, ?, 'credit_card_repayment', 'completed', ?, ?)
    `, transactionId, fromAccountId, paymentAmount, newBalance, card.card_number_masked, cardId, now, now);

    res.json({
      success: true,
      message: 'Trả dư nợ thẻ thành công',
      data: {
        transactionId,
        amount: paymentAmount,
        newAvailableLimit,
        newAccountBalance: newBalance
      }
    });
  } catch (error) {
    console.error('Repay credit card error:', error);
    res.status(500).json({
      success: false,
      error: 'SERVER_ERROR',
      message: 'Lỗi máy chủ'
    });
  }
}