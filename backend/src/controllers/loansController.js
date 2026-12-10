import crypto from 'crypto';
import { getDb } from '../config/database.js';

const LOAN_PRODUCTS = [
  {
    code: 'LOAN_CONSUMER',
    name: 'Vay tiêu dùng',
    description: 'Vay nhanh cho nhu cầu tiêu dùng, mua sắm, du lịch',
    interestRate: 12.0,
    minAmount: 10000000,
    maxAmount: 500000000,
    terms: [12, 24, 36, 48, 60],
    features: ['Giải ngân nhanh', 'Không cần tài sản đảm bảo', 'Lãi suất cố định']
  },
  {
    code: 'LOAN_MORTGAGE',
    name: 'Vay mua nhà',
    description: 'Vay mua nhà, chung cư, đất có hạn mức cao, lãi suất ưu đãi',
    interestRate: 8.5,
    minAmount: 100000000,
    maxAmount: 5000000000,
    terms: [60, 120, 180, 240, 300],
    features: ['Lãi suất ưu đãi', 'Kỳ hạn dài', 'Hỗ trợ tới 80% giá trị nhà']
  },
  {
    code: 'LOAN_AUTO',
    name: 'Vay mua xe',
    description: 'Vay mua xe ô tô, xe máy với thủ tục đơn giản',
    interestRate: 9.5,
    minAmount: 50000000,
    maxAmount: 2000000000,
    terms: [12, 24, 36, 48, 60, 72],
    features: ['Lãi suất tốt', 'Vay tới 90% giá xe', 'Giải ngân nhanh']
  },
  {
    code: 'LOAN_OVERDRAFT',
    name: 'Vay thấu chi (Overdraft)',
    description: 'Hạn mức vay linh hoạt gắn với tài khoản thanh toán',
    interestRate: 15.0,
    minAmount: 5000000,
    maxAmount: 200000000,
    terms: [12], // Renewable yearly
    features: ['Rút tiền linh hoạt', 'Chỉ tính lãi số tiền dùng', 'Tự động gia hạn']
  },
  {
    code: 'LOAN_CREDIT_CARD_INSTALLMENT',
    name: 'Chuyển đổi trả góp thẻ tín dụng',
    description: 'Chuyển các giao dịch thẻ tín dụng sang trả góp 0% lãi suất',
    interestRate: 0,
    minAmount: 500000,
    maxAmount: 100000000,
    terms: [3, 6, 9, 12, 18, 24],
    features: ['0% lãi suất', 'Phê duyệt tự động', 'Không cần hồ sơ']
  }
];

export async function getLoanProducts(req, res) {
  try {
    res.json({
      success: true,
      data: { products: LOAN_PRODUCTS }
    });
  } catch (error) {
    console.error('Get loan products error:', error);
    res.status(500).json({
      success: false,
      error: 'SERVER_ERROR',
      message: 'Lỗi máy chủ'
    });
  }
}

export async function getUserLoans(req, res) {
  try {
    if (!req.currentUser) {
      return res.status(401).json({
        success: false,
        error: 'UNAUTHORIZED',
        message: 'Chưa đăng nhập'
      });
    }

    const db = await getDb();
    const loans = await db.all(`
      SELECT l.*, a.account_number
      FROM loans l
      JOIN accounts a ON l.account_id = a.id
      WHERE l.user_id = ? AND l.status IN ('active', 'paid_off')
      ORDER BY l.created_at DESC
    `, req.currentUser.id);

    // Calculate totals
    const totalOutstanding = loans.reduce((sum, l) => sum + l.outstanding_balance, 0);
    const totalMonthlyPayment = loans.reduce((sum, l) => sum + l.monthly_payment, 0);

    // Get next due dates
    const upcomingPayments = loans
      .filter(l => l.status === 'active')
      .map(l => ({
        loanId: l.id,
        loanName: l.product_name,
        dueDate: l.next_due_date,
        amount: l.monthly_payment,
        outstandingBalance: l.outstanding_balance
      }))
      .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));

    res.json({
      success: true,
      data: {
        loans,
        summary: {
          totalLoans: loans.length,
          totalOutstanding,
          totalMonthlyPayment,
          upcomingPayments: upcomingPayments.slice(0, 5)
        }
      }
    });
  } catch (error) {
    console.error('Get user loans error:', error);
    res.status(500).json({
      success: false,
      error: 'SERVER_ERROR',
      message: 'Lỗi máy chủ'
    });
  }
}

