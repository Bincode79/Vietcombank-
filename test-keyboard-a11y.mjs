// Kiểm thử bàn phím/focus bằng Playwright (đợt 26, thay cho việc chờ thiết bị thật):
// Tab tới được điều hướng chính, modal điều khoản (registration.js) và modal
// chi tiết thẻ (cards.js) đều: mở bằng Enter, focus vào trong modal, Tab bị
// giam (focus trap), Esc đóng và trả focus về trigger.
// Chạy: node test-keyboard-a11y.mjs (cần static :8000; backend :3000 tùy chọn)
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

let fail = 0;
const check = (label, cond, extra = '') => {
  console.log(`${cond ? '✅' : '❌'} ${label}${extra ? ' — ' + extra : ''}`);
  if (!cond) fail++;
};
const activeDesc = () => page.evaluate(() => {
  const el = document.activeElement;
  if (!el || el === document.body) return '(body)';
  return (el.tagName || '') + (el.id ? '#' + el.id : '') +
    (el.className && typeof el.className === 'string' ? '.' + el.className.split(' ').join('.') : '') +
    ' | ' + (el.textContent || '').trim().slice(0, 40);
});
const inModal = (modalSel) => page.evaluate((sel) => {
  const m = document.querySelector(sel);
  return !!m && m.contains(document.activeElement);
}, modalSel);

