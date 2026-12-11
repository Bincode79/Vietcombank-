// =========================================
// VIETCOMBANK CARDS SECTION - JAVASCRIPT
// Xử lý carousel, filter, detail modal, nâng cấp/huỷ thẻ
// =========================================

(function() {
  'use strict';

  // Gốc website suy ra từ vị trí file JS (assets/js/...): chạy được qua server lẫn mở file trực tiếp.
  const SITE_ROOT = (function() {
    const el = document.querySelector('script[src*="assets/js/cards.js"]') || document.currentScript;
    const src = el && el.src;
    if (src) { try { return new URL('../../', src).href; } catch (e) {} }
    return '/';
  })();
  function toSite(path) {
    if (!path || /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(path)) return path;
    return SITE_ROOT + String(path).replace(/^\/+/, '');
  }

  const CARDS_DATA = window.CARDS_DATA || [];
  let apiCardsData = [];

  const state = {
    currentType: 'all',
    currentTier: 'all',
    currentFeeRange: 'all',
    searchQuery: '',
    currentSlide: 0,
    cardsPerView: 4
  };

  async function loadCardsFromAPI() {
    if (window.VCB && window.VCB.api && window.VCB.api.cards) {
      try {
        const response = await window.VCB.api.cards.getCardCatalog();
        if (response.success) {
          apiCardsData = response.data.cards;
          return true;
        }
      } catch (error) {
        console.info('Cards: backend offline, dùng dữ liệu cục bộ.');
      }
    }
    return false;
  }

  function getCardsData() {
    const list = apiCardsData.length > 0 ? apiCardsData : CARDS_DATA;
    return list.map(c => ({ ...c, image: toSite(c.image), ctaLink: toSite(c.ctaLink) }));
  }

  function getHighlights(card) {
    if (card.highlights && card.highlights.length) return card.highlights;
    const local = (typeof CARDS_DATA !== 'undefined' ? CARDS_DATA : []).find(c => c.id === card.id);
    return (local && local.highlights) || [];
  }

  function esc(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function injectCatalogStyles() {
    if (document.getElementById('cardsCatalogStyles')) return;
    const style = document.createElement('style');
    style.id = 'cardsCatalogStyles';
    style.textContent = `
      .tier-pills { margin-bottom: 16px; }
      @media (max-width: 768px) {
        #cardsSection .filter-tab,
        #cardsSection .tier-pill,
        #cardsSection .card-detail-trigger,
        #cardsSection .card-actions .card-cta {
          min-height: 44px;
        }
        #cardsSection .card-detail-trigger {
          display: inline-flex;
          align-items: center;
        }
        #cardsSection .carousel-dot {
          position: relative;
        }
        #cardsSection .carousel-dot::after {
          content: '';
          position: absolute;
          inset: -17px;
        }
      }
    `;
    document.head.appendChild(style);
  }

  async function init() {
    injectCatalogStyles();
    const apiLoaded = await loadCardsFromAPI();
    if (apiLoaded) {
      console.info('Loaded cards from API');
    }
    renderFilterTabs();
    renderTierFilter();
    renderCarousel();
    bindEvents();
  }

  function parseAnnualFee(feeStr) {
    if (!feeStr || /miễn phí/i.test(feeStr)) return 0;
    const digits = String(feeStr).replace(/[^\d]/g, '');
    return digits ? parseInt(digits, 10) : 0;
  }

  function getFilteredCards() {
    const q = state.searchQuery.trim().toLowerCase();
    const cards = getCardsData();
    return cards.filter(card => {
      const typeMatch = state.currentType === 'all' || card.type === state.currentType;
      const tierMatch = state.currentTier === 'all' || card.tier === state.currentTier;

      const feeValue = parseAnnualFee(card.annualFee);
      let feeMatch = true;
      if (state.currentFeeRange === 'free') feeMatch = feeValue === 0;
      else if (state.currentFeeRange === 'under-1m') feeMatch = feeValue > 0 && feeValue < 1000000;
      else if (state.currentFeeRange === '1m-plus') feeMatch = feeValue >= 1000000;

      const queryMatch = !q ||
        String(card.name || '').toLowerCase().includes(q) ||
        String(card.shortDesc || '').toLowerCase().includes(q) ||
        String(card.annualFee || '').toLowerCase().includes(q) ||
        (card.benefits || []).some(b => String(b).toLowerCase().includes(q));
      return typeMatch && tierMatch && feeMatch && queryMatch;
    });
  }

  function renderFilterTabs() {
    const container = document.querySelector('.cards-filter');
    if (!container) return;

    const types = [
      { value: 'all', label: 'Tất cả', icon: 'assets/images/icons/all-cards.svg' },
      { value: 'credit', label: 'Tín dụng', icon: 'assets/images/icons/credit-card.svg' },
      { value: 'debit', label: 'Ghi nợ', icon: 'assets/images/icons/debit-card.svg' },
      { value: 'prepaid', label: 'Trả trước', icon: 'assets/images/icons/prepaid-card.svg' }
    ];

    const allCards = getCardsData();
    const counts = { all: allCards.length };
    allCards.forEach(c => {
      counts[c.type] = (counts[c.type] || 0) + 1;
    });

    container.innerHTML = types.map(t => `
      <button type="button" role="tab" class="filter-tab ${t.value === state.currentType ? 'active' : ''}" data-type="${t.value}" aria-selected="${t.value === state.currentType}">
        <img src="${t.icon}" alt="" width="20" height="20">
        <span>${t.label}</span>
        ${counts[t.value] ? `<span class="filter-count" data-count-${t.value}>${counts[t.value]}</span>` : ''}
      </button>
    `).join('');
  }

  function ensureTierPillsContainer() {
    if (document.querySelector('.tier-pills')) return;
    const controls = document.querySelector('.cards-controls-row');
    if (!controls) return;
    const pills = document.createElement('div');
    pills.className = 'tier-pills';
    pills.setAttribute('role', 'group');
    pills.setAttribute('aria-label', 'Lọc theo cấp thẻ');
    controls.parentNode.insertBefore(pills, controls);
  }

  function renderTierFilter() {
    ensureTierPillsContainer();
    const pills = document.querySelector('.tier-pills');
    if (pills) {
      pills.innerHTML = `
        <label class="tier-pill"><input type="radio" name="tier" value="all" checked><span>Tất cả</span></label>
        <label class="tier-pill" style="--tier-color:#006838"><input type="radio" name="tier" value="premium"><span>Cao cấp</span></label>
        <label class="tier-pill" style="--tier-color:#A1C038"><input type="radio" name="tier" value="standard"><span>Tiêu chuẩn</span></label>
        <label class="tier-pill" style="--tier-color:#666"><input type="radio" name="tier" value="basic"><span>Cơ bản</span></label>
      `;
    }
  }

  function renderCarousel() {
    const carousel = document.getElementById('cardsCarousel');
    const dots = document.querySelector('.carousel-dots');
    const metaEl = document.getElementById('cardsResultsMeta');
    if (!carousel) return;

    const cards = getFilteredCards();

    if (metaEl) {
      metaEl.textContent = `Hiển thị ${cards.length} / ${getCardsData().length} sản phẩm thẻ • Biểu phí & ưu đãi mang tính tham khảo`;
    }

    if (!cards.length) {
      carousel.innerHTML = `<div class="empty-state" style="padding:32px;text-align:center;color:#666;width:100%;">Không tìm thấy thẻ phù hợp với bộ lọc hiện tại.</div>`;
      if (dots) dots.innerHTML = '';
      carousel.scrollLeft = 0;
      updateCarousel(false);
      return;
    }

    const checkSvg = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg>';

    carousel.innerHTML = cards.map(card => `
      <article class="card-item" role="listitem" data-type="${esc(card.type)}" data-tier="${esc(card.tier)}" data-id="${esc(card.id)}">
        <div class="card-inner">
          ${card.badge ? `<div class="card-badge" data-badge="${esc(card.badge)}">${esc(card.badge)}</div>` : ''}
          <div class="card-visual card-visual--clickable" data-action="detail" data-card-id="${esc(card.id)}" role="button" tabindex="0" aria-label="Xem chi tiết ${esc(card.name)}">
            ${(() => {
              const src = card.image;
              const base = src.replace(/\.[a-z0-9]+$/i, '');
              const sizes = '(max-width: 768px) 100vw, 400px';
              const avifSrcset = `${base}-480w.avif 480w, ${base}-800w.avif 800w, ${src} 1200w`;
              const webpSrcset = `${base}-480w.webp 480w, ${base}-800w.webp 800w, ${base}.webp 1200w`;
              return `<picture><source type="image/avif" srcset="${esc(avifSrcset)}" sizes="${sizes}"><source type="image/webp" srcset="${esc(webpSrcset)}" sizes="${sizes}"><img src="${esc(src)}" alt="${esc(card.name)}" loading="lazy" width="800" height="450"></picture>`;
            })()}
            <div class="card-network"><img src="assets/images/icons/${esc(card.type)}-logo.svg" alt="${esc(card.type)}"></div>
            <div class="card-tier-indicator ${esc(card.tier)}"></div>
          </div>
          <div class="card-info">
            <h3 class="card-name card-name--clickable" data-action="detail" data-card-id="${esc(card.id)}">${esc(card.name)}</h3>
            <p class="card-desc">${esc(card.shortDesc)}</p>
            <ul class="card-benefits">
              ${(card.benefits || []).slice(0, 3).map(b => `<li><span class="icon-check">${checkSvg}</span> ${esc(b)}</li>`).join('')}
            </ul>
            <button type="button" class="card-detail-trigger" data-action="detail" data-card-id="${esc(card.id)}">
              Xem chi tiết quyền lợi
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polyline points="9 18 15 12 9 6"></polyline></svg>
            </button>
            <div class="card-meta">
              ${(getHighlights(card).length) ? getHighlights(card).map(h => `
              <div class="card-stat">
                <span class="card-stat__label">${esc(h.label)}</span>
                <span class="card-stat__value">${esc(h.value)}</span>
              </div>`).join('') : `
              <div class="card-fee">
                <span class="fee-label">Phí năm (tham khảo)</span>
                <span class="fee-value">${esc(card.annualFee)}</span>
              </div>
              <div class="card-promo">${esc(card.promo)}</div>`}
            </div>
            <!-- 3 hành động chính -->
            <div class="card-actions">
              <a href="${esc(card.ctaLink)}" class="card-cta btn btn-primary" data-action="open">
                <svg class="icon-plus-card" width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <rect x="1" y="4" width="18" height="12" rx="1.5" stroke="currentColor" stroke-width="1.5"/>
                  <path d="M10 6v8M6 10h8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
                </svg>
                ${esc(card.ctaText || 'Mở thẻ')}
              </a>
              <button type="button" class="card-cta btn btn-outline card-cta--more" data-action="detail" data-card-id="${esc(card.id)}">Tìm hiểu thêm</button>
              <button type="button" class="card-cta btn btn-secondary" data-action="upgrade" data-card-id="${esc(card.id)}">
                <svg class="icon-upgrade" width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <path d="M10 3v14M4 10h12" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
                  <path d="M6 6l4-4 4 4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
                Nâng thẻ
              </button>
              <button type="button" class="card-cta btn btn-outline" data-action="cancel" data-card-id="${esc(card.id)}">
                <svg class="icon-close-card" width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <rect x="1" y="4" width="18" height="12" rx="1.5" stroke="currentColor" stroke-width="1.5"/>
                  <path d="M6 10h8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
                </svg>
                Huỷ thẻ
              </button>
            </div>
          </div>
        </div>
      </article>
    `).join('');

    const visibleEstimate = getVisibleCount(carousel);
    state.cardsPerView = visibleEstimate;
    const totalSlides = Math.max(1, cards.length - state.cardsPerView + 1);
    if (dots) {
      dots.innerHTML = totalSlides > 1
        ? Array.from({ length: totalSlides }, (_, i) =>
            `<button type="button" class="carousel-dot ${i === state.currentSlide ? 'active' : ''}" role="tab" aria-label="Slide ${i + 1}" data-slide="${i}"></button>`
          ).join('')
        : '';
      dots.querySelectorAll('.carousel-dot').forEach(dot => {
        dot.addEventListener('click', function() {
          state.currentSlide = parseInt(this.dataset.slide, 10);
          updateCarousel(true);
        });
      });
    }

    bindActionButtons();
    updateCarousel(false);
  }

  function getCarouselGap(carousel) {
    const cs = getComputedStyle(carousel);
    const g = parseFloat(cs.columnGap || cs.gap);
    return Number.isNaN(g) ? 20 : g;
  }

  function getVisibleCount(carousel) {
    const firstCard = carousel.querySelector('.card-item');
    const gap = getCarouselGap(carousel);
    const cardStep = firstCard ? firstCard.offsetWidth + gap : 320;
    return Math.max(1, Math.floor((carousel.clientWidth + gap) / cardStep));
  }

  function bindActionButtons() {
    document.querySelectorAll('[data-action="detail"]').forEach(el => {
      el.addEventListener('click', function(e) {
        e.preventDefault();
        openDetailModal(this.dataset.cardId);
      });
      if (el.getAttribute('role') === 'button') {
        el.addEventListener('keydown', function(e) {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openDetailModal(this.dataset.cardId);
          }
        });
      }
    });

    document.querySelectorAll('[data-action="upgrade"]').forEach(btn => {
      btn.addEventListener('click', function(e) {
        e.preventDefault();
        openUpgradeModal(this.dataset.cardId);
      });
    });

    document.querySelectorAll('[data-action="cancel"]').forEach(btn => {
      btn.addEventListener('click', function(e) {
        e.preventDefault();
        openCancelModal(this.dataset.cardId);
      });
    });
  }

  function getTypeLabel(type) {
    const map = { credit: 'Thẻ tín dụng', debit: 'Thẻ ghi nợ', prepaid: 'Thẻ trả trước' };
    return map[type] || type;
  }

  function openDetailModal(cardId) {
    const card = getCardsData().find(c => c.id === cardId);
    if (!card) return;

    const modalHtml = `
      <div class="modal-overlay" id="detailModal" role="dialog" aria-modal="true" aria-labelledby="detailTitle">
        <div class="modal-container">
          <header class="modal-header">
            <h2 id="detailTitle">Chi tiết ${esc(card.name)}</h2>
            <button type="button" class="modal-close" aria-label="Đóng">
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M5 5L15 15M15 5L5 15" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
            </button>
          </header>
          <div class="modal-body">
            <div class="card-detail-hero">
              <img src="${esc(card.image)}" alt="${esc(card.name)}" width="160" height="100">
              <div>
                <span class="option-tier ${esc(card.tier)}">${getTierLabel(card.tier)}</span>
                <h3 style="margin:6px 0 4px;color:#1a1a1a;">${esc(card.name)}</h3>
                <p style="font-size:13px;color:#555;margin:0;">${esc(card.shortDesc)}</p>
              </div>
            </div>
            <div class="card-detail-meta">
              <div class="card-detail-meta-box">
                <span>Loại thẻ</span>
                <strong>${getTypeLabel(card.type)}</strong>
              </div>
              <div class="card-detail-meta-box">
                <span>Phí thường niên (tham khảo)</span>
                <strong>${esc(card.annualFee)}</strong>
              </div>
              <div class="card-detail-meta-box">
                <span>Ưu đãi mở thẻ</span>
                <strong>${esc(card.promo)}</strong>
              </div>
              <div class="card-detail-meta-box">
                <span>Đăng ký online</span>
                <strong>Duyệt 5–15 phút</strong>
              </div>
            </div>
            <h4 style="margin:12px 0 8px;color:#1a1a1a;">Quyền lợi nổi bật</h4>
            <ul class="card-detail-benefits">
              ${(card.benefits || []).map(b => `<li>${esc(b)}</li>`).join('')}
            </ul>
          </div>
          <footer class="modal-footer">
            <button type="button" class="btn btn-secondary modal-close-btn">Đóng</button>
            <a href="${esc(card.ctaLink)}" class="btn btn-primary">${esc(card.ctaText || 'Mở thẻ ngay')}</a>
          </footer>
        </div>
      </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHtml);
    setupModal('detailModal', null);
  }

  function openUpgradeModal(cardId) {
    const card = getCardsData().find(c => c.id === cardId);
    if (!card) return;

    const tierOrder = ['basic', 'standard', 'premium'];
    const currentTierIndex = tierOrder.indexOf(card.tier);
    const higherTiers = tierOrder.slice(currentTierIndex + 1);
    const upgradeOptions = getCardsData().filter(c =>
      c.type === 'credit' && higherTiers.includes(c.tier)
    );

    const hasOptions = upgradeOptions.length > 0;

    const modalHtml = `
      <div class="modal-overlay" id="upgradeModal" role="dialog" aria-modal="true" aria-labelledby="upgradeTitle">
        <div class="modal-container">
          <header class="modal-header">
            <h2 id="upgradeTitle">Nâng cấp thẻ ${esc(card.name)}</h2>
            <button type="button" class="modal-close" aria-label="Đóng"><svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M5 5L15 15M15 5L5 15" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></button>
          </header>
          <div class="modal-body">
            ${hasOptions ? `
              <p class="modal-notice">Chọn thẻ cấp cao hơn để nâng cấp. Phí năm đầu có thể được miễn theo chương trình ưu đãi.</p>
              <div class="upgrade-options">
                ${upgradeOptions.map((opt, idx) => `
                  <label class="upgrade-option" data-target-id="${esc(opt.id)}">
                    <input type="radio" name="upgradeTarget" value="${esc(opt.id)}" ${idx === 0 ? 'checked' : ''}>
                    <div class="option-visual">
                      <img src="${esc(opt.image)}" alt="${esc(opt.name)}" width="60" height="38">
                    </div>
                    <div class="option-info">
                      <strong>${esc(opt.name)}</strong>
                      <span class="option-tier ${esc(opt.tier)}">${getTierLabel(opt.tier)}</span>
                      <div class="option-benefits">${(opt.benefits || []).slice(0, 2).map(esc).join(', ')}</div>
                    </div>
                    <div class="option-fee">Phí năm (tham khảo): ${esc(opt.annualFee)}</div>
                  </label>
                `).join('')}
              </div>
            ` : `
              <p class="modal-notice"><strong>${esc(card.name)}</strong> hiện đang thuộc hạng thẻ cao cấp nhất của Vietcombank. Bạn có thể liên hệ hotline 1900 54 54 13 để được tư vấn đặc quyền riêng.</p>
            `}
            <div class="upgrade-conditions">
              <h4>Điều kiện nâng cấp:</h4>
              <ul>
                <li>Sử dụng thẻ hiện tại ≥ 6 tháng</li>
                <li>Không nợ xấu, trả nợ đúng hạn</li>
                <li>Thu nhập đáp ứng yêu cầu thẻ mới</li>
                <li>Điểm tín dụng CIC tốt</li>
              </ul>
            </div>
          </div>
          <footer class="modal-footer">
            <button type="button" class="btn btn-secondary modal-close-btn">Hủy</button>
            <button type="button" class="btn btn-primary" data-modal-confirm id="confirmUpgrade" ${hasOptions ? '' : 'disabled'}>Xác nhận nâng cấp</button>
          </footer>
        </div>
      </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHtml);
    setupModal('upgradeModal', () => {
      const selected = document.querySelector('#upgradeModal input[name="upgradeTarget"]:checked');
      confirmUpgrade(cardId, selected?.value);
    });
  }

  function openCancelModal(cardId) {
    const card = getCardsData().find(c => c.id === cardId);
    if (!card) return;

    const modalHtml = `
      <div class="modal-overlay" id="cancelModal" role="dialog" aria-modal="true" aria-labelledby="cancelTitle">
        <div class="modal-container">
          <header class="modal-header">
            <h2 id="cancelTitle">Huỷ thẻ ${esc(card.name)}</h2>
            <button type="button" class="modal-close" aria-label="Đóng"><svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M5 5L15 15M15 5L5 15" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></button>
          </header>
          <div class="modal-body">
            <div class="warning-banner">
              <svg class="icon-warning" width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M10 2L18 17H2Z" stroke="#dc2626" stroke-width="1.5"/><path d="M10 7v5M10 14v1" stroke="#dc2626" stroke-width="1.5" stroke-linecap="round"/></svg>
              <div>
                <strong>Lưu ý quan trọng:</strong> Việc huỷ thẻ không thể hoàn tác.
              </div>
            </div>
            <div class="cancel-checklist">
              <h4>Trước khi huỷ, vui lòng kiểm tra:</h4>
              <label><input type="checkbox" required> Đã thanh toán hết số dư nợ (kể cả giao dịch chờ duyệt)</label>
              <label><input type="checkbox" required> Đã đổi điểm thưởng (nếu có) - điểm sẽ bị mất khi huỷ</label>
              <label><input type="checkbox" required> Đã hủy các thanh toán tự động liên kết thẻ này</label>
              <label><input type="checkbox" required> Hiểu rằng phí năm đã thu không hoàn lại</label>
            </div>
            <div class="cancel-reason">
              <label for="cancelReason">Lý do huỷ thẻ:</label>
              <select id="cancelReason">
                <option value="">Chọn lý do</option>
                <option value="fee">Phí năm cao</option>
                <option value="limit">Hạn mức thấp</option>
                <option value="benefits">Ưu đãi không phù hợp</option>
                <option value="switch">Chuyển sang ngân hàng/thẻ khác</option>
                <option value="other">Lý do khác</option>
              </select>
            </div>
            <p class="cancel-note">Sau khi xác nhận, thẻ sẽ ngừng hoạt động ngay lập tức. Thẻ vật lý vui lòng cắt hủy (cắt chip, dải từ).</p>
          </div>
          <footer class="modal-footer">
            <button type="button" class="btn btn-secondary modal-close-btn">Giữ thẻ</button>
            <button type="button" class="btn btn-danger" data-modal-confirm id="confirmCancel" disabled>Xác nhận huỷ thẻ</button>
          </footer>
        </div>
      </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHtml);
    setupCancelModal('cancelModal', cardId);
  }

  function setupModal(modalId, onConfirm) {
    const modal = document.getElementById(modalId);
    if (!modal) return;

    const closeBtns = modal.querySelectorAll('.modal-close, .modal-close-btn');
    const confirmBtn = modal.querySelector('[data-modal-confirm]');
    const previouslyFocused = document.activeElement;
    const focusableSelector = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

    function focusFirst() {
      const target = modal.querySelector(focusableSelector);
      if (target) target.focus({ preventScroll: true });
    }

    function escHandler(e) {
      if (e.key === 'Escape') close();
    }

    function trapHandler(e) {
      if (e.key !== 'Tab') return;
      const focusable = Array.from(modal.querySelectorAll(focusableSelector)).filter(el => el.offsetParent !== null || el === document.activeElement);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }

    function close() {
      document.removeEventListener('keydown', escHandler);
      document.removeEventListener('keydown', trapHandler);
      modal.classList.add('closing');
      setTimeout(() => modal.remove(), 200);
      document.body.style.overflow = '';
      if (previouslyFocused && document.contains(previouslyFocused)) previouslyFocused.focus({ preventScroll: true });
    }

    closeBtns.forEach(btn => btn.addEventListener('click', close));
    modal.addEventListener('click', e => { if (e.target === modal) close(); });
    document.addEventListener('keydown', escHandler);
    document.addEventListener('keydown', trapHandler);

    if (confirmBtn && typeof onConfirm === 'function') {
      confirmBtn.addEventListener('click', () => {
        onConfirm();
        close();
      });
    }

    document.body.style.overflow = 'hidden';
    // .modal-overlay is visibility:hidden until .open, and Chrome
    // rejects focus() into a visibility-transitioning subtree for
    // ~one transition frame window. Wait for the transition to end
    // (300ms fallback) before focusing the first control.
    modal.classList.add('open');
    let focused = false;
    const focusOnce = () => {
      if (focused || !document.contains(modal)) return;
      focused = true;
      modal.removeEventListener('transitionend', focusOnce);
      focusFirst();
    };
    modal.addEventListener('transitionend', focusOnce);
    setTimeout(focusOnce, 300);
  }

  function setupCancelModal(modalId, cardId) {
    const modal = document.getElementById(modalId);
    if (!modal) return;

    const checkboxes = modal.querySelectorAll('.cancel-checklist input[type="checkbox"]');
    const confirmBtn = modal.querySelector('#confirmCancel');
    const reasonSelect = modal.querySelector('#cancelReason');

    function checkAllChecked() {
      const allChecked = Array.from(checkboxes).every(cb => cb.checked);
      const reasonSelected = Boolean(reasonSelect?.value);
      confirmBtn.disabled = !(allChecked && reasonSelected);
    }

    checkboxes.forEach(cb => cb.addEventListener('change', checkAllChecked));
    reasonSelect?.addEventListener('change', checkAllChecked);

    setupModal(modalId, () => confirmCancel(cardId));
  }

  function confirmUpgrade(cardId, targetCardId) {
    const target = getCardsData().find(c => c.id === targetCardId);
    const label = target ? ` lên ${target.name}` : '';
    showToast(`Đã gửi yêu cầu nâng cấp thẻ${esc(label)}. Chuyên viên sẽ liên hệ trong 24h.`, 'success');
    console.info('[Cards] Upgrade requested:', cardId, targetCardId);
  }

  function confirmCancel(cardId) {
    showToast('Thẻ đã được huỷ thành công. Thẻ vật lý vui lòng cắt hủy.', 'success');
    console.info('[Cards] Cancel confirmed:', cardId);
  }

  function getTierLabel(tier) {
    const labels = { premium: 'Cao cấp', standard: 'Tiêu chuẩn', basic: 'Cơ bản' };
    return labels[tier] || tier;
  }

  function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    const icon = type === 'success'
      ? '<svg width="20" height="20" viewBox="0 0 20 20" fill="none"><circle cx="10" cy="10" r="9" stroke="#16a34a" stroke-width="2"/><path d="M5 10l3 3 5-5" stroke="#16a34a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
      : '<svg width="20" height="20" viewBox="0 0 20 20" fill="none"><circle cx="10" cy="10" r="9" stroke="#006838" stroke-width="2"/><path d="M10 6v5M10 13v1" stroke="#006838" stroke-width="2" stroke-linecap="round"/></svg>';
    toast.innerHTML = `${icon}<span>${message}</span>`;
    document.body.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add('show'));
    setTimeout(() => { toast.classList.remove('show'); setTimeout(() => toast.remove(), 200); }, 3000);
  }

  function updateCarousel(shouldScroll = true) {
    const carousel = document.getElementById('cardsCarousel');
    const prevBtn = document.querySelector('.carousel-prev');
    const nextBtn = document.querySelector('.carousel-next');
    const dots = document.querySelectorAll('.carousel-dot');

    if (!carousel) return;

    const cards = carousel.querySelectorAll('.card-item');
    const firstCard = cards[0];
    const cardStep = firstCard ? firstCard.offsetWidth + getCarouselGap(carousel) : 320;
    state.cardsPerView = getVisibleCount(carousel);

    const maxSlide = Math.max(0, cards.length - state.cardsPerView);
    state.currentSlide = Math.min(state.currentSlide, maxSlide);

    if (shouldScroll && cards.length) {
      carousel.scrollTo({
        left: state.currentSlide * cardStep,
        behavior: 'smooth'
      });
    }

    if (prevBtn) prevBtn.disabled = state.currentSlide === 0 || !cards.length;
    if (nextBtn) nextBtn.disabled = state.currentSlide >= maxSlide || !cards.length;

    dots.forEach((dot, i) => dot.classList.toggle('active', i === state.currentSlide));
  }

  function resetAllFilters() {
    state.currentType = 'all';
    state.currentTier = 'all';
    state.currentFeeRange = 'all';
    state.searchQuery = '';
    state.currentSlide = 0;

    const tierSelect = document.getElementById('tierFilter');
    const feeSelect = document.getElementById('feeFilter');
    const cardSearch = document.getElementById('cardSearchInput');
    const homeSearch = document.getElementById('homeSearch');
    if (tierSelect) tierSelect.value = 'all';
    const typeSelectEl = document.getElementById('cardTypeSelect');
    if (typeSelectEl) typeSelectEl.value = 'all';
    if (feeSelect) feeSelect.value = 'all';
    if (cardSearch) cardSearch.value = '';
    if (homeSearch) homeSearch.value = '';

    renderFilterTabs();
    bindFilterTabs();
    renderCarousel();
  }

  function bindFilterTabs() {
    document.querySelectorAll('.filter-tab').forEach(btn => {
      btn.addEventListener('click', function() {
        state.currentType = this.dataset.type;
        state.currentSlide = 0;
        document.querySelectorAll('.filter-tab').forEach(b => {
          b.classList.toggle('active', b === this);
          b.setAttribute('aria-selected', String(b === this));
        });
        renderCarousel();
      });
    });
  }

  function bindEvents() {
    bindFilterTabs();

    // Mobile: collapsible filter panel with active-filter badge
    const filterToggle = document.getElementById('cardsFilterToggle');
    const controlsRow = document.getElementById('cardsControlsRow');
    const filterBadge = document.getElementById('cardsFilterBadge');
    if (filterToggle && controlsRow) {
      const quickBtns = document.querySelectorAll('.cards-quick-btn');
      const syncQuick = function() {
        const t = document.getElementById('cardTypeSelect');
        quickBtns.forEach(function(b) {
          const on = !!t && t.value === b.dataset.quickType;
          b.classList.toggle('active', on);
          b.setAttribute('aria-pressed', String(on));
        });
      };
      quickBtns.forEach(function(b) {
        b.addEventListener('click', function() {
          const t = document.getElementById('cardTypeSelect');
          if (!t) return;
          t.value = t.value === b.dataset.quickType ? 'all' : b.dataset.quickType;
          t.dispatchEvent(new Event('change', { bubbles: true }));
        });
      });
      const updateBadge = function() {
        syncQuick();
        const t = document.getElementById('cardTypeSelect');
        const f = document.getElementById('feeFilter');
        const q = document.getElementById('cardSearchInput');
        const n = (t && t.value !== 'all' ? 1 : 0) + (f && f.value !== 'all' ? 1 : 0) + (q && q.value.trim() ? 1 : 0);
        if (filterBadge) { filterBadge.textContent = String(n); filterBadge.hidden = n === 0; }
      };
      filterToggle.addEventListener('click', function() {
        const open = this.getAttribute('aria-expanded') !== 'true';
        this.setAttribute('aria-expanded', String(open));
        controlsRow.classList.toggle('is-open', open);
      });
      controlsRow.addEventListener('input', updateBadge);
      controlsRow.addEventListener('change', updateBadge);
      document.getElementById('resetCardsFilters')?.addEventListener('click', function() { setTimeout(updateBadge, 0); });
    }

    // Mobile type dropdown drives the same filter as the (hidden) type tabs
    const typeSelect = document.getElementById('cardTypeSelect');
    if (typeSelect) {
      typeSelect.addEventListener('change', function() {
        const tab = document.querySelector('.filter-tab[data-type="' + this.value + '"]');
        if (tab) tab.click();
      });
    }

    document.querySelectorAll('.tier-pill input').forEach(input => {
      input.addEventListener('change', function() {
        if (this.checked) {
          state.currentTier = this.value;
          state.currentSlide = 0;
          renderCarousel();
        }
      });
    });

    const tierSelect = document.getElementById('tierFilter');
    if (tierSelect) {
      tierSelect.addEventListener('change', function() {
        state.currentTier = this.value;
        state.currentSlide = 0;
        document.querySelectorAll('.tier-pill input').forEach(i => {
          i.checked = i.value === this.value;
        });
        renderCarousel();
      });
    }

    const feeSelect = document.getElementById('feeFilter');
    if (feeSelect) {
      feeSelect.addEventListener('change', function() {
        state.currentFeeRange = this.value;
        state.currentSlide = 0;
        renderCarousel();
      });
    }

    const cardSearchInput = document.getElementById('cardSearchInput');
    if (cardSearchInput) {
      cardSearchInput.addEventListener('input', debounce(function() {
        state.searchQuery = cardSearchInput.value;
        state.currentSlide = 0;
        const homeSearch = document.getElementById('homeSearch');
        if (homeSearch && homeSearch.value !== cardSearchInput.value) {
          homeSearch.value = cardSearchInput.value;
        }
        renderCarousel();
      }, 120));
    }

    document.getElementById('resetCardsFilters')?.addEventListener('click', function(e) {
      e.preventDefault();
      resetAllFilters();
    });

    const prevBtn = document.querySelector('.carousel-prev');
    const nextBtn = document.querySelector('.carousel-next');
    const carousel = document.getElementById('cardsCarousel');

    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        if (state.currentSlide > 0) {
          state.currentSlide--;
          updateCarousel(true);
        }
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        const cards = carousel?.querySelectorAll('.card-item');
        const maxSlide = Math.max(0, (cards?.length || 0) - state.cardsPerView);
        if (state.currentSlide < maxSlide) {
          state.currentSlide++;
          updateCarousel(true);
        }
      });
    }

    if (carousel) {
      carousel.addEventListener('scroll', debounce(function() {
        const cards = carousel.querySelectorAll('.card-item');
        if (!cards.length) return;
        const step = cards[0].offsetWidth + 20;
        const maxSlide = Math.max(0, cards.length - state.cardsPerView);
        state.currentSlide = Math.min(maxSlide, Math.max(0, Math.round(carousel.scrollLeft / step)));
        updateCarousel(false);
      }, 100), { passive: true });
    }

    window.addEventListener('resize', debounce(() => renderCarousel(), 180));
  }

  function debounce(fn, ms) {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), ms);
    };
  }

  window.filterCardsByQuery = function(query) {
    state.searchQuery = query || '';
    state.currentSlide = 0;
    const inlineInput = document.getElementById('cardSearchInput');
    if (inlineInput && inlineInput.value !== state.searchQuery) {
      inlineInput.value = state.searchQuery;
    }
    renderCarousel();
    return getFilteredCards().length;
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
