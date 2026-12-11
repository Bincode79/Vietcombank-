import { body, param, query, validationResult } from 'express-validator';

export function handleValidationErrors(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      error: 'VALIDATION_ERROR',
      message: 'Dữ liệu không hợp lệ',
      details: errors.array().map(e => ({
        field: e.path,
        message: e.msg,
        value: e.value
      }))
    });
  }
  next();
}

export const authValidators = {
  login: [
    body('username').trim().notEmpty().withMessage('Tên đăng nhập không được để trống'),
    body('password').notEmpty().withMessage('Mật khẩu không được để trống'),
    handleValidationErrors
  ],
  register: [
    body('username').trim().isLength({ min: 6, max: 50 }).withMessage('Tên đăng nhập 6-50 ký tự')
      .matches(/^[a-zA-Z0-9_.]+$/).withMessage('Chỉ chứa chữ, số, dấu gạch dưới, chấm'),
    body('email').isEmail().withMessage('Email không hợp lệ').normalizeEmail(),
    body('phone').matches(/^(03|05|07|08|09)[0-9]{8}$/).withMessage('Số điện thoại Việt Nam không hợp lệ'),
    body('password').isLength({ min: 8, max: 50 }).withMessage('Mật khẩu 8-50 ký tự')
      .matches(/[A-Z]/).withMessage('Phải có chữ hoa')
      .matches(/[a-z]/).withMessage('Phải có chữ thường')
      .matches(/[0-9]/).withMessage('Phải có số')
      .matches(/[^A-Za-z0-9]/).withMessage('Phải có ký tự đặc biệt'),
    body('fullName').trim().isLength({ min: 2, max: 100 }).withMessage('Họ tên 2-100 ký tự'),
    body('dateOfBirth').isISO8601().withMessage('Ngày sinh không hợp lệ (YYYY-MM-DD)'),
    body('cccd').matches(/^[0-9]{12}$/).withMessage('CCCD phải 12 số'),
    handleValidationErrors
  ],
  changePassword: [
    body('currentPassword').notEmpty().withMessage('Mật khẩu hiện tại không được để trống'),
    body('newPassword').isLength({ min: 8, max: 50 }).withMessage('Mật khẩu mới 8-50 ký tự')
      .matches(/[A-Z]/).withMessage('Phải có chữ hoa')
      .matches(/[a-z]/).withMessage('Phải có chữ thường')
      .matches(/[0-9]/).withMessage('Phải có số')
      .matches(/[^A-Za-z0-9]/).withMessage('Phải có ký tự đặc biệt'),
    handleValidationErrors
  ]
};

