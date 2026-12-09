// =========================================
// VIETCOMBANK CARD REGISTRATION - JAVASCRIPT
// Quy trình đăng ký thẻ 5 bước đồng bộ & kiểm tra dữ liệu
// Lưu ý bảo mật: Không lưu CCCD, ngày sinh, thu nhập hay thông tin cá nhân vào storage/log.
// =========================================

(function() {
  'use strict';

  const CARDS_DATA = window.CARDS_DATA || [];
  const STEP_TITLES = [
    'Chọn thẻ',
    'Thông tin cá nhân',
    'Thông tin liên hệ',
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
    other: 'Khác'
  };

  const CHECK_ICON_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg>';

  const form = document.getElementById('registrationForm');
  const steps = document.querySelectorAll('.form-step');
  const progressSteps = document.querySelectorAll('.progress-step');
  const submitBtn = document.getElementById('submitBtn');
  const confirmationContent = document.getElementById('confirmationContent');

  let currentStep = 1;
  const totalSteps = 5;
  let currentProduct = null;
  let submissionState = {
    status: 'idle', // 'idle' | 'demo_submitted' | 'backend_submitted' | 'error'
    referenceId: '',
    receivedAt: '',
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
    if (!path) return '/assets/images/cards/visa-classic.svg';
    return path.startsWith('/') ? path : '/' + path;
  }

  function init() {
    if (!form) return;
    currentProduct = resolveInitialProduct();
    renderCardSwitcher();
    if (currentProduct) {
      applyProduct(currentProduct, false);
    }
    configureDateBounds();
    updateDeliveryUI();
    bindEvents();
    goToStep(1, false);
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
      metaDesc.setAttribute('content', `Đăng ký ${product.name} (${product.typeLabel || 'Thẻ Vietcombank'}) trực tuyến - Bản mô phỏng giao diện.`);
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
      summaryPromo.textContent = product.promo || 'Ưu đãi tham khảo (Demo)';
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
        { label: 'Phí thường niên (tham khảo)', value: product.annualFee },
        { label: 'Ưu đãi mở thẻ (demo)', value: product.promo }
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
    if (dobInput) {
      const today = new Date();
      const maxDob = new Date(today.getFullYear() - minAge, today.getMonth(), today.getDate());
      dobInput.max = maxDob.toISOString().split('T')[0];
      if (dobInput.value) validateField(dobInput);
    }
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
      submissionState = { status: 'idle', referenceId: '', receivedAt: '', errorReason: '' };
      const agreeTerms = document.getElementById('agreeTerms');
      if (agreeTerms) agreeTerms.checked = false;
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = 'Gửi đăng ký';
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
        title: 'Điều khoản sử dụng (Phiên bản Demo)',
        html: `
          <p><strong>Lưu ý quan trọng:</strong> Trang đăng ký này là mô phỏng giao diện chạy cục bộ trên trình duyệt, <strong>không phải kênh đăng ký thẻ chính thức của Vietcombank</strong>.</p>
          <h4>1. Phạm vi mô phỏng</h4>
          <p>Các thông tin biểu phí, ưu đãi, hạn mức và thời gian xử lý hiển thị chỉ phục vụ kiểm thử trải nghiệm người dùng (UI/UX).</p>
          <h4>2. Trách nhiệm thông tin</h4>
          <p>Không nhập mật khẩu ngân hàng, mã PIN, mã CVV/CVC hay mã OTP thật trên giao diện thử nghiệm này.</p>
          <h4>3. Kênh đăng ký chính thức</h4>
          <p>Để mở thẻ thật, vui lòng sử dụng ứng dụng <strong>VCB Digibank</strong> chính thức hoặc liên hệ tổng đài <strong>1900 54 54 13</strong>.</p>
        `
      },
      privacy: {
        title: 'Chính sách bảo mật dữ liệu (Phiên bản Demo)',
        html: `
          <p><strong>Cam kết xử lý dữ liệu trong bản Demo:</strong></p>
          <h4>1. Không lưu trữ dữ liệu nhạy cảm</h4>
          <p>Số CCCD/CMND, ngày sinh, thu nhập, địa chỉ, số điện thoại và email chỉ được giữ tạm trong bộ nhớ trang hiện tại để hiển thị bước Xác nhận.</p>
          <h4>2. Không ghi localStorage hoặc Console</h4>
          <p>Ứng dụng không ghi dữ liệu cá nhân vào <code>localStorage</code>, <code>sessionStorage</code>, cookie hay gửi ra máy chủ bên ngoài chưa xác minh.</p>
          <h4>3. Yêu cầu khi triển khai thực tế</h4>
          <p>Khi tích hợp backend chính thức cần kết nối HTTPS/TLS, xác thực eKYC, mã hóa dữ liệu nhạy cảm, phân quyền truy cập và tuân thủ quy định bảo vệ dữ liệu cá nhân.</p>
        `
      }
    };

    function openPolicy(kind) {
      const data = CONTENT[kind] || CONTENT.terms;
      titleEl.textContent = data.title;
      bodyEl.innerHTML = data.html;
      modal.classList.remove('hidden');
      document.body.style.overflow = 'hidden';
    }

    function closePolicy() {
      modal.classList.add('hidden');
      document.body.style.overflow = '';
    }

    document.querySelectorAll('[data-open-policy]').forEach(link => {
      link.addEventListener('click', function(e) {
        e.preventDefault();
        openPolicy(this.dataset.openPolicy);
      });
    });

    closeBtns?.forEach(btn => btn.addEventListener('click', closePolicy));
    modal.addEventListener('click', e => {
      if (e.target === modal) closePolicy();
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !modal.classList.contains('hidden')) {
        closePolicy();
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

    // Vietnamese mobile phone format
    if (isValid && field.id === 'phone' && rawValue) {
      const normalizedPhone = rawValue.replace(/[\s.-]/g, '');
      if (!/^(0|\+84)(3|5|7|8|9)[0-9]{8}$/.test(normalizedPhone)) {
        isValid = false;
        errorMessage = 'Số điện thoại di động Việt Nam không hợp lệ (VD: 0901234567 hoặc +84901234567).';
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
    if (isValid && field.type === 'email' && rawValue) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(rawValue)) {
        isValid = false;
        errorMessage = 'Email không đúng định dạng (VD: ten@domain.com).';
      }
    }

    // Address min length
    if (isValid && (field.id === 'address' || field.id === 'deliveryAddress') && rawValue) {
      if (rawValue.length < 10) {
        isValid = false;
        errorMessage = 'Vui lòng nhập địa chỉ chi tiết (tối thiểu 10 ký tự).';
      }
    }

    // ID issue place min length
    if (isValid && field.id === 'idIssuePlace' && rawValue) {
      if (rawValue.length < 3) {
        isValid = false;
        errorMessage = 'Vui lòng nhập đầy đủ nơi cấp giấy tờ.';
      }
    }

    // Date of birth vs product minimum age
    if (isValid && field.id === 'dob' && rawValue) {
      const dob = parseIsoDate(rawValue);
      const today = new Date();
      const minAge = currentProduct?.minAge || 18;
      if (!dob || dob > today) {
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
        const dob = dobVal ? parseIsoDate(dobVal) : null;
        if (dob) {
          const minIssueDate = new Date(dob.getFullYear() + 14, dob.getMonth(), dob.getDate());
          if (issueDate < minIssueDate) {
            isValid = false;
            errorMessage = 'Ngày cấp giấy tờ phải sau ngày sinh tối thiểu 14 năm.';
          }
        }
      }
    }

    // Monthly income check against product rule
    if (isValid && field.type === 'number' && rawValue) {
      const val = parseFloat(rawValue);
      const minVal = currentProduct?.requireIncome ? (currentProduct.minIncome || 1000000) : 0;
      if (isNaN(val) || val < minVal) {
        isValid = false;
        errorMessage = currentProduct?.requireIncome
          ? `Thu nhập tham khảo cho ${currentProduct.name} tối thiểu ${formatCurrency(minVal)}.`
          : 'Thu nhập phải là số không âm.';
      }
    }

    if (isValid) {
      clearFieldError(field);
    } else {
      showFieldError(field, errorMessage);
    }

    return isValid;
  }

  function normalizePhoneForApi(phone) {
    let normalized = String(phone || '').replace(/[\s().-]/g, '');
    if (normalized.startsWith('+84')) normalized = '0' + normalized.slice(3);
    return normalized;
  }

  function buildEmploymentInfo(formData) {
    const occupation = formData.get('occupation') || '';
    const occupationLabel = OCCUPATION_LABELS[occupation] || occupation;
    const parts = [
      occupationLabel,
      String(formData.get('companyName') || '').trim(),
      String(formData.get('companyPhone') || '').trim()
    ].filter(Boolean);
    return parts.length ? parts.join(' - ').slice(0, 500) : '';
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
      const isCompleted = stepNum < currentStep || (currentStep === 5 && (submissionState.status === 'demo_submitted' || submissionState.status === 'backend_submitted'));
      const isActive = stepNum === currentStep;
      const numEl = stepEl.querySelector('.progress-step__number');

      stepEl.classList.toggle('active', isActive);
      stepEl.classList.toggle('completed', isCompleted);
      stepEl.setAttribute('aria-current', isActive ? 'step' : 'false');
      stepEl.dataset.clickable = String(currentStep < 5 && stepNum < currentStep);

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
          <dt>Tên công ty/Tổ chức</dt>
          <dd>${escapeHtml(data.companyName || 'Chưa cung cấp')}</dd>
          <dt>Thu nhập hàng tháng</dt>
          <dd>${escapeHtml(data.monthlyIncome ? formatCurrency(data.monthlyIncome) : (currentProduct?.requireIncome ? 'Chưa cung cấp' : 'Không bắt buộc'))}</dd>
          <dt>Điện thoại công ty</dt>
          <dd>${escapeHtml(data.companyPhone || 'Chưa cung cấp')}</dd>
        </dl>
      </div>

      <div class="confirmation-section">
        <div class="confirmation-section__head">
          <h3>4. Thông tin liên hệ</h3>
          <button type="button" class="confirmation-edit-btn" data-edit-step="3" data-focus-id="phone">Chỉnh sửa</button>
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
          <button type="button" class="confirmation-edit-btn" data-edit-step="3" data-focus-id="${isBranch ? 'branchSelect' : 'deliveryAddress'}">Chỉnh sửa</button>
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
          <h3>6. Điều khoản và chính sách</h3>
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

    // Card application requires an authenticated session
    if (window.VCB && window.VCB.api && window.VCB.api.isLoggedIn && !window.VCB.api.isLoggedIn()) {
      const next = encodeURIComponent(window.location.pathname + window.location.search);
      window.location.href = `/pages/auth/login.html?next=${next}`;
      return;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<span class="spinner" aria-hidden="true"></span> Đang gửi...';
    }

    const endpoint = (form.dataset.apiEndpoint || '').trim();
    const cardName = currentProduct?.name || form.querySelector('input[name="cardName"]')?.value || 'Thẻ Vietcombank';

    if (simulateErrorOnce) {
      await new Promise(resolve => setTimeout(resolve, 400));
      submissionState = {
        status: 'error',
        referenceId: '',
        receivedAt: '',
        errorReason: 'Không thể kết nối máy chủ tiếp nhận hồ sơ (mô phỏng trạng thái lỗi gửi).'
      };
    } else if (window.VCB && window.VCB.api && window.VCB.api.cards) {
      // Use API client for real backend submission
      try {
        const formData = new FormData(form);
        const incomeRaw = String(formData.get('monthlyIncome') || '').trim();
        const payload = {
          cardProductId: currentProduct?.id || formData.get('cardId'),
          fullName: formData.get('fullName'),
          dateOfBirth: formData.get('dob'),
          cccd: String(formData.get('idNumber') || '').replace(/\s/g, ''),
          phone: normalizePhoneForApi(formData.get('phone')),
          email: formData.get('email'),
          address: formData.get('address')
        };
        if (incomeRaw !== '') {
          const incomeNum = Number(incomeRaw);
          if (Number.isFinite(incomeNum)) payload.monthlyIncome = incomeNum;
        }
        const employmentInfo = buildEmploymentInfo(formData);
        if (employmentInfo) payload.employmentInfo = employmentInfo;
        if (formData.get('deliveryOption') === 'branch' && formData.get('branchSelect')) {
          payload.branchCode = formData.get('branchSelect');
        }

        const response = await window.VCB.api.cards.applyForCard(payload);
        if (response.success) {
          submissionState = {
            status: 'backend_submitted',
            referenceId: response.data.referenceId || response.data.applicationId,
            receivedAt: new Date().toLocaleString('vi-VN'),
            errorReason: ''
          };
        } else {
          throw new Error(response.message || 'Đăng ký thẻ thất bại');
        }
      } catch (err) {
        submissionState = {
          status: 'error',
          referenceId: '',
          receivedAt: '',
          errorReason: err && err.message ? err.message : 'Không thể kết nối máy chủ tiếp nhận hồ sơ.'
        };
      }
    } else {
      // Demo fallback when API not available
      await new Promise(resolve => setTimeout(resolve, 600));
      submissionState = {
        status: 'demo_submitted',
        referenceId: 'DEMO-SIM-' + Date.now().toString().slice(-6),
        receivedAt: new Date().toLocaleString('vi-VN'),
        errorReason: ''
      };
    }

    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = 'Gửi đăng ký';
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
    const appIdLabelEl = document.getElementById('resultAppIdLabel');
    const appIdEl = document.getElementById('applicationId');
    const receivedAtEl = document.getElementById('resultReceivedAt');
    const cardNameEl = document.getElementById('resultCardName');
    const errorReasonEl = document.getElementById('resultErrorReason');
    const retryBtn = document.getElementById('retrySubmitBtn');

    const cardName = currentProduct?.name || form.querySelector('input[name="cardName"]')?.value || 'Thẻ Vietcombank';
    if (cardNameEl) cardNameEl.textContent = cardName;

    if (submissionState.status === 'backend_submitted') {
      successEl?.classList.remove('hidden');
      errorEl?.classList.add('hidden');
      if (badgeEl) {
        badgeEl.className = 'result-badge result-badge--verified';
        badgeEl.textContent = 'Đã tiếp nhận từ hệ thống xử lý';
      }
      if (titleEl) titleEl.textContent = 'Hồ sơ đã được tiếp nhận!';
      if (leadEl) leadEl.innerHTML = `Yêu cầu mở thẻ <strong id="resultCardName">${escapeHtml(cardName)}</strong> đã được ghi nhận.`;
      if (appIdLabelEl) appIdLabelEl.textContent = 'Mã hồ sơ';
      if (appIdEl) appIdEl.textContent = submissionState.referenceId;
      if (receivedAtEl) receivedAtEl.textContent = submissionState.receivedAt;
      return;
    }

    if (submissionState.status === 'demo_submitted') {
      successEl?.classList.remove('hidden');
      errorEl?.classList.add('hidden');
      if (badgeEl) {
        badgeEl.className = 'result-badge result-badge--demo';
        badgeEl.textContent = 'Chế độ Demo mô phỏng — Chưa có kết nối Backend thật';
      }
      if (titleEl) titleEl.textContent = 'Hoàn tất mô phỏng quy trình đăng ký (Demo)';
      if (leadEl) {
        leadEl.innerHTML = `Bạn đã hoàn thành quy trình thử nghiệm giao diện cho thẻ <strong id="resultCardName">${escapeHtml(cardName)}</strong>. Đây là bản mô phỏng chạy cục bộ, <strong>không phải hồ sơ đăng ký ngân hàng thật</strong>.`;
      }
      if (appIdLabelEl) appIdLabelEl.textContent = 'Mã tham chiếu thử nghiệm (Demo)';
      if (appIdEl) appIdEl.textContent = submissionState.referenceId;
      if (receivedAtEl) receivedAtEl.textContent = submissionState.receivedAt;
      return;
    }

    // Error or unsubmitted state: NEVER show fake success or fake application ID
    successEl?.classList.add('hidden');
    errorEl?.classList.remove('hidden');
    if (errorReasonEl) {
      errorReasonEl.textContent = submissionState.status === 'error'
        ? submissionState.errorReason
        : 'Hồ sơ chưa được gửi hoặc chưa có xác nhận tiếp nhận từ máy chủ.';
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
    const num = parseFloat(str);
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