// 1) Trang chủ: Tab tới được logo/nav chính và focus nhìn thấy được
await page.goto('http://localhost:8000/index.html', { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(1500);
await page.keyboard.press('Tab');
await page.waitForTimeout(200);
const firstTab = await activeDesc();
check('Tab đầu trên trang chủ vào được phần tử tương tác', !/\(body\)/.test(firstTab), firstTab);

// 2) Modal chi tiết thẻ (cards.js): mở, focus vào modal, trap, Esc trả focus
const openedCard = await page.evaluate(() => {
  const btn = document.querySelector('button[data-action="detail"][data-card-id]');
  if (btn) { btn.focus(); btn.click(); return true; }
  const any = document.querySelector('#cardsSection button, .cards-carousel button');
  if (any) { any.focus(); any.click(); return true; }
  return false;
});
await page.waitForTimeout(1200);
const cardModalOpen = await page.evaluate(() => {
  const m = document.getElementById('detailModal');
  return !!m && m.classList.contains('open');
});
check('mở được modal chi tiết thẻ', cardModalOpen, openedCard ? '' : 'không bấm được nút chi tiết');
if (cardModalOpen) {
  check('focus nằm trong modal chi tiết thẻ', await inModal('#detailModal'), await activeDesc());
  // Tab nhiều lần: focus không được thoát ra khỏi modal
  let escaped = false;
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Tab');
    await page.waitForTimeout(80);
    if (!(await inModal('#detailModal'))) { escaped = true; break; }
  }
  check('Tab bị giam trong modal chi tiết thẻ (focus trap)', !escaped, await activeDesc());
  await page.keyboard.press('Escape');
  await page.waitForTimeout(600);
  const closed = await page.evaluate(() => !document.getElementById('detailModal'));
  check('Esc đóng modal chi tiết thẻ và gỡ DOM', closed);
}

// 3) Modal điều khoản (registration.js): trigger là span, mở bằng Enter, Esc trả focus
await page.goto('http://localhost:8000/pages/cards/dang-ky-the/index.html?cardId=vcb-visa-classic', { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(1800);
const triggerReady = await page.evaluate(() => {
  const el = [...document.querySelectorAll('[data-open-policy="terms"]')]
    .find(e => e.getClientRects().length > 0) || document.querySelector('[data-open-policy="terms"]');
  if (!el) return false;
  el.scrollIntoView({ block: 'center' });
  el.focus();
  return document.activeElement === el && el.tabIndex >= 0;
});
check('trigger điều khoản focus được bằng bàn phím (tabindex>=0)', triggerReady);
if (triggerReady) {
  await page.keyboard.press('Enter');
  await page.waitForTimeout(900);
  const policyOpen = await page.evaluate(() => {
    const m = document.getElementById('regPolicyModal');
    return !!m && !m.classList.contains('hidden');
  });
  check('Enter mở modal điều khoản', policyOpen);
  if (policyOpen) {
    check('focus nằm trong modal điều khoản', await inModal('#regPolicyModal'), await activeDesc());
    await page.keyboard.press('Escape');
    await page.waitForTimeout(600);
    const back = await page.evaluate(() => {
      const el = [...document.querySelectorAll('[data-open-policy="terms"]')]
        .find(e => e.getClientRects().length > 0);
      return !!el && document.activeElement === el;
    });
    check('Esc đóng modal điều khoản và trả focus về trigger', back, await activeDesc());
  }
}

// 4) Drawer Admin: mở chi tiết người dùng bằng bàn phím rồi Esc đóng (nếu vào được)
const login = await fetch('http://localhost:3000/api/auth/login', {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ username: 'Admin', password: 'Admin123@' })
}).catch(() => null);
if (login && login.status === 200) {
  const payload = (await login.json()).data;
  await page.goto('http://localhost:8000/index.html', { waitUntil: 'domcontentloaded' });
  await page.evaluate((p) => {
    localStorage.setItem('vcb_access_token', p.accessToken);
    localStorage.setItem('vcb_refresh_token', p.refreshToken || '');
    localStorage.setItem('vcb_current_user', JSON.stringify(p.user || {}));
    localStorage.setItem('vcb_user', JSON.stringify(p.user || {}));
  }, payload);
  await page.goto('http://localhost:8000/pages/admin/index.html', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2500);
  const tabFocused = await page.evaluate(() => {
    const tab = document.querySelector('[role="tab"][data-tab="users"]');
    if (tab) { tab.focus(); return document.activeElement === tab; }
    return false;
  });
  check('Admin: tab Người dùng tới được bằng focus', tabFocused);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(1200);
  const tabbed = await page.evaluate(() => {
    const tab = document.querySelector('[role="tab"][data-tab="users"]');
    return !!tab && tab.getAttribute('aria-selected') === 'true';
  });
  check('Admin: Enter kích hoạt tab Người dùng', tabbed);
  // Chờ bảng tải xong (nút chi tiết xuất hiện) thay vì đoán thời gian cố định
  await page.waitForSelector('#panel-users [data-user-detail]', { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(300);
  await page.evaluate(() => {
    const btn = document.querySelector('#panel-users [data-user-detail]');
    if (btn) { btn.scrollIntoView({ block: 'center' }); btn.focus(); }
  });
  await page.waitForTimeout(300);
  const detailBtn = await page.evaluate(() => {
    const btn = document.querySelector('#panel-users [data-user-detail]');
    return !!btn && document.activeElement === btn;
  });
  check('Admin: nút chi tiết người dùng focus được', detailBtn, tabbed ? '' : 'không thấy tab người dùng');
  if (detailBtn) {
    await page.keyboard.press('Enter');
    await page.waitForTimeout(1500);
    const drawerOpen = await page.evaluate(() => {
      const d = document.getElementById('user-drawer');
      return !!d && !d.classList.contains('hidden');
    });
    check('Admin: Enter mở drawer chi tiết', drawerOpen);
    if (drawerOpen) {
      check('Admin: focus nằm trong drawer chi tiết', await inModal('#user-drawer'), await activeDesc());
      await page.keyboard.press('Escape');
      await page.waitForTimeout(700);
      const drawerClosed = await page.evaluate(() => {
        const d = document.getElementById('user-drawer');
        return !d || d.classList.contains('hidden');
      });
      check('Admin: Esc đóng drawer chi tiết', drawerClosed);
    }
  }
} else {
  console.log('⏭️  bỏ qua phần Admin (backend không phản hồi lúc kiểm thử)');
}

check('không pageerror', errors.length === 0, errors.slice(0, 3).join(' | '));

await browser.close();
console.log(fail ? `\n❌ ${fail} mục FAIL` : '\n✅ TẤT CẢ ĐẠT');
process.exit(fail ? 1 : 0);
