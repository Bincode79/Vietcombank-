// =========================================
// VIETCOMBANK - SHARED & DASHBOARD SCRIPT
// Xử lý menu mobile, slider, tìm kiếm, login, dashboard
// =========================================

(function() {
  'use strict';

  // Goc website suy ra tu vi tri file runtime.js (assets/js/...): chay duoc
  // ca qua server lan mo file truc tiep, khong phu thuoc ten file goc script.js.
  const SITE_ROOT = (function() {
    const el = document.querySelector('script[src*="assets/js/runtime.js"]') || document.currentScript;
    const src = el && el.src;
    if (src) { try { return new URL('../../', src).href; } catch (e) {} }
    return '/';
  })();
  function siteUrl(path) {
    return SITE_ROOT + String(path).replace(/^\/+/, '');
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.setAttribute('role', 'status');
    toast.textContent = message;
    document.body.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add('show'));
    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.remove(), 200);
    }, 2400);
  }

  // main.js / dashboard.js (tach o dot 24) lay tien ich dung chung qua day.
  window.__VCB_RUNTIME = { siteUrl, escapeHtml, showToast };


  // ---------- Share buttons (trang chi tiết tin tức) ----------
  document.addEventListener('click', function(e) {
    const btn = e.target.closest('.share-btn[data-share]');
    if (!btn) return;
    e.preventDefault();
    const url = encodeURIComponent(window.location.href);
    const title = encodeURIComponent(document.title);
    const kind = btn.dataset.share;
    if (kind === 'facebook') {
      window.open('https://www.facebook.com/sharer/sharer.php?u=' + url, '_blank', 'noopener,width=600,height=500');
      return;
    }
    if (kind === 'email') {
      window.location.href = 'mailto:?subject=' + title + '&body=' + url;
      return;
    }
    // Zalo & các kênh khác: sao chép liên kết
    function copied() { showToast('Đã sao chép liên kết bài viết', 'success'); }
    function fallbackCopy() {
      const ta = document.createElement('textarea');
      ta.value = window.location.href;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch (err) { /* noop */ }
      ta.remove();
      copied();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(window.location.href).then(copied, fallbackCopy);
    } else {
      fallbackCopy();
    }
  });
})();
