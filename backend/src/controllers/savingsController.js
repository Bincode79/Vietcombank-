import crypto from 'crypto';
import { getDb } from '../config/database.js';

const SAVINGS_PRODUCTS = [
  {
    code: 'SAVINGS_FLEXIBLE',
    name: 'Tiết kiệm linh hoạt',
    description: 'Rút tiền bất cứ lúc nào, lãi suất tính theo ngày',
    interestRate: 0.5,
    minAmount: 1000000,
    terms: [0], // 0 = flexible
    features: ['Rút tiền mọi lúc', 'Lãi suất tính ngày', 'Không phạt rút trước hạn']
  },
  {
    code: 'SAVINGS_1M',
    name: 'Tiết kiệm 1 tháng',
    description: 'Kỳ hạn ngắn, lãi suất hấp dẫn',
    interestRate: 3.5,
    minAmount: 1000000,
    terms: [1],
    features: ['Lãi suất cố định', 'Tự động gia hạn', 'Được thế chấp vay']
  },
  {
    code: 'SAVINGS_3M',
    name: 'Tiết kiệm 3 tháng',
    description: 'Phù hợp dự trữ tiền mặt ngắn hạn',
    interestRate: 4.2,
    minAmount: 1000000,
    terms: [3],
    features: ['Lãi suất cao hơn kỳ hạn 1 tháng', 'Tự động gia hạn', 'Được thế chấp vay tới 90%']
  },
  {
    code: 'SAVINGS_6M',
    name: 'Tiết kiệm 6 tháng',
    description: 'Cân bằng giữa lãi suất và thanh khoản',
    interestRate: 4.8,
    minAmount: 1000000,
    terms: [6],
    features: ['Lãi suất hấp dẫn', 'Tự động gia hạn', 'Được thế chấp vay tới 90%']
  },
  {
    code: 'SAVINGS_12M',
    name: 'Tiết kiệm 12 tháng',
    description: 'Kỳ hạn phổ biến nhất, lãi suất cao',
    interestRate: 5.5,
    minAmount: 1000000,
    terms: [12],
    features: ['Lãi suất cao nhất tiết kiệm truyền thống', 'Tự động gia hạn', 'Được thế chấp vay tới 95%']
  },
  {
    code: 'SAVINGS_24M',
    name: 'Tiết kiệm 24 tháng',
    description: 'Dành cho đầu tư dài hạn, lãi suất cao nhất',
    interestRate: 6.0,
    minAmount: 1000000,
    terms: [24],
    features: ['Lãi suất cao nhất', 'Tự động gia hạn', 'Được thế chấp vay tới 95%', 'Miễn phí chuyển khoản online']
  }
];

export async function getSavingsProducts(req, res) {
  try {
    res.json({
      success: true,
      data: { products: SAVINGS_PRODUCTS }
    });
  } catch (error) {
    console.error('Get savings products error:', error);
    res.status(500).json({
      success: false,
      error: 'SERVER_ERROR',
      message: 'Lỗi máy chủ'
    });
  }
}

export async function getUserSavings(req, res) {
  try {
    if (!req.currentUser) {
      return res.status(401).json({
        success: false,
        error: 'UNAUTHORIZED',
        message: 'Chưa đăng nhập'
      });
    }

    const db = await getDb();
    const savings = await db.all(`
      SELECT sa.*, a.account_number, a.balance as account_balance
      FROM savings_accounts sa
      JOIN accounts a ON sa.account_id = a.id
      WHERE sa.user_id = ? AND sa.status IN ('active', 'matured')
      ORDER BY sa.created_at DESC
    `, req.currentUser.id);

    // Calculate totals
    const totalPrincipal = savings.reduce((sum, s) => sum + s.principal_amount, 0);
    const totalInterestEarned = savings
      .filter(s => s.status === 'matured')
      .reduce((sum, s) => sum + (s.principal_amount * s.interest_rate * s.term_months / 12 / 100), 0);

    res.json({
      success: true,
      data: {
        savings,
        summary: {
          totalAccounts: savings.length,
          totalPrincipal,
          totalInterestEarned
        }
      }
    });
  } catch (error) {
    console.error('Get user savings error:', error);
    res.status(500).json({
      success: false,
      error: 'SERVER_ERROR',
      message: 'Lỗi máy chủ'
    });
  }
}

