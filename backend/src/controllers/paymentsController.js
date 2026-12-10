import crypto from 'crypto';
import { getDb } from '../config/database.js';

// Mock billers data
const BILLERS = [
  { code: 'EVN', name: 'Điện lực (EVN)', category: 'electricity', logo: '/assets/images/billers/evn.svg' },
  { code: 'VNPT', name: 'VNPT', category: 'internet', logo: '/assets/images/billers/vnpt.svg' },
  { code: 'VIETTEL', name: 'Viettel', category: 'mobile', logo: '/assets/images/billers/viettel.svg' },
  { code: 'VINAPHONE', name: 'VinaPhone', category: 'mobile', logo: '/assets/images/billers/vinaphone.svg' },
  { code: 'MOBIFONE', name: 'Mobifone', category: 'mobile', logo: '/assets/images/billers/mobifone.svg' },
  { code: 'HANOI_WATER', name: 'Nước sạch Hà Nội', category: 'water', logo: '/assets/images/billers/hanoi-water.svg' },
  { code: 'HCMC_WATER', name: 'Nước sạch TP.HCM', category: 'water', logo: '/assets/images/billers/hcmc-water.svg' },
  { code: 'BIDV_INS', name: 'Bảo hiểm BIDV', category: 'insurance', logo: '/assets/images/billers/bidv-ins.svg' },
  { code: 'PTI_INS', name: 'Bảo hiểm PTI', category: 'insurance', logo: '/assets/images/billers/pti-ins.svg' },
  { code: 'NETFLIX', name: 'Netflix', category: 'entertainment', logo: '/assets/images/billers/netflix.svg' },
  { code: 'SPOTIFY', name: 'Spotify', category: 'entertainment', logo: '/assets/images/billers/spotify.svg' },
  { code: 'GRAB', name: 'GrabPay', category: 'ewallet', logo: '/assets/images/billers/grab.svg' },
  { code: 'MOMO', name: 'MoMo', category: 'ewallet', logo: '/assets/images/billers/momo.svg' },
  { code: 'ZALOPAY', name: 'ZaloPay', category: 'ewallet', logo: '/assets/images/billers/zalopay.svg' }
];

export async function getBillers(req, res) {
  try {
    const { category } = req.query;
    
    let billers = [...BILLERS];
    if (category) {
      billers = billers.filter(b => b.category === category);
    }
    
    res.json({
      success: true,
      data: { billers }
    });
  } catch (error) {
    console.error('Get billers error:', error);
    res.status(500).json({
      success: false,
      error: 'SERVER_ERROR',
      message: 'Lỗi máy chủ'
    });
  }
}

export async function payBill(req, res) {
  try {
    if (!req.currentUser) {
      return res.status(401).json({
        success: false,
        error: 'UNAUTHORIZED',
        message: 'Chưa đăng nhập'
      });
    }

    const { accountId, billerCode, billerName, customerReference, amount } = req.body;
    const db = await getDb();

    // Verify biller exists
    const biller = BILLERS.find(b => b.code === billerCode);
    if (!biller) {
      return res.status(400).json({
        success: false,
        error: 'INVALID_BILLER',
        message: 'Mã nhà cung cấp dịch vụ không hợp lệ'
      });
    }

    // Verify account
    const account = await db.get('SELECT * FROM accounts WHERE id = ? AND user_id = ? AND status = \'active\'', accountId, req.currentUser.id);
    if (!account) {
      return res.status(404).json({
        success: false,
        error: 'ACCOUNT_NOT_FOUND',
        message: 'Tài khoản không tồn tại hoặc không hoạt động'
      });
    }

    // Calculate fee (simplified - free for most bill payments)
    const fee = 0;
    const totalAmount = amount + fee;

    if (account.available_balance < totalAmount) {
      return res.status(400).json({
        success: false,
        error: 'INSUFFICIENT_BALANCE',
        message: `Số dư không đủ. Cần: ${totalAmount.toLocaleString('vi-VN')} VNĐ`
      });
    }

    // Process payment
    const paymentId = crypto.randomUUID();
    const now = new Date().toISOString();

    const newBalance = account.balance - totalAmount;
    const newAvailableBalance = account.available_balance - totalAmount;

    await db.run('UPDATE accounts SET balance = ?, available_balance = ?, updated_at = datetime(\'now\') WHERE id = ?', newBalance, newAvailableBalance, accountId);

    // Record bill payment
    await db.run(`
      INSERT INTO bill_payments (id, account_id, biller_code, biller_name, customer_reference, amount, fee, currency, status, paid_at, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'VND', 'completed', ?, ?)
    `, paymentId, accountId, billerCode, billerName, customerReference, amount, fee, now, now);

    // Record transaction
    const txnId = crypto.randomUUID();
    await db.run(`
      INSERT INTO transactions (id, account_id, type, amount, currency, balance_after, description, reference_id, category, status, created_at, processed_at)
      VALUES (?, ?, 'payment', ?, 'VND', ?, ?, ?, 'bill_payment', 'completed', ?, ?)
    `, txnId, accountId, totalAmount, newBalance, `Thanh toán ${billerName} - ${customerReference}`, paymentId, now, now);

    res.json({
      success: true,
      message: 'Thanh toán hóa đơn thành công',
      data: {
        paymentId,
        amount,
        fee,
        totalAmount,
        newBalance,
        paidAt: now
      }
    });
  } catch (error) {
    console.error('Pay bill error:', error);
    res.status(500).json({
      success: false,
      error: 'SERVER_ERROR',
      message: 'Lỗi máy chủ'
    });
  }
}

