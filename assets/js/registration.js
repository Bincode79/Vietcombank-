// =========================================
// VIETCOMBANK CARD REGISTRATION - JAVASCRIPT
// Quy trình đăng ký thẻ 5 bước: chọn thẻ → thông tin cá nhân & liên hệ → liên kết tài khoản → xác nhận → kết quả
// Lưu ý bảo mật: Không lưu CCCD, ngày sinh, thu nhập hay thông tin cá nhân vào storage/log.
// =========================================

(function() {
  'use strict';

  // Gốc website suy ra từ vị trí file JS (assets/js/...): chạy được qua server lẫn mở file trực tiếp.
  const SITE_ROOT = (function() {
    const el = document.querySelector('script[src*="assets/js/registration.js"]') || document.currentScript;
    const src = el && el.src;
    if (src) { try { return new URL('../../', src).href; } catch (e) {} }
    return '/';
  })();
  function toSite(path) {
    if (!path || /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(path)) return path;
    return SITE_ROOT + String(path).replace(/^\/+/, '');
  }

  const CARDS_DATA = window.CARDS_DATA || [];
  const STEP_TITLES = [
    'Chọn thẻ',
    'Thông tin cá nhân',
    'Liên kết tài khoản',
    'Xác nhận thông tin',
    'Kết quả'
  ];

  const OCCUPATION_LABELS = {
    employee: 'Nhân viên văn phòng',
    manager: 'Quản lý/Trưởng phòng',
    director: 'Giám đốc/CEO',
    business_owner: 'Doanh nhân/Tự do',
    professional: 'Kế toán/Luật sư/Bác sĩ/Kỹ sư',
    teacher: 'Giáo viên/Giảng viên',
    officer: 'Cán bộ/Công chức/Viên chức',
    freelance: 'Tự do',
    other: 'Sinh viên / Khác',
    custom_other: 'Khác'
  };

  const CHECK_ICON_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg>';

  const form = document.getElementById('registrationForm');
  if (form) {
    form.addEventListener('submit', event => event.preventDefault(), true);
  }
  const steps = document.querySelectorAll('.form-step');
  const progressSteps = document.querySelectorAll('.progress-step');
  const submitBtn = document.getElementById('submitBtn');
  const confirmationContent = document.getElementById('confirmationContent');

  let currentStep = 1;
  const totalSteps = 5;
  let currentProduct = null;
  let submissionState = {
    status: 'idle', // 'idle' | 'demo_submitted' | 'error'
    errorReason: ''
  };
  let simulateErrorOnce = new URLSearchParams(window.location.search).get('submitMode') === 'error';

  function resolveInitialProduct() {
    const queryId = new URLSearchParams(window.location.search).get('cardId');
    const hiddenId = form?.querySelector('input[name="cardId"]')?.value;
    const pathMatch = window.location.pathname.match(/\/([^/]+)\.html$/);
    const pathSlug = pathMatch ? pathMatch[1] : null;
    const candidates = [queryId, hiddenId, pathSlug].filter(Boolean);

    for (const candidate of candidates) {
      const normalized = candidate.replace(/^vcb-/, '');
      const found = CARDS_DATA.find(c => c.id === candidate || c.slug === normalized || c.id === 'vcb-' + normalized);
      if (found) return found;
    }
    return CARDS_DATA[0] || null;
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normalizeAssetPath(path) {
    return toSite(path || 'assets/images/cards/visa-classic.webp');
  }

  function init() {
    if (!form) return;
    assignFormFieldNames();
    currentProduct = resolveInitialProduct();
    renderCardSwitcher();
    if (currentProduct) {
      applyProduct(currentProduct, false);
    }
    configureDateBounds();
    updateDeliveryUI();
    updateLinkUI();
    enhanceProgressA11y();
    bindEvents();
    bindBottomNavOffset();
    goToStep(1, false);
  }

  // Keyboard access + labels for the clickable progress steps.
  function enhanceProgressA11y() {
    progressSteps.forEach((stepEl, index) => {
      const stepNum = index + 1;
      stepEl.setAttribute('aria-label', `Bước ${stepNum}: ${STEP_TITLES[stepNum - 1] || ''}`);
      stepEl.addEventListener('keydown', function(e) {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        if (!(this.dataset.clickable === 'true')) return;
        e.preventDefault();
        this.click();
      });
    });
  }

  // Keep the sticky action bar clear of the fixed bottom navigation by
  // measuring the real nav height (it varies with safe-area insets).
  function bindBottomNavOffset() {
    const nav = document.querySelector('.mobile-bottom-nav');
    if (!nav) return;
    const apply = () => {
      const h = nav.offsetHeight || 0;
      document.documentElement.style.setProperty('--reg-bottom-nav-h', h > 0 ? `${h}px` : '0px');
    };
    apply();
    window.addEventListener('load', apply);
    window.addEventListener('resize', apply);
    window.addEventListener('orientationchange', () => setTimeout(apply, 100));
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(apply);
  }

  function assignFormFieldNames() {
    form.querySelectorAll('input[id], select[id], textarea[id], [data-form-name]').forEach(field => {
      if (field.type === 'hidden') return;
      const name = field.dataset.formName || field.id;
      if (name) field.name = name;
    });
  }

  function applyProduct(product, updateUrl) {
    if (!product) return;
    currentProduct = product;

    const cardIdInput = form.querySelector('input[name="cardId"]');
    const cardNameInput = form.querySelector('input[name="cardName"]');
    if (cardIdInput) cardIdInput.value = product.id;
    if (cardNameInput) cardNameInput.value = product.name;

    document.title = `Đăng ký ${product.name} | Vietcombank`;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute('content', `Đăng ký ${product.name} (${product.typeLabel || 'Thẻ Vietcombank'}) trực tuyến — Vietcombank.`);
    }

    const breadcrumbProduct = document.getElementById('breadcrumbProductName');
    if (breadcrumbProduct) breadcrumbProduct.textContent = product.name;

    // Top Summary Card
    const summaryImg = document.getElementById('cardSummaryImg');
    const summaryTitle = document.getElementById('cardSummaryTitle');
    const summaryType = document.getElementById('cardSummaryType');
    const summaryTier = document.getElementById('cardSummaryTier');
    const summaryDesc = document.getElementById('cardSummaryDesc');
    const summaryBenefits = document.getElementById('cardSummaryBenefits');
    const summaryFee = document.getElementById('cardSummaryFee');
    const summaryPromo = document.getElementById('cardSummaryPromo');

    if (summaryImg) {
      summaryImg.src = normalizeAssetPath(product.image);
      summaryImg.alt = product.name;
    }
    if (summaryTitle) summaryTitle.textContent = product.name;
    if (summaryType) summaryType.textContent = product.typeLabel || 'Thẻ Vietcombank';
    if (summaryTier) summaryTier.textContent = product.tierLabel || getTierLabel(product.tier);
    if (summaryDesc) summaryDesc.textContent = product.shortDesc;
    if (summaryBenefits) {
      summaryBenefits.innerHTML = (product.benefits || [])
        .map(b => `<li>${CHECK_ICON_SVG}<span>${escapeHtml(b)}</span></li>`)
        .join('');
    }
    if (summaryFee) {
      summaryFee.innerHTML = `Phí năm (tham khảo): <strong>${escapeHtml(product.annualFee)}</strong>`;
    }
    if (summaryPromo) {
      summaryPromo.textContent = product.promo || 'Ưu đãi tham khảo';
    }

    // Step 1 detailed blocks
    const step1CardName = document.getElementById('step1CardName');
    const step1Benefits = document.getElementById('step1BenefitsList');
    const step1Fees = document.getElementById('step1FeeList');
    const step1Conditions = document.getElementById('step1ConditionsList');

    if (step1CardName) step1CardName.textContent = product.name;
    if (step1Benefits) {
      step1Benefits.innerHTML = (product.benefits || [])
        .map(b => `<li>${escapeHtml(b)}</li>`)
        .join('');
    }
    if (step1Fees) {
      const feeDetails = product.feeDetails || [
        { label: 'Phí thường niên (tham khảo)', value: product.annualFee }
      ];
      step1Fees.innerHTML = feeDetails.map(f => `
        <div class="step1-fee-row">
          <span>${escapeHtml(f.label)}</span>
          <strong>${escapeHtml(f.value)}</strong>
        </div>
      `).join('');
    }
    if (step1Conditions) {
      const conditions = product.conditions || [
        `Từ ${product.minAge || 18} tuổi trở lên`,
        'Có CCCD 12 số còn hiệu lực'
      ];
      step1Conditions.innerHTML = conditions.map(c => `<li>${escapeHtml(c)}</li>`).join('');
    }

    // Highlight active card inside switcher
    document.querySelectorAll('.card-switcher__option').forEach(btn => {
      const isSelected = btn.dataset.cardSlug === product.slug;
      btn.classList.toggle('selected', isSelected);
      btn.setAttribute('aria-pressed', String(isSelected));
    });

    // Update Step 2 dynamic age & income requirements
    configureProductValidationRules(product);

    if (updateUrl && window.history && window.history.replaceState && product.ctaLink) {
      try {
        window.history.replaceState({}, '', product.ctaLink);
      } catch (_) {
        // Ignore history restrictions on file://
      }
    }
  }

  function configureProductValidationRules(product) {
    const minAge = product.minAge || 18;
    const dobInput = document.getElementById('dob');
    const dobHint = document.getElementById('dobHint');
    if (dobInput && dobInput.value) validateField(dobInput);
    if (dobHint) {
      dobHint.textContent = `Yêu cầu tối thiểu ${minAge} tuổi theo điều kiện sản phẩm`;
    }

    const incomeInput = document.getElementById('monthlyIncome');
    const incomeMark = document.getElementById('incomeRequiredMark');
    const incomeHint = document.getElementById('incomeHint');
    if (incomeInput) {
      if (product.requireIncome) {
        incomeInput.required = true;
        incomeInput.setAttribute('aria-required', 'true');
        incomeInput.min = String(product.minIncome || 1000000);
        incomeInput.placeholder = new Intl.NumberFormat('vi-VN').format(product.minIncome || 5000000);
        if (incomeMark) incomeMark.classList.remove('hidden');
        if (incomeHint) {
          incomeHint.textContent = `Mức tham khảo cho ${product.name}: từ ${formatCurrency(product.minIncome)}/tháng`;
        }
      } else {
        incomeInput.required = false;
        incomeInput.setAttribute('aria-required', 'false');
        incomeInput.min = '0';
        incomeInput.placeholder = 'Không bắt buộc với sản phẩm này';
        if (incomeMark) incomeMark.classList.add('hidden');
        if (incomeHint) {
          incomeHint.textContent = `${product.name} không bắt buộc chứng minh thu nhập (có thể bỏ trống)`;
        }
        clearFieldError(incomeInput);
      }
      if (incomeInput.value && product.requireIncome) validateField(incomeInput);
    }
  }

  function configureDateBounds() {
    const todayStr = new Date().toISOString().split('T')[0];
    const issueDateInput = document.getElementById('idIssueDate');
    if (issueDateInput) issueDateInput.max = todayStr;
  }

  function renderCardSwitcher() {
    const grid = document.getElementById('cardSwitcherGrid');
    if (!grid || !CARDS_DATA.length) return;

    grid.innerHTML = CARDS_DATA.map(card => `
      <button type="button" class="card-switcher__option" data-card-slug="${escapeHtml(card.slug)}" aria-pressed="false">
        <img src="${escapeHtml(normalizeAssetPath(card.image))}" alt="${escapeHtml(card.name)}" width="150" height="95">
        <strong>${escapeHtml(card.name)}</strong>
        <span>${escapeHtml(card.typeLabel || card.type)} • ${escapeHtml(card.annualFee)} (tham khảo)</span>
      </button>
    `).join('');

    grid.querySelectorAll('.card-switcher__option').forEach(btn => {
      btn.addEventListener('click', function() {
        const selected = CARDS_DATA.find(c => c.slug === this.dataset.cardSlug);
        if (selected) {
          applyProduct(selected, true);
          updateLinkUI();
          const switcherPanel = document.getElementById('cardSwitcherPanel');
          const toggleBtn = document.getElementById('toggleCardSwitcher');
          if (switcherPanel) switcherPanel.classList.add('hidden');
          if (toggleBtn) toggleBtn.setAttribute('aria-expanded', 'false');
        }
      });
    });
  }

  function updateDeliveryUI() {
    const selectedOpt = form.querySelector('input[name="deliveryOption"]:checked')?.value || 'home';
    const isBranch = selectedOpt === 'branch';
    const deliveryAddrGroup = document.getElementById('deliveryAddressGroup');
    const deliveryAddrInput = document.getElementById('deliveryAddress');
    const branchGroup = document.getElementById('branchSelectGroup');
    const branchSelect = document.getElementById('branchSelect');

    if (deliveryAddrGroup) deliveryAddrGroup.classList.toggle('hidden', isBranch);
    if (deliveryAddrInput) {
      deliveryAddrInput.required = !isBranch;
      deliveryAddrInput.disabled = isBranch;
      deliveryAddrInput.setAttribute('aria-required', String(!isBranch));
      if (isBranch) clearFieldError(deliveryAddrInput);
    }

    if (branchGroup) branchGroup.classList.toggle('hidden', !isBranch);
    if (branchSelect) {
      branchSelect.required = isBranch;
      branchSelect.disabled = !isBranch;
      branchSelect.setAttribute('aria-required', String(isBranch));
      if (!isBranch) clearFieldError(branchSelect);
    }
  }

  function updateLinkUI() {
    // Account number is linked for every card. The payment-card number and the
    // auto-debit rule only apply to credit cards (link a source to repay the balance).
    const isCredit = (currentProduct?.type || 'credit') === 'credit';
    const cardGroup = document.getElementById('linkCardGroup');
    const cardInput = document.getElementById('linkCardNumber');
    if (cardGroup) cardGroup.classList.toggle('hidden', !isCredit);
    if (cardInput) {
      cardInput.disabled = !isCredit;
      cardInput.required = isCredit;
      cardInput.setAttribute('aria-required', String(isCredit));
      if (!isCredit) clearFieldError(cardInput);
    }
    document.getElementById('autoDebitGroup')?.classList.toggle('hidden', !isCredit);
    const autoDebit = document.getElementById('autoDebitRate');
    if (autoDebit) autoDebit.disabled = !isCredit;

    // Step 3 copy must match the product type (credit autopay vs debit/prepaid top-up).
    const step3 = document.querySelector('.form-step[data-step="3"]');
    if (step3) {
      const titleEl = step3.querySelector('.form-step__header h2');
      const descEl = step3.querySelector('.form-step__header p');
      const legendEl = step3.querySelector('legend');
      if (isCredit) {
        if (titleEl) titleEl.textContent = 'Liên kết tài khoản & thẻ thanh toán';
        if (descEl) descEl.textContent = 'Liên kết tài khoản thanh toán và thẻ ghi nợ Vietcombank để trích nợ dư nợ thẻ tín dụng.';
        if (legendEl) legendEl.textContent = 'Bước 3: Liên kết tài khoản & thẻ thanh toán';
      } else {
        if (titleEl) titleEl.textContent = 'Liên kết tài khoản thanh toán';
        if (descEl) descEl.textContent = 'Liên kết tài khoản thanh toán Vietcombank để nhận thẻ và quản lý chi tiêu.';
        if (legendEl) legendEl.textContent = 'Bước 3: Liên kết tài khoản thanh toán';
      }
    }
  }

  function maskTail(value, keep = 4) {
    const digits = String(value || '').replace(/\D/g, '');
    if (!digits) return 'Chưa cung cấp';
    return '•••• ' + digits.slice(-keep);
  }

  function bindEvents() {
    // Toggle card switcher
    const toggleSwitcherBtn = document.getElementById('toggleCardSwitcher');
    const closeSwitcherBtn = document.getElementById('closeCardSwitcher');
    const switcherPanel = document.getElementById('cardSwitcherPanel');

    toggleSwitcherBtn?.addEventListener('click', function() {
      if (!switcherPanel) return;
      const willOpen = switcherPanel.classList.contains('hidden');
      switcherPanel.classList.toggle('hidden', !willOpen);
      this.setAttribute('aria-expanded', String(willOpen));
      if (willOpen) switcherPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });

    closeSwitcherBtn?.addEventListener('click', function() {
      switcherPanel?.classList.add('hidden');
      toggleSwitcherBtn?.setAttribute('aria-expanded', 'false');
    });

    // Mobile: split long steps into pages of .form-section-group blocks
    const mobileMQ = window.matchMedia('(max-width: 768px)');
    // Which groups share a page, per step (group indexes). Default: one group per page.
    const MOBILE_PAGE_LAYOUT = { 2: [[0, 1], [2, 3]] };
    function pagedGroups(stepEl) {
      return stepEl ? Array.from(stepEl.querySelectorAll(':scope > .form-section-group')) : [];
    }
    function stepPages(stepEl) {
      const groups = pagedGroups(stepEl);
      const layout = MOBILE_PAGE_LAYOUT[stepEl.dataset.step];
      if (!layout) return groups.map(g => [g]);
      return layout.map(idxs => idxs.map(i => groups[i]).filter(Boolean)).filter(p => p.length);
    }
    function showPage(stepEl, idx) {
      const groups = pagedGroups(stepEl);
      const pages = stepPages(stepEl);
      if (pages.length < 2 || !mobileMQ.matches) {
        if (stepEl.classList.contains('has-pages')) stepEl.classList.remove('has-pages');
        groups.forEach(g => g.classList.remove('is-page-active'));
        return;
      }
      idx = Math.max(0, Math.min(pages.length - 1, idx));
      stepEl.dataset.page = String(idx);
      if (!stepEl.classList.contains('has-pages')) stepEl.classList.add('has-pages');
      groups.forEach(g => g.classList.toggle('is-page-active', pages[idx].includes(g)));
      let ind = stepEl.querySelector('.form-page-indicator');
      if (!ind) {
        ind = document.createElement('p');
        ind.className = 'form-page-indicator';
        groups[0].parentNode.insertBefore(ind, groups[0]);
      }
      ind.textContent = 'Phần ' + (idx + 1) + '/' + pages.length;
    }
    function validatePage(page) {
      let ok = true;
      page.forEach(group => {
        group.querySelectorAll('input:not([disabled]), select:not([disabled]), textarea:not([disabled])').forEach(f => {
          if (f.type === 'hidden' || f.type === 'radio' || f.type === 'checkbox') return;
          if (f.required || f.value.trim()) { if (!validateField(f)) ok = false; }
        });
      });
      if (!ok) page.map(g => g.querySelector('[aria-invalid="true"]')).find(Boolean)?.focus();
      return ok;
    }
    let pagingBack = false;
    document.addEventListener('click', e => {
      pagingBack = !!e.target.closest?.('[data-prev-step]');
    }, true);
    document.querySelectorAll('.form-step').forEach(stepEl => {
      if (stepPages(stepEl).length < 2) return;
      showPage(stepEl, 0);
      let wasActive = stepEl.classList.contains('active');
      new MutationObserver(() => {
        const isActive = stepEl.classList.contains('active');
        if (isActive && !wasActive) showPage(stepEl, pagingBack ? stepPages(stepEl).length - 1 : 0);
        wasActive = isActive;
      }).observe(stepEl, { attributes: true, attributeFilter: ['class'] });
      stepEl.querySelectorAll('[data-next-step]').forEach(btn => {
        btn.addEventListener('click', function(e) {
          if (!mobileMQ.matches) return;
          const pages = stepPages(stepEl);
          const idx = parseInt(stepEl.dataset.page || '0', 10);
          if (idx >= pages.length - 1) return;
          e.stopImmediatePropagation();
          if (validatePage(pages[idx])) {
            showPage(stepEl, idx + 1);
            (document.querySelector('.registration-progress') || stepEl).scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        });
      });
      stepEl.querySelectorAll('[data-prev-step]').forEach(btn => {
        btn.addEventListener('click', function(e) {
          if (!mobileMQ.matches) return;
          const idx = parseInt(stepEl.dataset.page || '0', 10);
          if (idx <= 0) return;
          e.stopImmediatePropagation();
          showPage(stepEl, idx - 1);
          (document.querySelector('.registration-progress') || stepEl).scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      });
    });
    mobileMQ.addEventListener?.('change', () => {
      document.querySelectorAll('.form-step').forEach(st => { if (stepPages(st).length > 1) showPage(st, 0); });
    });

    // Next / Previous buttons
    document.querySelectorAll('[data-next-step]').forEach(btn => {
      btn.addEventListener('click', function() {
        const nextStep = parseInt(this.dataset.nextStep, 10);
        if (validateStep(currentStep)) {
          goToStep(nextStep, true);
        } else {
          focusFirstErrorInStep(currentStep);
        }
      });
    });

    document.querySelectorAll('[data-prev-step]').forEach(btn => {
      btn.addEventListener('click', function() {
        const prevStep = parseInt(this.dataset.prevStep, 10);
        goToStep(prevStep, true);
      });
    });

    // Delivery option toggle
    form.querySelectorAll('input[name="deliveryOption"]').forEach(opt => {
      opt.addEventListener('change', updateDeliveryUI);
    });

    // CCCD: digits only, max 12
    const idInputEl = document.getElementById('idNumber');
    const dobEl = document.getElementById('dob');
    const genderEl = document.getElementById('gender');
    let lastPrefillCccd = '';
    idInputEl?.addEventListener('input', function() {
      this.value = this.value.replace(/\D/g, '').slice(0, 12);
      const v = this.value;
      if (v.length === 12 && v !== lastPrefillCccd) {
        lastPrefillCccd = v;
        // CCCD digit 4 encodes gender+century (0 Nam TK20, 1 Nữ TK20, 2 Nam TK21, 3 Nữ TK21).
        // CCCD only encodes birth YEAR (digits 5-6), not day/month, so DOB is left for manual entry.
        if (genderEl) {
          const g = v[3];
          if (g === '0' || g === '2') genderEl.value = 'male';
          else if (g === '1' || g === '3') genderEl.value = 'female';
          validateField(genderEl);
        }
      }
    });

    // Digits only; group card number in blocks of 4
    ['linkAccountNumber', 'linkCardNumber'].forEach(id => {
      document.getElementById(id)?.addEventListener('input', function() {
        const digits = this.value.replace(/\D/g, '');
        this.value = id === 'linkCardNumber'
          ? digits.slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 ')
          : digits.slice(0, 19);
      });
    });

    // Income: digits only in value, thousand separators (.) while typing
    ['monthlyIncome', 'desiredCreditLimit'].forEach(id => document.getElementById(id)?.addEventListener('input', function() {
      const digits = this.value.replace(/[^0-9]/g, '').replace(/^0+(?=\d)/, '').slice(0, 15);
      this.value = digits ? new Intl.NumberFormat('vi-VN').format(Number(digits)) : '';
    }));

    // Date of birth: DD/MM/YYYY with automatic slashes while typing
    document.getElementById('dob')?.addEventListener('input', function() {
      let digits = this.value.replace(/[^0-9]/g, '').slice(0, 8);
      if (digits.length === 1 && Number(digits) > 3) digits = '0' + digits;
      else if (digits.length === 3 && Number(digits[2]) > 1) digits = digits.slice(0, 2) + '0' + digits.slice(2);
      const dd = digits.slice(0, 2), mm = digits.slice(2, 4), yyyy = digits.slice(4);
      let out = dd;
      if (mm) out += '/' + String(Math.min(12, Math.max(1, parseInt(mm, 10) || 1))).padStart(2, '0');
      if (yyyy) out += '/' + yyyy;
      this.value = out;
    });
    document.getElementById('dob')?.addEventListener('blur', function() {
      const digits = this.value.replace(/[^0-9]/g, '');
      if (digits.length === 3) this.value = digits.slice(0, 2) + '/0' + digits.slice(2) + '/';
      else if (digits.length === 6) this.value = digits.slice(0, 2) + '/' + digits.slice(2, 4) + '/19' + digits.slice(4);
      else if (digits.length === 7) this.value = digits.slice(0, 2) + '/' + digits.slice(2, 4) + '/20' + digits.slice(4);
    });

    // Linked card holder: automatic uppercase, as embossed on the card
    const linkHolderEl = document.getElementById('linkCardHolder');
    linkHolderEl?.addEventListener('input', function() {
      this.value = this.value.toUpperCase();
    });
    // Prefill card holder from applicant full name (uppercase, accents kept),
    // only while the holder field is empty or still untouched by manual edits.
    const fullNameEl = document.getElementById('fullName');
    let holderTouched = false;
    linkHolderEl?.addEventListener('input', function() { holderTouched = true; });
    fullNameEl?.addEventListener('input', function() {
      if (!linkHolderEl || holderTouched) return;
      linkHolderEl.value = this.value.trim().toUpperCase();
    });
    fullNameEl?.addEventListener('blur', function() {
      if (!linkHolderEl || holderTouched) return;
      linkHolderEl.value = this.value.trim().toUpperCase();
      if (linkHolderEl.value) validateField(linkHolderEl);
    });

    // Linked card dates: MM/YY with automatic slash while typing
    ['linkCardIssue', 'linkCardExpiry'].forEach(id => {
      document.getElementById(id)?.addEventListener('input', function() {
        let digits = this.value.replace(/[^0-9]/g, '').slice(0, 4);
        if (digits.length === 1 && Number(digits) > 1) digits = '0' + digits;
        if (digits.length > 2) {
          const mm = digits.slice(0, 2), yy = digits.slice(2);
          const month = Math.min(12, Math.max(1, parseInt(mm, 10) || 1));
          this.value = String(month).padStart(2, '0') + '/' + yy;
        } else {
          this.value = digits;
        }
      });
      document.getElementById(id)?.addEventListener('blur', function() {
        const digits = this.value.replace(/[^0-9]/g, '').slice(0, 4);
        if (digits.length === 3) this.value = digits.slice(0, 2) + '/0' + digits.slice(2);
        else if (digits.length === 4) {
          const month = Math.min(12, Math.max(1, parseInt(digits.slice(0, 2), 10) || 1));
          this.value = String(month).padStart(2, '0') + '/' + digits.slice(2);
        }
      });
    });

    // Copy permanent address to delivery address
    document.getElementById('copyHomeAddressBtn')?.addEventListener('click', function() {
      const permanentAddr = document.getElementById('address')?.value.trim() || '';
      const deliveryAddr = document.getElementById('deliveryAddress');
      if (!deliveryAddr) return;
      if (!permanentAddr) {
        showFieldError(deliveryAddr, 'Bạn chưa nhập địa chỉ thường trú ở Bước 2.');
        return;
      }
      deliveryAddr.value = permanentAddr;
      validateField(deliveryAddr);
    });

    // Real-time field validation
    form.querySelectorAll('input, select, textarea').forEach(field => {
      field.addEventListener('blur', function() {
        if (this.type === 'radio' || this.type === 'checkbox' || this.disabled) return;
        if (this.required || this.value.trim()) {
          validateField(this);
        }
      });
      field.addEventListener('input', function() {
        if (this.classList.contains('error')) {
          validateField(this);
        }
      });
      if (field.tagName === 'SELECT' || field.type === 'checkbox') {
        field.addEventListener('change', function() {
          if (this.type === 'checkbox') {
            if (this.id === 'agreeTerms' && this.checked) clearFieldError(this);
          } else if (this.required || this.classList.contains('error')) {
            validateField(this);
          }
        });
      }
    });

    // Progress steps clickable for completed steps (before submission)
    progressSteps.forEach((stepEl, index) => {
      stepEl.addEventListener('click', function() {
        const stepNum = index + 1;
        if (currentStep < 5 && stepNum < currentStep) {
          goToStep(stepNum, true);
        }
      });
    });

    // Form submit
    form.addEventListener('submit', handleSubmit);

    // Step 5 Error retry / restart buttons
    document.getElementById('retrySubmitBtn')?.addEventListener('click', function() {
      simulateErrorOnce = false;
      goToStep(4, true);
      handleSubmit(new Event('submit', { cancelable: true }));
    });
    document.getElementById('backToConfirmBtn')?.addEventListener('click', function() {
      goToStep(4, true);
    });
    document.getElementById('restartRegistrationBtn')?.addEventListener('click', function(e) {
      e.preventDefault();
      submissionState = { status: 'idle', errorReason: '' };
      simulateErrorOnce = false;

      // Full reset: clear every field back to defaults, then wipe validation state.
      form.reset();
      form.querySelectorAll('.error').forEach(f => {
        f.classList.remove('error');
        f.setAttribute('aria-invalid', 'false');
      });
      form.querySelectorAll('.form-error').forEach(el => { el.textContent = ''; });

      // Re-apply product-dependent rules (income required, link fields, step-3 copy).
      if (currentProduct) applyProduct(currentProduct, false);
      updateDeliveryUI();
      updateLinkUI();

      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = 'Gửi Hồ Sơ';
      }
      goToStep(1, true);
      const panel = document.getElementById('cardSwitcherPanel');
      panel?.classList.remove('hidden');
      document.getElementById('toggleCardSwitcher')?.setAttribute('aria-expanded', 'true');
    });

    // Terms & Privacy Policy Modal
    setupPolicyModal();
  }

  function setupPolicyModal() {
    const modal = document.getElementById('regPolicyModal');
    const titleEl = document.getElementById('regPolicyTitle');
    const bodyEl = document.getElementById('regPolicyBody');
    const closeBtns = modal?.querySelectorAll('[data-close-policy]');

    if (!modal || !titleEl || !bodyEl) return;

    const CONTENT = {
      terms: {
        title: 'Điều khoản sử dụng',
        html: `
          <p><strong>Lưu ý quan trọng:</strong> Vui lòng kiểm tra kỹ biểu phí, hạn mức và ưu đãi trước khi gửi hồ sơ. Thông tin chính thức được công bố tại hệ thống Vietcombank theo từng thời kỳ.</p>
          <h4>2. Trách nhiệm thông tin</h4>
          <p>Không nhập mật khẩu ngân hàng, mã PIN, mã CVV/CVC hay mã OTP trên biểu mẫu này. Vietcombank không bao giờ yêu cầu cung cấp OTP qua điện thoại hoặc tin nhắn.</p>
          <h4>3. Kênh đăng ký chính thức</h4>
          <p>Để mở thẻ thật, vui lòng sử dụng ứng dụng <strong>VCB Digibank</strong> chính thức hoặc liên hệ tổng đài <strong>1900 54 54 13</strong>.</p>
        `
      },
      privacy: {
        title: 'Chính sách bảo mật dữ liệu',
        html: `
          <p><strong>Cam kết xử lý dữ liệu của Vietcombank:</strong></p>
          <h4>1. Không lưu trữ dữ liệu nhạy cảm</h4>
          <p>Số CCCD/CMND, ngày sinh, thu nhập, địa chỉ, số điện thoại và email chỉ được giữ tạm trong bộ nhớ trang hiện tại để hiển thị bước Xác nhận.</p>
          <h4>2. Không ghi localStorage hoặc Console</h4>
          <p>Ứng dụng không ghi dữ liệu cá nhân vào <code>localStorage</code>, <code>sessionStorage</code>, cookie hay gửi ra máy chủ bên ngoài chưa xác minh.</p>
          <h4>3. Bảo vệ dữ liệu cá nhân</h4>
          <p>Thông tin cá nhân được kết nối bảo mật HTTPS/TLS, xác thực eKYC, mã hóa dữ liệu nhạy cảm, phân quyền truy cập và tuân thủ quy định bảo vệ dữ liệu cá nhân tại Việt Nam.</p>
        `
      }
    };

    function openPolicy(kind) {
      const data = CONTENT[kind] || CONTENT.terms;
      titleEl.textContent = data.title;
      bodyEl.innerHTML = data.html;
      modal._previouslyFocused = document.activeElement;
      modal.classList.remove('hidden');
      document.body.style.overflow = 'hidden';
      const firstBtn = modal.querySelector('[data-close-policy]');
      if (firstBtn) firstBtn.focus({ preventScroll: true });
    }

    function closePolicy() {
      modal.classList.add('hidden');
      document.body.style.overflow = '';
      if (modal._previouslyFocused && document.contains(modal._previouslyFocused)) {
        modal._previouslyFocused.focus({ preventScroll: true });
      }
    }

    document.querySelectorAll('[data-open-policy]').forEach(link => {
      link.setAttribute('tabindex', '0');
      link.setAttribute('role', 'button');
      link.addEventListener('click', function(e) {
        e.preventDefault();
        openPolicy(this.dataset.openPolicy);
      });
      link.addEventListener('keydown', function(e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openPolicy(this.dataset.openPolicy);
        }
      });
    });

    closeBtns?.forEach(btn => btn.addEventListener('click', closePolicy));
    modal.addEventListener('click', e => {
      if (e.target === modal) closePolicy();
    });
    document.addEventListener('keydown', e => {
      if (modal.classList.contains('hidden')) return;
      if (e.key === 'Escape') {
        closePolicy();
        return;
      }
      if (e.key !== 'Tab') return;
      const focusable = Array.from(modal.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')).filter(el => el.offsetParent !== null || el === document.activeElement);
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
    });
  }

  function focusFirstErrorInStep(stepNum) {
    const step = document.querySelector(`.form-step[data-step="${stepNum}"]`);
    const firstErr = step?.querySelector('.error, [aria-invalid="true"]');
    if (firstErr) {
      firstErr.focus();
      firstErr.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  function validateStep(stepNum) {
    const step = document.querySelector(`.form-step[data-step="${stepNum}"]`);
    if (!step) return true;

    const fields = step.querySelectorAll('input:not([disabled]), select:not([disabled]), textarea:not([disabled])');
    let isValid = true;

    fields.forEach(field => {
      if (field.type === 'hidden' || field.type === 'radio') return;
      if (field.type === 'checkbox') {
        if (field.id === 'agreeTerms' && !field.checked) {
          showFieldError(field, 'Vui lòng xác nhận đồng ý Điều khoản sử dụng và Chính sách bảo mật trước khi gửi.');
          isValid = false;
        }
        return;
      }
      if (field.required || field.value.trim()) {
        if (!validateField(field)) isValid = false;
      }
    });

    return isValid;
  }

  function validateField(field) {
    if (!field || field.disabled) return true;
    const rawValue = field.value.trim();
    let isValid = true;
    let errorMessage = '';

    // Required check
    if (field.hasAttribute('required') && !rawValue) {
      isValid = false;
      errorMessage = getFieldLabel(field) + ' là bắt buộc.';
    }

    // Full name minimum length & word structure
    if (isValid && field.id === 'fullName' && rawValue) {
      if (rawValue.length < 2 || !/[a-zA-ZÀ-ỹ]/.test(rawValue)) {
        isValid = false;
        errorMessage = 'Vui lòng nhập họ và tên hợp lệ.';
      }
    }

    // CCCD / ID format (12 digits, not all same digit)
    if (isValid && field.id === 'idNumber' && rawValue) {
      if (!/^[0-9]{12}$/.test(rawValue) || /^(\d)\1{11}$/.test(rawValue)) {
        isValid = false;
        errorMessage = 'Số CCCD phải gồm đúng 12 chữ số hợp lệ, không khoảng trắng.';
      }
    }

    // Optional company phone format
    if (isValid && field.id === 'companyPhone' && rawValue) {
      const normalized = rawValue.replace(/[\s().-]/g, '');
      if (!/^(\+84|0)[0-9]{7,11}$/.test(normalized)) {
        isValid = false;
        errorMessage = 'Số điện thoại công ty phải gồm 8–12 chữ số hợp lệ.';
      }
    }

    // Email format
    if (isValid && field.id === 'email' && rawValue) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(rawValue)) {
        isValid = false;
        errorMessage = 'Vui lòng nhập địa chỉ email hợp lệ.';
      }
    }

    // Vietnamese mobile phone (03/05/07/08/09 + 8 digits, spaces tolerated)
    if (isValid && field.id === 'phone' && rawValue) {
      const digits = rawValue.replace(/[^\d+]/g, '').replace(/^\+84/, '0');
      if (!/^0(3|5|7|8|9)\d{8}$/.test(digits)) {
        isValid = false;
        errorMessage = 'Số điện thoại di động không hợp lệ (VD: 09xx xxx xxx).';
      }
    }

    // Linked Vietcombank account number (9–19 digits)
    if (isValid && field.id === 'linkAccountNumber' && rawValue) {
      if (!/^[0-9]{9,19}$/.test(rawValue)) {
        isValid = false;
        errorMessage = 'Số tài khoản phải gồm 9–19 chữ số.';
      }
    }

    // Linked payment card number (16 digits)
    if (isValid && field.id === 'linkCardNumber' && rawValue) {
      if (!/^[0-9]{16}$/.test(rawValue.replace(/\s/g, ''))) {
        isValid = false;
        errorMessage = 'Số thẻ thanh toán phải gồm đúng 16 chữ số.';
      }
    }

    // Linked card issue date MM/YY (optional unless filled)
    if (isValid && field.id === 'linkCardIssue' && rawValue) {
      const m = rawValue.match(/^(0[1-9]|1[0-2])\/(\d{2})$/);
      if (!m) {
        isValid = false;
        errorMessage = 'Ngày phát hành phải đúng định dạng MM/YY.';
      }
    }

    // Linked card expiry MM/YY (required, not in the past)
    if (isValid && field.id === 'linkCardExpiry' && rawValue) {
      const m = rawValue.match(/^(0[1-9]|1[0-2])\/(\d{2})$/);
      if (!m) {
        isValid = false;
        errorMessage = 'Ngày hết hạn phải đúng định dạng MM/YY.';
      } else {
        const expiry = new Date(2000 + Number(m[2]), Number(m[1]), 0);
        const now = new Date();
        const currentMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        if (expiry < currentMonth) {
          isValid = false;
          errorMessage = 'Thẻ liên kết đã hết hạn.';
        }
      }
    }

    // Monthly income minimum (formatted value with thousand separators)
    if (isValid && field.id === 'monthlyIncome' && rawValue) {
      const digits = rawValue.replace(/[^0-9]/g, '');
      const amount = digits ? Number(digits) : NaN;
      const minIncome = currentProduct?.requireIncome ? (currentProduct.minIncome || 0) : 0;
      if (!Number.isFinite(amount) || amount <= 0) {
        isValid = false;
        errorMessage = 'Thu nhập hàng tháng phải là số lớn hơn 0.';
      } else if (minIncome > 0 && amount < minIncome) {
        isValid = false;
        errorMessage = `Thu nhập tối thiểu cho sản phẩm này là ${formatCurrency(minIncome)}.`;
      }
    }

    // Desired credit limit: optional, whole thousands of VND when provided
    if (isValid && field.id === 'desiredCreditLimit' && rawValue) {
      const digits = rawValue.replace(/[^0-9]/g, '');
      const amount = digits ? Number(digits) : NaN;
      if (!Number.isFinite(amount) || amount <= 0) {
        isValid = false;
        errorMessage = 'Hạn mức mong muốn phải là số lớn hơn 0.';
      } else if (amount % 1000 !== 0) {
        isValid = false;
        errorMessage = 'Hạn mức mong muốn phải là số tròn nghìn VNĐ.';
      }
    }

    // Address min length
    if (isValid && (field.id === 'address' || field.id === 'deliveryAddress') && rawValue) {
      if (rawValue.length < 10) {
        isValid = false;
        errorMessage = 'Vui lòng nhập địa chỉ chi tiết (tối thiểu 10 ký tự).';
      }
    }

    // ID issue place: dropdown of issuing authorities (optional, no free-text validation)
    if (isValid && field.id === 'idIssuePlace' && rawValue) {
      const allowed = [
        'Cục Cảnh sát đăng ký quản lý cư trú và dữ liệu quốc gia về dân cư',
        'Cục Cảnh sát quản lý hành chính về trật tự xã hội',
        'Bộ Công an'
      ];
      if (!allowed.includes(rawValue)) {
        isValid = false;
        errorMessage = 'Vui lòng chọn nơi cấp trong danh sách.';
      }
    }

    // Date of birth vs product minimum age
    if (isValid && field.id === 'dob' && rawValue) {
      const dob = parseDmyDate(rawValue);
      const today = new Date();
      const minAge = currentProduct?.minAge || 18;
      if (!dob) {
        isValid = false;
        errorMessage = 'Ngày sinh phải đủ định dạng DD/MM/YYYY.';
      } else if (dob > today) {
        isValid = false;
        errorMessage = 'Ngày sinh không hợp lệ.';
      } else {
        const age = calculateAge(dob, today);
        if (age < minAge) {
          isValid = false;
          errorMessage = `Sản phẩm ${currentProduct?.name || 'này'} yêu cầu chủ thẻ từ ${minAge} tuổi trở lên.`;
        } else if (age > 100) {
          isValid = false;
          errorMessage = 'Vui lòng kiểm tra lại năm sinh.';
        }
      }
    }

    // ID issue date validation (not future, and >= DOB + 14 years)
    if (isValid && field.id === 'idIssueDate' && rawValue) {
      const issueDate = parseIsoDate(rawValue);
      const today = new Date();
      if (!issueDate || issueDate > today) {
        isValid = false;
        errorMessage = 'Ngày cấp không thể ở trong tương lai.';
      } else {
        const dobVal = document.getElementById('dob')?.value;
        const dob = dobVal ? parseDmyDate(dobVal) : null;
        if (dob) {
          const minIssueDate = new Date(dob.getFullYear() + 14, dob.getMonth(), dob.getDate());
          if (issueDate < minIssueDate) {
            isValid = false;
            errorMessage = 'Ngày cấp giấy tờ phải sau ngày sinh tối thiểu 14 năm.';
          }
        }
      }
    }

    if (isValid) {
      clearFieldError(field);
    } else {
      showFieldError(field, errorMessage);
    }

    return isValid;
  }

  function parseDmyDate(str) {
    if (!/^\d{2}\/\d{2}\/\d{4}$/.test(str || '')) return null;
    const [d, m, y] = str.split('/').map(Number);
    const dt = new Date(y, m - 1, d);
    if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return null;
    return dt;
  }

  function dmyToIso(str) {
    const dt = parseDmyDate(str);
    if (!dt) return '';
    const pad = n => String(n).padStart(2, '0');
    return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;
  }

  function parseIsoDate(str) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(str)) return null;
    const [y, m, d] = str.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return null;
    return dt;
  }

  function calculateAge(dob, refDate) {
    let age = refDate.getFullYear() - dob.getFullYear();
    const monthDiff = refDate.getMonth() - dob.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && refDate.getDate() < dob.getDate())) {
      age--;
    }
    return age;
  }

  function getFieldLabel(field) {
    const label = document.querySelector(`label[for="${field.id}"]`);
    if (label) {
      return label.textContent.replace('*', '').trim();
    }
    return field.name || 'Trường này';
  }

  function showFieldError(field, message) {
    field.classList.add('error');
    field.setAttribute('aria-invalid', 'true');
    const group = field.closest('.form-group');
    const errorEl = group ? group.querySelector('.form-error') : field.parentElement?.querySelector('.form-error');
    if (errorEl) errorEl.textContent = message;
  }

  function clearFieldError(field) {
    field.classList.remove('error');
    field.setAttribute('aria-invalid', 'false');
    const group = field.closest('.form-group');
    const errorEl = group ? group.querySelector('.form-error') : field.parentElement?.querySelector('.form-error');
    if (errorEl) errorEl.textContent = '';
  }

  function goToStep(stepNum, shouldScroll = true) {
    if (stepNum < 1 || stepNum > totalSteps) return;

    steps.forEach(s => s.classList.remove('active'));
    const nextStepEl = document.querySelector(`.form-step[data-step="${stepNum}"]`);
    if (nextStepEl) nextStepEl.classList.add('active');

    currentStep = stepNum;
    updateProgress();

    if (stepNum === 4) {
      populateConfirmation();
    }
    if (stepNum === 5) {
      renderResultStep();
    }

    if (shouldScroll) {
      const anchor = document.querySelector('.registration-progress') || form;
      anchor?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function updateProgress() {
    const mobileCount = document.getElementById('progressMobileCount');
    const mobileTitle = document.getElementById('progressMobileTitle');
    if (mobileCount) mobileCount.textContent = `Bước ${currentStep} / ${totalSteps}`;
    if (mobileTitle) mobileTitle.textContent = STEP_TITLES[currentStep - 1] || '';

    progressSteps.forEach((stepEl, index) => {
      const stepNum = index + 1;
      const isCompleted = stepNum < currentStep || (currentStep === 5 && submissionState.status === 'submitted');
      const isActive = stepNum === currentStep;
      const numEl = stepEl.querySelector('.progress-step__number');

      stepEl.classList.toggle('active', isActive);
      stepEl.classList.toggle('completed', isCompleted);
      stepEl.setAttribute('aria-current', isActive ? 'step' : 'false');
      const clickable = currentStep < 5 && stepNum < currentStep;
      stepEl.dataset.clickable = String(clickable);
      if (clickable) {
        stepEl.setAttribute('tabindex', '0');
        stepEl.setAttribute('role', 'button');
      } else {
        stepEl.removeAttribute('tabindex');
        stepEl.removeAttribute('role');
      }

      if (numEl) {
        numEl.innerHTML = isCompleted && !isActive
          ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg>'
          : String(stepNum);
      }
    });
  }

  function populateConfirmation() {
    if (!confirmationContent) return;

    const formData = new FormData(form);
    const data = Object.fromEntries(formData.entries());

    const genderLabels = { male: 'Nam', female: 'Nữ', other: 'Khác' };
    const maritalLabels = {
      single: 'Độc thân',
      married: 'Đã kết hôn',
      divorced: 'Đã ly hôn',
      widowed: 'Khác'
    };
    const occupationLabels = OCCUPATION_LABELS;

    const branchSelectEl = document.getElementById('branchSelect');
    const selectedBranchLabel = branchSelectEl && branchSelectEl.selectedIndex > 0
      ? branchSelectEl.options[branchSelectEl.selectedIndex].text
      : data.branchSelect;
    const isBranch = (data.deliveryOption || 'home') === 'branch';
    const isCreditProduct = (currentProduct?.type || 'credit') === 'credit';

    const cardName = currentProduct?.name || data.cardName || 'Thẻ Vietcombank';
    const cardType = currentProduct?.typeLabel || 'Thẻ Vietcombank';
    const cardFee = currentProduct?.annualFee || 'Theo biểu phí tham khảo';

    const agreeTermsChecked = Boolean(document.getElementById('agreeTerms')?.checked);
    const agreeMarketingChecked = Boolean(document.getElementById('agreeMarketing')?.checked);

    confirmationContent.innerHTML = `
      <div class="confirmation-section">
        <div class="confirmation-section__head">
          <h3>1. Sản phẩm thẻ</h3>
          <button type="button" class="confirmation-edit-btn" data-edit-step="1">Chỉnh sửa</button>
        </div>
        <dl class="confirmation-dl">
          <dt>Tên thẻ</dt>
          <dd>${escapeHtml(cardName)}</dd>
          <dt>Loại thẻ</dt>
          <dd>${escapeHtml(cardType)}</dd>
          <dt>Phí năm (tham khảo)</dt>
          <dd>${escapeHtml(cardFee)}</dd>
        </dl>
      </div>

      <div class="confirmation-section">
        <div class="confirmation-section__head">
          <h3>2. Thông tin cá nhân &amp; Giấy tờ</h3>
          <button type="button" class="confirmation-edit-btn" data-edit-step="2" data-focus-id="fullName">Chỉnh sửa</button>
        </div>
        <dl class="confirmation-dl">
          <dt>Họ và tên</dt>
          <dd>${escapeHtml(data.fullName || 'Chưa cung cấp')}</dd>
          <dt>Ngày sinh</dt>
          <dd>${escapeHtml(formatDate(data.dob))}</dd>
          <dt>Giới tính</dt>
          <dd>${escapeHtml(genderLabels[data.gender] || 'Chưa chọn')}</dd>
          <dt>Hôn nhân</dt>
          <dd>${escapeHtml(maritalLabels[data.maritalStatus] || 'Độc thân')}</dd>
          <dt>Số CCCD</dt>
          <dd>${escapeHtml(maskIdNumber(data.idNumber))}</dd>
          <dt>Ngày cấp / Nơi cấp</dt>
          <dd>${escapeHtml(formatDate(data.idIssueDate))} — ${escapeHtml(data.idIssuePlace || 'Chưa cung cấp')}</dd>
          <dt>Địa chỉ thường trú</dt>
          <dd>${escapeHtml(data.address || 'Chưa cung cấp')}</dd>
        </dl>
      </div>

      <div class="confirmation-section">
        <div class="confirmation-section__head">
          <h3>3. Thông tin nghề nghiệp</h3>
          <button type="button" class="confirmation-edit-btn" data-edit-step="2" data-focus-id="occupation">Chỉnh sửa</button>
        </div>
        <dl class="confirmation-dl">
          <dt>Nghề nghiệp</dt>
          <dd>${escapeHtml(occupationLabels[data.occupation] || 'Chưa chọn')}</dd>
          ${data.companyName ? `<dt>Tên công ty/Tổ chức</dt>
          <dd>${escapeHtml(data.companyName)}</dd>` : ''}
          <dt>Thu nhập hàng tháng</dt>
          <dd>${escapeHtml(data.monthlyIncome ? formatCurrency(data.monthlyIncome) : (currentProduct?.requireIncome ? 'Chưa cung cấp' : 'Không bắt buộc'))}</dd>
          ${data.desiredCreditLimit ? `<dt>Hạn mức mong muốn</dt>
          <dd>${escapeHtml(formatCurrency(data.desiredCreditLimit))}</dd>` : ''}
          ${data.companyPhone ? `<dt>Điện thoại công ty</dt>
          <dd>${escapeHtml(data.companyPhone)}</dd>` : ''}
        </dl>
      </div>

      <div class="confirmation-section">
        <div class="confirmation-section__head">
          <h3>4. Thông tin liên hệ</h3>
          <button type="button" class="confirmation-edit-btn" data-edit-step="2" data-focus-id="phone">Chỉnh sửa</button>
        </div>
        <dl class="confirmation-dl">
          <dt>Số điện thoại</dt>
          <dd>${escapeHtml(data.phone || 'Chưa cung cấp')}</dd>
          <dt>Email</dt>
          <dd>${escapeHtml(data.email || 'Chưa cung cấp')}</dd>
        </dl>
      </div>

      <div class="confirmation-section">
        <div class="confirmation-section__head">
          <h3>5. Hình thức nhận thẻ</h3>
          <button type="button" class="confirmation-edit-btn" data-edit-step="2" data-focus-id="${isBranch ? 'branchSelect' : 'deliveryAddress'}">Chỉnh sửa</button>
        </div>
        <dl class="confirmation-dl">
          <dt>Phương thức</dt>
          <dd>${isBranch ? 'Nhận tại chi nhánh Vietcombank' : 'Giao tận nơi'}</dd>
          <dt>${isBranch ? 'Chi nhánh nhận thẻ' : 'Địa chỉ nhận thẻ'}</dt>
          <dd>${escapeHtml(isBranch ? (selectedBranchLabel || 'Chưa chọn chi nhánh') : (data.deliveryAddress || 'Chưa cung cấp'))}</dd>
        </dl>
      </div>

      <div class="confirmation-section">
        <div class="confirmation-section__head">
          <h3>6. Liên kết thanh toán</h3>
          <button type="button" class="confirmation-edit-btn" data-edit-step="3" data-focus-id="linkAccountNumber">Chỉnh sửa</button>
        </div>
        <dl class="confirmation-dl">
          <dt>Số tài khoản</dt>
          <dd>${escapeHtml(maskTail(data.linkAccountNumber))}</dd>
          ${isCreditProduct ? `<dt>Số thẻ thanh toán</dt>
          <dd>${escapeHtml(maskTail(data.linkCardNumber))}</dd>
          <dt>Trích nợ tự động</dt>
          <dd>${data.autoDebitRate === 'minimum' ? 'Thanh toán tối thiểu (5%)' : 'Thanh toán toàn bộ dư nợ (100%)'}</dd>` : ''}
        </dl>
      </div>

      <div class="confirmation-section">
        <div class="confirmation-section__head">
          <h3>7. Điều khoản và chính sách</h3>
        </div>
        <dl class="confirmation-dl">
          <dt>Điều khoản &amp; Bảo mật</dt>
          <dd>${agreeTermsChecked ? 'Đã xác nhận bên dưới' : 'Chưa xác nhận (bắt buộc bên dưới)'}</dd>
          <dt>Nhận tin ưu đãi</dt>
          <dd>${agreeMarketingChecked ? 'Có đăng ký' : 'Không đăng ký (tùy chọn)'}</dd>
        </dl>
      </div>
    `;

    confirmationContent.querySelectorAll('[data-edit-step]').forEach(btn => {
      btn.addEventListener('click', function() {
        const targetStep = parseInt(this.dataset.editStep, 10);
        const focusId = this.dataset.focusId;
        goToStep(targetStep, true);
        if (focusId) {
          setTimeout(() => {
            document.getElementById(focusId)?.focus();
          }, 120);
        }
      });
    });
  }

  function collectApplicationPayload() {
    const data = Object.fromEntries(new FormData(form).entries());
    const isBranch = (data.deliveryOption || 'home') === 'branch';
    const productSlug = (currentProduct?.slug || currentProduct?.id || '').replace(/^vcb-/, '');
    const occupationLabels = OCCUPATION_LABELS;
    const employmentInfo = [
      data.occupation ? `Nghề nghiệp: ${occupationLabels[data.occupation] || data.occupation}` : '',
      data.gender ? `Giới tính: ${data.gender === 'male' ? 'Nam' : data.gender === 'female' ? 'Nữ' : 'Khác'}` : '',
      data.idIssuePlace ? `Nơi cấp CCCD: ${data.idIssuePlace}` : '',
      data.maritalStatus ? `Tình trạng hôn nhân: ${data.maritalStatus}` : ''
    ].filter(Boolean).join(' · ');
    const income = parseInt((data.monthlyIncome || '').toString().replace(/[^0-9]/g, ''), 10);
    const desiredLimitRaw = parseInt((data.desiredCreditLimit || '').toString().replace(/[^0-9]/g, ''), 10);
    const desiredCreditLimit = Number.isFinite(desiredLimitRaw) && desiredLimitRaw > 0 ? desiredLimitRaw : undefined;
    return {
      cardProductId: productSlug,
      fullName: (data.fullName || '').trim(),
      dateOfBirth: dmyToIso(data.dob || '') || (data.dob || ''),
      cccd: (data.idNumber || '').replace(/\s/g, ''),
      phone: (data.phone || '').replace(/[^0-9+]/g, '').replace(/^\+84/, '0'),
      email: (data.email || '').trim(),
      address: (isBranch ? (data.branchSelect || data.address || '') : (data.deliveryAddress || data.address || '')).trim(),
      monthlyIncome: Number.isFinite(income) && income > 0 ? income : undefined,
      desiredCreditLimit,
      employmentInfo: employmentInfo || undefined,
      branchCode: isBranch ? (data.branchSelect || undefined) : undefined,
      applicationDetails: {
        dob: data.dob || '', gender: data.gender || '', maritalStatus: data.maritalStatus || '',
        idIssueDate: data.idIssueDate || '', idIssuePlace: data.idIssuePlace || '',
        permanentAddress: (data.address || '').trim(),
        occupation: data.occupation || '', companyName: (data.companyName || '').trim(),
        companyPhone: (data.companyPhone || '').trim(),
        deliveryOption: (data.deliveryOption || 'home'), deliveryAddress: (data.deliveryAddress || '').trim(),
        branchSelect: isBranch ? (data.branchSelect || '') : '',
        linkAccountNumber: (data.linkAccountNumber || '').replace(/[^0-9]/g, ''),
        linkCardNumber: (data.linkCardNumber || '').replace(/[^0-9]/g, ''),
        linkCardHolder: (data.linkCardHolder || '').trim(),
        linkCardIssue: (data.linkCardIssue || '').trim(), linkCardExpiry: (data.linkCardExpiry || '').trim(),
        autoDebitRate: data.autoDebitRate || '',
        agreeMarketing: data.agreeMarketing === 'on' || data.agreeMarketing === true || data.agreeMarketing === 'true'
      }
    };
  }

  async function handleSubmit(e) {
    e.preventDefault();

    // Ensure all steps remain valid before sending
    if (!validateStep(2)) {
      goToStep(2, true);
      focusFirstErrorInStep(2);
      return;
    }
    if (!validateStep(3)) {
      goToStep(3, true);
      focusFirstErrorInStep(3);
      return;
    }
    if (!validateStep(4)) {
      focusFirstErrorInStep(4);
      return;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<span class="spinner" aria-hidden="true"></span> Đang gửi hồ sơ...';
    }

    const cardName = currentProduct?.name || form.querySelector('input[name="cardName"]')?.value || 'Thẻ Vietcombank';

    if (simulateErrorOnce) {
      await new Promise(resolve => setTimeout(resolve, 400));
      submissionState = {
        status: 'error',
        errorReason: 'Không thể gửi hồ sơ lúc này. Vui lòng thử lại sau ít phút.'
      };
    } else {
      // Gửi hồ sơ thật lên backend để cấp mã tham chiếu VCB-xxxxxx
      try {
        const payload = collectApplicationPayload();
        const resp = await fetch((window.VCB_API_BASE || 'http://localhost:3000/api') + '/cards/apply', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const json = await resp.json().catch(() => ({}));
        if (!resp.ok || !json.success) {
          throw new Error(json.message || 'Không gửi được hồ sơ. Vui lòng thử lại.');
        }
        submissionState = {
          status: 'submitted',
          errorReason: '',
          referenceId: json.data?.referenceId || '',
          submittedAt: json.data?.submittedAt || ''
        };
      } catch (err) {
        submissionState = {
          status: 'error',
          errorReason: err.message || 'Không kết nối được máy chủ. Vui lòng thử lại sau.'
        };
      }
    }

    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = 'Gửi Hồ Sơ';
    }

    goToStep(5, true);
    const resultCardNameEl = document.getElementById('resultCardName');
    if (resultCardNameEl) resultCardNameEl.textContent = cardName;
  }

  function renderResultStep() {
    const successEl = document.getElementById('resultSuccess');
    const errorEl = document.getElementById('resultError');
    const badgeEl = document.getElementById('resultModeBadge');
    const titleEl = document.getElementById('resultSuccessTitle');
    const leadEl = document.getElementById('resultSuccessLead');
    const appIdLabelEl = document.getElementById('resultStatusLabel');
    const appIdEl = document.getElementById('resultStatus');
    const resultDataStatusEl = document.getElementById('resultDataStatus');
    const cardNameEl = document.getElementById('resultCardName');
    const errorReasonEl = document.getElementById('resultErrorReason');
    const retryBtn = document.getElementById('retrySubmitBtn');

    const cardName = currentProduct?.name || form.querySelector('input[name="cardName"]')?.value || 'Thẻ Vietcombank';
    if (cardNameEl) cardNameEl.textContent = cardName;

    if (submissionState.status === 'submitted') {
      successEl?.classList.remove('hidden');
      errorEl?.classList.add('hidden');
      if (badgeEl) {
        badgeEl.className = 'result-badge result-badge--verified';
        badgeEl.textContent = 'Hồ sơ đã được tiếp nhận';
      }
      if (titleEl) titleEl.textContent = 'Đăng ký mở thẻ thành công';
      if (leadEl) {
        leadEl.innerHTML = `Cảm ơn Quý khách! Hồ sơ đăng ký thẻ <strong id="resultCardName">${escapeHtml(cardName)}</strong> đã được ghi nhận. Vietcombank sẽ tiến hành xét duyệt và liên hệ Quý khách trong vòng 03 ngày làm việc.`;
      }
      if (appIdLabelEl) appIdLabelEl.textContent = 'Mã hồ sơ';
      if (appIdEl) appIdEl.textContent = submissionState.referenceId || 'Đang cấp mã';
      if (resultDataStatusEl) resultDataStatusEl.textContent = 'Trạng thái: Đã tiếp nhận — đang xét duyệt';
      return;
    }

    // Error or unsubmitted state: NEVER show fake success or fake application ID
    successEl?.classList.add('hidden');
    errorEl?.classList.remove('hidden');
    if (errorReasonEl) {
      errorReasonEl.textContent = submissionState.status === 'error'
        ? submissionState.errorReason
        : 'Hồ sơ chưa được gửi. Vui lòng kiểm tra lại thông tin và thực hiện gửi lại.';
    }
    if (retryBtn) {
      retryBtn.classList.toggle('hidden', submissionState.status !== 'error');
    }
  }

  function getTierLabel(tier) {
    const labels = { premium: 'Cao cấp', standard: 'Tiêu chuẩn', basic: 'Cơ bản' };
    return labels[tier] || 'Tiêu chuẩn';
  }

  function formatDate(dateStr) {
    if (!dateStr) return 'Chưa cung cấp';
    const parsed = parseIsoDate(dateStr);
    if (!parsed) return dateStr;
    return parsed.toLocaleDateString('vi-VN');
  }

  function formatCurrency(str) {
    if (str === undefined || str === null || str === '') return 'Chưa cung cấp';
    const num = parseFloat(String(str).replace(/[^0-9.]/g, ''));
    if (isNaN(num)) return String(str);
    return new Intl.NumberFormat('vi-VN').format(num) + ' VNĐ';
  }

  function maskIdNumber(id) {
    if (!id) return 'Chưa cung cấp';
    if (id.length <= 6) return '******';
    return id.slice(0, 3) + '******' + id.slice(-3);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