export async function applyForLoan(req, res) {
  try {
    if (!req.currentUser) {
      return res.status(401).json({
        success: false,
        error: 'UNAUTHORIZED',
        message: 'Chưa đăng nhập'
      });
    }

    const { productCode, amount, termMonths, purpose, collateralInfo } = req.body;
    const db = await getDb();

    // Find product
    const product = LOAN_PRODUCTS.find(p => p.code === productCode);
    if (!product) {
      return res.status(404).json({
        success: false,
        error: 'PRODUCT_NOT_FOUND',
        message: 'Sản phẩm vay không tồn tại'
      });
    }

    // Validate amount
    if (amount < product.minAmount || amount > product.maxAmount) {
      return res.status(400).json({
        success: false,
        error: 'INVALID_AMOUNT',
        message: `Số tiền vay từ ${product.minAmount.toLocaleString('vi-VN')} - ${product.maxAmount.toLocaleString('vi-VN')} VNĐ`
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

    // Check user's income/creditworthiness (simplified)
    const user = await db.get('SELECT * FROM users WHERE id = ?', req.currentUser.id);
    const accounts = await db.get('SELECT SUM(balance) as total_balance FROM accounts WHERE user_id = ?', req.currentUser.id);
    
    // Simple eligibility check
    const totalBalance = accounts.total_balance || 0;
    if (totalBalance < amount * 0.1) { // Need at least 10% of loan amount in accounts
      return res.status(400).json({
        success: false,
        error: 'ELIGIBILITY_NOT_MET',
        message: 'Hồ sơ chưa đủ điều kiện vay. Vui lòng liên hệ chi nhánh để được tư vấn.'
      });
    }

    // Create loan application with pending status - requires staff approval
    const loanId = crypto.randomUUID();
    const loanAccountId = crypto.randomUUID();
    const loanAccountNumber = 'LN' + Date.now().toString().slice(-10) + Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    const now = new Date().toISOString();

    // Calculate monthly payment (annuity formula) for reference
    const monthlyRate = product.interestRate / 100 / 12;
    const monthlyPayment = amount * monthlyRate * Math.pow(1 + monthlyRate, termMonths) / (Math.pow(1 + monthlyRate, termMonths) - 1);
    const nextDueDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

    // Create loan account (pending - not yet active)
    await db.run(`
      INSERT INTO accounts (id, user_id, account_number, account_type, currency, balance, available_balance, interest_rate, status, opened_at)
      VALUES (?, ?, ?, 'credit', 'VND', 0, 0, ?, 'pending', ?)
    `, loanAccountId, req.currentUser.id, loanAccountNumber, product.interestRate, now);

    // Create loan record with submitted status
    await db.run(`
      INSERT INTO loans (id, user_id, account_id, product_code, product_name, principal_amount, outstanding_balance, interest_rate, term_months, monthly_payment, next_due_date, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'submitted', ?)
    `, loanId, req.currentUser.id, loanAccountId, productCode, product.name, amount, amount, product.interestRate, termMonths, monthlyPayment, nextDueDate, now);

    res.status(201).json({
      success: true,
      message: 'Đơn xin vay đã được gửi và đang chờ phê duyệt',
      data: {
        loanId,
        loanAccountNumber,
        productName: product.name,
        principalAmount: amount,
        interestRate: product.interestRate,
        termMonths,
        monthlyPayment: Math.round(monthlyPayment),
        nextDueDate,
        status: 'submitted'
      }
    });
  } catch (error) {
    console.error('Apply for loan error:', error);
    res.status(500).json({
      success: false,
      error: 'SERVER_ERROR',
      message: 'Lỗi máy chủ'
    });
  }
}

export async function getRepaymentSchedule(req, res) {
  try {
    if (!req.currentUser) {
      return res.status(401).json({
        success: false,
        error: 'UNAUTHORIZED',
        message: 'Chưa đăng nhập'
      });
    }

    const { loanId } = req.params;
    const db = await getDb();

    const loan = await db.get(`
      SELECT * FROM loans WHERE id = ? AND user_id = ?
    `, loanId, req.currentUser.id);

    if (!loan) {
      return res.status(404).json({
        success: false,
        error: 'LOAN_NOT_FOUND',
        message: 'Không tìm thấy khoản vay'
      });
    }

    // Generate repayment schedule
    const schedule = [];
    const monthlyRate = loan.interest_rate / 100 / 12;
    let remainingBalance = loan.principal_amount;
    let dueDate = new Date(loan.next_due_date);

    for (let i = 1; i <= loan.term_months; i++) {
      const interestPayment = remainingBalance * monthlyRate;
      const principalPayment = loan.monthly_payment - interestPayment;
      remainingBalance -= principalPayment;

      schedule.push({
        period: i,
        dueDate: dueDate.toISOString().split('T')[0],
        principalPayment: Math.round(principalPayment * 100) / 100,
        interestPayment: Math.round(interestPayment * 100) / 100,
        totalPayment: Math.round(loan.monthly_payment * 100) / 100,
        remainingBalance: Math.max(0, Math.round(remainingBalance * 100) / 100)
      });

      dueDate = new Date(dueDate.getFullYear(), dueDate.getMonth() + 1, dueDate.getDate());
    }

    res.json({
      success: true,
      data: {
        loan: {
          id: loan.id,
          productName: loan.product_name,
          principalAmount: loan.principal_amount,
          interestRate: loan.interest_rate,
          termMonths: loan.term_months,
          monthlyPayment: loan.monthly_payment,
          outstandingBalance: loan.outstanding_balance,
          nextDueDate: loan.next_due_date
        },
        schedule
      }
    });
  } catch (error) {
    console.error('Get repayment schedule error:', error);
    res.status(500).json({
      success: false,
      error: 'SERVER_ERROR',
      message: 'Lỗi máy chủ'
    });
  }
}

export async function makeRepayment(req, res) {
  try {
    if (!req.currentUser) {
      return res.status(401).json({
        success: false,
        error: 'UNAUTHORIZED',
        message: 'Chưa đăng nhập'
      });
    }

    const { loanId } = req.params;
    const { fromAccountId, amount } = req.body;
    const db = await getDb();

    const loan = await db.get(`
      SELECT l.*, a.balance as loan_balance, a.id as loan_account_id
      FROM loans l
      JOIN accounts a ON l.account_id = a.id
      WHERE l.id = ? AND l.user_id = ?
    `, loanId, req.currentUser.id);

    if (!loan) {
      return res.status(404).json({
        success: false,
        error: 'LOAN_NOT_FOUND',
        message: 'Không tìm thấy khoản vay'
      });
    }

    if (loan.status !== 'active') {
      return res.status(400).json({
        success: false,
        error: 'LOAN_NOT_ACTIVE',
        message: 'Khoản vay không ở trạng thái hoạt động'
      });
    }

    // Verify source account
    const fromAccount = await db.get('SELECT * FROM accounts WHERE id = ? AND user_id = ? AND status = \'active\'', fromAccountId, req.currentUser.id);
    if (!fromAccount) {
      return res.status(404).json({
        success: false,
        error: 'ACCOUNT_NOT_FOUND',
        message: 'Tài khoản thanh toán không tồn tại'
      });
    }

    const paymentAmount = amount || loan.monthly_payment;

    if (fromAccount.available_balance < paymentAmount) {
      return res.status(400).json({
        success: false,
        error: 'INSUFFICIENT_BALANCE',
        message: `Số dư không đủ. Cần: ${paymentAmount.toLocaleString('vi-VN')} VNĐ`
      });
    }

    // Process repayment
    const now = new Date().toISOString();
    const monthlyRate = loan.interest_rate / 100 / 12;
    const interestPayment = loan.outstanding_balance * monthlyRate;
    const principalPayment = Math.min(paymentAmount - interestPayment, loan.outstanding_balance);
    const newOutstandingBalance = loan.outstanding_balance - principalPayment;
    
    // Calculate next due date
    const nextDueDate = new Date(loan.next_due_date);
    nextDueDate.setMonth(nextDueDate.getMonth() + 1);
    const nextDueDateISO = nextDueDate.toISOString();

    // Update loan
    const newStatus = newOutstandingBalance <= 0.01 ? 'paid_off' : 'active';
    await db.run(`
      UPDATE loans 
      SET outstanding_balance = ?, 
          next_due_date = ?, 
          status = ?,
          updated_at = datetime('now')
      WHERE id = ?
    `, Math.max(0, newOutstandingBalance), nextDueDateISO, newStatus, loanId);

    // Update loan account
    const newLoanBalance = loan.loan_balance - principalPayment;
    await db.run('UPDATE accounts SET balance = ?, available_balance = ?, updated_at = datetime(\'now\') WHERE id = ?', Math.max(0, newLoanBalance), Math.max(0, newLoanBalance), loan.loan_account_id);

    // Update source account
    const newFromBalance = fromAccount.balance - paymentAmount;
    const newFromAvailable = fromAccount.available_balance - paymentAmount;
    await db.run('UPDATE accounts SET balance = ?, available_balance = ?, updated_at = datetime(\'now\') WHERE id = ?', newFromBalance, newFromAvailable, fromAccountId);

    // Record transaction
    const txnId = crypto.randomUUID();
    await db.run(`
      INSERT INTO transactions (id, account_id, type, amount, currency, balance_after, description, reference_id, category, status, created_at, processed_at)
      VALUES (?, ?, 'payment', ?, 'VND', ?, ?, ?, 'loan_repayment', 'completed', ?, ?)
    `, txnId, fromAccountId, paymentAmount, newFromBalance, `Trả góp vay ${loan.product_name} (gốc: ${principalPayment.toLocaleString('vi-VN')} VNĐ, lãi: ${interestPayment.toLocaleString('vi-VN')} VNĐ)`, loanId, now, now);

    res.json({
      success: true,
      message: newStatus === 'paid_off' ? 'Đã trả hết khoản vay' : 'Trả góp thành công',
      data: {
        paymentAmount,
        principalPayment,
        interestPayment,
        newOutstandingBalance: Math.max(0, newOutstandingBalance),
        nextDueDate: newStatus === 'paid_off' ? null : nextDueDateISO,
        newAccountBalance: newFromBalance,
        loanStatus: newStatus
      }
    });
  } catch (error) {
    console.error('Make repayment error:', error);
    res.status(500).json({
      success: false,
      error: 'SERVER_ERROR',
      message: 'Lỗi máy chủ'
    });
  }
}

export async function getPendingLoanApplications(req, res) {
  try {
    const { page = 1, limit = 20 } = req.query;
    const db = await getDb();

    const loans = await db.all(`
      SELECT l.*, a.account_number, u.full_name, u.phone, u.email, u.cccd
      FROM loans l
      JOIN accounts a ON l.account_id = a.id
      JOIN users u ON l.user_id = u.id
      WHERE l.status = 'submitted'
      ORDER BY l.created_at ASC
      LIMIT ? OFFSET ?
    `, parseInt(limit), (parseInt(page) - 1) * parseInt(limit));

    const count = (await db.get("SELECT COUNT(*) as count FROM loans WHERE status = 'submitted'")).count;

    res.json({
      success: true,
      data: {
        loans,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: count,
          totalPages: Math.ceil(count / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get pending loan applications error:', error);
    res.status(500).json({
      success: false,
      error: 'SERVER_ERROR',
      message: 'Lỗi máy chủ'
    });
  }
}

export async function approveLoan(req, res) {
  try {
    const { loanId } = req.params;
    const { approved, interestRate, monthlyPayment, nextDueDate, notes } = req.body;
    const db = await getDb();

    const loan = await db.get('SELECT * FROM loans WHERE id = ?', loanId);
    if (!loan) {
      return res.status(404).json({
        success: false,
        error: 'LOAN_NOT_FOUND',
        message: 'Không tìm thấy khoản vay'
      });
    }

    if (loan.status !== 'submitted') {
      return res.status(400).json({
        success: false,
        error: 'LOAN_NOT_SUBMITTED',
        message: 'Khoản vay không ở trạng thái chờ phê duyệt'
      });
    }

    const now = new Date().toISOString();
    const newStatus = approved === false ? 'rejected' : 'active';

    // Update loan status
    await db.run(`
      UPDATE loans
      SET status = ?, updated_at = datetime('now')
      WHERE id = ?
    `, newStatus, loanId);

    // Update loan account status
    await db.run(`
      UPDATE accounts
      SET status = ?, updated_at = datetime('now')
      WHERE id = ?
    `, newStatus === 'active' ? 'active' : 'closed', loan.account_id);

    // If approved and loan account has 0 balance, disburse the loan amount
    if (approved !== false) {
      const checkingAccount = await db.get(`
        SELECT * FROM accounts WHERE user_id = ? AND account_type = 'checking' AND status = 'active'
        ORDER BY opened_at LIMIT 1
      `, loan.user_id);

      if (checkingAccount) {
        const newCheckingBalance = checkingAccount.balance + loan.principal_amount;
        const newCheckingAvailable = checkingAccount.available_balance + loan.principal_amount;

        await db.run('UPDATE accounts SET balance = ?, available_balance = ?, updated_at = datetime(\'now\') WHERE id = ?', newCheckingBalance, newCheckingAvailable, checkingAccount.id);

        const txnId = crypto.randomUUID();
        await db.run(`
          INSERT INTO transactions (id, account_id, type, amount, currency, balance_after, description, reference_id, category, status, created_at, processed_at)
          VALUES (?, ?, 'credit', ?, 'VND', ?, ?, ?, 'loan_disbursement', 'completed', ?, ?)
        `, txnId, checkingAccount.id, loan.principal_amount, newCheckingBalance, `Giải ngân vay ${loan.product_name}`, loanId, now, now);
      }
    }

    res.json({
      success: true,
      message: approved !== false ? 'Đã phê duyệt khoản vay và giải ngân' : 'Đã từ chối khoản vay',
      data: {
        loanId,
        status: newStatus,
        approvedBy: req.currentUser.id,
        approvedAt: now
      }
    });
  } catch (error) {
    console.error('Approve loan error:', error);
    res.status(500).json({
      success: false,
      error: 'SERVER_ERROR',
      message: 'Lỗi máy chủ'
    });
  }
}