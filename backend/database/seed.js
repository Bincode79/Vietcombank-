import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { initDb, closeDb } from '../src/config/database.js';
import { BCRYPT_ROUNDS } from '../src/config/env.js';

const ADMIN_USERNAME = 'Admin';
const ADMIN_PASSWORD = 'Admin123@';
const DEMO_USERNAME = 'demo.vcb';
const OPS_USERNAME = 'ops.vcb';

function daysAgo(n, hour = 10) {
  const d = new Date(Date.now() - n * 24 * 60 * 60 * 1000);
  d.setHours(hour, Math.floor(Math.random() * 50) + 5, 0, 0);
  return d.toISOString();
}

async function seed() {
  const db = await initDb();

  const existing = await db.get('SELECT id FROM users WHERE username = ?', DEMO_USERNAME);
  if (existing) {
    console.log(`Demo user '${DEMO_USERNAME}' already exists, skipping seed`);
    await closeDb();
    return;
  }

  const demoPasswordHash = await bcrypt.hash('demo1234', BCRYPT_ROUNDS);
  const adminPasswordHash = await bcrypt.hash(ADMIN_PASSWORD, BCRYPT_ROUNDS);
 const opsPasswordHash = await bcrypt.hash('Ops@1234', BCRYPT_ROUNDS);

  // Users
  const demoUserId = crypto.randomUUID();
  const opsUserId = crypto.randomUUID();
  const now = new Date().toISOString();

  await db.run(`
    INSERT INTO users (id, username, email, phone, password_hash, full_name, date_of_birth, cccd, address, role, status, last_login_at, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'customer', 'active', ?, ?, ?)
  `, demoUserId, DEMO_USERNAME, 'demo.vcb@vcb.demo', '0912345678', demoPasswordHash,
    'Nguyễn Văn Demo', '1990-05-15', '079200001234', '123 Nguyễn Huệ, Quận 1, TP.HCM', daysAgo(1), daysAgo(30), daysAgo(30));

  await db.run(`
    INSERT INTO users (id, username, email, phone, password_hash, full_name, date_of_birth, cccd, address, role, status, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'staff', 'active', ?, ?)
  `, opsUserId, OPS_USERNAME, 'ops.vcb@vcb.demo', '0909876543', opsPasswordHash,
    'Trần Thị Vận Hành', '1988-11-20', '079200005678', 'Vietcombank Card Operations Center', daysAgo(30), daysAgo(30));

  const adminUserId = crypto.randomUUID();

  await db.run(`
    INSERT INTO users (id, username, email, phone, password_hash, full_name, date_of_birth, cccd, address, role, status, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'admin', 'active', ?, ?)
  `, adminUserId, ADMIN_USERNAME, 'admin.vcb@vcb.demo', '0900000000', adminPasswordHash,
    'Administrator', '1985-01-01', '0790000000001', 'Vietcombank Headquarters', daysAgo(30), daysAgo(30));

  // Accounts
  const checkingId = crypto.randomUUID();
  const savingsId = crypto.randomUUID();
  const loanAccountId = crypto.randomUUID();
  const checkingNumber = '9704150001234';
  const savingsNumber = '9704150005678';
  const loanAccountNumber = '9704160009999';

  await db.run(`
    INSERT INTO accounts (id, user_id, account_number, account_type, currency, balance, available_balance, status, opened_at, updated_at)
    VALUES (?, ?, ?, 'checking', 'VND', 50000000, 50000000, 'active', ?, ?)
  `, checkingId, demoUserId, checkingNumber, daysAgo(180), daysAgo(30));

  await db.run(`
    INSERT INTO accounts (id, user_id, account_number, account_type, currency, balance, available_balance, interest_rate, status, opened_at, updated_at)
    VALUES (?, ?, ?, 'savings', 'VND', 20000000, 20000000, 5.5, 'active', ?, ?)
  `, savingsId, demoUserId, savingsNumber, daysAgo(120), daysAgo(30));

  // Credit card
  const cardId = crypto.randomUUID();
  const cardNumberMasked = '9704 **** **** 1234';
  const cardNumberHash = crypto.createHash('sha256').update('9704151234567890').digest('hex');

  await db.run(`
    INSERT INTO cards (id, user_id, account_id, card_number_masked, card_number_hash, card_type, card_tier, card_brand, card_name, expiry_date, status, credit_limit, available_limit, annual_fee, issued_at, activated_at, expires_at, updated_at)
    VALUES (?, ?, ?, ?, ?, 'credit', 'standard', 'visa', 'VCB Visa Classic', '2028-12-31', 'active', 50000000, 30000000, 200000, ?, ?, '2028-12-31', ?)
  `, cardId, demoUserId, checkingId, cardNumberMasked, cardNumberHash, daysAgo(60), daysAgo(60), daysAgo(60));

  // Transactions (~15 across last 30 days) on the checking account
  const txns = [
    { days: 28, type: 'credit', amount: 25000000, category: 'salary', description: 'Lương tháng 11/2025 - Công ty TNHH ABC', counterparty: 'CÔNG TY TNHH ABC', counterpartyBank: 'VCB' },
    { days: 27, type: 'debit', amount: 3500000, category: 'rent', description: 'Thanh toán tiền nhà tháng 12', counterparty: 'CHUNG CƯ RIVERSIDE', counterpartyBank: 'VCB' },
    { days: 25, type: 'payment', amount: 1250000, category: 'utility', description: 'Thanh toán tiền điện EVN', counterparty: 'EVN HCMC', counterpartyBank: 'BIDV' },
    { days: 24, type: 'payment', amount: 450000, category: 'utility', description: 'Thanh toán cước viễn thông Viettel', counterparty: 'VIETTEL', counterpartyBank: 'VCB' },
    { days: 22, type: 'debit', amount: 890000, category: 'shopping', description: 'Mua sắm tại LOTTE Mart Quận 1', counterparty: 'LOTTE MART', counterpartyBank: 'VCB' },
    { days: 20, type: 'credit', amount: 1500000, category: 'refund', description: 'Hoàn tiền đơn hàng Shopee', counterparty: 'SHOPEE', counterpartyBank: 'EXIMBANK' },
    { days: 18, type: 'debit', amount: 2500000, category: 'food', description: 'Nhà hàng Phúc Long - Nguyễn Huệ', counterparty: 'PHUC LONG', counterpartyBank: 'VCB' },
    { days: 15, type: 'payment', amount: 350000, category: 'credit_card_repayment', description: 'Thanh toán thẻ tín dụng VCB Visa', counterparty: 'VCB CARD CENTER', counterpartyBank: 'VCB' },
    { days: 12, type: 'transfer_out', amount: 5000000, category: 'transfer', description: 'Chuyển khoản cho NGUYỄN THỊ BÌNH', counterpartyAccount: '9704220011223', counterparty: 'NGUYỄN THỊ BÌNH', counterpartyBank: 'VCB' },
    { days: 10, type: 'credit', amount: 3000000, category: 'transfer', description: 'Nhận chuyển khoản từ TRẦN VĂN CƯỜNG', counterpartyAccount: '9704330044556', counterparty: 'TRẦN VĂN CƯỜNG', counterpartyBank: 'VCB' },
    { days: 8, type: 'debit', amount: 1200000, category: 'transport', description: 'Nạp tiền thẻ Grab + xăng xe', counterparty: 'GRAB VIETNAM', counterpartyBank: 'VCB' },
    { days: 6, type: 'debit', amount: 750000, category: 'entertainment', description: 'Vé xem phim CGV + Spotify', counterparty: 'CGV CINEMAS', counterpartyBank: 'VCB' },
    { days: 4, type: 'payment', amount: 800000, category: 'insurance', description: 'Phí bảo hiểm sức khỏe Bảo Việt', counterparty: 'BAOVIET INSURANCE', counterpartyBank: 'BIDV' },
    { days: 2, type: 'interest', amount: 125000, category: 'interest', description: 'Lãi tiết kiệm tháng 11', counterparty: 'VCB SAVINGS', counterpartyBank: 'VCB' },
    { days: 1, type: 'debit', amount: 560000, category: 'food', description: 'Đi chợ + siêu thị Co.opmart', counterparty: 'CO.OPMART', counterpartyBank: 'VCB' }
  ];

  // Compute running balance_after ending at the seeded 50,000,000 balance
  const credits = txns.filter(t => ['credit', 'transfer_in', 'interest', 'refund'].includes(t.type)).reduce((s, t) => s + t.amount, 0);
  const debits = txns.filter(t => ['debit', 'transfer_out', 'payment', 'fee'].includes(t.type)).reduce((s, t) => s + t.amount, 0);
  let running = 50000000 - (credits - debits);

  const ordered = [...txns].sort((a, b) => b.days - a.days); // oldest first
  for (const t of ordered) {
    const isCredit = ['credit', 'transfer_in', 'interest', 'refund'].includes(t.type);
    running += isCredit ? t.amount : -t.amount;
    await db.run(`
      INSERT INTO transactions (id, account_id, type, amount, currency, balance_after, description, reference_id, counterparty_account, counterparty_name, counterparty_bank, category, status, created_at, processed_at)
      VALUES (?, ?, ?, ?, 'VND', ?, ?, ?, ?, ?, ?, ?, 'completed', ?, ?)
    `, crypto.randomUUID(), checkingId, t.type, t.amount, running, t.description,
      crypto.randomUUID(), t.counterpartyAccount || null, t.counterparty, t.counterpartyBank || null,
      t.category, daysAgo(t.days), daysAgo(t.days));
  }

  // Savings product record (linked to the savings account)
  await db.run(`
    INSERT INTO savings_accounts (id, user_id, account_id, product_code, product_name, principal_amount, interest_rate, term_months, maturity_date, status, auto_renewal, created_at, updated_at)
    VALUES (?, ?, ?, 'SAVINGS_12M', 'Tiết kiệm 12 tháng', 20000000, 5.5, 12, ?, 'active', 1, ?, ?)
  `, crypto.randomUUID(), demoUserId, savingsId,
    new Date(Date.now() + 240 * 24 * 60 * 60 * 1000).toISOString(), daysAgo(120), daysAgo(120));

  // Loan record (active, small) with its own credit account
  const loanOutstanding = 15000000;
  await db.run(`
    INSERT INTO accounts (id, user_id, account_number, account_type, currency, balance, available_balance, interest_rate, status, opened_at, updated_at)
    VALUES (?, ?, ?, 'credit', 'VND', ?, ?, 12.0, 'active', ?, ?)
  `, loanAccountId, demoUserId, loanAccountNumber, loanOutstanding, loanOutstanding, daysAgo(90), daysAgo(90));

  const monthlyRate = 12.0 / 100 / 12;
  const termMonths = 24;
  const monthlyPayment = 15000000 * monthlyRate * Math.pow(1 + monthlyRate, termMonths) / (Math.pow(1 + monthlyRate, termMonths) - 1);
  await db.run(`
    INSERT INTO loans (id, user_id, account_id, product_code, product_name, principal_amount, outstanding_balance, interest_rate, term_months, monthly_payment, next_due_date, status, created_at, updated_at)
    VALUES (?, ?, ?, 'LOAN_CONSUMER', 'Vay tiêu dùng', 20000000, ?, 12.0, ?, ?, ?, 'active', ?, ?)
  `, crypto.randomUUID(), demoUserId, loanAccountId, loanOutstanding, monthlyPayment,
    new Date(Date.now() + 20 * 24 * 60 * 60 * 1000).toISOString(), daysAgo(90), daysAgo(90));

  // Notifications
  const notifications = [
    { type: 'security', title: 'Đăng nhập thành công', message: 'Tài khoản của bạn vừa đăng nhập từ thiết bị mới.', days: 1, isRead: 0 },
    { type: 'transaction', title: 'Giao dịch thành công', message: 'Bạn đã thanh toán 560.000 VNĐ tại Co.opmart.', days: 1, isRead: 0 },
    { type: 'transaction', title: 'Nhận chuyển khoản', message: 'Bạn nhận được 3.000.000 VNĐ từ TRẦN VĂN CƯỜNG.', days: 10, isRead: 1 },
    { type: 'promotion', title: 'Ưu đãi thẻ Visa Classic', message: 'Hoàn tiền 5% cho giao dịch online trong tháng này.', days: 5, isRead: 0 },
    { type: 'info', title: 'Hồ sơ thẻ đang xử lý', message: 'Hồ sơ đăng ký VCB Visa Classic đang được thẩm định.', days: 2, isRead: 0 }
  ];
  for (const n of notifications) {
    await db.run(`
      INSERT INTO notifications (id, user_id, type, title, message, reference_id, reference_type, is_read, created_at, read_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, crypto.randomUUID(), demoUserId, n.type, n.title, n.message,
      n.type === 'transaction' ? cardId : null, n.type === 'transaction' ? 'card' : null,
      n.isRead, daysAgo(n.days), n.isRead ? daysAgo(n.days - 1) : null);
  }

  // Card application + card ops case for card-ops demo
  const applicationId = crypto.randomUUID();
  const referenceId = 'VCB-SEED' + Date.now().toString().slice(-4);
  await db.run(`
    INSERT INTO card_applications (id, user_id, card_product_id, card_product_name, full_name, date_of_birth, cccd, phone, email, address, monthly_income, employment_info, status, reference_id, submitted_at)
    VALUES (?, ?, 'vcb-visa-classic', 'Visa Classic', ?, '1990-05-15', '079200001234', '0912345678', 'demo.vcb@vcb.demo', '123 Nguyễn Huệ, Quận 1, TP.HCM', 35000000, 'Nhân viên văn phòng', 'under_review', ?, ?)
  `, applicationId, demoUserId, 'Nguyễn Văn Demo', referenceId, daysAgo(2));

  const caseId = crypto.randomUUID();
  await db.run(`
    INSERT INTO card_ops_cases (id, application_id, customer_name, customer_phone, customer_cccd, card_product, status, priority, created_at, updated_at, missing_docs, deadline)
    VALUES (?, ?, 'Nguyễn Văn Demo', '0912345678', '079200001234', 'Visa Classic', 'under_review', 1, ?, ?, NULL, NULL)
  `, caseId, applicationId, daysAgo(2), daysAgo(1));

  await db.run(`
    INSERT INTO card_ops_logs (id, case_id, action, old_status, new_status, note, operator, created_at)
    VALUES (?, ?, 'status_change', 'received', 'under_review', 'Bắt đầu thẩm định hồ sơ', ?, ?)
  `, crypto.randomUUID(), caseId, opsUserId, daysAgo(1));

  // Second application + case in supplement_required with missing docs & deadline
  const applicationId2 = crypto.randomUUID();
  const referenceId2 = 'VCB-SEED2' + Date.now().toString().slice(-4);
  await db.run(`
    INSERT INTO card_applications (id, user_id, card_product_id, card_product_name, full_name, date_of_birth, cccd, phone, email, address, monthly_income, employment_info, status, reference_id, submitted_at)
    VALUES (?, ?, 'vcb-visa-classic', 'Visa Classic', 'Trần Thị Demo', '1992-03-10', '079200009876', '0919876543', 'ops.vcb@vcb.demo', '45 Lê Lợi, Quận 1, TP.HCM', 42000000, 'Kế toán viên', 'supplement_required', ?, ?)
  `, applicationId2, demoUserId, referenceId2, daysAgo(1));

  const caseId2 = crypto.randomUUID();
  const missingDocs2 = '["Sao kê lương 3 tháng gần nhất", "Ản chụp mặt sau CCCD rõ nét"]';
  await db.run(`
    INSERT INTO card_ops_cases (id, application_id, customer_name, customer_phone, customer_cccd, card_product, status, priority, created_at, updated_at, missing_docs, deadline)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, caseId2, applicationId2, 'Trần Thị Demo', '0919876543', '079200009876', 'Visa Classic', 'supplement_required', 2, daysAgo(1), daysAgo(0), missingDocs2, '14/12/2026');

  await db.run(`
    INSERT INTO card_ops_logs (id, case_id, action, old_status, new_status, note, operator, created_at)
    VALUES (?, ?, 'status_change', 'under_review', 'supplement_required', 'Yêu cầu bổ sung chứng từ', ?, ?)
  `, crypto.randomUUID(), caseId2, opsUserId, daysAgo(0));

  // User settings
  await db.run(`
    INSERT INTO user_settings (id, user_id, language, currency, theme, notification_email, notification_sms, notification_push, transaction_alert_threshold, login_alert, two_factor_enabled, created_at, updated_at)
    VALUES (?, ?, 'vi', 'VND', 'light', 1, 1, 1, 1000000, 1, 0, ?, ?)
  `, crypto.randomUUID(), demoUserId, daysAgo(30), daysAgo(30));

  console.log('Seed completed: demo.vcb / demo1234, ops.vcb / Ops@1234');
  await closeDb();
}

seed().catch(async (error) => {
  console.error('Seed failed:', error);
  await closeDb().catch(() => {});
  process.exit(1);
});
