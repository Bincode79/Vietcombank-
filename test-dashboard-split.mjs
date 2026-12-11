// Kiểm thử dashboard sau tách script.js: đăng nhập khách thật, mở dashboard,
// chuyển phân mục số dư/giao dịch, offline vẫn render, guard chưa đăng nhập.
// Chạy: node test-dashboard-split.mjs (cần backend :3000 + static :8000)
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

// 1) Chưa đăng nhập: guard đẩy về login
await page.goto('http://localhost:8000/dashboard.html', { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(1500);
check('chưa đăng nhập redirect login', page.url().includes('/auth/login'), page.url());

// 2) Đăng nhập khách demo.vcb qua API rồi vào dashboard
const login = await fetch('http://localhost:3000/api/auth/login', {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ username: 'demo.vcb', password: 'demo1234' })
});
const loginJson = await login.json().catch(() => ({}));
const payload = loginJson.data || loginJson;
check('đăng nhập khách qua API', login.status === 200 && !!payload.accessToken, `status=${login.status}`);

await page.goto('http://localhost:8000/index.html', { waitUntil: 'domcontentloaded' });
await page.evaluate((p) => {
  localStorage.setItem('vcb_access_token', p.accessToken);
  localStorage.setItem('vcb_refresh_token', p.refreshToken || '');
  localStorage.setItem('vcb_current_user', JSON.stringify(p.user || {}));
  localStorage.setItem('vcb_user', JSON.stringify(p.user || {}));
}, payload);
await page.goto('http://localhost:8000/dashboard.html', { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(2500);

const onDash = page.url().includes('dashboard.html');
check('đã đăng nhập ở lại dashboard', onDash, page.url());
const bodyText = await page.evaluate(() => document.body.innerText);
const greeting = await page.evaluate(() => document.getElementById('greetingUserName')?.textContent || '');
const checkingBind = await page.evaluate(() => document.querySelector('[data-bind="checkingBalance"]')?.textContent || '');
check('dashboard render tên khách', /Nguyễn Văn Demo|Demo/.test(greeting), greeting || '(trống)');
check('dashboard có số dư tài khoản', /[0-9]/.test(checkingBind) && !/--/.test(checkingBind), checkingBind);

// 3) Chuyển sang phân mục Tài khoản qua data-section (section active đổi)
const clicked = await page.evaluate(() => {
  const el = document.querySelector('[data-section="accounts"]');
  if (!el) return false;
  el.click();
  return true;
});
await page.waitForTimeout(1200);
const activeSection = await page.evaluate(() => document.querySelector('.dashboard-section.active')?.id || '');
check('chuyển phân mục tài khoản hoạt động', clicked && activeSection === 'section-accounts', activeSection || '(không có)');

// 4) Offline: chặn API rồi tải lại, dashboard vẫn render số liệu offline
await page.route('http://localhost:3000/**', r => r.abort());
await page.reload({ waitUntil: 'domcontentloaded' });
await page.waitForTimeout(2500);
const offText = await page.evaluate(() => document.body.innerText);
const offChecking = await page.evaluate(() => document.querySelector('[data-bind="checkingBalance"]')?.textContent || '');
check('offline vẫn render dashboard', /[0-9]/.test(offChecking) && !/--/.test(offChecking), offChecking);
await page.unroute('http://localhost:3000/**');

// 5) Mobile không tràn ngang
for (const w of [320, 390, 430]) {
  await page.setViewportSize({ width: w, height: 800 });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1800);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  check(`mobile ${w}px không tràn ngang`, !overflow);
}

const realErrors = errors.filter(e => !/Failed to fetch|ERR_CONNECTION|net::|ERR_ABORTED|status of 404|status of 429/.test(e));
check('không pageerror', realErrors.length === 0, realErrors.slice(0, 3).join(' | '));

await browser.close();
console.log(fail ? `\n❌ ${fail} mục FAIL` : '\n✅ TẤT CẢ ĐẠT');
process.exit(fail ? 1 : 0);