export const cardValidators = {
  apply: [
    body('cardProductId').notEmpty().withMessage('Sản phẩm thẻ không được để trống'),
    body('fullName').trim().isLength({ min: 2, max: 100 }).withMessage('Họ tên 2-100 ký tự'),
    body('dateOfBirth').isISO8601().withMessage('Ngày sinh không hợp lệ'),
    body('cccd').matches(/^[0-9]{12}$/).withMessage('CCCD phải 12 số'),
    body('phone').matches(/^(03|05|07|08|09)[0-9]{8}$/).withMessage('Số điện thoại không hợp lệ'),
    body('email').isEmail().withMessage('Email không hợp lệ').normalizeEmail(),
    body('address').trim().isLength({ min: 10, max: 500 }).withMessage('Địa chỉ 10-500 ký tự'),
    body('monthlyIncome').optional().isNumeric().withMessage('Thu nhập phải là số'),
    body('desiredCreditLimit').optional().isNumeric().withMessage('Hạn mức mong muốn phải là số'),
    body('employmentInfo').optional().trim().isLength({ max: 500 }).withMessage('Thông tin việc làm tối đa 500 ký tự'),
    body('branchCode').optional().trim().isLength({ max: 20 }).withMessage('Mã chi nhánh tối đa 20 ký tự'),
    body('applicationDetails').optional().isObject().withMessage('Chi tiết hồ sơ không hợp lệ')
      .customSanitizer((value) => {
        if (!value || typeof value !== 'object') return {};
        const allowed = ['dob','gender','maritalStatus','idIssueDate','idIssuePlace','permanentAddress','occupation','companyName','companyPhone','deliveryOption','deliveryAddress','branchSelect','linkAccountNumber','linkCardNumber','linkCardHolder','linkCardIssue','linkCardExpiry','autoDebitRate','agreeMarketing'];
        const out = {};
        const asText = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
        const asDigits = (v, max) => (typeof v === 'string' || typeof v === 'number' ? String(v).replace(/[^0-9]/g, '').slice(0, max) : '');
        out.dob = asText(value.dob, 10);
        out.gender = ['male', 'female', 'other'].includes(value.gender) ? value.gender : '';
        out.maritalStatus = asText(value.maritalStatus, 50);
        out.idIssueDate = asText(value.idIssueDate, 10);
        out.idIssuePlace = asText(value.idIssuePlace, 120);
        out.permanentAddress = asText(value.permanentAddress, 500);
        out.occupation = asText(value.occupation, 50);
        out.companyName = asText(value.companyName, 200);
        out.companyPhone = asText(value.companyPhone, 20).replace(/[^0-9+]/g, '');
        out.deliveryOption = value.deliveryOption === 'branch' ? 'branch' : 'home';
        out.deliveryAddress = asText(value.deliveryAddress, 500);
        out.branchSelect = asText(value.branchSelect, 100);
        out.linkAccountNumber = asDigits(value.linkAccountNumber, 19);
        out.linkCardNumber = asDigits(value.linkCardNumber, 16);
        out.linkCardHolder = asText(value.linkCardHolder, 100);
        out.linkCardIssue = asText(value.linkCardIssue, 5);
        out.linkCardExpiry = asText(value.linkCardExpiry, 5);
        out.autoDebitRate = asText(value.autoDebitRate, 20);
        out.agreeMarketing = value.agreeMarketing === true;
        return out;
      }),
    handleValidationErrors
  ],
  getById: [
    param('id').trim().notEmpty().isLength({ max: 100 }).withMessage('ID thẻ không hợp lệ'),
    handleValidationErrors
  ],
  toggleStatus: [
    param('cardId').isUUID().withMessage('ID thẻ không hợp lệ'),
    body('action').optional().isIn(['block', 'unblock']).withMessage('Hành động phải là block hoặc unblock'),
    body('status').optional().isIn(['active', 'blocked', 'pending']).withMessage('Trạng thái phải là active, blocked hoặc pending'),
    body().custom((_, { req }) => req.body.action || req.body.status)
      .withMessage('Phải cung cấp action (block/unblock) hoặc status (active/blocked/pending)'),
    handleValidationErrors
  ]
};

export const accountValidators = {
  getTransactions: [
    param('accountId').isUUID().withMessage('ID tài khoản không hợp lệ'),
    query('page').optional().isInt({ min: 1 }).withMessage('Trang phải là số nguyên dương'),
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Giới hạn 1-100'),
    query('fromDate').optional().isISO8601().withMessage('Từ ngày không hợp lệ'),
    query('toDate').optional().isISO8601().withMessage('Đến ngày không hợp lệ'),
    query('type').optional().isIn(['debit', 'credit', 'transfer_in', 'transfer_out', 'payment', 'refund', 'fee', 'interest']).withMessage('Loại giao dịch không hợp lệ'),
    handleValidationErrors
  ],
  transfer: [
    body('fromAccountId').isUUID().withMessage('Tài khoản nguồn không hợp lệ'),
    body('toAccountNumber').trim().notEmpty().withMessage('Số tài khoản nhận không được để trống'),
    body('toAccountName').trim().notEmpty().withMessage('Tên người nhận không được để trống'),
    body('toBankCode').optional().trim().isLength({ max: 10 }).withMessage('Mã ngân hàng tối đa 10 ký tự'),
    body('amount').isFloat({ min: 10000, max: 500000000 }).withMessage('Số tiền 10.000 - 500.000.000 VNĐ'),
    body('purpose').optional().trim().isLength({ max: 200 }).withMessage('Nội dung chuyển khoản tối đa 200 ký tự'),
    handleValidationErrors
  ],
  transferOTP: [
    body('transferId').isUUID().withMessage('ID giao dịch không hợp lệ'),
    body('otpCode').isLength({ min: 6, max: 6 }).isNumeric().withMessage('Mã OTP phải là 6 số'),
    handleValidationErrors
  ],
  payBill: [
    body('accountId').isUUID().withMessage('ID tài khoản không hợp lệ'),
    body('billerCode').trim().notEmpty().withMessage('Mã nhà cung cấp không được để trống'),
    body('billerName').trim().notEmpty().withMessage('Tên nhà cung cấp không được để trống'),
    body('customerReference').trim().notEmpty().withMessage('Mã tham chiếu khách hàng không được để trống'),
    body('amount').isFloat({ min: 1000 }).withMessage('Số tiền tối thiểu 1.000 VNĐ'),
    handleValidationErrors
  ]
};

