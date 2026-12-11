import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import { DB_PATH } from './env.js';

let db = null;

export async function getDb() {
  if (!db) {
    db = await open({
      filename: DB_PATH,
      driver: sqlite3.Database
    });
    
    // Enable WAL mode and foreign keys
    await db.exec('PRAGMA journal_mode = WAL;');
    await db.exec('PRAGMA foreign_keys = ON;');
  }
  return db;
}

export async function closeDb() {
  if (db) {
    await db.close();
    db = null;
  }
}

export async function initDb() {
  const database = await getDb();
  
  // Users table
  await database.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE NOT NULL,
      phone TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      date_of_birth TEXT,
      cccd TEXT UNIQUE,
      address TEXT,
      role TEXT DEFAULT 'customer' CHECK (role IN ('customer', 'staff', 'admin')),
      status TEXT DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'locked')),
      last_login_at TEXT,
      failed_login_attempts INTEGER DEFAULT 0,
      locked_until TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    )
  `);

  // Sessions table (for refresh tokens)
  await database.exec(`
    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      refresh_token_hash TEXT NOT NULL,
      user_agent TEXT,
      ip_address TEXT,
      expires_at TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // Accounts table
  await database.exec(`
    CREATE TABLE IF NOT EXISTS accounts (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      account_number TEXT UNIQUE NOT NULL,
      account_type TEXT NOT NULL CHECK (account_type IN ('checking', 'savings', 'credit', 'investment')),
      currency TEXT DEFAULT 'VND',
      balance REAL DEFAULT 0,
      available_balance REAL DEFAULT 0,
      interest_rate REAL DEFAULT 0,
      status TEXT DEFAULT 'active' CHECK (status IN ('active', 'frozen', 'closed')),
      opened_at TEXT DEFAULT (datetime('now')),
      closed_at TEXT,
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // Cards table
  await database.exec(`
    CREATE TABLE IF NOT EXISTS cards (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      account_id TEXT NOT NULL,
      card_number_masked TEXT NOT NULL,
      card_number_hash TEXT NOT NULL,
      card_type TEXT NOT NULL CHECK (card_type IN ('credit', 'debit', 'prepaid')),
      card_tier TEXT NOT NULL CHECK (card_tier IN ('basic', 'standard', 'premium')),
      card_brand TEXT NOT NULL CHECK (card_brand IN ('visa', 'mastercard', 'jcb', 'napas')),
      card_name TEXT NOT NULL,
      expiry_date TEXT NOT NULL,
      status TEXT DEFAULT 'active' CHECK (status IN ('active', 'blocked', 'expired', 'cancelled', 'pending')),
      credit_limit REAL DEFAULT 0,
      available_limit REAL DEFAULT 0,
      annual_fee REAL DEFAULT 0,
      pin_hash TEXT,
      cvv_hash TEXT,
      issued_at TEXT DEFAULT (datetime('now')),
      activated_at TEXT,
      expires_at TEXT,
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
    )
  `);

  // Transactions table
  await database.exec(`
    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY,
      account_id TEXT NOT NULL,
      type TEXT NOT NULL CHECK (type IN ('debit', 'credit', 'transfer_in', 'transfer_out', 'payment', 'refund', 'fee', 'interest')),
      amount REAL NOT NULL,
      currency TEXT DEFAULT 'VND',
      balance_after REAL NOT NULL,
      description TEXT,
      reference_id TEXT,
      counterparty_account TEXT,
      counterparty_name TEXT,
      counterparty_bank TEXT,
      category TEXT,
      status TEXT DEFAULT 'completed' CHECK (status IN ('pending', 'completed', 'failed', 'reversed')),
      created_at TEXT DEFAULT (datetime('now')),
      processed_at TEXT,
      FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
    )
  `);

  // Transfers table
  await database.exec(`
    CREATE TABLE IF NOT EXISTS transfers (
      id TEXT PRIMARY KEY,
      from_account_id TEXT NOT NULL,
      to_account_number TEXT NOT NULL,
      to_account_name TEXT NOT NULL,
      to_bank_code TEXT,
      amount REAL NOT NULL,
      fee REAL DEFAULT 0,
      currency TEXT DEFAULT 'VND',
      purpose TEXT,
      status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed', 'cancelled')),
      otp_verified INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      completed_at TEXT,
      FOREIGN KEY (from_account_id) REFERENCES accounts(id) ON DELETE CASCADE
    )
  `);

  // Bill payments table
  await database.exec(`
    CREATE TABLE IF NOT EXISTS bill_payments (
      id TEXT PRIMARY KEY,
      account_id TEXT NOT NULL,
      biller_code TEXT NOT NULL,
      biller_name TEXT NOT NULL,
      customer_reference TEXT NOT NULL,
      amount REAL NOT NULL,
      fee REAL DEFAULT 0,
      currency TEXT DEFAULT 'VND',
      status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed')),
      paid_at TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
    )
  `);

  // Savings accounts table
  await database.exec(`
    CREATE TABLE IF NOT EXISTS savings_accounts (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      account_id TEXT NOT NULL,
      product_code TEXT NOT NULL,
      product_name TEXT NOT NULL,
      principal_amount REAL NOT NULL,
      interest_rate REAL NOT NULL,
      term_months INTEGER NOT NULL,
      maturity_date TEXT NOT NULL,
      status TEXT DEFAULT 'active' CHECK (status IN ('active', 'matured', 'closed', 'early_withdrawn')),
      auto_renewal INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
    )
  `);

  // Loans table
  await database.exec(`
    CREATE TABLE IF NOT EXISTS loans (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      account_id TEXT NOT NULL,
      product_code TEXT NOT NULL,
      product_name TEXT NOT NULL,
      principal_amount REAL NOT NULL,
      outstanding_balance REAL NOT NULL,
      interest_rate REAL NOT NULL,
      term_months INTEGER NOT NULL,
      monthly_payment REAL NOT NULL,
      next_due_date TEXT NOT NULL,
      status TEXT DEFAULT 'active' CHECK (status IN ('active', 'paid_off', 'defaulted', 'restructured')),
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
    )
  `);

  // Card applications table
  await database.exec(`
    CREATE TABLE IF NOT EXISTS card_applications (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      card_product_id TEXT NOT NULL,
      card_product_name TEXT NOT NULL,
      full_name TEXT NOT NULL,
      date_of_birth TEXT NOT NULL,
      cccd TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT NOT NULL,
      address TEXT NOT NULL,
      branch_code TEXT,
      monthly_income REAL,
      employment_info TEXT,
      application_details TEXT,
      desired_credit_limit REAL,
      status TEXT DEFAULT 'submitted' CHECK (status IN ('submitted', 'under_review', 'approved', 'rejected', 'cancelled', 'supplement_required')),
      review_notes TEXT,
      customer_note TEXT,
      reference_id TEXT UNIQUE NOT NULL,
      submitted_at TEXT DEFAULT (datetime('now')),
      reviewed_at TEXT,
      reviewed_by TEXT,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    )
  `);

  // Card ops cases table (internal)
  await database.exec(`
    CREATE TABLE IF NOT EXISTS card_ops_cases (
      id TEXT PRIMARY KEY,
      application_id TEXT NOT NULL,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      customer_cccd TEXT NOT NULL,
      card_product TEXT NOT NULL,
      status TEXT DEFAULT 'received' CHECK (status IN ('received', 'under_review', 'supplement_required', 'rejected', 'approved')),
      priority INTEGER DEFAULT 0,
      assigned_to TEXT,
      missing_docs TEXT,
      deadline TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (application_id) REFERENCES card_applications(id) ON DELETE CASCADE
    )
  `);

  // Card ops logs table
  await database.exec(`
    CREATE TABLE IF NOT EXISTS card_ops_logs (
      id TEXT PRIMARY KEY,
      case_id TEXT NOT NULL,
      action TEXT NOT NULL,
      old_status TEXT,
      new_status TEXT,
      note TEXT,
      operator TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (case_id) REFERENCES card_ops_cases(id) ON DELETE CASCADE
    )
  `);

  // News/Articles table
  await database.exec(`
    CREATE TABLE IF NOT EXISTS articles (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      summary TEXT,
      content TEXT NOT NULL,
      category TEXT NOT NULL CHECK (category IN ('news', 'promotion', 'event')),
      thumbnail TEXT,
      author TEXT,
      status TEXT DEFAULT 'published' CHECK (status IN ('draft', 'published', 'archived')),
      published_at TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    )
  `);

  // Notifications table
  await database.exec(`
    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      type TEXT NOT NULL CHECK (type IN ('info', 'warning', 'success', 'error', 'transaction', 'security', 'promotion')),
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      reference_id TEXT,
      reference_type TEXT,
      is_read INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      read_at TEXT,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // Settings table
  await database.exec(`CREATE TABLE IF NOT EXISTS support_replies (
    request_id TEXT PRIMARY KEY,
    message TEXT NOT NULL
  )`);

  // Two-way chat threads for the homepage guide (guest <-> admin).
  await database.exec(`CREATE TABLE IF NOT EXISTS support_messages (
    id TEXT PRIMARY KEY,
    request_id TEXT NOT NULL,
    sender TEXT NOT NULL CHECK (sender IN ('guest', 'admin')),
    message TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  )`);
  await database.exec('CREATE INDEX IF NOT EXISTS idx_support_messages_request ON support_messages(request_id, created_at)');
  // Audit trail for admin actions (user/role changes, news, broadcasts).
  await database.exec(`CREATE TABLE IF NOT EXISTS admin_audit_logs (
    id TEXT PRIMARY KEY,
    actor_id TEXT NOT NULL,
    actor_username TEXT,
    action TEXT NOT NULL,
    target_type TEXT,
    target_id TEXT,
    detail TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  )`);
  await database.exec('CREATE INDEX IF NOT EXISTS idx_admin_audit_created ON admin_audit_logs(created_at DESC)');

  await database.exec(`CREATE TABLE IF NOT EXISTS support_guest_info (
    request_id TEXT PRIMARY KEY,
    name TEXT DEFAULT '',
    phone TEXT DEFAULT '',
    topic TEXT DEFAULT ''
  )`);
  await database.exec(`CREATE TABLE IF NOT EXISTS user_settings (
      id TEXT PRIMARY KEY,
      user_id TEXT UNIQUE NOT NULL,
      language TEXT DEFAULT 'vi',
      currency TEXT DEFAULT 'VND',
      theme TEXT DEFAULT 'light',
      notification_email INTEGER DEFAULT 1,
      notification_sms INTEGER DEFAULT 1,
      notification_push INTEGER DEFAULT 1,
      transaction_alert_threshold REAL DEFAULT 1000000,
      login_alert INTEGER DEFAULT 1,
      two_factor_enabled INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // OTP codes table (for transaction verification)
  await database.exec(`
    CREATE TABLE IF NOT EXISTS otp_codes (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      code TEXT NOT NULL,
      type TEXT NOT NULL CHECK (type IN ('transfer', 'payment', 'login', 'card_op')),
      reference_id TEXT,
      expires_at TEXT NOT NULL,
      is_used INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // Daily transfer limits table
  await database.exec(`
    CREATE TABLE IF NOT EXISTS daily_transfer_limits (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      date TEXT NOT NULL,
      total_transferred REAL DEFAULT 0,
      transfer_count INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE(user_id, date)
    )
  `);

  // Create indexes
  await database.exec(`
    CREATE INDEX IF NOT EXISTS idx_accounts_user_id ON accounts(user_id);
    CREATE INDEX IF NOT EXISTS idx_transactions_account_id ON transactions(account_id);
    CREATE INDEX IF NOT EXISTS idx_transactions_created_at ON transactions(created_at);
    CREATE INDEX IF NOT EXISTS idx_transfers_from_account ON transfers(from_account_id);
    CREATE INDEX IF NOT EXISTS idx_cards_user_id ON cards(user_id);
    CREATE INDEX IF NOT EXISTS idx_card_applications_user_id ON card_applications(user_id);
    CREATE INDEX IF NOT EXISTS idx_card_ops_cases_status ON card_ops_cases(status);
    CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
    CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON notifications(is_read);
    CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
    CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);
    CREATE INDEX IF NOT EXISTS idx_otp_codes_user_id ON otp_codes(user_id);
    CREATE INDEX IF NOT EXISTS idx_otp_codes_expires_at ON otp_codes(expires_at);
    CREATE INDEX IF NOT EXISTS idx_daily_transfer_limits_user_date ON daily_transfer_limits(user_id, date);
  `);

  // Idempotent migrations for existing databases
  for (const table of ['accounts', 'cards', 'savings_accounts', 'loans']) {
    const columns = await database.all(`PRAGMA table_info(${table})`);
    if (!columns.some(c => c.name === 'updated_at')) {
      await database.exec(`ALTER TABLE ${table} ADD COLUMN updated_at TEXT`);
    }
  }

  // card_ops_cases: missing_docs (JSON array) + deadline
  {
    const caseColumns = await database.all(`PRAGMA table_info(card_ops_cases)`);
    if (!caseColumns.some(c => c.name === 'missing_docs')) {
      await database.exec(`ALTER TABLE card_ops_cases ADD COLUMN missing_docs TEXT`);
    }
    if (!caseColumns.some(c => c.name === 'deadline')) {
      await database.exec(`ALTER TABLE card_ops_cases ADD COLUMN deadline TEXT`);
    }
  }

  // card_applications: customer_note (thông báo hiển thị cho khách hàng)
  {
    const appColumns = await database.all(`PRAGMA table_info(card_applications)`);
    if (!appColumns.some(c => c.name === 'customer_note')) {
      await database.exec(`ALTER TABLE card_applications ADD COLUMN customer_note TEXT`);
    }
    if (!appColumns.some(c => c.name === 'desired_credit_limit')) {
      await database.exec(`ALTER TABLE card_applications ADD COLUMN desired_credit_limit REAL`);
    }
    if (!appColumns.some(c => c.name === 'application_details')) {
      await database.exec(`ALTER TABLE card_applications ADD COLUMN application_details TEXT`);
    }
  }

  console.log('Database initialized successfully');
  return database;
}