export async function getBillPaymentHistory(req, res) {
  try {
    if (!req.currentUser) {
      return res.status(401).json({
        success: false,
        error: 'UNAUTHORIZED',
        message: 'Chưa đăng nhập'
      });
    }

    const { page = 1, limit = 20 } = req.query;
    const db = await getDb();

    // Get user's account IDs
    const accountIds = (await db.all('SELECT id FROM accounts WHERE user_id = ?', req.currentUser.id)).map(a => a.id);
    if (accountIds.length === 0) {
      return res.json({
        success: true,
        data: { payments: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 0 } }
      });
    }

    const placeholders = accountIds.map(() => '?').join(',');
    
    let query = `
      SELECT bp.*, a.account_number
      FROM bill_payments bp
      JOIN accounts a ON bp.account_id = a.id
      WHERE bp.account_id IN (${placeholders})
    `;
    const params = [...accountIds];

    query += ' ORDER BY bp.created_at DESC';

    const countQuery = query.replace('SELECT bp.*, a.account_number', 'SELECT COUNT(*) as count');
    const total = (await db.get(countQuery, ...params)).count;

    const offset = (page - 1) * limit;
    query += ' LIMIT ? OFFSET ?';
    params.push(parseInt(limit), offset);

    const payments = await db.all(query, ...params);

    res.json({
      success: true,
      data: {
        payments,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get bill payment history error:', error);
    res.status(500).json({
      success: false,
      error: 'SERVER_ERROR',
      message: 'Lỗi máy chủ'
    });
  }
}

export async function topupPhone(req, res) {
  try {
    if (!req.currentUser) {
      return res.status(401).json({
        success: false,
        error: 'UNAUTHORIZED',
        message: 'Chưa đăng nhập'
      });
    }

    const { accountId, phoneNumber, amount, carrier } = req.body;
    const db = await getDb();

    // Verify account
    const account = await db.get('SELECT * FROM accounts WHERE id = ? AND user_id = ? AND status = \'active\'', accountId, req.currentUser.id);
    if (!account) {
      return res.status(404).json({
        success: false,
        error: 'ACCOUNT_NOT_FOUND',
        message: 'Tài khoản không tồn tại hoặc không hoạt động'
      });
    }

    const fee = 0;
    const totalAmount = amount + fee;

    if (account.available_balance < totalAmount) {
      return res.status(400).json({
        success: false,
        error: 'INSUFFICIENT_BALANCE',
        message: `Số dư không đủ. Cần: ${totalAmount.toLocaleString('vi-VN')} VNĐ`
      });
    }

    // Process topup
    const paymentId = crypto.randomUUID();
    const now = new Date().toISOString();

    const newBalance = account.balance - totalAmount;
    const newAvailableBalance = account.available_balance - totalAmount;

    await db.run('UPDATE accounts SET balance = ?, available_balance = ?, updated_at = datetime(\'now\') WHERE id = ?', newBalance, newAvailableBalance, accountId);

    // Record as bill payment with special biller code
    await db.run(`
      INSERT INTO bill_payments (id, account_id, biller_code, biller_name, customer_reference, amount, fee, currency, status, paid_at, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'VND', 'completed', ?, ?)
    `, paymentId, accountId, carrier || 'TOPUP', `Nạp thẻ ${carrier || 'Mobile'}`, phoneNumber, amount, fee, now, now);

    // Record transaction
    const txnId = crypto.randomUUID();
    await db.run(`
      INSERT INTO transactions (id, account_id, type, amount, currency, balance_after, description, reference_id, category, status, created_at, processed_at)
      VALUES (?, ?, 'payment', ?, 'VND', ?, ?, ?, 'topup', 'completed', ?, ?)
    `, txnId, accountId, totalAmount, newBalance, `Nạp thẻ ${phoneNumber} (${carrier || 'Mobile'})`, paymentId, now, now);

    res.json({
      success: true,
      message: 'Nạp thẻ thành công',
      data: {
        paymentId,
        phoneNumber,
        carrier,
        amount,
        fee,
        totalAmount,
        newBalance,
        paidAt: now
      }
    });
  } catch (error) {
    console.error('Topup phone error:', error);
    res.status(500).json({
      success: false,
      error: 'SERVER_ERROR',
      message: 'Lỗi máy chủ'
    });
  }
}