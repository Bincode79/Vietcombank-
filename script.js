// =========================================
// VIETCOMBANK - SHARED & DASHBOARD SCRIPT
// Xử lý menu mobile, slider, tìm kiếm, login, dashboard
// =========================================

(function() {
  'use strict';

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // ---------- 1. Mobile Navigation Drawer ----------
  const menuToggle = document.getElementById('menuToggle');
  const mobileMenu = document.getElementById('mobileMenu');
  const mobileMenuClose = document.getElementById('mobileMenuClose');
  const mobileMenuOverlay = document.getElementById('mobileMenuOverlay');

  if (menuToggle && mobileMenu) {
    function openMobileMenu() {
      mobileMenu.hidden = false;
      if (mobileMenuOverlay) mobileMenuOverlay.hidden = false;
      requestAnimationFrame(() => {
        mobileMenu.classList.add('open');
        if (mobileMenuOverlay) mobileMenuOverlay.classList.add('active');
      });
      menuToggle.setAttribute('aria-expanded', 'true');
      document.body.style.overflow = 'hidden';
    }

    function closeMobileMenu() {
      mobileMenu.classList.remove('open');
      if (mobileMenuOverlay) mobileMenuOverlay.classList.remove('active');
      menuToggle.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
      setTimeout(() => {
        if (!mobileMenu.classList.contains('open')) {
          mobileMenu.hidden = true;
          if (mobileMenuOverlay) mobileMenuOverlay.hidden = true;
        }
      }, 250);
    }

    menuToggle.addEventListener('click', function(e) {
      e.preventDefault();
      if (mobileMenu.classList.contains('open')) closeMobileMenu();
      else openMobileMenu();
    });

    mobileMenuClose?.addEventListener('click', closeMobileMenu);
    mobileMenuOverlay?.addEventListener('click', closeMobileMenu);

    mobileMenu.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', closeMobileMenu);
    });

    document.addEventListener('keydown', function(e) {
      if (e.key === 'Escape' && mobileMenu.classList.contains('open')) {
        closeMobileMenu();
      }
    });

    window.addEventListener('resize', function() {
      if (window.innerWidth > 992 && mobileMenu.classList.contains('open')) {
        closeMobileMenu();
      }
    });
  }

  // ---------- 2. Language Selector ----------
  const langSelector = document.getElementById('languageSelector');
  if (langSelector) {
    const toggle = langSelector.querySelector('.language-selector__toggle');
    const options = langSelector.querySelector('.language-selector__options');

    toggle?.addEventListener('click', function(e) {
      e.stopPropagation();
      const isExpanded = this.getAttribute('aria-expanded') === 'true';
      this.setAttribute('aria-expanded', String(!isExpanded));
      langSelector.classList.toggle('open', !isExpanded);
    });

    options?.querySelectorAll('a[data-lang]').forEach(link => {
      link.addEventListener('click', function(e) {
        e.preventDefault();
        const lang = this.dataset.lang;
        const toggleLabel = toggle?.querySelector('span');
        const toggleImg = toggle?.querySelector('img');
        const chosenImg = this.querySelector('img');
        if (toggleLabel) toggleLabel.textContent = lang.toUpperCase();
        if (toggleImg && chosenImg) {
          toggleImg.src = chosenImg.getAttribute('src');
          toggleImg.alt = chosenImg.alt;
        }
        options.querySelectorAll('li').forEach(li => li.setAttribute('aria-selected', 'false'));
        this.parentElement?.setAttribute('aria-selected', 'true');
        langSelector.classList.remove('open');
        toggle?.setAttribute('aria-expanded', 'false');
      });
    });

    document.addEventListener('click', function() {
      langSelector.classList.remove('open');
      toggle?.setAttribute('aria-expanded', 'false');
    });
  }

  // ---------- 3. Hero Slider ----------
  const heroSlider = document.getElementById('heroSlider');
  if (heroSlider) {
    const slides = Array.from(heroSlider.querySelectorAll('.hero__slide'));
    const prevBtn = heroSlider.querySelector('.hero__prev');
    const nextBtn = heroSlider.querySelector('.hero__next');
    const dots = Array.from(heroSlider.querySelectorAll('.hero__dots button[data-slide]'));
    let currentIndex = 0;

    function showSlide(index) {
      if (!slides.length) return;
      currentIndex = (index + slides.length) % slides.length;
      slides.forEach((slide, i) => slide.classList.toggle('active', i === currentIndex));
      dots.forEach((dot, i) => {
        dot.classList.toggle('active', i === currentIndex);
        dot.setAttribute('aria-selected', String(i === currentIndex));
      });
      if (prevBtn) prevBtn.disabled = currentIndex === 0;
      if (nextBtn) nextBtn.disabled = currentIndex === slides.length - 1;
    }

    prevBtn?.addEventListener('click', () => showSlide(currentIndex - 1));
    nextBtn?.addEventListener('click', () => showSlide(currentIndex + 1));
    dots.forEach(dot => {
      dot.addEventListener('click', function() {
        showSlide(parseInt(this.dataset.slide, 10));
      });
    });

    showSlide(0);
  }

  // ---------- 4. Dynamic Time Greeting ----------
  const greetingTitle = document.getElementById('greetingTitle');
  const greetingSubtitle = document.getElementById('greetingSubtitle');
  if (greetingTitle) {
    const hour = new Date().getHours();
    let greeting = 'Chào buổi sáng';
    let subtitle = 'Quý khách đang tìm kiếm gì hôm nay?';
    if (hour >= 11 && hour < 13) {
      greeting = 'Chào buổi trưa';
      subtitle = 'Chúc Quý khách bữa trưa ngon miệng!';
    } else if (hour >= 13 && hour < 18) {
      greeting = 'Chào buổi chiều';
      subtitle = 'Quý khách cần hỗ trợ sản phẩm thẻ hay ngân hàng số?';
    } else if (hour >= 18 || hour < 5) {
      greeting = 'Chào buổi tối';
      subtitle = 'VCB Digibank luôn sẵn sàng phục vụ Quý khách 24/7.';
    }
    greetingTitle.textContent = greeting;
    if (greetingSubtitle) greetingSubtitle.textContent = subtitle;
  }

  // ---------- 5. Homepage Search ----------
  const homeSearchInput = document.getElementById('homeSearch');
  const homeSearchBtn = document.querySelector('.search-box__btn');
  if (homeSearchInput) {
    function runHomeSearch(shouldScroll) {
      const q = homeSearchInput.value.trim();
      if (typeof window.filterCardsByQuery === 'function') {
        window.filterCardsByQuery(q);
      }
      if (shouldScroll) {
        const target = document.getElementById('cardsSection');
        target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }

    homeSearchInput.addEventListener('input', function() {
      runHomeSearch(false);
    });
    homeSearchInput.addEventListener('keydown', function(e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        runHomeSearch(true);
      }
    });
    homeSearchBtn?.addEventListener('click', function(e) {
      e.preventDefault();
      runHomeSearch(true);
    });
  }

  // ---------- 6. Smooth scroll for anchor links & Share buttons ----------
  document.querySelectorAll('a[href^="#"]').forEach(function(anchor) {
    anchor.addEventListener('click', function(e) {
      const href = this.getAttribute('href');
      if (!href || href === '#') return;
      const target = document.querySelector(href);
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  const shareBtns = document.querySelectorAll('.share-btn');
  if (shareBtns.length) {
    shareBtns.forEach(function(btn) {
      btn.addEventListener('click', function(e) {
        e.preventDefault();
        const url = window.location.href;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).catch(() => {});
        }
        const label = btn.getAttribute('aria-label') || 'Chia sẻ';
        const toast = document.createElement('div');
        toast.className = 'toast toast-success';
        toast.textContent = `Đã sao chép liên kết (${label}).`;
        document.body.appendChild(toast);
        requestAnimationFrame(() => toast.classList.add('show'));
        setTimeout(() => {
          toast.classList.remove('show');
          setTimeout(() => toast.remove(), 200);
        }, 2400);
      });
    });
  }

  // ---------- 7. Login form handler (Demo Mode) ----------
  const loginForm = document.getElementById('loginForm');
  const btnLogin = document.getElementById('btnLogin');
  const result = document.getElementById('result');
  const togglePassword = document.getElementById('togglePassword');
  const passInput = document.getElementById('pass');
  const userInput = document.getElementById('user');
  const rememberInput = document.getElementById('remember');
  const fillDemoBtn = document.getElementById('fillDemoBtn');
  const userErrorEl = document.getElementById('userError');
  const passErrorEl = document.getElementById('passError');

  if (loginForm) {
    let isSubmitting = false;

    // Restore non-sensitive demo username if user chose "Ghi nhớ (Demo)"
    try {
      if (localStorage.getItem('vcb_demo_remember') === 'true') {
        const savedDemoUser = localStorage.getItem('vcb_demo_user') || '';
        if (userInput && savedDemoUser) userInput.value = savedDemoUser;
        if (rememberInput) rememberInput.checked = true;
      }
    } catch (_) {
      // Ignore storage restrictions
    }

    function setFieldState(input, errorEl, message) {
      if (!input) return;
      if (message) {
        input.classList.add('error');
        input.setAttribute('aria-invalid', 'true');
        if (errorEl) errorEl.textContent = message;
      } else {
        input.classList.remove('error');
        input.setAttribute('aria-invalid', 'false');
        if (errorEl) errorEl.textContent = '';
      }
    }

    function setButtonState(loading, hasError) {
      if (!btnLogin) return;
      btnLogin.disabled = loading;
      btnLogin.setAttribute('aria-busy', String(loading));
      btnLogin.classList.toggle('is-loading', loading);
      btnLogin.classList.toggle('is-error', Boolean(hasError && !loading));
      const btnText = btnLogin.querySelector('.btn-text');
      const btnLoading = btnLogin.querySelector('.btn-loading');
      if (btnText && btnLoading) {
        btnText.classList.toggle('hidden', loading);
        btnLoading.classList.toggle('hidden', !loading);
      }
    }

    function validateLoginInputs() {
      const userVal = userInput ? userInput.value.trim() : '';
      const passVal = passInput ? passInput.value : '';
      let valid = true;

      if (!userVal) {
        setFieldState(userInput, userErrorEl, 'Vui lòng nhập tên đăng nhập, SĐT hoặc Email.');
        valid = false;
      } else if (userVal.length < 3) {
        setFieldState(userInput, userErrorEl, 'Tên đăng nhập phải có ít nhất 3 ký tự.');
        valid = false;
      } else {
        setFieldState(userInput, userErrorEl, '');
      }

      if (!passVal) {
        setFieldState(passInput, passErrorEl, 'Vui lòng nhập mật khẩu thử nghiệm.');
        valid = false;
      } else if (passVal.length < 4) {
        setFieldState(passInput, passErrorEl, 'Mật khẩu thử nghiệm cần ít nhất 4 ký tự.');
        valid = false;
      } else {
        setFieldState(passInput, passErrorEl, '');
      }

      return valid;
    }

    userInput?.addEventListener('input', () => {
      if (userInput.classList.contains('error')) validateLoginInputs();
      btnLogin?.classList.remove('is-error');
    });

    passInput?.addEventListener('input', () => {
      if (passInput.classList.contains('error')) validateLoginInputs();
      btnLogin?.classList.remove('is-error');
    });

    fillDemoBtn?.addEventListener('click', function() {
      if (userInput) userInput.value = 'demo.vcb';
      if (passInput) passInput.value = 'demo1234';
      setFieldState(userInput, userErrorEl, '');
      setFieldState(passInput, passErrorEl, '');
      btnLogin?.classList.remove('is-error');
      if (result) {
        result.textContent = 'Đã điền thông tin tài khoản thử nghiệm (demo.vcb). Nhấn Đăng nhập để xem Dashboard.';
        result.className = 'result-message info';
        result.classList.remove('hidden');
      }
    });

    function getLoginRedirectTarget() {
      const params = new URLSearchParams(window.location.search);
      const next = params.get('next');
      if (next && next.startsWith('/') && !next.startsWith('//')) {
        return next;
      }
      return '/dashboard.html';
    }

    loginForm.addEventListener('submit', function(e) {
      e.preventDefault();
      if (isSubmitting) return;

      if (!validateLoginInputs()) {
        setButtonState(false, true);
        if (result) {
          result.textContent = 'Vui lòng kiểm tra lại thông tin đăng nhập.';
          result.className = 'result-message error';
          result.classList.remove('hidden');
        }
        if (userInput?.classList.contains('error')) userInput.focus();
        else passInput?.focus();
        return;
      }

      const userVal = userInput.value.trim();
      const passVal = passInput.value;
      isSubmitting = true;
      setButtonState(true, false);

      // Demo Remember-Me: store ONLY non-sensitive demo username (never password/PIN/OTP)
      try {
        if (rememberInput?.checked) {
          localStorage.setItem('vcb_demo_remember', 'true');
          localStorage.setItem('vcb_demo_user', userVal);
        } else {
          localStorage.removeItem('vcb_demo_remember');
          localStorage.removeItem('vcb_demo_user');
        }
      } catch (_) {
        // Ignore storage restrictions
      }

      const api = window.VCB && window.VCB.api;

      if (api && typeof api.auth.login === 'function') {
        // Real API login flow
        if (result) {
          result.textContent = 'Đang xác thực thông tin đăng nhập...';
          result.className = 'result-message info';
          result.classList.remove('hidden');
        }

        api.auth.login(userVal, passVal).then(function(response) {
          if (response && response.success) {
            if (result) {
              result.textContent = 'Đăng nhập thành công! Đang chuyển hướng...';
              result.className = 'result-message success';
            }
            setButtonState(false, false);
            setTimeout(function() {
              window.location.href = getLoginRedirectTarget();
            }, 500);
          } else {
            throw new Error((response && response.message) || 'Đăng nhập thất bại');
          }
        }).catch(function(error) {
          if (result) {
            result.textContent = error.message || 'Lỗi kết nối máy chủ. Vui lòng thử lại.';
            result.className = 'result-message error';
            result.classList.remove('hidden');
          }
          setButtonState(false, true);
          isSubmitting = false;
        });
        return;
      }

      // Fallback: Demo Mode (API client unavailable)
      if (result) {
        result.textContent = 'Đang khởi tạo phiên đăng nhập thử nghiệm...';
        result.className = 'result-message info';
        result.classList.remove('hidden');
      }

      setTimeout(function() {
        sessionStorage.setItem('vcb_logged_in', 'true');
        sessionStorage.setItem('vcb_demo_mode', 'true');
        sessionStorage.setItem('vcb_username', userVal);

        if (result) {
          result.textContent = 'Đăng nhập chế độ Demo thành công! Đang chuyển tới VCB Digital...';
          result.className = 'result-message success';
        }
        setButtonState(false, false);

        setTimeout(function() {
          window.location.href = getLoginRedirectTarget();
        }, 500);
      }, 600);
    });
  }

  if (togglePassword && passInput) {
    togglePassword.addEventListener('click', function() {
      const show = passInput.getAttribute('type') === 'password';
      passInput.setAttribute('type', show ? 'text' : 'password');
      togglePassword.setAttribute('aria-pressed', String(show));
      togglePassword.setAttribute('aria-label', show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu');
      const eyeOpen = togglePassword.querySelector('.eye-open');
      const eyeClosed = togglePassword.querySelector('.eye-closed');
      if (eyeOpen && eyeClosed) {
        eyeOpen.classList.toggle('hidden', show);
        eyeClosed.classList.toggle('hidden', !show);
      }
    });
  }

  // ---------- 8. Dashboard functionality ----------
  if (document.body.classList.contains('dashboard-page')) {
    // Check if user is logged in via API
    if (!window.VCB || !window.VCB.api || !window.VCB.api.isLoggedIn()) {
      window.location.href = '/pages/auth/login.html';
      return;
    }

    const dashState = {
      displayName: window.VCB.api.getCurrentUser()?.full_name || 'Nguyễn Văn An',
      checkingBalance: 0,
      savingsBalance: 0,
      dailyLimitTotal: 500000000,
      dailyLimitUsed: 0,
      monthlyExpense: 0,
      creditLimit: 0,
      creditDebt: 0,
      cardLocked: false,
      transactions: []
    };

    // Fetch real data from API
    async function loadDashboardData() {
      try {
        // Get user profile and accounts
        const profileData = await window.VCB.api.auth.getProfile();
        if (profileData.success) {
          const user = profileData.data.user;
          const accounts = profileData.data.accounts || [];
          
          // Update display name
          dashState.displayName = user.full_name || user.username || 'Nguyễn Văn An';
          
          // Calculate balances
          accounts.forEach(acc => {
            if (acc.account_type === 'checking') {
              dashState.checkingBalance = acc.balance || 0;
            } else if (acc.account_type === 'savings') {
              dashState.savingsBalance = acc.balance || 0;
            }
          });

          // Get transactions from first checking account
          const checkingAccount = accounts.find(acc => acc.account_type === 'checking');
          if (checkingAccount) {
            const txData = await window.VCB.api.accounts.getTransactions(checkingAccount.id, { limit: 10 });
            if (txData.success) {
              dashState.transactions = txData.data.transactions.map(tx => ({
                time: new Date(tx.created_at).toLocaleString('vi-VN', {
                  day: '2-digit', month: '2-digit', year: 'numeric',
                  hour: '2-digit', minute: '2-digit'
                }),
                desc: tx.description || tx.type || 'Giao dịch',
                cat: tx.type || 'other',
                catLabel: tx.type_label || 'Giao dịch',
                amount: tx.amount || 0,
                status: tx.status === 'completed' ? 'Thành công' : (tx.status || 'Đang xử lý')
              }));
            }
          }

          // Get user cards for credit info
          try {
            const cardsData = await window.VCB.api.cards.getUserCards();
            if (cardsData.success) {
              const creditCards = cardsData.data.cards.filter(c => c.type === 'credit');
              if (creditCards.length > 0) {
                const card = creditCards[0];
                dashState.creditLimit = card.credit_limit || 0;
                dashState.creditDebt = card.current_debt || 0;
                dashState.cardLocked = card.status === 'locked';
              }
            }
          } catch (cardError) {
            console.error('Failed to load cards:', cardError);
          }

          renderDashboardState();
        }
      } catch (error) {
        console.error('Failed to load dashboard data:', error);
        // Show error to user
        const overviewSection = document.getElementById('section-overview');
        if (overviewSection) {
          overviewSection.innerHTML = `
            <div class="dash-panel" style="text-align: center; padding: 40px;">
              <p style="color: #d32f2f;">Không thể tải dữ liệu. Vui lòng thử lại sau.</p>
              <button onclick="window.location.reload()" class="btn btn--primary">Tải lại</button>
            </div>
          `;
        }
      }
    }
    // Load data on page load
    loadDashboardData();

    function fmtVND(amount) {
      return new Intl.NumberFormat('vi-VN').format(Math.abs(amount)) + ' ₫';
    }

    function nowFormatted() {
      return new Date().toLocaleString('vi-VN', {
        day: '2-digit', month: '2-digit', year: 'numeric',
        hour: '2-digit', minute: '2-digit'
      });
    }

    function renderDashboardState() {
      const initials = dashState.displayName.trim().split(/\s+/).map(w => w[0]).join('').slice(0, 3).toUpperCase() || 'VCB';
      const userAvatar = document.getElementById('userAvatar');
      const sidebarUserName = document.getElementById('sidebarUserName');
      const greetingUserName = document.getElementById('greetingUserName');
      const settingsDisplayName = document.getElementById('settingsDisplayName');
      if (userAvatar) userAvatar.textContent = initials;
      if (sidebarUserName) sidebarUserName.textContent = dashState.displayName;
      if (greetingUserName) greetingUserName.textContent = dashState.displayName;
      if (settingsDisplayName) settingsDisplayName.value = dashState.displayName;

      document.querySelectorAll('[data-bind="checkingBalance"]').forEach(el => {
        el.textContent = fmtVND(dashState.checkingBalance);
      });
      const overviewChecking = document.getElementById('overviewCheckingBalance');
      if (overviewChecking) overviewChecking.textContent = fmtVND(dashState.checkingBalance);

      document.querySelectorAll('[data-bind="savingsBalance"]').forEach(el => {
        el.textContent = fmtVND(dashState.savingsBalance);
      });
      const overviewSavings = document.getElementById('overviewSavingsBalance');
      if (overviewSavings) overviewSavings.textContent = fmtVND(dashState.savingsBalance);

      const overviewExpense = document.getElementById('overviewExpense');
      if (overviewExpense) overviewExpense.textContent = '-' + fmtVND(dashState.monthlyExpense);

      const limitPct = Math.min(100, Math.round((dashState.dailyLimitUsed / dashState.dailyLimitTotal) * 100));
      const overviewLimitUsed = document.getElementById('overviewLimitUsed');
      const overviewLimitBar = document.getElementById('overviewLimitBar');
      if (overviewLimitUsed) overviewLimitUsed.textContent = 'Đã dùng ' + fmtVND(dashState.dailyLimitUsed);
      if (overviewLimitBar) overviewLimitBar.style.width = limitPct + '%';

      const creditAvailable = Math.max(0, dashState.creditLimit - dashState.creditDebt);
      document.querySelectorAll('[data-bind="creditDebt"]').forEach(el => {
        el.textContent = (dashState.creditDebt > 0 ? '-' : '') + fmtVND(dashState.creditDebt);
      });
      document.querySelectorAll('[data-bind="creditLimitText"]').forEach(el => {
        el.textContent = 'Hạn mức: ' + fmtVND(dashState.creditLimit);
      });
      document.querySelectorAll('[data-bind="creditAvailableText"]').forEach(el => {
        el.textContent = 'Còn lại: ' + fmtVND(creditAvailable);
      });

      const statusBadge = document.getElementById('overviewCardStatusBadge');
      const lockText = document.getElementById('cardLockStatusText');
      const lockBtn = document.getElementById('toggleCardLockBtn');
      if (statusBadge) statusBadge.textContent = dashState.cardLocked ? 'Đã khóa' : 'Active';
      if (lockText) lockText.textContent = dashState.cardLocked ? 'Đang tạm khóa' : 'Đang hoạt động';
      if (lockBtn) lockBtn.textContent = dashState.cardLocked ? 'Mở khóa thẻ' : 'Khóa thẻ tạm thời';

      const renderRows = rows => rows.map(t => `
        <tr>
          <td>${escapeHtml(t.time)}</td>
          <td>${escapeHtml(t.desc)}</td>
          <td><span class="category ${escapeHtml(t.cat)}">${escapeHtml(t.catLabel)}</span></td>
          <td class="text-right ${t.amount >= 0 ? 'text-income' : 'text-expense'}">${t.amount >= 0 ? '+' : '-'}${fmtVND(t.amount)}</td>
          <td><span class="status success">${escapeHtml(t.status)}</span></td>
        </tr>
      `).join('');

      const recentBody = document.getElementById('transactionsBody');
      const fullBody = document.getElementById('transactionsFullBody');
      if (recentBody) recentBody.innerHTML = renderRows(dashState.transactions.slice(0, 5));
      if (fullBody) fullBody.innerHTML = renderRows(dashState.transactions);
    }

    function showFeedback(id, msg, isSuccess) {
      const el = document.getElementById(id);
      if (!el) return;
      el.textContent = msg;
      el.className = 'result-message ' + (isSuccess ? 'success' : 'error');
      el.classList.remove('hidden');
    }

    // Sidebar toggle
    const sidebar = document.getElementById('sidebar');
    const sidebarToggle = document.getElementById('sidebarToggle');
    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    const sidebarOverlay = document.getElementById('sidebarOverlay');

    function openSidebar() {
      sidebar?.classList.add('open');
      sidebarOverlay?.classList.add('active');
      document.body.style.overflow = 'hidden';
    }

    function closeSidebar() {
      sidebar?.classList.remove('open');
      sidebarOverlay?.classList.remove('active');
      document.body.style.overflow = '';
    }

    sidebarToggle?.addEventListener('click', function(e) {
      e.stopPropagation();
      if (sidebar.classList.contains('open')) closeSidebar();
      else openSidebar();
    });
    mobileMenuBtn?.addEventListener('click', openSidebar);
    sidebarOverlay?.addEventListener('click', closeSidebar);
    document.addEventListener('keydown', function(e) {
      if (e.key === 'Escape' && sidebar?.classList.contains('open')) closeSidebar();
    });

    // Section Navigation
    const navLinks = document.querySelectorAll('.nav-link[data-section]');
    const sections = document.querySelectorAll('.dashboard-section');
    const pageTitle = document.getElementById('pageTitle');
    const sectionTitles = {
      overview: 'Tổng quan tài khoản',
      accounts: 'Tài khoản & Thẻ',
      transfer: 'Chuyển tiền',
      payments: 'Thanh toán',
      cards: 'Quản lý thẻ',
      savings: 'Tiết kiệm & Đầu tư',
      loans: 'Vay & Thẻ tín dụng',
      settings: 'Cài đặt'
    };

    function switchSection(sectionId) {
      navLinks.forEach(l => l.parentElement.classList.toggle('active', l.dataset.section === sectionId));
      sections.forEach(s => s.classList.toggle('active', s.id === 'section-' + sectionId));
      if (pageTitle && sectionTitles[sectionId]) pageTitle.textContent = sectionTitles[sectionId];
      if (window.innerWidth < 992) closeSidebar();
    }

    navLinks.forEach(link => {
      link.addEventListener('click', function(e) {
        e.preventDefault();
        switchSection(this.dataset.section);
      });
    });

    document.querySelectorAll('[data-nav-jump]').forEach(el => {
      el.addEventListener('click', function(e) {
        e.preventDefault();
        switchSection(this.dataset.navJump);
      });
    });

    // Quick Actions & Account Actions routing
    const actionMap = {
      transfer: 'transfer',
      qr: 'transfer',
      history: 'accounts',
      topup: 'payments',
      bill: 'payments',
      cards: 'cards',
      savings: 'savings',
      loans: 'loans',
      renew: 'savings',
      detail: 'savings',
      pay: 'loans',
      limit: 'cards'
    };

    document.querySelectorAll('[data-action]').forEach(btn => {
      btn.addEventListener('click', function() {
        const action = this.dataset.action;
        if (action === 'open-card') {
          window.location.href = '/pages/cards/dang-ky-the/visa-classic.html';
          return;
        }
        if (actionMap[action]) switchSection(actionMap[action]);
      });
    });

    document.getElementById('quickTransfer')?.addEventListener('click', () => switchSection('transfer'));
    document.getElementById('quickTopup')?.addEventListener('click', () => switchSection('payments'));

    // Notification Bell Popover
    const notificationBell = document.getElementById('notificationBell');
    const notificationPopover = document.getElementById('notificationPopover');
    const notificationBadge = document.getElementById('notificationBadge');
    const notificationTitle = document.getElementById('notificationPopoverTitle');
    const markNotificationsRead = document.getElementById('markNotificationsRead');

    if (notificationBell && notificationPopover) {
      function closeNotifications() {
        notificationPopover.classList.add('hidden');
        notificationBell.setAttribute('aria-expanded', 'false');
      }

      notificationBell.addEventListener('click', function(e) {
        e.stopPropagation();
        const isHidden = notificationPopover.classList.contains('hidden');
        notificationPopover.classList.toggle('hidden', !isHidden);
        notificationBell.setAttribute('aria-expanded', String(isHidden));
      });

      notificationPopover.addEventListener('click', function(e) {
        e.stopPropagation();
      });

      markNotificationsRead?.addEventListener('click', function() {
        notificationPopover.querySelectorAll('.notification-item.unread').forEach(item => {
          item.classList.remove('unread');
        });
        if (notificationBadge) notificationBadge.classList.add('hidden');
        if (notificationTitle) notificationTitle.textContent = 'Thông báo (0 mới)';
      });

      document.addEventListener('click', closeNotifications);
      document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && !notificationPopover.classList.contains('hidden')) {
          closeNotifications();
        }
      });
    }

    // Logout
    document.getElementById('logoutBtn')?.addEventListener('click', function(e) {
      e.preventDefault();
      sessionStorage.removeItem('vcb_logged_in');
      window.location.href = '/index.html';
    });

    // Current date
    const currentDateEl = document.getElementById('currentDate');
    if (currentDateEl) {
      currentDateEl.textContent = new Date().toLocaleDateString('vi-VN', {
        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
      });
    }

    // Recipient & bill preset chips
    document.querySelectorAll('[data-fill-recipient]').forEach(btn => {
      btn.addEventListener('click', function() {
        const [acc, name, bank] = this.dataset.fillRecipient.split('|');
        document.getElementById('transferAccount').value = acc;
        document.getElementById('transferReceiver').value = name;
        document.getElementById('transferBank').value = bank;
      });
    });

    document.querySelectorAll('[data-fill-bill]').forEach(btn => {
      btn.addEventListener('click', function() {
        const [service, code, amount] = this.dataset.fillBill.split('|');
        document.getElementById('paymentService').value = service;
        document.getElementById('paymentCustomerCode').value = code;
        document.getElementById('paymentAmount').value = amount;
      });
    });

    // Transfer Form
    document.getElementById('transferForm')?.addEventListener('submit', function(e) {
      e.preventDefault();
      const account = document.getElementById('transferAccount').value.trim();
      const receiver = document.getElementById('transferReceiver').value.trim();
      const bank = document.getElementById('transferBank').value;
      const amount = parseInt(document.getElementById('transferAmount').value, 10);

      if (!account || !receiver || isNaN(amount) || amount < 10000) {
        showFeedback('transferFeedback', 'Vui lòng nhập đầy đủ thông tin và số tiền tối thiểu 10.000 ₫.', false);
        return;
      }
      if (amount > dashState.checkingBalance) {
        showFeedback('transferFeedback', 'Số dư tài khoản thanh toán không đủ.', false);
        return;
      }

      dashState.checkingBalance -= amount;
      dashState.dailyLimitUsed += amount;
      dashState.monthlyExpense += amount;
      dashState.transactions.unshift({
        time: nowFormatted(),
        desc: `Chuyển tiền đến ${receiver} (${bank})`,
        cat: 'transfer',
        catLabel: 'Chuyển khoản',
        amount: -amount,
        status: 'Thành công'
      });
      renderDashboardState();
      showFeedback('transferFeedback', `Chuyển thành công ${fmtVND(amount)} tới ${receiver}.`, true);
      this.reset();
    });

    // Payment Form
    document.getElementById('paymentForm')?.addEventListener('submit', function(e) {
      e.preventDefault();
      const serviceSelect = document.getElementById('paymentService');
      const serviceLabel = serviceSelect.options[serviceSelect.selectedIndex].text;
      const code = document.getElementById('paymentCustomerCode').value.trim();
      const amount = parseInt(document.getElementById('paymentAmount').value, 10);

      if (!code || isNaN(amount) || amount < 10000) {
        showFeedback('paymentFeedback', 'Vui lòng nhập mã khách hàng/SĐT và số tiền hợp lệ.', false);
        return;
      }
      if (amount > dashState.checkingBalance) {
        showFeedback('paymentFeedback', 'Số dư không đủ để thanh toán.', false);
        return;
      }

      dashState.checkingBalance -= amount;
      dashState.monthlyExpense += amount;
      dashState.transactions.unshift({
        time: nowFormatted(),
        desc: `${serviceLabel} - ${code}`,
        cat: serviceSelect.value === 'topup' ? 'topup' : 'bill',
        catLabel: serviceSelect.value === 'topup' ? 'Nạp thẻ' : 'Hóa đơn',
        amount: -amount,
        status: 'Thành công'
      });
      renderDashboardState();
      showFeedback('paymentFeedback', `Thanh toán thành công ${fmtVND(amount)} (${serviceLabel}).`, true);
      this.reset();
    });

    // Card Lock & Limit
    document.getElementById('toggleCardLockBtn')?.addEventListener('click', function() {
      dashState.cardLocked = !dashState.cardLocked;
      renderDashboardState();
      showFeedback(
        'cardManageFeedback',
        dashState.cardLocked ? 'Thẻ Visa Platinum đã được tạm khóa an toàn.' : 'Thẻ Visa Platinum đã được mở khóa.',
        true
      );
    });

    document.getElementById('cardLimitForm')?.addEventListener('submit', function(e) {
      e.preventDefault();
      dashState.creditLimit = parseInt(document.getElementById('newCardLimit').value, 10);
      renderDashboardState();
      showFeedback('cardManageFeedback', `Đã cập nhật hạn mức thẻ thành ${fmtVND(dashState.creditLimit)}.`, true);
    });

    // Savings Form
    document.getElementById('savingsForm')?.addEventListener('submit', function(e) {
      e.preventDefault();
      const term = document.getElementById('savingsTerm').value;
      const amount = parseInt(document.getElementById('savingsAmount').value, 10);
      if (isNaN(amount) || amount < 1000000) {
        showFeedback('savingsFeedback', 'Số tiền gửi tiết kiệm tối thiểu là 1.000.000 ₫.', false);
        return;
      }
      if (amount > dashState.checkingBalance) {
        showFeedback('savingsFeedback', 'Số dư tài khoản thanh toán không đủ.', false);
        return;
      }

      dashState.checkingBalance -= amount;
      dashState.savingsBalance += amount;
      const newAccNo = 'TK-' + Math.floor(1000 + Math.random() * 9000);
      const list = document.getElementById('savingsList');
      if (list) {
        list.insertAdjacentHTML('afterbegin', `
          <li>
            <div><strong>Sổ #${newAccNo} (${term})</strong><span>Mở mới hôm nay</span></div>
            <strong>${fmtVND(amount)}</strong>
          </li>
        `);
      }
      dashState.transactions.unshift({
        time: nowFormatted(),
        desc: `Mở sổ tiết kiệm #${newAccNo} (${term})`,
        cat: 'transfer',
        catLabel: 'Tiết kiệm',
        amount: -amount,
        status: 'Thành công'
      });
      renderDashboardState();
      showFeedback('savingsFeedback', `Mở thành công sổ #${newAccNo} số tiền ${fmtVND(amount)}.`, true);
    });

    // Repay Credit Card Debt
    document.getElementById('repayCreditForm')?.addEventListener('submit', function(e) {
      e.preventDefault();
      const amount = parseInt(document.getElementById('repayAmount').value, 10);
      if (isNaN(amount) || amount <= 0) return;
      if (dashState.creditDebt === 0) {
        showFeedback('loanFeedback', 'Thẻ tín dụng của bạn không có dư nợ cần thanh toán.', true);
        return;
      }
      const payAmount = Math.min(amount, dashState.creditDebt);
      if (payAmount > dashState.checkingBalance) {
        showFeedback('loanFeedback', 'Số dư TK chính không đủ.', false);
        return;
      }

      dashState.checkingBalance -= payAmount;
      dashState.creditDebt -= payAmount;
      dashState.transactions.unshift({
        time: nowFormatted(),
        desc: 'Thanh toán dư nợ thẻ Visa Platinum',
        cat: 'pos',
        catLabel: 'Thẻ tín dụng',
        amount: -payAmount,
        status: 'Thành công'
      });
      renderDashboardState();
      showFeedback('loanFeedback', `Đã thanh toán ${fmtVND(payAmount)} dư nợ thẻ tín dụng.`, true);
    });

    // Settings Form
    document.getElementById('settingsForm')?.addEventListener('submit', function(e) {
      e.preventDefault();
      const newName = document.getElementById('settingsDisplayName').value.trim();
      if (newName) {
        dashState.displayName = newName;
        sessionStorage.setItem('vcb_display_name', newName);
        renderDashboardState();
      }
      showFeedback('settingsFeedback', 'Đã lưu cài đặt tài khoản thành công.', true);
    });
    // Logout handler
    document.getElementById('logoutBtn')?.addEventListener('click', async function(e) {
      e.preventDefault();
      if (confirm('Bạn có chắc chắn muốn đăng xuất?')) {
        try {
          await window.VCB.api.logout();
          window.location.href = '/pages/auth/login.html';
        } catch (error) {
          console.error('Logout error:', error);
          // Force logout even if API fails
          window.location.href = '/pages/auth/login.html';
        }
      }
    });

    // Resize handler
    window.addEventListener('resize', function() {
      if (window.innerWidth >= 992 && sidebar?.classList.contains('open')) {
        closeSidebar();
      }
    });

  }
})();