export const savingsValidators = {
  create: [
    body('accountId').isUUID().withMessage('ID tài khoản không hợp lệ'),
    body('productCode').trim().notEmpty().withMessage('Mã sản phẩm không được để trống'),
    body('productName').trim().notEmpty().withMessage('Tên sản phẩm không được để trống'),
    body('principalAmount').isFloat({ min: 1000000 }).withMessage('Số tiền tối thiểu 1.000.000 VNĐ'),
    body('interestRate').isFloat({ min: 0.1, max: 20 }).withMessage('Lãi suất 0.1-20%'),
    body('termMonths').isInt({ min: 1, max: 60 }).withMessage('Kỳ hạn 1-60 tháng'),
    body('autoRenewal').optional().isBoolean().withMessage('Tự động gia hạn phải là boolean'),
    handleValidationErrors
  ]
};

export const loanValidators = {
  getRepaymentSchedule: [
    param('loanId').isUUID().withMessage('ID vay không hợp lệ'),
    handleValidationErrors
  ]
};

export const cardOpsValidators = {
  getCases: [
    query('status').optional().isIn(['received', 'under_review', 'supplement_required', 'rejected', 'approved']).withMessage('Trạng thái không hợp lệ'),
    query('page').optional().isInt({ min: 1 }).withMessage('Trang phải là số nguyên dương'),
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Giới hạn 1-100'),
    query('search').optional().trim().isLength({ max: 100 }).withMessage('Tìm kiếm tối đa 100 ký tự'),
    handleValidationErrors
  ],
  updateCase: [
    param('id').isUUID().withMessage('ID hồ sơ không hợp lệ'),
    body('status').optional().isIn(['received', 'under_review', 'supplement_required', 'rejected', 'approved']).withMessage('Trạng thái không hợp lệ'),
    body('note').optional().trim().isLength({ max: 500 }).withMessage('Ghi chú tối đa 500 ký tự'),
    body('priority').optional().isInt({ min: 0, max: 10 }).withMessage('Độ ưu tiên 0-10'),
    body('missing_docs').optional().isArray({ max: 20 }).withMessage('Danh mục bổ sung phải là mảng tối đa 20 phần tử'),
    body('deadline').optional().isString().withMessage('Hạn chót phải là chuỗi'),
    handleValidationErrors
  ]
};

export const notificationValidators = {
  list: [
    query('is_read').optional().isIn(['true', 'false', '1', '0']).withMessage('is_read phải là true/false'),
    query('page').optional().isInt({ min: 1 }).withMessage('Trang phải là số nguyên dương'),
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Giới hạn 1-100'),
    handleValidationErrors
  ],
  markRead: [
    param('id').isUUID().withMessage('ID thông báo không hợp lệ'),
    handleValidationErrors
  ],
  markAllRead: [
    handleValidationErrors
  ]
};

