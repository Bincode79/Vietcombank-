import { getDb } from '../config/database.js';

const NEWS_DATA = [
  {
    id: 'vcb-top3-brand-finance',
    slug: 'vcb-top3-brand-finance',
    title: 'Vietcombank lọt Top 3 thương hiệu ngân hàng giá trị nhất Việt Nam 2025',
    summary: 'Theo xếp hạng Brand Finance 2025, Vietcombank khẳng định vị thế Top 3 thương hiệu ngân hàng có giá trị nhất Việt Nam với giá trị thương hiệu đạt hơn 1,2 tỷ USD.',
    content: `
      <p>Ngày 15/01/2025, Brand Finance - tập đoàn tư vấn định giá thương hiệu độc lập hàng đầu thế giới - đã công bố bảng xếp hạng "Top 100 thương hiệu giá trị nhất Việt Nam 2025". Vietcombank vinh danh lọt Top 3 với giá trị thương hiệu ước tính đạt 1,2 tỷ USD, tăng trưởng 12% so với năm 2024.</p>
      
      <h2>Đột phá trong chuyển đổi số</h2>
      <p>Thành tích này đến nhờ chiến lược chuyển đổi số toàn diện mà Vietcombank triển khai từ năm 2021. Nền tảng VCB Digibank 5.0 với hơn 15 triệu người dùng số, hệ thống AI credit scoring xử lý hồ sơ vay trong 3 phút, và hệ sinh thái đối tác thanh toán mở rộng đã góp phần nâng cao giá trị thương hiệu.</p>
      
      <h2>Cam kết phát triển bền vững</h2>
      <p>Vietcombank cũng là ngân hàng đầu tiên tại Việt Nam phát hành Obligation xanh (Green Bond) trị giá 5.000 tỷ VNĐ, tài trợ cho các dự án năng lượng tái tạo và giao thông xanh. Cam kết Net Zero vào năm 2050 của ngân hàng được các tổ chức quốc tế công nhận.</p>
      
      <h2>Tầm nhìn 2025-2030</h2>
      <p>Ông Nguyễn Đức Tiến - Tổng Giám đốc Vietcombank chia sẻ: "Chúng tôi sẽ tiếp tục đầu tư công nghệ, mở rộng hệ sinh thái tài chính số, và đồng hành cùng doanh nghiệp, người dân trong hành trình phát triển bền vững của đất nước."</p>
    `,
    category: 'news',
    thumbnail: '/assets/images/news/news-brand-finance.svg',
    author: 'Phòng Truyền thông VCB',
    status: 'published',
    publishedAt: '2025-01-15T08:00:00.000Z'
  },
  {
    id: 'digibank-5.0',
    slug: 'digibank-5.0',
    title: 'Ra mắt VCB Digibank 5.0: Trải nghiệm ngân hàng số hoàn toàn mới',
    summary: 'Phiên bản 5.0 mang lại giao diện trực quan, tính năng AI cá nhân hóa, mở tài khoản 3 phút, và hệ sinh thái dịch vụ tài chính tích hợp liền mạch.',
    content: `
      <p>Vietcombank chính thức tung ra VCB Digibank 5.0 - bước tiến quan trọng trong chiến lược "Digital First". Phiên bản mới tập trung vào 3 trụ cột: Trải nghiệm người dùng, Cá nhân hóa bằng AI, và Hệ sinh thái mở.</p>
      
      <h2>Giao diện hoàn toàn mới</h2>
      <p>Thiết kế Material Design 3 với màu sắc thương hiệu Vietcombank, bố cục thông minh thích ứng theo thói quen sử dụng. Dashboard cá nhân hóa hiển thị thông tin quan trọng nhất ngay lập tức.</p>
      
      <h2>AI Financial Assistant</h2>
      <p>Trợ lý tài chính AI "VCB Smart" phân tích thói quen chi tiêu, đề xuất ngân sách, nhắc nhở thanh toán, và tư vấn đầu tư phù hợp hồ sơ mỗi khách hàng.</p>
      
      <h2>Mở tài khoản 3 phút</h2>
      <p>Quy trình eKYC tích hợp AI nhận diện khuôn mặt, quét CCCD chip, xác thực sinh động - hoàn tất trong 3 phút, 24/7 không cần đến chi nhánh.</p>
      
      <h2>Hệ sinh thái Open Banking</h2>
      <p>API chuẩn quốc tế kết nối với 50+ đối tác: điện tử, viễn thông, bảo hiểm, đầu tư, thương mại điện tử. Thanh toán một chạm, nạp ví điện tử, trả góp 0% ngay trên ứng dụng.</p>
    `,
    category: 'news',
    thumbnail: '/assets/images/banners/Desk_AVA_GD-hoan-doi-ngoai-te.avif',
    author: 'Ban Quản trị VCB Digibank',
    status: 'published',
    publishedAt: '2025-02-20T09:30:00.000Z'
  },
  {
    id: 'vcb-green-loan',
    slug: 'vcb-green-loan',
    title: 'Vietcombank tung gói vay xanh 50.000 tỷ: Lãi suất ưu đãi cho dự án bền vững',
    summary: 'Chương trình vay xanh Green Finance Package với quỹ 50.000 tỷ VNĐ, lãi suất từ 6.5%/năm cho các dự án năng lượng tái tạo, giao thông xanh, nông nghiệp bền vững.',
    content: `
      <p>Trong bối cảnh Việt Nam cam kết Net Zero năm 2050 tại COP26, Vietcombank triển khai gói tín dụng xanh Green Finance Package trị giá 50.000 tỷ VNĐ - gói vay xanh lớn nhất hệ thống ngân hàng thương mại Việt Nam tính đến thời điểm này.</p>
      
      <h2>Đối tượng vay ưu đãi</h2>
      <ul>
        <li>Dự án điện gió, điện mặt trời, điện sinh khối</li>
        <li>Giao công công cộng sử dụng năng lượng sạch (xe buýt điện, metro)</li>
        <li>Nông nghiệp hữu cơ, công nghệ cao, tiết kiệm nước</li>
        <li>Xây dựng nhà xanh tiêu chuẩn LEED/LOTUS</li>
        <li>Xử lý rác thải, tái chế, kinh tế tuần hoàn</li>
      </ul>
      
      <h2>Điều kiện ưu đãi</h2>
      <p>Lãi suất từ 6.5%/năm (thấp hơn 1.5-2% so với vay thương mại thường), kỳ hạn tới 15 năm, kỳ hạn nhờn 3 năm. Miễn phí thẩm định, miễn phí thanh toán trước hạn.</p>
      
      <h2>Hỗ trợ kỹ thuật</h2>
      <p>Vietcombank phối hợp với IFC (Tổ chức Tài chính Quốc tế) cung cấp tư vấn kỹ thuật miễn phí: định lượng giảm phát thải, báo cáo tác động môi trường, chứng chỉ xanh quốc tế.</p>
    `,
    category: 'news',
    thumbnail: '/assets/images/news/news-green-loan.svg',
    author: 'Phòng Tín dụng Doanh nghiệp',
    status: 'published',
    publishedAt: '2025-03-10T10:00:00.000Z'
  },
  {
    id: 'vcb-ra-mat-visa-infinite',
    slug: 'vcb-ra-mat-visa-infinite',
    title: 'Ra mắt Visa Infinite Vietcombank: Thẻ tín dụng cao cấp nhất lịch sử',
    summary: 'Visa Infinite Vietcombank chính thức phát hành với đặc quyền Priority Pass toàn cầu, bảo hiểm 2 tỷ VNĐ, hoàn tiền 5%, không giới hạn giao dịch quốc tế.',
    content: `
      <p>Ngày 01/04/2025, Vietcombank chính thức giới thiệu Visa Infinite - sản phẩm thẻ tín dụng cao cấp nhất trong lịch sử gần 60 năm thành lập ngân hàng. Thẻ được thiết kế dành cho nhóm khách hàng thu nhập cao, người thường xuyên du lịch quốc tế và doanh nhân.</p>
      
      <h2>Đặc quyền đẳng cấp</h2>
      <ul>
        <li><strong>Priority Pass toàn cầu:</strong> Truy cập 1.300+ phòng chờ sân bay tại 148 quốc gia, mang theo 2 khách miễn phí</li>
        <li><strong>Bảo hiểm du lịch 2 tỷ VNĐ:</strong> Bảo hiểm y tế, hủy chuyến, mất hành lý, trì hoãn chuyến bay</li>
        <li><strong>Hoàn tiền 5%:</strong> Tối đa 10 triệu VNĐ/tháng cho chi tiêu ăn uống, du lịch, mua sắm trực tuyến</li>
        <li><strong>Không giới hạn giao dịch quốc tế:</strong> Miễn phí 100% phí chuyển đổi tiền tệ</li>
        <li><strong>Hỗ trợ 24/7 Visa Infinite Concierge:</strong> Đặt vé máy bay, khách sạn, vé sự kiện, mua quà tặng toàn cầu</li>
      </ul>
      
      <h2>Ưu đãi ra mắt</h2>
      <p>Miễn phí hoàn toàn năm đầu tiên (trị giá 4 triệu VNĐ). Tặng 500.000 điểm thưởng khi kích hoạt và giao dịch đầu tiên trong 30 ngày.</p>
      
      <h2>Điều kiện cấp thẻ</h2>
      <p>Từ 21 tuổi, thu nhập từ 50 triệu VNĐ/tháng, lịch sử tín dụng tốt. Hồ sơ được xét duyệt ưu tiên trong 24h.</p>
    `,
    category: 'promotion',
    thumbnail: '/assets/images/banners/Tablet_Hero-banner_thi-truong-von.avif',
    author: 'Phòng Thẻ & Thanh toán',
    status: 'published',
    publishedAt: '2025-04-01T08:00:00.000Z'
  },
  {
    id: 'mo-tk-online',
    slug: 'mo-tk-online',
    title: 'Mở tài khoản online 3 phút: Quà tặng 200.000 VNĐ cho 10.000 khách hàng đầu tiên',
    summary: 'Chương trình "VCB Digital First" - Mở tài khoản qua VCB Digibank nhận ngay 200.000 VNĐ, miễn phí thẻ Debit Visa, ưu đãi chuyển khoản miễn phí trọn đời.',
    content: `
      <p>Từ 01/05/2025 đến 31/07/2025, Vietcombank triển khai chương trình "VCB Digital First" khuyến khích khách hàng trải nghiệm dịch vụ ngân hàng số hoàn toàn.</p>
      
      <h2>Quy trình 3 bước</h2>
      <ol>
        <li>Tải VCB Digibank, chọn "Mở tài khoản mới"</li>
        <li>Quét CCCD chip, chụp ảnh khuôn mặt (eKYC)</li>
        <li>Xác thực OTP, thiết lập mật khẩu - Hoàn tất!</li>
      </ol>
      
      <h2>Quà tặng hấp dẫn</h2>
      <ul>
        <li><strong>200.000 VNĐ</strong> nạp vào tài khoản ngay khi mở thành công (10.000 KH đầu tiên)</li>
        <li><strong>Thẻ Debit Visa miễn phí</strong> phát hành và phí thường niên trọn đời</li>
        <li><strong>Chuyển khoản nội bộ miễn phí trọn đời</strong> (NAPAS 24/7)</li>
        <li><strong>50.000 điểm thưởng</strong> đổi quà tại VCB Rewards</li>
      </ul>
      
      <h2>Điều kiện</h2>
      <p>Khách hàng mới chưa từng có tài khoản Vietcombank, từ 15 tuổi trở lên, CCCD chip còn hiệu lực. Quà tặng được ghi nhận trong 3 ngày làm việc.</p>
    `,
    category: 'promotion',
    thumbnail: '/assets/images/news/promo-open-account.svg',
    author: 'Phòng Bán lẻ & Số',
    status: 'published',
    publishedAt: '2025-05-01T09:00:00.000Z'
  },
  {
    id: 'tripcom-travel',
    slug: 'tripcom-travel',
    title: 'Hợp tác Trip.com: Giảm 15% vé máy bay, khách sạn khi thanh toán thẻ VCB',
    summary: 'Khách hàng thẻ Visa/Mastercard Vietcombank nhận giảm giá 15% đơn hàng Trip.com, hoàn tiền 5% vé máy bay quốc tế, ưu đãi độc quyền tại 1.400.000 khách sạn toàn cầu.',
    content: `
      <p>Vietcombank ký kết hợp tác chiến lược với Trip.com - platform du lịch trực tuyến lớn nhất thế giới, mang đến ưu đãi độc quyền cho hơn 12 triệu chủ thẻ VCB.</p>
      
      <h2>Chương trình ưu đãi</h2>
      <ul>
        <li><strong>Giảm 15%</strong> đơn đặt khách sạn (tối đa 2.000.000 VNĐ/đơn)</li>
        <li><strong>Hoàn tiền 5%</strong> vé máy bay quốc tế (tối đa 1.000.000 VNĐ/đơn)</li>
        <li><strong>Miễn phí huỷ phòng</strong> linh hoạt cho 500.000+ khách sạn đối tác</li>
        <li><strong>Hỗ trợ 24/7</strong> tiếng Việt qua hotline Trip.com dédié cho KH VCB</li>
      </ul>
      
      <h2>Áp dụng</h2>
      <p>Thanh toán bằng thẻ Visa/Mastercard Vietcombank trên website/app Trip.com. Mã ưu đãi tự động áp dụng khi chọn thanh toán thẻ VCB. Chương trình có hiệu lực đến 31/12/2025.</p>
    `,
    category: 'promotion',
    thumbnail: '/assets/images/banners/TABLET_DOC_Mang-luoi.avif',
    author: 'Phòng Thẻ & Thanh toán',
    status: 'published',
    publishedAt: '2025-05-15T10:00:00.000Z'
  },
  {
    id: 'applepay-phuclong',
    slug: 'applepay-phuclong',
    title: 'Apple Pay + Phúc Long: Giảm 30% đồ uống, tích điểm gấp 3',
    summary: 'Thanh toán Apple Pay với thẻ VCB tại Phúc Long giảm ngay 30% (tối đa 50.000 VNĐ), tích điểm thưởng gấp 3 lần, quà tặng ly trà miễn phí lần đầu.',
    content: `
      <p>Chương trình "VCB x Phúc Long - Trải nghiệm số" diễn ra từ 01/06 đến 31/08/2025 tại 200+ cửa hàng Phúc Long trên toàn quốc.</p>
      
      <h2>Ưu đãi độc quyền</h2>
      <ul>
        <li><strong>Giảm 30%</strong> hóa đơn (tối đa 50.000 VNĐ/lần, 3 lần/ngày)</li>
        <li><strong>Tích điểm gấp 3</strong> cho giao dịch Apple Pay (3 điểm/10.000 VNĐ)</li>
        <li><strong>Ly trà miễn phí</strong> giao dịch Apple Pay đầu tiên</li>
        <li><strong>Voucher 100.000 VNĐ</strong> khi tích đủ 500 điểm trong kỳ</li>
      </ul>
      
      <h2>Cách tham gia</h2>
      <p>Thêm thẻ VCB vào Apple Wallet, chọn Apple Pay tại quầy thanh toán Phúc Long. Ưu đãi tự động áp dụng. Không giới hạn thẻ Visa/Mastercard/Debit/Prepaid VCB.</p>
    `,
    category: 'promotion',
    thumbnail: '/assets/images/Ava_ApplePay-PL.png',
    author: 'Phòng Thẻ & Thanh toán',
    status: 'published',
    publishedAt: '2025-06-01T08:00:00.000Z'
  },
  {
    id: 'hoi-thao-dau-tu-2025',
    slug: 'hoi-thao-dau-tu-2025',
    title: 'Hội thảo "Đầu tư bền vững 2025": Chuyên gia VCB chia sẻ xu hướng thị trường',
    summary: 'Hội thảo trực tuyến miễn phí ngày 15/07/2025 với các chuyên gia đầu tư hàng đầu Vietcombank Securities, phân tích vàng, chứng khoán, bất động sản, crypto.',
    content: `
      <p>Vietcombank phối hợp với VCB Securities tổ chức Hội thảo "Đầu tư bền vững 2025 - Xu hướng & Cơ hội" trực tuyến qua Zoom và livestream Facebook VCB Digibank.</p>
      
      <h2>Diễn giả</h2>
      <ul>
        <li>Ông Trần Minh Tuấn - Giám đốc Phân tích VCB Securities (Chứng khoán)</li>
        <li>Bà Lê Thị Lan - Trưởng phòng Đầu tư vàng & Ngoại hối</li>
        <li>Ông Nguyễn Văn Hùng - Chuyên gia Bất động sản</li>
        <li>Bà Phạm Thị Mai - Phân tích Crypto & Tài sản số</li>
      </ul>
      
      <h2>Nội dung chính</h2>
      <ul>
        <li>Dự báo VN-Index 2025-2026, chiến lược phân bổ tài sản</li>
        <li>Vàng SJC vs vàng thế giới: Nên đầu tư đâu?</li>
        <li>Bất động sản: Cơ hội từ luật Đất đai mới</li>
        <li>Crypto: Rủi ro & Cơ hội sau Bitcoin ETF</li>
        <li>Hỏi đáp trực tiếp với chuyên gia</li>
      </ul>
      
      <h2>Đăng ký miễn phí</h2>
      <p>Đăng ký tại VCB Digibank hoặc website vietcombank.com.vn. 1.000 suất tham dự đầu tiên nhận tài liệu phân tích 50 trang và voucher đầu tư 500.000 VNĐ tại VCB Securities.</p>
    `,
    category: 'event',
    thumbnail: '/assets/images/news/event-investment.svg',
    author: 'VCB Securities',
    status: 'published',
    publishedAt: '2025-07-01T14:00:00.000Z'
  }
];

