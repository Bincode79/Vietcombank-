import 'dotenv/config';

export const PORT = parseInt(process.env.PORT || '3000', 10);
export const NODE_ENV = process.env.NODE_ENV || 'development';
export const DB_PATH = process.env.DB_PATH || './database/vietcombank.db';
export const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';

const PUBLIC_JWT_SECRETS = new Set([
  'dev-secret-change-me',
  'your-super-secret-jwt-key-change-in-production-min-32-chars',
  'vietcombank-dev-secret-key-change-in-production-32chars'
]);

// Production bắt buộc có JWT_SECRET thật: từ chối khởi động thay vì dùng secret mặc định công khai.
if (NODE_ENV === 'production' && (!process.env.JWT_SECRET || PUBLIC_JWT_SECRETS.has(process.env.JWT_SECRET) || process.env.JWT_SECRET.length < 32)) {
  throw new Error('JWT_SECRET phải được đặt trong .env (ít nhất 32 ký tự, không dùng giá trị mẫu công khai) khi NODE_ENV=production');
}
export const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';
export const JWT_REFRESH_EXPIRES_IN = process.env.JWT_REFRESH_EXPIRES_IN || '30d';
export const RATE_LIMIT_WINDOW_MS = parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10);
export const RATE_LIMIT_MAX_REQUESTS = parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100', 10);
export const CORS_ORIGIN = (process.env.CORS_ORIGIN || 'http://localhost:8000,http://127.0.0.1:8000').split(',').map(s => s.trim()).filter(Boolean);

if (NODE_ENV === 'production' && CORS_ORIGIN.includes('*')) {
  throw new Error('CORS_ORIGIN không được dùng * khi NODE_ENV=production; hãy đặt đúng origin của frontend');
}
export const BCRYPT_ROUNDS = parseInt(process.env.BCRYPT_ROUNDS || '12', 10);

export const isDev = NODE_ENV === 'development';
export const isProd = NODE_ENV === 'production';