export const paginationValidators = [
  query('page').optional().isInt({ min: 1 }).withMessage('Trang phải là số nguyên dương'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Giới hạn 1-100'),
  handleValidationErrors
];

export const adminValidators = {
  stats: [
    query('days').optional().custom(v => [7, 30].includes(parseInt(v, 10))).withMessage('Kỳ thống kê phải là 7 hoặc 30 ngày'),
    handleValidationErrors
  ],
  listUsers: [
    query('page').optional().isInt({ min: 1 }).withMessage('Trang phải là số nguyên dương'),
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Giới hạn 1-100'),
    query('search').optional().trim().isLength({ max: 100 }).withMessage('Tìm kiếm tối đa 100 ký tự'),
    query('role').optional().isIn(['customer', 'staff', 'admin']).withMessage('Quyền không hợp lệ'),
    query('status').optional().isIn(['active', 'inactive', 'locked']).withMessage('Trạng thái không hợp lệ'),
    handleValidationErrors
  ],
  userId: [
    param('userId').trim().notEmpty().isLength({ max: 100 }).withMessage('ID người dùng không hợp lệ'),
    handleValidationErrors
  ],
  updateUser: [
    param('userId').trim().notEmpty().isLength({ max: 100 }).withMessage('ID người dùng không hợp lệ'),
    body('role').optional().isIn(['customer', 'staff', 'admin']).withMessage('Quyền không hợp lệ'),
    body('status').optional().isIn(['active', 'inactive', 'locked']).withMessage('Trạng thái không hợp lệ'),
    body().custom((_, { req }) => req.body.role || req.body.status)
      .withMessage('Phải cung cấp role hoặc status'),
    handleValidationErrors
  ],
  listArticles: [
    query('page').optional().isInt({ min: 1 }).withMessage('Trang phải là số nguyên dương'),
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Giới hạn 1-100'),
    query('search').optional().trim().isLength({ max: 100 }).withMessage('Tìm kiếm tối đa 100 ký tự'),
    query('category').optional().isIn(['news', 'promotion', 'event']).withMessage('Chuyên mục không hợp lệ'),
    query('status').optional().isIn(['draft', 'published', 'archived']).withMessage('Trạng thái không hợp lệ'),
    handleValidationErrors
  ],
  createArticle: [
    body('title').trim().notEmpty().isLength({ max: 200 }).withMessage('Tiêu đề không được để trống và tối đa 200 ký tự'),
    body('content').trim().notEmpty().isLength({ max: 50000 }).withMessage('Nội dung không được để trống'),
    body('category').isIn(['news', 'promotion', 'event']).withMessage('Chuyên mục không hợp lệ'),
    body('summary').optional().trim().isLength({ max: 500 }).withMessage('Tóm tắt tối đa 500 ký tự'),
    body('thumbnail').optional().trim().isLength({ max: 500 }).withMessage('Ảnh đại diện tối đa 500 ký tự'),
    body('author').optional().trim().isLength({ max: 100 }).withMessage('Tác giả tối đa 100 ký tự'),
    body('slug').optional().trim().isLength({ max: 100 }).withMessage('Đường dẫn tối đa 100 ký tự'),
    body('status').optional().isIn(['draft', 'published', 'archived']).withMessage('Trạng thái không hợp lệ'),
    handleValidationErrors
  ],
  updateArticle: [
    param('articleId').trim().notEmpty().isLength({ max: 100 }).withMessage('ID bài viết không hợp lệ'),
    body('title').trim().notEmpty().isLength({ max: 200 }).withMessage('Tiêu đề không được để trống và tối đa 200 ký tự'),
    body('content').trim().notEmpty().isLength({ max: 50000 }).withMessage('Nội dung không được để trống'),
    body('category').isIn(['news', 'promotion', 'event']).withMessage('Chuyên mục không hợp lệ'),
    body('summary').optional().trim().isLength({ max: 500 }).withMessage('Tóm tắt tối đa 500 ký tự'),
    body('thumbnail').optional().trim().isLength({ max: 500 }).withMessage('Ảnh đại diện tối đa 500 ký tự'),
    body('author').optional().trim().isLength({ max: 100 }).withMessage('Tác giả tối đa 100 ký tự'),
    body('status').optional().isIn(['draft', 'published', 'archived']).withMessage('Trạng thái không hợp lệ'),
    handleValidationErrors
  ],
  articleId: [
    param('articleId').trim().notEmpty().isLength({ max: 100 }).withMessage('ID bài viết không hợp lệ'),
    handleValidationErrors
  ],
  broadcast: [
    body('title').trim().notEmpty().isLength({ max: 200 }).withMessage('Tiêu đề không được để trống và tối đa 200 ký tự'),
    body('message').trim().notEmpty().isLength({ max: 2000 }).withMessage('Nội dung không được để trống và tối đa 2000 ký tự'),
    body('type').optional().isIn(['info', 'warning', 'success', 'promotion']).withMessage('Loại thông báo không hợp lệ'),
    body('audience').optional().isIn(['all', 'customers', 'staff', 'selected']).withMessage('Đối tượng nhận không hợp lệ'),
    body('userIds').optional().isArray({ max: 200 }).withMessage('Danh sách người dùng nhận thông báo không hợp lệ'),
    body('userIds.*').optional().trim().isLength({ max: 100 }).withMessage('ID người dùng không hợp lệ'),
    body().custom((value) => {
      if (value.audience === 'selected' && (!Array.isArray(value.userIds) || !value.userIds.length)) {
        throw new Error('Hãy chọn ít nhất một người dùng nhận thông báo');
      }
      return true;
    }),
    handleValidationErrors
  ],
  listAuditLogs: [
    query('page').optional().isInt({ min: 1 }).withMessage('Trang phải là số nguyên dương'),
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Giới hạn 1-100'),
    query('action').optional().trim().isLength({ max: 100 }).withMessage('Thao tác tối đa 100 ký tự'),
    handleValidationErrors
  ],
  listAccounts: [
    query('page').optional().isInt({ min: 1 }).withMessage('Trang phải là số nguyên dương'),
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Giới hạn 1-100'),
    query('search').optional().trim().isLength({ max: 100 }).withMessage('Tìm kiếm tối đa 100 ký tự'),
    query('type').optional().isIn(['checking', 'savings', 'credit', 'investment']).withMessage('Loại tài khoản không hợp lệ'),
    query('status').optional().isIn(['active', 'frozen', 'closed']).withMessage('Trạng thái không hợp lệ'),
    handleValidationErrors
  ],
  accountId: [
    param('accountId').trim().notEmpty().isLength({ max: 100 }).withMessage('ID tài khoản không hợp lệ'),
    handleValidationErrors
  ],
  updateAccountStatus: [
    param('accountId').trim().notEmpty().isLength({ max: 100 }).withMessage('ID tài khoản không hợp lệ'),
    body('status').isIn(['active', 'frozen', 'closed']).withMessage('Trạng thái phải là active, frozen hoặc closed'),
    handleValidationErrors
  ],
  listTransactions: [
    query('page').optional().isInt({ min: 1 }).withMessage('Trang phải là số nguyên dương'),
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Giới hạn 1-100'),
    query('search').optional().trim().isLength({ max: 100 }).withMessage('Tìm kiếm tối đa 100 ký tự'),
    query('type').optional().isIn(['debit', 'credit', 'transfer_in', 'transfer_out', 'payment', 'refund', 'fee', 'interest']).withMessage('Loại giao dịch không hợp lệ'),
    query('accountId').optional().trim().isLength({ max: 100 }).withMessage('ID tài khoản không hợp lệ'),
    query('fromDate').optional().isISO8601().withMessage('Từ ngày không hợp lệ'),
    query('toDate').optional().isISO8601().withMessage('Đến ngày không hợp lệ'),
    handleValidationErrors
  ]
};