export async function initNewsData() {
  const db = await getDb();
  const count = (await db.get('SELECT COUNT(*) as count FROM articles')).count;
  
  if (count === 0) {
    const now = new Date().toISOString();
    for (const article of NEWS_DATA) {
      await db.run(`
        INSERT INTO articles (id, slug, title, summary, content, category, thumbnail, author, status, published_at, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, article.id, article.slug, article.title, article.summary, article.content, article.category, article.thumbnail, article.author, article.status, article.publishedAt, now, now);
    }
    console.log('News data initialized');
  }
}

export async function getArticles(req, res) {
  try {
    const { category, page = 1, limit = 10, status = 'published' } = req.query;
    const db = await getDb();

    let query = 'SELECT * FROM articles WHERE status = ?';
    const params = [status];

    if (category && category !== 'all') {
      query += ' AND category = ?';
      params.push(category);
    }

    query += ' ORDER BY published_at DESC';

    const countQuery = query.replace('SELECT *', 'SELECT COUNT(*) as count');
    const total = (await db.get(countQuery, ...params)).count;

    const offset = (page - 1) * limit;
    query += ' LIMIT ? OFFSET ?';
    params.push(parseInt(limit), offset);

    const articles = await db.all(query, ...params);

    res.json({
      success: true,
      data: {
        articles,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get articles error:', error);
    res.status(500).json({
      success: false,
      error: 'SERVER_ERROR',
      message: 'Lỗi máy chủ'
    });
  }
}

export async function getArticleBySlug(req, res) {
  try {
    const { slug } = req.params;
    const db = await getDb();

    const article = await db.get('SELECT * FROM articles WHERE slug = ? AND status = \'published\'', slug);
    
    if (!article) {
      return res.status(404).json({
        success: false,
        error: 'ARTICLE_NOT_FOUND',
        message: 'Không tìm thấy bài viết'
      });
    }

    // Get related articles (same category, exclude current)
    const related = await db.all(`
      SELECT id, slug, title, summary, thumbnail, category, published_at
      FROM articles 
      WHERE category = ? AND slug != ? AND status = 'published'
      ORDER BY published_at DESC
      LIMIT 4
    `, article.category, slug);

    res.json({
      success: true,
      data: {
        article,
        related
      }
    });
  } catch (error) {
    console.error('Get article by slug error:', error);
    res.status(500).json({
      success: false,
      error: 'SERVER_ERROR',
      message: 'Lỗi máy chủ'
    });
  }
}

export async function getCategories(req, res) {
  try {
    const db = await getDb();
    const categories = await db.all(`
      SELECT category, COUNT(*) as count
      FROM articles 
      WHERE status = 'published'
      GROUP BY category
    `);

    res.json({
      success: true,
      data: { categories }
    });
  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({
      success: false,
      error: 'SERVER_ERROR',
      message: 'Lỗi máy chủ'
    });
  }
}
