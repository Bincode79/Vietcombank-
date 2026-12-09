import crypto from 'crypto';
import { getDb } from '../config/database.js';

export async function getAccounts(req, res) {
  try {
    if (!req.currentUser) {
      return res.status(401).json({
        success: false,
        error: 'UNAUTHORIZED',
        message: 'Chưa đăng nhập'
      });
    }

    const db = await getDb();
    const accounts = await db.all(`
      SELECT id, account_number, account_type, currency, balance, available_balance, 
             interest_rate, status, opened_at
      FROM accounts WHERE user_id = ? AND status != 'closed'
      ORDER BY 
        CASE account_type 
          WHEN 'checking' THEN 1 
          WHEN 'savings' THEN 2 
          WHEN 'credit' THEN 3 
          ELSE 4 
        END,
        opened_at
    `, req.currentUser.id);

    // Calculate total balance
    const totalBalance = accounts.reduce((sum, acc) => sum + (acc.balance || 0), 0);
    const totalAvailable = accounts.reduce((sum, acc) => sum + (acc.available_balance || 0), 0);

    res.json({
      success: true,
      data: {
        accounts,
        summary: {
          totalBalance,
          totalAvailable,
          accountCount: accounts.length
        }
      }
    });
  } catch (error) {
    console.error('Get accounts error:', error);
    res.status(500).json({
      success: false,
      error: 'SERVER_ERROR',
      message: 'Lỗi máy chủ'
    });
  }
}

export async function getAccountById(req, res) {
  try {
    if (!req.currentUser) {
      return res.status(401).json({
        success: false,
        error: 'UNAUTHORIZED',
        message: 'Chưa đăng nhập'
      });
    }

    const { accountId } = req.params;
    const db = await getDb();

    const account = await db.get(`
      SELECT id, account_number, account_type, currency, balance, available_balance, 
             interest_rate, status, opened_at
      FROM accounts WHERE id = ? AND user_id = ?
    `, accountId, req.currentUser.id);

    if (!account) {
      return res.status(404).json({
        success: false,
        error: 'ACCOUNT_NOT_FOUND',
        message: 'Không tìm thấy tài khoản'
      });
    }

    // Get recent transactions
    const transactions = await db.all(`
      SELECT id, type, amount, currency, balance_after, description, reference_id,
             counterparty_account, counterparty_name, category, status, created_at
      FROM transactions WHERE account_id = ?
      ORDER BY created_at DESC
      LIMIT 20
    `, accountId);

    res.json({
      success: true,
      data: {
        account,
        recentTransactions: transactions
      }
    });
  } catch (error) {
    console.error('Get account by id error:', error);
    res.status(500).json({
      success: false,
      error: 'SERVER_ERROR',
      message: 'Lỗi máy chủ'
    });
  }
}

