// Kiểm thử tab Thông báo Admin: chọn người dùng cụ thể, gửi riêng, mobile không tràn.
// Chạy: node test-admin-broadcast-selected.mjs (cần backend :3000 + static :8000)
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

async function loadPlaywright() {
  const candidates = [process.env.PLAYWRIGHT_MODULE, 'playwright',
    path.join(process.env.HOME || '', '.npm/_npx')].filter(Boolean);
  for (const c of candidates) {
    try {
      if (c.includes('.npm/_npx')) {
        const entries = readdirSync(c)
          .map(d => path.join(c, d, 'node_modules', 'playwright', 'index.mjs'))
          .filter(f => existsSync(f));
        for (const f of entries.reverse()) return await import(pathToFileURL(f).href);
        continue;
      }
      return await import(c === 'playwright' ? 'playwright' : pathToFileURL(c).href);
    } catch {}
  }
  throw new Error('Không tìm thấy playwright');
}

const { chromium } = await loadPlaywright();
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });

const errors = [];
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });

let fail = 0;
const check = (label, cond, extra = '') => {
  console.log(`${cond ? '✅' : '❌'} ${label}${extra ? ' — ' + extra : ''}`);
  if (!cond) fail++;
};

// Đăng nhập Admin thật qua API rồi mở trang Admin
const login = await fetch('http://localhost:3000/api/auth/login', {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ username: 'Admin', password: 'Admin123@' })
});
const loginJson = await login.json().catch(() => ({}));
const payload = loginJson.data || loginJson;
check('đăng nhập admin qua API', login.status === 200 && !!payload.accessToken, `status=${login.status}`);

await page.goto('http://localhost:8000/pages/admin/', { waitUntil: 'domcontentloaded' });
await page.evaluate((p) => {
  localStorage.setItem('vcb_access_token', p.accessToken);
  localStorage.setItem('vcb_refresh_token', p.refreshToken || '');
  localStorage.setItem('vcb_current_user', JSON.stringify(p.user || {}));
  localStorage.setItem('vcb_user', JSON.stringify(p.user || {}));
}, payload);
await page.reload({ waitUntil: 'domcontentloaded' });
await page.waitForTimeout(1500);
const bootUrl = page.url();
const bootTitle = await page.title();
const tabVisible = await page.evaluate(() => {
  const t = document.getElementById('tab-broadcast');
  if (!t) return false;
  const r = t.getBoundingClientRect();
  return r.width > 0 && r.height > 0;
});
check('trang Admin khởi động đúng (không redirect login)', (bootUrl || '').includes('/pages/admin') && tabVisible, `${bootUrl} | ${bootTitle}`);

// Mở tab Thông báo hệ thống
await page.click('#tab-broadcast');
await page.waitForTimeout(600);
const panelVisible = await page.evaluate(() => !document.getElementById('panel-broadcast').hidden);
check('tab Thông báo mở được', panelVisible);

// Chọn chế độ người dùng cụ thể
await page.selectOption('#broadcastAudience', 'selected');
await page.waitForTimeout(1500);
const wrapVisible = await page.evaluate(() => !document.getElementById('broadcastRecipientsWrap').classList.contains('hidden'));
check('khối chọn người dùng hiện khi selected', wrapVisible);
const count = await page.locator('[data-recipient-id]').count();
check('danh sách người dùng tải được', count > 0, `${count} người dùng`);

// Tìm demo.vcb rồi tick chọn
await page.fill('#broadcastRecipientSearch', 'demo.vcb');
await page.waitForTimeout(1200);
const demoCount = await page.locator('[data-recipient-id]').count();
check('tìm demo.vcb ra kết quả', demoCount >= 1, `${demoCount} kết quả`);
await page.locator('[data-recipient-id]').first().check();
await page.waitForTimeout(400);
const hint = await page.textContent('#broadcastSelectedHint');
const preview = await page.textContent('#broadcastPreview');
check('hint đã chọn 1 người', (hint || '').includes('Đã chọn 1 người dùng'), hint || '');
check('preview nhắc gửi riêng', (preview || '').includes('gửi riêng tới 1 người dùng'), preview || '');

// Điền tiêu đề + nội dung rồi gửi (tự xác nhận dialog)
page.on('dialog', d => d.accept());
await page.fill('#broadcastTitleInput', 'Thông báo kiểm thử riêng');
await page.fill('#broadcastMessage', 'Đây là thông báo kiểm thử gửi cho riêng demo.vcb');
await page.click('#broadcastSendBtn');
await page.waitForTimeout(2500);
const status = await page.evaluate(() => document.getElementById('admin-status')?.textContent || '');
check('gửi thành công báo đúng 1 người', /Đã gửi thông báo tới 1 người dùng/.test(status || ''), (status || '').slice(0, 120));

// Kiểm tra phía khách: thông báo xuất hiện trong danh sách của demo.vcb
const loginCust = await fetch('http://localhost:3000/api/auth/login', {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ username: 'demo.vcb', password: 'demo1234' })
});
const custJson = await loginCust.json().catch(() => ({}));
const custPayload = custJson.data || custJson;
const notifRes = await fetch('http://localhost:3000/api/notifications?limit=5', {
  headers: { Authorization: `Bearer ${custPayload.accessToken}` }
});
const notifJson = await notifRes.json().catch(() => ({}));
const notifs = (notifJson.data || {}).notifications || [];
const found = notifs.some(n => (n.title || '') === 'Thông báo kiểm thử riêng');
check('khách demo.vcb nhận đúng thông báo riêng', found, `${notifs.length} thông báo gần nhất`);

// Mobile không tràn ngang
for (const w of [320, 390, 430]) {
  await page.setViewportSize({ width: w, height: 800 });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1200);
  await page.click('#tab-broadcast');
  await page.selectOption('#broadcastAudience', 'selected');
  await page.waitForTimeout(1200);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  check(`mobile ${w}px không tràn ngang`, !overflow);
}

const realErrors = errors.filter(e => !/Failed to fetch|ERR_CONNECTION|net::/.test(e));
check('không pageerror', realErrors.length === 0, realErrors.slice(0, 3).join(' | '));

await browser.close();
console.log(fail ? `\n❌ ${fail} mục FAIL` : '\n✅ TẤT CẢ ĐẠT');
process.exit(fail ? 1 : 0);