export async function createSavings(req, res) {
  try {
    if (!req.currentUser) {
      return res.status(401).json({
        success: false,
        error: 'UNAUTHORIZED',
        message: 'Chưa đăng nhập'
      });
    }

    const { accountId, productCode, principalAmount, termMonths, autoRenewal } = req.body;
    const db = await getDb();

    // Find product
    const product = SAVINGS_PRODUCTS.find(p => p.code === productCode);
    if (!product) {
      return res.status(404).json({
        success: false,
        error: 'PRODUCT_NOT_FOUND',
        message: 'Sản phẩm tiết kiệm không tồn tại'
      });
    }

    // Validate amount
    if (principalAmount < product.minAmount) {
      return res.status(400).json({
        success: false,
        error: 'AMOUNT_TOO_LOW',
        message: `Số tiền tối thiểu ${product.minAmount.toLocaleString('vi-VN')} VNĐ`
      });
    }

    // Validate term
    if (!product.terms.includes(termMonths)) {
      return res.status(400).json({
        success: false,
        error: 'INVALID_TERM',
        message: 'Kỳ hạn không hợp lệ cho sản phẩm này'
      });
    }

    // Verify source account
    const account = await db.get('SELECT * FROM accounts WHERE id = ? AND user_id = ? AND status = \'active\'', accountId, req.currentUser.id);
    if (!account) {
      return res.status(404).json({
        success: false,
        error: 'ACCOUNT_NOT_FOUND',
        message: 'Tài khoản không tồn tại hoặc không hoạt động'
      });
    }

    if (account.available_balance < principalAmount) {
      return res.status(400).json({
        success: false,
        error: 'INSUFFICIENT_BALANCE',
        message: `Số dư không đủ. Cần: ${principalAmount.toLocaleString('vi-VN')} VNĐ`
      });
    }

    // Create savings account
    const savingsId = crypto.randomUUID();
    const savingsAccountId = crypto.randomUUID();
    const savingsAccountNumber = 'TK' + Date.now().toString().slice(-10) + Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    const now = new Date().toISOString();
    const maturityDate = new Date(Date.now() + termMonths * 30 * 24 * 60 * 60 * 1000).toISOString();

    // Deduct from source account
    const newBalance = account.balance - principalAmount;
    const newAvailableBalance = account.available_balance - principalAmount;
    await db.run('UPDATE accounts SET balance = ?, available_balance = ?, updated_at = datetime(\'now\') WHERE id = ?', newBalance, newAvailableBalance, accountId);

    // Create linked savings account (type: savings)
    await db.run(`
      INSERT INTO accounts (id, user_id, account_number, account_type, currency, balance, available_balance, interest_rate, status, opened_at)
      VALUES (?, ?, ?, 'savings', 'VND', ?, ?, ?, 'active', ?)
    `, savingsAccountId, req.currentUser.id, savingsAccountNumber, principalAmount, principalAmount, product.interestRate, now);

    // Create savings record
    await db.run(`
      INSERT INTO savings_accounts (id, user_id, account_id, product_code, product_name, principal_amount, interest_rate, term_months, maturity_date, status, auto_renewal, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?)
    `, savingsId, req.currentUser.id, savingsAccountId, productCode, product.name, principalAmount, product.interestRate, termMonths, maturityDate, autoRenewal ? 1 : 0, now);

    // Record transaction
    const txnId = crypto.randomUUID();
    await db.run(`
      INSERT INTO transactions (id, account_id, type, amount, currency, balance_after, description, reference_id, category, status, created_at, processed_at)
      VALUES (?, ?, 'debit', ?, 'VND', ?, ?, ?, 'savings_deposit', 'completed', ?, ?)
    `, txnId, accountId, principalAmount, newBalance, `Mở sổ tiết kiệm ${product.name}`, savingsId, now, now);

    res.status(201).json({
      success: true,
      message: 'Mở sổ tiết kiệm thành công',
      data: {
        savingsId,
        savingsAccountNumber,
        productName: product.name,
        principalAmount,
        interestRate: product.interestRate,
        termMonths,
        maturityDate,
        autoRenewal: !!autoRenewal
      }
    });
  } catch (error) {
    console.error('Create savings error:', error);
    res.status(500).json({
      success: false,
      error: 'SERVER_ERROR',
      message: 'Lỗi máy chủ'
    });
  }
}

