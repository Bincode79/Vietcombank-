import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

// Playwright có thể chưa nằm trong node_modules cục bộ: ưu tiên biến môi trường
// PLAYWRIGHT_MODULE, sau đó tới thư mục cài cục bộ, rồi tới cache npx.
async function loadPlaywright() {
  const candidates = [
    process.env.PLAYWRIGHT_MODULE,
    'playwright',
    path.join(process.env.HOME || '', '.npm/_npx')
  ].filter(Boolean);

  for (const candidate of candidates) {
    try {
      if (candidate.includes('.npm/_npx')) {
        const entries = readdirSync(candidate)
          .map((dir) => path.join(candidate, dir, 'node_modules', 'playwright', 'index.mjs'))
          .filter((file) => existsSync(file));
        for (const file of entries.reverse()) {
          return await import(pathToFileURL(file).href);
        }
        continue;
      }
      if (candidate === 'playwright') {
        return await import('playwright');
      }
      return await import(pathToFileURL(candidate).href);
    } catch {
      // thử candidate tiếp theo
    }
  }
  throw new Error('Không tìm thấy package playwright. Cài bằng: npm i -D playwright');
}

const { chromium } = await loadPlaywright();

const routes = [
  { path: '/', name: 'Trang chủ' },
  { path: '/dashboard.html', name: 'Dashboard (redirect login)' },
  { path: '/pages/card-ops/', name: 'Card Ops (redirect login)' },
  { path: '/pages/tra-cuu/', name: 'Tra cứu' },
  { path: '/pages/cards/dang-ky-the/visa-classic.html', name: 'Đăng ký Visa Classic' },
  { path: '/pages/admin/', name: 'Admin (redirect login)' },
];

const BASE = 'http://localhost:8000';
const results = [];

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
const page = await context.newPage();

const consoleErrors = [];
const pageErrors = [];

page.on('console', msg => {
  if (msg.type() === 'error') {
    consoleErrors.push(`${msg.type()}: ${msg.text()}`);
  }
});
page.on('pageerror', err => {
  pageErrors.push(err.message);
});

for (const route of routes) {
  consoleErrors.length = 0;
  pageErrors.length = 0;
  
  try {
    const response = await page.goto(`${BASE}${route.path}`, { 
      waitUntil: 'networkidle',
      timeout: 30000 
    });
    
    // Kiểm tra có redirect về login không (dashboard, card-ops, admin)
    const url = page.url();
    const isRedirectedToLogin = url.includes('/login.html');
    
    const status = response?.status() || 0;
    const ok = status === 200 || (isRedirectedToLogin && status >= 200 && status < 400);
    
    results.push({
      name: route.name,
      path: route.path,
      status,
      url,
      redirectedToLogin: isRedirectedToLogin,
      consoleErrors: [...consoleErrors],
      pageErrors: [...pageErrors],
      ok
    });
    
    console.log(`${ok ? '✅' : '❌'} ${route.name} (${route.path}) → ${status}${isRedirectedToLogin ? ' → login' : ''}`);
    if (consoleErrors.length) console.log(`   Console errors: ${consoleErrors.join('; ')}`);
    if (pageErrors.length) console.log(`   Page errors: ${pageErrors.join('; ')}`);
    
  } catch (e) {
    results.push({
      name: route.name,
      path: route.path,
      error: e.message,
      ok: false
    });
    console.log(`❌ ${route.name} (${route.path}) → ERROR: ${e.message}`);
  }
}

await context.close();

// Kiểm tra mobile ở nhiều bề rộng chuẩn (320-430px)
console.log('\n--- Mobile overflow check (320 / 360 / 390 / 430px) ---');
const mobileWidths = [320, 360, 390, 430];
const mobileResults = [];

for (const width of mobileWidths) {
  const mobileContext = await browser.newContext({ viewport: { width, height: 844 } });
  const mobilePage = await mobileContext.newPage();

  for (const route of routes) {
    try {
      await mobilePage.goto(`${BASE}${route.path}`, { waitUntil: 'networkidle', timeout: 30000 });
      await mobilePage.waitForTimeout(400);

      // html/body đã dùng overflow-x: clip nên body.scrollWidth có thể lớn hơn
      // khung nhìn mà người dùng vẫn KHÔNG cuộn ngang được. Vì vậy kiểm tra bằng:
      // 1) khả năng cuộn ngang thật, 2) phần tử nằm ngoài khung mà không bị ancestor cắt.
      const check = await mobilePage.evaluate(() => {
        const docEl = document.documentElement;
        const startX = window.scrollX;
        window.scrollTo(600, 0);
        const canScrollX = window.scrollX > startX;
        window.scrollTo(startX, 0);

        const hasClippingAncestor = (el) => {
          let p = el.parentElement;
          while (p && p !== docEl) {
            const ps = getComputedStyle(p);
            if (['hidden', 'auto', 'scroll', 'clip'].includes(ps.overflowX)) return true;
            p = p.parentElement;
          }
          return false;
        };

        const vw = window.innerWidth;
        const offenders = [];
        for (const el of document.querySelectorAll('body *')) {
          const r = el.getBoundingClientRect();
          if (r.width === 0 && r.height === 0) continue;
          const s = getComputedStyle(el);
          if (s.position === 'fixed' || s.visibility === 'hidden' || s.display === 'none') continue;
          if (r.right <= vw + 1 && r.left >= -1) continue;
          if (hasClippingAncestor(el)) continue;
          offenders.push(
            `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : ''}`
          );
        }
        return { canScrollX, offenders: [...new Set(offenders)].slice(0, 5) };
      });

      const overflow = check.canScrollX || check.offenders.length > 0;
      mobileResults.push({ route: route.name, width, overflow });
      const label = `${route.name} @${width}px`;
      console.log(`${overflow ? '⚠️' : '✅'} ${label}: ${overflow ? `TRÀN NGANG${check.offenders.length ? ` → ${check.offenders.join(', ')}` : ''}` : 'OK'}`);
    } catch (e) {
      mobileResults.push({ route: route.name, width, overflow: true, error: e.message });
      console.log(`❌ ${route.name} @${width}px: ${e.message}`);
    }
  }

  await mobileContext.close();
}

await browser.close();

// Summary
console.log('\n=== SUMMARY ===');
const allOk = results.every(r => r.ok);
const mobileOk = mobileResults.every(r => !r.overflow);
console.log(`6 route chính: ${allOk ? 'TẤT CẢ OK' : 'CÓ LỖI'}`);
console.log(`Mobile 320-430px: ${mobileOk ? 'KHÔNG TRÀN NGANG' : 'CÓ TRÀN NGANG'}`);
console.log('\nLưu ý: Dashboard/Card Ops/Admin redirect login là đúng thiết kế (chưa đăng nhập).');
console.log('Backend offline warning (Failed to fetch) là đúng thiết kế offline-first.');

if (!allOk || !mobileOk) {
  process.exitCode = 1;
}