export async function getTransactions(req, res) {
  try {
    if (!req.currentUser) {
      return res.status(401).json({
        success: false,
        error: 'UNAUTHORIZED',
        message: 'Chưa đăng nhập'
      });
    }

    const { accountId } = req.params;
    const { page = 1, limit = 20, fromDate, toDate, type } = req.query;
    const db = await getDb();

    // Verify account ownership
    const account = await db.get('SELECT id FROM accounts WHERE id = ? AND user_id = ?', accountId, req.currentUser.id);
    if (!account) {
      return res.status(404).json({
        success: false,
        error: 'ACCOUNT_NOT_FOUND',
        message: 'Không tìm thấy tài khoản'
      });
    }

    let query = 'SELECT * FROM transactions WHERE account_id = ?';
    const params = [accountId];

    if (fromDate) {
      query += ' AND created_at >= ?';
      params.push(fromDate);
    }
    if (toDate) {
      query += ' AND created_at <= ?';
      params.push(toDate);
    }
    if (type) {
      query += ' AND type = ?';
      params.push(type);
    }

    query += ' ORDER BY created_at DESC';

    // Get total count
    const countQuery = query.replace('SELECT *', 'SELECT COUNT(*) as count');
    const total = (await db.get(countQuery, ...params)).count;

    // Pagination
    const offset = (page - 1) * limit;
    query += ' LIMIT ? OFFSET ?';
    params.push(parseInt(limit), offset);

    const transactions = await db.all(query, ...params);

    res.json({
      success: true,
      data: {
        transactions,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get transactions error:', error);
    res.status(500).json({
      success: false,
      error: 'SERVER_ERROR',
      message: 'Lỗi máy chủ'
    });
  }
}

export async function getAccountStats(req, res) {
  try {
    if (!req.currentUser) {
      return res.status(401).json({
        success: false,
        error: 'UNAUTHORIZED',
        message: 'Chưa đăng nhập'
      });
    }

    const db = await getDb();
    const userId = req.currentUser.id;

    // Current month stats
    const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM
    const lastMonth = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 7);

    const incomeThisMonth = (await db.get(`
      SELECT COALESCE(SUM(amount), 0) as total
      FROM transactions t
      JOIN accounts a ON t.account_id = a.id
      WHERE a.user_id = ? AND t.type = 'credit' 
      AND strftime('%Y-%m', t.created_at) = ?
    `, userId, currentMonth)).total;

    const expenseThisMonth = (await db.get(`
      SELECT COALESCE(SUM(amount), 0) as total
      FROM transactions t
      JOIN accounts a ON t.account_id = a.id
      WHERE a.user_id = ? AND t.type = 'debit' 
      AND strftime('%Y-%m', t.created_at) = ?
    `, userId, currentMonth)).total;

    const incomeLastMonth = (await db.get(`
      SELECT COALESCE(SUM(amount), 0) as total
      FROM transactions t
      JOIN accounts a ON t.account_id = a.id
      WHERE a.user_id = ? AND t.type = 'credit' 
      AND strftime('%Y-%m', t.created_at) = ?
    `, userId, lastMonth)).total;

    const expenseLastMonth = (await db.get(`
      SELECT COALESCE(SUM(amount), 0) as total
      FROM transactions t
      JOIN accounts a ON t.account_id = a.id
      WHERE a.user_id = ? AND t.type = 'debit' 
      AND strftime('%Y-%m', t.created_at) = ?
    `, userId, lastMonth)).total;

    // Category breakdown this month
    const categoryBreakdown = await db.all(`
      SELECT category, type, COALESCE(SUM(amount), 0) as total, COUNT(*) as count
      FROM transactions t
      JOIN accounts a ON t.account_id = a.id
      WHERE a.user_id = ? AND strftime('%Y-%m', t.created_at) = ?
      GROUP BY category, type
      ORDER BY total DESC
    `, userId, currentMonth);

    // Savings total
    const savingsTotal = (await db.get(`
      SELECT COALESCE(SUM(balance), 0) as total
      FROM accounts WHERE user_id = ? AND account_type = 'savings'
    `, userId)).total;

    // Credit card total limit and used
    const creditSummary = await db.get(`
      SELECT COALESCE(SUM(credit_limit), 0) as totalLimit,
             COALESCE(SUM(credit_limit - available_limit), 0) as totalUsed
      FROM cards WHERE user_id = ? AND card_type = 'credit' AND status = 'active'
    `, userId);

    res.json({
      success: true,
      data: {
        currentMonth: {
          income: incomeThisMonth,
          expense: expenseThisMonth,
          net: incomeThisMonth - expenseThisMonth
        },
        lastMonth: {
          income: incomeLastMonth,
          expense: expenseLastMonth,
          net: incomeLastMonth - expenseLastMonth
        },
        categoryBreakdown,
        savingsTotal,
        creditLimit: creditSummary.totalLimit,
        creditUsed: creditSummary.totalUsed,
        creditAvailable: creditSummary.totalLimit - creditSummary.totalUsed
      }
    });
  } catch (error) {
    console.error('Get account stats error:', error);
    res.status(500).json({
      success: false,
      error: 'SERVER_ERROR',
      message: 'Lỗi máy chủ'
    });
  }
}

export async function transfer(req, res) {
  try {
    if (!req.currentUser) {
      return res.status(401).json({
        success: false,
        error: 'UNAUTHORIZED',
        message: 'Chưa đăng nhập'
      });
    }

    const {
      fromAccountId,
      toAccountNumber,
      toAccountName,
      toBankCode,
      amount,
      purpose
    } = req.body;

    const db = await getDb();

    // Verify source account
    const fromAccount = await db.get('SELECT * FROM accounts WHERE id = ? AND user_id = ? AND status = \'active\'', fromAccountId, req.currentUser.id);
    if (!fromAccount) {
      return res.status(404).json({
        success: false,
        error: 'SOURCE_ACCOUNT_NOT_FOUND',
        message: 'Tài khoản nguồn không tồn tại hoặc không hoạt động'
      });
    }

    // Calculate fee (simplified)
    const isInternal = !toBankCode || toBankCode === 'VCB';
    const fee = isInternal ? 0 : Math.min(Math.max(amount * 0.001, 1000), 50000); // 0.1%, min 1k, max 50k
    const totalAmount = amount + fee;

    if (fromAccount.available_balance < totalAmount) {
      return res.status(400).json({
        success: false,
        error: 'INSUFFICIENT_BALANCE',
        message: `Số dư không đủ. Cần: ${totalAmount.toLocaleString('vi-VN')} VNĐ (bao gồm phí ${fee.toLocaleString('vi-VN')} VNĐ)`
      });
    }

    // Create transfer record
    const transferId = crypto.randomUUID();
    const now = new Date().toISOString();

    await db.run(`
      INSERT INTO transfers (id, from_account_id, to_account_number, to_account_name, to_bank_code, amount, fee, currency, purpose, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'VND', ?, 'pending', ?)
    `, transferId, fromAccountId, toAccountNumber, toAccountName, toBankCode || 'VCB', amount, fee, purpose || '', now);

    // For internal transfers, process immediately
    if (isInternal) {
      // Check if destination account exists in our system
      const toAccount = await db.get('SELECT * FROM accounts WHERE account_number = ?', toAccountNumber);
      
      if (toAccount) {
        // Internal transfer - update both accounts
        const newFromBalance = fromAccount.balance - totalAmount;
        const newFromAvailable = fromAccount.available_balance - totalAmount;
        const newToBalance = toAccount.balance + amount;
        const newToAvailable = toAccount.available_balance + amount;

        await db.run('UPDATE accounts SET balance = ?, available_balance = ?, updated_at = datetime(\'now\') WHERE id = ?', newFromBalance, newFromAvailable, fromAccountId);
        await db.run('UPDATE accounts SET balance = ?, available_balance = ?, updated_at = datetime(\'now\') WHERE id = ?', newToBalance, newToAvailable, toAccount.id);

        // Record transactions
        const debitTxnId = crypto.randomUUID();
        const creditTxnId = crypto.randomUUID();

        await db.run(`
          INSERT INTO transactions (id, account_id, type, amount, currency, balance_after, description, reference_id, counterparty_account, counterparty_name, category, status, created_at, processed_at)
          VALUES (?, ?, 'transfer_out', ?, 'VND', ?, ?, ?, ?, ?, 'transfer', 'completed', ?, ?)
        `, debitTxnId, fromAccountId, totalAmount, newFromBalance, `Chuyển khoản tới ${toAccountName}`, transferId, toAccountNumber, toAccountName, now, now);

        await db.run(`
          INSERT INTO transactions (id, account_id, type, amount, currency, balance_after, description, reference_id, counterparty_account, counterparty_name, category, status, created_at, processed_at)
          VALUES (?, ?, 'transfer_in', ?, 'VND', ?, ?, ?, ?, ?, 'transfer', 'completed', ?, ?)
        `, creditTxnId, toAccount.id, amount, newToBalance, `Nhận chuyển khoản từ ${req.currentUser.full_name}`, transferId, fromAccount.account_number, req.currentUser.full_name, now, now);

        // Update transfer status
        await db.run('UPDATE transfers SET status = ?, completed_at = ? WHERE id = ?', 'completed', now, transferId);

        res.json({
          success: true,
          message: 'Chuyển khoản nội bộ thành công',
          data: {
            transferId,
            amount,
            fee,
            totalAmount,
            status: 'completed',
            newBalance: newFromBalance
          }
        });
        return;
      }
    }

    // External transfer - would integrate with NAPAS in real system
    // For demo, we simulate processing
    setTimeout(async () => {
      const newFromBalance = fromAccount.balance - totalAmount;
      const newFromAvailable = fromAccount.available_balance - totalAmount;
      
      await db.run('UPDATE accounts SET balance = ?, available_balance = ?, updated_at = datetime(\'now\') WHERE id = ?', newFromBalance, newFromAvailable, fromAccountId);

      const debitTxnId = crypto.randomUUID();
      await db.run(`
        INSERT INTO transactions (id, account_id, type, amount, currency, balance_after, description, reference_id, counterparty_account, counterparty_name, counterparty_bank, category, status, created_at, processed_at)
        VALUES (?, ?, 'transfer_out', ?, 'VND', ?, ?, ?, ?, ?, ?, 'transfer', 'completed', ?, ?)
      `, debitTxnId, fromAccountId, totalAmount, newFromBalance, `Chuyển khoản tới ${toAccountName}`, transferId, toAccountNumber, toAccountName, toBankCode || 'Other', new Date().toISOString(), new Date().toISOString());

      await db.run('UPDATE transfers SET status = ?, completed_at = ? WHERE id = ?', 'completed', new Date().toISOString(), transferId);
    }, 2000);

    res.json({
      success: true,
      message: 'Chuyển khoản đã được tiếp nhận, đang xử lý',
      data: {
        transferId,
        amount,
        fee,
        totalAmount,
        status: 'processing',
        estimatedCompletion: new Date(Date.now() + 2 * 60 * 1000).toISOString()
      }
    });
  } catch (error) {
    console.error('Transfer error:', error);
    res.status(500).json({
      success: false,
      error: 'SERVER_ERROR',
      message: 'Lỗi máy chủ'
    });
  }
}

export async function getTransferHistory(req, res) {
  try {
    if (!req.currentUser) {
      return res.status(401).json({
        success: false,
        error: 'UNAUTHORIZED',
        message: 'Chưa đăng nhập'
      });
    }

    const { page = 1, limit = 20, status } = req.query;
    const db = await getDb();

    let query = `
      SELECT t.*, a.account_number as from_account_number
      FROM transfers t
      JOIN accounts a ON t.from_account_id = a.id
      WHERE a.user_id = ?
    `;
    const params = [req.currentUser.id];

    if (status) {
      query += ' AND t.status = ?';
      params.push(status);
    }

    query += ' ORDER BY t.created_at DESC';

    const countQuery = query.replace('SELECT t.*, a.account_number as from_account_number', 'SELECT COUNT(*) as count');
    const total = (await db.get(countQuery, ...params)).count;

    const offset = (page - 1) * limit;
    query += ' LIMIT ? OFFSET ?';
    params.push(parseInt(limit), offset);

    const transfers = await db.all(query, ...params);

    res.json({
      success: true,
      data: {
        transfers,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get transfer history error:', error);
    res.status(500).json({
      success: false,
      error: 'SERVER_ERROR',
      message: 'Lỗi máy chủ'
    });
  }
}