export async function closeSavings(req, res) {
  try {
    if (!req.currentUser) {
      return res.status(401).json({
        success: false,
        error: 'UNAUTHORIZED',
        message: 'Chưa đăng nhập'
      });
    }

    const { savingsId } = req.params;
    const { earlyWithdrawal } = req.body; // boolean
    const db = await getDb();

    const savings = await db.get(`
      SELECT sa.*, a.balance as savings_balance, a.id as savings_account_id
      FROM savings_accounts sa
      JOIN accounts a ON sa.account_id = a.id
      WHERE sa.id = ? AND sa.user_id = ?
    `, savingsId, req.currentUser.id);

    if (!savings) {
      return res.status(404).json({
        success: false,
        error: 'SAVINGS_NOT_FOUND',
        message: 'Không tìm thấy sổ tiết kiệm'
      });
    }

    if (savings.status === 'closed' || savings.status === 'early_withdrawn') {
      return res.status(400).json({
        success: false,
        error: 'ALREADY_CLOSED',
        message: 'Sổ tiết kiệm đã được đóng'
      });
    }

    const now = new Date();
    const maturityDate = new Date(savings.maturity_date);
    const isEarlyWithdrawal = earlyWithdrawal || now < maturityDate;

    // Calculate interest
    let interestAmount = 0;
    let finalAmount = savings.principal_amount;

    if (isEarlyWithdrawal) {
      // Early withdrawal - typically get 0.5% or flexible rate
      const daysHeld = Math.floor((now - new Date(savings.created_at)) / (1000 * 60 * 60 * 24));
      const flexibleRate = 0.5; // 0.5% per year
      interestAmount = savings.principal_amount * flexibleRate * daysHeld / 365 / 100;
      finalAmount = savings.principal_amount + interestAmount;
    } else {
      // Full term completed
      interestAmount = savings.principal_amount * savings.interest_rate * savings.term_months / 12 / 100;
      finalAmount = savings.principal_amount + interestAmount;
    }

    // Find user's checking account to deposit funds
    const checkingAccount = await db.get(`
      SELECT * FROM accounts WHERE user_id = ? AND account_type = 'checking' AND status = 'active'
      ORDER BY opened_at LIMIT 1
    `, req.currentUser.id);

    if (!checkingAccount) {
      return res.status(400).json({
        success: false,
        error: 'NO_CHECKING_ACCOUNT',
        message: 'Không tìm thấy tài khoản thanh toán để nhận tiền'
      });
    }

    // Update savings account balance
    const newSavingsBalance = 0;
    await db.run('UPDATE accounts SET balance = ?, available_balance = ?, status = \'closed\', closed_at = ?, updated_at = datetime(\'now\') WHERE id = ?', newSavingsBalance, newSavingsBalance, now.toISOString(), savings.savings_account_id);

    // Update checking account
    const newCheckingBalance = checkingAccount.balance + finalAmount;
    const newCheckingAvailable = checkingAccount.available_balance + finalAmount;
    await db.run('UPDATE accounts SET balance = ?, available_balance = ?, updated_at = datetime(\'now\') WHERE id = ?', newCheckingBalance, newCheckingAvailable, checkingAccount.id);

    // Update savings record
    const newStatus = isEarlyWithdrawal ? 'early_withdrawn' : 'matured';
    await db.run('UPDATE savings_accounts SET status = ?, updated_at = datetime(\'now\') WHERE id = ?', newStatus, savingsId);

    // Record transaction
    const txnId = crypto.randomUUID();
    await db.run(`
      INSERT INTO transactions (id, account_id, type, amount, currency, balance_after, description, reference_id, category, status, created_at, processed_at)
      VALUES (?, ?, 'credit', ?, 'VND', ?, ?, ?, 'savings_withdrawal', 'completed', ?, ?)
    `, txnId, checkingAccount.id, finalAmount, newCheckingBalance, 
      `${isEarlyWithdrawal ? 'Rút trước hạn' : 'Đáo hạn'} sổ tiết kiệm ${savings.product_name} - Lãi: ${interestAmount.toLocaleString('vi-VN')} VNĐ`, 
      savingsId, now.toISOString(), now.toISOString());

    res.json({
      success: true,
      message: isEarlyWithdrawal ? 'Rút trước hạn thành công' : 'Đóng sổ tiết kiệm thành công',
      data: {
        principalAmount: savings.principal_amount,
        interestAmount,
        totalReceived: finalAmount,
        newBalance: newCheckingBalance,
        status: newStatus
      }
    });
  } catch (error) {
    console.error('Close savings error:', error);
    res.status(500).json({
      success: false,
      error: 'SERVER_ERROR',
      message: 'Lỗi máy chủ'
    });
  }
}