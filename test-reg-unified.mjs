// Kiểm thử trang đăng ký thẻ hợp nhất + visa-classic cũ + tràn ngang mobile.
// Chạy: node test-reg-unified.mjs  (cần static server :8000)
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
const BASE = 'http://localhost:8000';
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

// 1) Trang hợp nhất mặc định (không cardId) -> sản phẩm đầu tiên Visa Infinite
await page.goto(`${BASE}/pages/cards/dang-ky-the/index.html`, { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(800);
let name = await page.textContent('#cardSummaryTitle');
check('index không param -> Visa Infinite', (name || '').includes('Visa Infinite'), name || '');

// 2) Platinum qua cardId: phí, thu nhập bắt buộc, điều kiện
await page.goto(`${BASE}/pages/cards/dang-ky-the/index.html?cardId=vcb-visa-platinum`, { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(800);
name = await page.textContent('#cardSummaryTitle');
const fee = await page.textContent('#cardSummaryFee');
const incomeReq = await page.evaluate(() => document.getElementById('monthlyIncome')?.required);
const incomeHint = await page.textContent('#incomeHint');
const cond = await page.textContent('#step1ConditionsList');
check('?cardId=platinum', (name || '').includes('Visa Platinum'), name || '');
check('phí platinum', (fee || '').includes('1.200.000'), fee || '');
check('thu nhập bắt buộc', incomeReq === true);
check('hint thu nhập platinum', (incomeHint || '').includes('15.000.000'), incomeHint || '');
check('điều kiện platinum', (cond || '').includes('15.000.000'), '');

// 3) Chuyển sản phẩm trong trang: debit -> thu nhập không bắt buộc, URL đổi theo
await page.click('#toggleCardSwitcher');
await page.waitForTimeout(300);
await page.click('[data-card-slug="debit-visa"]');
await page.waitForTimeout(800);
name = await page.textContent('#cardSummaryTitle');
const incomeReq2 = await page.evaluate(() => document.getElementById('monthlyIncome')?.required);
const url = page.url();
check('đổi sang Debit Visa', (name || '').includes('Debit Visa'), name || '');
check('debit không bắt buộc thu nhập', incomeReq2 === false);
check('URL mang cardId debit', url.includes('cardId=vcb-debit-visa'), url);

// 4) Trang visa-classic cũ vẫn điền đúng sản phẩm
await page.goto(`${BASE}/pages/cards/dang-ky-the/visa-classic.html`, { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(800);
name = await page.textContent('#cardSummaryTitle');
check('visa-classic.html -> Visa Classic', (name || '').includes('Visa Classic'), name || '');

// 5) Mobile không tràn ngang ở trang hợp nhất
for (const w of [320, 390, 430]) {
  await page.setViewportSize({ width: w, height: 800 });
  await page.goto(`${BASE}/pages/cards/dang-ky-the/index.html?cardId=vcb-debit-visa`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(600);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  check(`mobile ${w}px không tràn ngang`, !overflow);
}

const realErrors = errors.filter(e => !/Failed to fetch|ERR_CONNECTION|net::/.test(e));
check('không pageerror', realErrors.length === 0, realErrors.slice(0, 3).join(' | '));

await browser.close();
console.log(fail ? `\n❌ ${fail} mục FAIL` : '\n✅ TẤT CẢ ĐẠT');
process.exit(fail ? 1 : 0);
