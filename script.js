// =========================================
// VIETCOMBANK - SHARED & DASHBOARD SCRIPT
// Xử lý menu mobile, slider, tìm kiếm, login, dashboard
// =========================================

(function() {
  'use strict';

  // Gốc website suy ra từ vị trí script.js: chạy được cả qua server lẫn mở file trực tiếp.
  const SITE_ROOT = (function() {
    const el = document.currentScript;
    return el && el.src ? el.src.replace(/script\.js(?:[?#].*)?$/, '') : '/';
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

  // ---------- 1b. Mobile menu extras: hotline + language (top bar is hidden on small screens) ----------
  (function initMobileMenuExtras() {
    const menu = document.getElementById('mobileMenu');
    const list = menu && menu.querySelector('.mobile-menu__list');
    if (!menu || !list || menu.querySelector('.mobile-menu__extras')) return;

    const extras = document.createElement('div');
    extras.className = 'mobile-menu__extras';

    const hotline = document.createElement('a');
    hotline.className = 'mobile-menu__hotline';
    hotline.href = 'tel:1900545413';
    hotline.setAttribute('aria-label', 'Gọi hotline Vietcombank 1900 54 54 13');
    hotline.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path></svg><span>1900 54 54 13</span>';
    extras.appendChild(hotline);

    const langGroup = document.createElement('div');
    langGroup.className = 'mobile-menu__lang';
    langGroup.setAttribute('role', 'group');
    langGroup.setAttribute('aria-label', 'Ngôn ngữ');
    [['vi', 'Tiếng Việt', 'assets/images/VIE.svg'], ['en', 'English', 'assets/images/ENG.svg']].forEach(function(l) {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.lang = l[0];
      b.setAttribute('aria-pressed', l[0] === 'vi' ? 'true' : 'false');
      const img = document.createElement('img');
      img.src = siteUrl(l[2]);
      img.alt = '';
      img.width = 22;
      img.height = 15;
      b.appendChild(img);
      b.appendChild(document.createTextNode(l[1]));
      if (l[0] === 'en') {
        b.disabled = true;
        b.title = 'English — sắp ra mắt';
      }
      b.addEventListener('click', function() {
        // Reuse the top-bar selector so there is a single source of truth
        const src = document.querySelector('#languageSelector a[data-lang="' + l[0] + '"]');
        if (src) src.click();
        const selected = document.querySelector('#languageSelector li[aria-selected="true"] [data-lang]');
        const selectedLang = selected ? selected.dataset.lang : 'vi';
        langGroup.querySelectorAll('button').forEach(function(x) {
          x.setAttribute('aria-pressed', String(x.dataset.lang === selectedLang));
        });
      });
      langGroup.appendChild(b);
    });
    extras.appendChild(langGroup);
    list.insertAdjacentElement('afterend', extras);
  })();

  // ---------- 1c. Header: solid background once scrolled (used by the banner overlay on mobile) ----------
  (function initHeaderScrollState() {
    const header = document.getElementById('header');
    if (!header) return;
    const update = function() { header.classList.toggle('is-scrolled', window.scrollY > 8); };
    window.addEventListener('scroll', update, { passive: true });
    update();
  })();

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
        if (lang === 'en') {
          showToast('English — sắp ra mắt. Nội dung hiện chỉ có tiếng Việt.', 'info');
          langSelector.classList.remove('open');
          toggle?.setAttribute('aria-expanded', 'false');
          return;
        }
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
    const controls = heroSlider.querySelector('.hero__controls');
    const dots = Array.from(heroSlider.querySelectorAll('.hero__dots button[data-slide]'));
    let currentIndex = 0;

    if (controls) {
      controls.hidden = slides.length <= 1;
      controls.classList.toggle('hidden', slides.length <= 1);
    }

    function showSlide(index) {
      if (!slides.length) return;
      currentIndex = (index + slides.length) % slides.length;
      slides.forEach((slide, i) => {
        slide.classList.toggle('active', i === currentIndex);
        slide.setAttribute('aria-hidden', String(i !== currentIndex));
      });
      dots.forEach((dot, i) => {
        dot.classList.toggle('active', i === currentIndex);
        dot.setAttribute('aria-selected', String(i === currentIndex));
      });
      // Slider vòng lặp: không disable nút ở hai đầu khi có nhiều slide
      if (prevBtn) prevBtn.disabled = false;
      if (nextBtn) nextBtn.disabled = false;
    }

    let heroTimer = null;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    function startAutoplay() {
      if (slides.length <= 1 || prefersReducedMotion.matches) return;
      stopAutoplay();
      heroTimer = window.setInterval(() => showSlide(currentIndex + 1), 6000);
    }
    function stopAutoplay() {
      if (heroTimer) { window.clearInterval(heroTimer); heroTimer = null; }
    }
    heroSlider.addEventListener('mouseenter', stopAutoplay);
    heroSlider.addEventListener('mouseleave', startAutoplay);
    heroSlider.addEventListener('focusin', stopAutoplay);
    heroSlider.addEventListener('focusout', startAutoplay);
    prefersReducedMotion.addEventListener?.('change', (e) => { if (e.matches) stopAutoplay(); else startAutoplay(); });

    prevBtn?.addEventListener('click', () => showSlide(currentIndex - 1));
    nextBtn?.addEventListener('click', () => showSlide(currentIndex + 1));
    dots.forEach(dot => {
      dot.addEventListener('click', function() {
        showSlide(parseInt(this.dataset.slide, 10));
      });
    });

    if (slides.length <= 1) {
      heroSlider.querySelector('.hero__controls')?.classList.add('hero__controls--hidden');
    }

    showSlide(0);
    startAutoplay();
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
      if (typeof window.filterNewsByQuery === 'function') {
        window.filterNewsByQuery(q);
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

  // ---------- 5b. Bottom nav (suggestion bar) active state ----------
  (function suggestionScrollSpy() {
    const bar = document.getElementById('suggestionBar');
    if (!bar || !('IntersectionObserver' in window)) return;
    const items = Array.from(bar.querySelectorAll('.suggestion-bar__item'));
    const map = new Map();
    items.forEach(item => {
      const href = item.getAttribute('href') || '';
      if (href.startsWith('#')) {
        const sec = document.getElementById(href.slice(1));
        if (sec) map.set(sec, item);
      }
    });
    if (!map.size) return;
    const setActive = item => items.forEach(i => i.classList.toggle('is-active', i === item));
    const firstHashItem = items.find(i => (i.getAttribute('href') || '').startsWith('#'));
    if (firstHashItem) setActive(firstHashItem);
    const visible = new Set();
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => e.isIntersecting ? visible.add(e.target) : visible.delete(e.target));
      let best = null, bestTop = Infinity;
      visible.forEach(sec => {
        const t = sec.getBoundingClientRect().top;
        if (t < bestTop) { bestTop = t; best = sec; }
      });
      if (best && map.has(best)) setActive(map.get(best));
    }, { rootMargin: '-45% 0px -45% 0px', threshold: 0 });
    map.forEach((_, sec) => io.observe(sec));
  })();

  // ---------- 5c. FX rates & savings interest (homepage utility) ----------
  (function initFxSection() {
      const fxBody = document.getElementById('fxRatesBody');
      const savingsBody = document.getElementById('savingsRatesBody');
      if (!fxBody || !savingsBody) return;
      const fmtInt = n => Math.round(n).toLocaleString('vi-VN');
      const fmtRate = n => String(n).replace('.', ',');

      // Static reference table (no live feed in this local build).
      const FX_RATES = [
        { code: 'USD', name: 'Đô la Mỹ (USD)', buy: 26180, sell: 26590 },
        { code: 'EUR', name: 'Euro (EUR)', buy: 30420, sell: 31580 },
        { code: 'JPY', name: 'Yên Nhật (100 JPY)', buy: 17680, sell: 18490 },
        { code: 'GBP', name: 'Bảng Anh (GBP)', buy: 34260, sell: 35520 },
        { code: 'AUD', name: 'Đô la Úc (AUD)', buy: 17120, sell: 17810 },
        { code: 'SGD', name: 'Đô la Singapore (SGD)', buy: 20340, sell: 20980 }
      ];
      fxBody.innerHTML = FX_RATES.map(r =>
        '<tr><td>' + escapeHtml(r.name) + '</td><td>' + fmtInt(r.buy) + '</td><td>' + fmtInt(r.sell) + '</td></tr>'
      ).join('');
      const fxUpdated = document.getElementById('fxRatesUpdated');
      if (fxUpdated) {
        fxUpdated.textContent = 'Tỷ giá tham khảo áp dụng ' + new Date().toLocaleDateString('vi-VN') + ', có thể thay đổi trong ngày nghiệp vụ.';
      }

      // Mirrors SAVINGS_PRODUCTS in backend/src/controllers/savingsController.js
      const SAVINGS_RATES = [
        { term: 'Không kỳ hạn', rate: 0.5 },
        { term: '1 tháng', rate: 3.5 },
        { term: '3 tháng', rate: 4.2 },
        { term: '6 tháng', rate: 4.8 },
        { term: '12 tháng', rate: 5.5 },
        { term: '24 tháng', rate: 6.0 }
      ];
      savingsBody.innerHTML = SAVINGS_RATES.map(r =>
        '<tr><td>' + escapeHtml(r.term) + '</td><td>' + fmtRate(r.rate) + '%</td></tr>'
      ).join('');

      // Savings calculator: principal * rate * months / 1200 (rate is %/year).
      const RATE_BY_MONTHS = { 1: 3.5, 3: 4.2, 6: 4.8, 12: 5.5, 24: 6.0 };
      const form = document.getElementById('fxCalcForm');
      const amountInput = document.getElementById('fxCalcAmount');
      const termSelect = document.getElementById('fxCalcTerm');
      const errorEl = document.getElementById('fxCalcError');
      const resultEl = document.getElementById('fxCalcResult');
      const interestEl = document.getElementById('fxCalcInterest');
      const totalEl = document.getElementById('fxCalcTotal');
      const MIN_AMOUNT = 1000000;
      function parseAmount(value) {
        return Number(String(value).replace(/[^0-9]/g, '')) || 0;
      }
      function showError(msg) {
        errorEl.textContent = msg;
        errorEl.hidden = false;
        amountInput.setAttribute('aria-invalid', 'true');
        resultEl.hidden = true;
      }
      amountInput.addEventListener('input', function() {
        const raw = String(amountInput.value).replace(/[^0-9]/g, '');
        if (raw && document.activeElement === amountInput) {
          amountInput.value = Number(raw).toLocaleString('vi-VN');
        }
        errorEl.hidden = true;
        amountInput.removeAttribute('aria-invalid');
      });
      form.addEventListener('submit', function(e) {
        e.preventDefault();
        const principal = parseAmount(amountInput.value);
        if (principal < MIN_AMOUNT) {
          showError('Số tiền gửi tối thiểu là ' + fmtInt(MIN_AMOUNT) + ' ₫.');
          amountInput.focus();
          return;
        }
        const months = Number(termSelect.value);
        const rate = RATE_BY_MONTHS[months];
        if (!rate) {
          showError('Vui lòng chọn kỳ hạn gửi.');
          return;
        }
        const interest = principal * rate * months / 1200;
        interestEl.textContent = fmtInt(interest) + ' ₫';
        totalEl.textContent = fmtInt(principal + interest) + ' ₫';
        resultEl.hidden = false;
      });
    })();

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
        showToast(`Đã sao chép liên kết (${label}).`, 'success');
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
  const userErrorEl = document.getElementById('userError');
  const passErrorEl = document.getElementById('passError');

  if (loginForm) {
    let isSubmitting = false;

    // Restore non-sensitive demo username if user chose "Ghi nhớ"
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
        setFieldState(passInput, passErrorEl, 'Vui lòng nhập mật khẩu.');
        valid = false;
      } else if (passVal.length < 4) {
        setFieldState(passInput, passErrorEl, 'Mật khẩu cần ít nhất 4 ký tự.');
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

    function getLoginRedirectTarget() {
      const params = new URLSearchParams(window.location.search);
      const next = params.get('next');
      if (next && next.startsWith('/') && !next.startsWith('//')) {
        return siteUrl(next);
      }
      return siteUrl('dashboard.html');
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
        result.textContent = 'Đang xác thực thông tin đăng nhập...';
        result.className = 'result-message info';
        result.classList.remove('hidden');
      }

      setTimeout(function() {
        sessionStorage.setItem('vcb_logged_in', 'true');
        sessionStorage.setItem('vcb_demo_mode', 'true');
        sessionStorage.setItem('vcb_username', userVal);

        if (result) {
          result.textContent = 'Đăng nhập thành công! Đang chuyển hướng...';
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
      window.location.href = siteUrl('pages/auth/login.html');
      return;
    }

    const dashState = {
      displayName: window.VCB.api.getCurrentUser()?.full_name || 'Nguyễn Văn An',
      user: null,
      accounts: [],
      checkingAccountId: null,
      savingsAccountId: null,
      checkingAccountNumber: '',
      checkingBalance: 0,
      savingsBalance: 0,
      dailyLimitTotal: 500000000,
      dailyLimitUsed: 0,
      monthlyIncome: 0,
      monthlyExpense: 0,
      creditLimit: 0,
      creditDebt: 0,
      creditCard: null,
      cardLocked: false,
      transactions: [],
      userSavings: [],
      savingsProducts: [],
      loans: [],
      loanProducts: [],
      billers: []
    };

    const API_BASE_URL = window.VCB_API_BASE || 'http://localhost:3000/api';

    // Authenticated request for endpoints whose body does not match the
    // window.VCB.api client signatures (follows the backend contract).
    async function dashApiRequest(method, path, body) {
      const doFetch = async () => {
        const token = localStorage.getItem('vcb_access_token');
        const res = await fetch(API_BASE_URL + path, {
          method: method,
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { 'Authorization': 'Bearer ' + token } : {})
          },
          body: body === undefined ? undefined : JSON.stringify(body)
        });
        const data = await res.json().catch(() => ({}));
        if (res.status === 401 && data.error === 'TOKEN_EXPIRED') {
          const refreshed = await refreshDashToken();
          if (refreshed) return doFetch();
          throw new Error('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
        }
        if (!res.ok || data.success === false) {
          throw new Error(data.message || 'Có lỗi xảy ra. Vui lòng thử lại.');
        }
        return data;
      };
      return doFetch();
    }

    async function refreshDashToken() {
      const refreshToken = localStorage.getItem('vcb_refresh_token');
      if (!refreshToken) return false;
      try {
        const res = await fetch(API_BASE_URL + '/auth/refresh', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken: refreshToken })
        });
        const data = await res.json();
        if (data.success && data.data) {
          localStorage.setItem('vcb_access_token', data.data.accessToken);
          localStorage.setItem('vcb_refresh_token', data.data.refreshToken);
          return true;
        }
      } catch (_) {
        // Ignore refresh errors
      }
      return false;
    }

    function setFormPending(form, pending) {
      const btn = form.querySelector('button[type="submit"]') || form.querySelector('button.btn-primary') || form.querySelector('button');
      if (!btn) return;
      if (pending) {
        btn.dataset.originalText = btn.textContent;
        btn.disabled = true;
        btn.textContent = 'Đang xử lý...';
      } else {
        btn.disabled = false;
        if (btn.dataset.originalText) btn.textContent = btn.dataset.originalText;
      }
    }

    // Offline data: the dashboard is fully usable from local data
    // data when the backend on :3000 is not running (same mode as the
    // home page, cards and news). Values mirror the static dashboard
    // markup so the overview never renders zeros or a blank error panel.
    function seedOfflineDashboardData() {
      const storedUser = window.VCB.api.getCurrentUser();
      if (storedUser) {
        dashState.user = storedUser;
        dashState.displayName = storedUser.full_name || storedUser.name || storedUser.username || dashState.displayName;
      }
      dashState.accounts = dashState.accounts.length ? dashState.accounts : [
        { id: 'offline-checking', account_type: 'checking', account_number: '0011002233445', available_balance: 157500000 },
        { id: 'offline-savings', account_type: 'savings', account_number: '0011005566778', balance: 50000000 }
      ];
      if (!dashState.checkingAccountId) {
        const checkingAccount = dashState.accounts.find(acc => acc.account_type === 'checking') || dashState.accounts[0];
        dashState.checkingAccountId = checkingAccount ? checkingAccount.id : null;
        dashState.checkingAccountNumber = checkingAccount ? checkingAccount.account_number : '';
        dashState.checkingBalance = checkingAccount ? (checkingAccount.available_balance ?? checkingAccount.balance ?? 0) : 0;
        const savingsAccount = dashState.accounts.find(acc => acc.account_type === 'savings');
        dashState.savingsBalance = savingsAccount ? (savingsAccount.balance || 0) : 0;
      }
      if (!dashState.monthlyIncome) dashState.monthlyIncome = 25000000;
      if (!dashState.monthlyExpense) dashState.monthlyExpense = 12300000;
      if (!dashState.dailyLimitUsed) dashState.dailyLimitUsed = 45000000;
      if (!dashState.creditLimit) dashState.creditLimit = 100000000;
      if (!dashState.creditDebt) dashState.creditDebt = 18500000;
      if (!dashState.creditCard) {
        dashState.creditCard = { card_name: 'Thẻ tín dụng VCB', card_number_masked: '**** 1234', credit_limit: dashState.creditLimit, available_limit: dashState.creditLimit - dashState.creditDebt, status: 'active' };
      }
      if (!dashState.transactions.length) {
        const now = new Date();
        const txAt = (daysAgo, hour) => { const d = new Date(now); d.setDate(d.getDate() - daysAgo); d.setHours(hour, 0, 0, 0); return d.toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }); };
        dashState.transactions = [
          { time: txAt(0, 9), desc: 'Nhận lương từ Công ty ABC', cat: 'credit', catLabel: 'Giao dịch', amount: 25000000, status: 'Thành công' },
          { time: txAt(1, 14), desc: 'Chuyển tiền đến Nguyễn Văn B', cat: 'transfer', catLabel: 'Chuyển khoản', amount: -3000000, status: 'Thành công' },
          { time: txAt(2, 11), desc: 'Thanh toán hóa đơn điện tháng này', cat: 'bill_payment', catLabel: 'Hóa đơn', amount: -850000, status: 'Thành công' },
          { time: txAt(3, 16), desc: 'Nạp thẻ điện thoại Viettel', cat: 'topup', catLabel: 'Nạp thẻ', amount: -200000, status: 'Thành công' },
          { time: txAt(4, 10), desc: 'Thanh toán tại siêu thị', cat: 'payment', catLabel: 'Thanh toán', amount: -1250000, status: 'Thành công' }
        ];
      }
    }

    // Fetch real data from API
    async function loadDashboardData() {
      try {
        const profileData = await window.VCB.api.auth.getProfile();
        if (!profileData.success) {
          throw new Error(profileData.message || 'Không tải được hồ sơ');
        }
        const user = profileData.data.user;
        const accounts = profileData.data.accounts || [];

        dashState.user = user;
        dashState.accounts = accounts;
        dashState.displayName = user.full_name || user.username || 'Nguyễn Văn An';

        const checkingAccount = accounts.find(acc => acc.account_type === 'checking') || accounts[0];
        const savingsAccount = accounts.find(acc => acc.account_type === 'savings');
        dashState.checkingAccountId = checkingAccount ? checkingAccount.id : null;
        dashState.savingsAccountId = savingsAccount ? savingsAccount.id : null;
        dashState.checkingAccountNumber = checkingAccount ? checkingAccount.account_number : '';
        dashState.checkingBalance = checkingAccount ? (checkingAccount.available_balance ?? checkingAccount.balance ?? 0) : 0;
        dashState.savingsBalance = savingsAccount ? (savingsAccount.balance || 0) : 0;

        renderDashboardState();

        // Monthly income/expense stats
        try {
          const statsData = await window.VCB.api.accounts.getAccountStats();
          if (statsData.success) {
            const currentMonth = statsData.data.currentMonth || {};
            dashState.monthlyIncome = currentMonth.income || 0;
            dashState.monthlyExpense = currentMonth.expense || 0;
          }
        } catch (statsError) {
          console.info('Failed to load account stats:', statsError);
        }

        // Transactions for the checking account (overview shows latest 5)
        if (dashState.checkingAccountId) {
          try {
            const txData = await window.VCB.api.accounts.getTransactions(dashState.checkingAccountId, { limit: 50 });
            if (txData.success) {
              const creditTypes = ['credit', 'transfer_in', 'refund', 'interest'];
              const categoryLabels = {
                transfer: 'Chuyển khoản',
                payment: 'Thanh toán',
                bill_payment: 'Hóa đơn',
                topup: 'Nạp thẻ',
                savings_deposit: 'Tiết kiệm',
                debit: 'Giao dịch',
                credit: 'Giao dịch'
              };
              dashState.transactions = (txData.data.transactions || []).map(tx => {
                const txType = tx.type || 'other';
                const txCategory = tx.category || txType;
                const isCredit = creditTypes.includes(txType);
                return {
                  time: new Date(tx.created_at).toLocaleString('vi-VN', {
                    day: '2-digit', month: '2-digit', year: 'numeric',
                    hour: '2-digit', minute: '2-digit'
                  }),
                  desc: tx.description || 'Giao dịch',
                  cat: txCategory,
                  catLabel: categoryLabels[txCategory] || categoryLabels[txType] || 'Giao dịch',
                  amount: isCredit ? Math.abs(tx.amount || 0) : -Math.abs(tx.amount || 0),
                  status: tx.status === 'completed' ? 'Thành công' : (tx.status || 'Đang xử lý')
                };
              });
            }
          } catch (txError) {
            console.info('Failed to load transactions:', txError);
          }
        }

        // Get user cards for credit info
        try {
          const cardsData = await window.VCB.api.cards.getUserCards();
          if (cardsData.success) {
            const creditCards = (cardsData.data.cards || []).filter(c => c.card_type === 'credit');
            const card = creditCards[0] || null;
            dashState.creditCard = card;
            if (card) {
              dashState.creditLimit = card.credit_limit || 0;
              dashState.creditDebt = Math.max(0, (card.credit_limit || 0) - (card.available_limit || 0));
              dashState.cardLocked = card.status === 'blocked';
            }
          }
        } catch (cardError) {
          console.info('Failed to load cards:', cardError);
        }

        renderDashboardState();

        // Secondary sections load independently so one failure does not
        // break the overview.
        loadSavingsData();
        loadLoansData();
        loadPaymentBillers();
        loadNotifications();
      } catch (error) {
        // Backend unreachable (static-only run): keep the full
        // dashboard usable from local mock data instead of blanking the
        // overview panel. Secondary loaders already fail soft.
        console.info('Dashboard: backend không phản hồi, dùng dữ liệu cục bộ.');
        seedOfflineDashboardData();
        renderDashboardState();
        loadSavingsData();
        loadLoansData();
        loadPaymentBillers();
        loadNotifications();
      }
    }
    // Load data on page load
    loadDashboardData();

    // ---------- Secondary section loaders ----------

    async function loadSavingsData() {
      try {
        const productsData = await window.VCB.api.savings.getSavingsProducts();
        if (productsData.success) {
          dashState.savingsProducts = productsData.data.products || [];
        }
      } catch (error) {
        console.info('Failed to load savings products:', error);
      }
      try {
        const savingsData = await window.VCB.api.savings.getUserSavings();
        if (savingsData.success) {
          dashState.userSavings = savingsData.data.savings || [];
          if (savingsData.data.summary) {
            dashState.savingsBalance = savingsData.data.summary.totalPrincipal;
          }
          renderSavingsList();
          renderDashboardState();
        }
      } catch (error) {
        console.info('Failed to load user savings:', error);
      }
    }

    function renderSavingsList() {
      const list = document.getElementById('savingsList');
      if (!list) return;
      if (!dashState.userSavings.length) {
        list.innerHTML = '<li><div><strong>Chưa có sổ tiết kiệm</strong><span>Mở sổ mới để bắt đầu tích lũy</span></div></li>';
        return;
      }
      list.innerHTML = dashState.userSavings.map(s => {
        const maturity = s.maturity_date ? new Date(s.maturity_date).toLocaleDateString('vi-VN') : 'Không kỳ hạn';
        const term = s.term_months ? `${s.term_months} tháng` : 'Linh hoạt';
        const rate = s.interest_rate ? ` — ${s.interest_rate}%/năm` : '';
        return `
          <li>
            <div><strong>${escapeHtml(s.product_name || 'Sổ tiết kiệm')} (${escapeHtml(term)}${escapeHtml(rate)})</strong><span>Số TK: ${escapeHtml(s.account_number || '')} • Đáo hạn: ${escapeHtml(maturity)}</span></div>
            <strong>${fmtVND(s.principal_amount || s.account_balance || 0)}</strong>
          </li>
        `;
      }).join('');
    }

    function findSavingsProduct(termMonths) {
      const products = dashState.savingsProducts || [];
      return products.find(p => p.code === 'SAVINGS_' + termMonths + 'M')
        || products.find(p => (p.terms || []).includes(termMonths))
        || products[0]
        || null;
    }

    async function loadLoansData() {
      try {
        const loansData = await window.VCB.api.loans.getUserLoans();
        if (loansData.success) {
          dashState.loans = loansData.data.loans || [];
          renderLoansPanel();
        }
      } catch (error) {
        console.info('Failed to load user loans:', error);
      }
      try {
        const productsData = await window.VCB.api.loans.getLoanProducts();
        if (productsData.success) {
          dashState.loanProducts = productsData.data.products || [];
        }
      } catch (error) {
        console.info('Failed to load loan products:', error);
      }
    }

    function renderLoansPanel() {
      const panel = document.querySelector('#section-loans .dash-grid-2 > .dash-panel:last-child');
      if (!panel) return;
      if (!dashState.loans.length) {
        panel.innerHTML = `
          <h3 class="dash-panel__title">Hạn mức vay tín chấp ưu đãi</h3>
          <p class="dash-muted">Bạn chưa có khoản vay cá nhân nào. Khi đăng ký vay tín chấp, dư nợ và lịch trả góp sẽ hiển thị tại đây.</p>
          <p class="dash-muted">Hạn mức tham khảo: <strong>300.000.000 ₫</strong> (Lãi suất từ 8.5%/năm).</p>
          <a href="tel:1900545413" class="btn btn-secondary">Liên hệ tư vấn 1900 54 54 13</a>
        `;
        return;
      }
      panel.innerHTML = `
        <h3 class="dash-panel__title">Khoản vay của bạn</h3>
        <ul class="dash-list">
          ${dashState.loans.map(l => `
            <li>
              <div><strong>${escapeHtml(l.product_name || 'Khoản vay')}</strong><span>Dư nợ: ${fmtVND(l.outstanding_balance || 0)} • Trả góp: ${fmtVND(l.monthly_payment || 0)}/tháng</span></div>
              <strong>${escapeHtml(l.status === 'active' ? 'Đang trả' : 'Đã tất toán')}</strong>
            </li>
          `).join('')}
        </ul>
      `;
    }

    const SERVICE_BILLER_CATEGORY = {
      'bill-evn': 'electricity',
      'bill-water': 'water',
      'bill-net': 'internet'
    };

    const SERVICE_BILLER_FALLBACK = {
      'bill-evn': { code: 'EVN', name: 'Điện lực (EVN)' },
      'bill-water': { code: 'HANOI_WATER', name: 'Nước sạch Hà Nội' },
      'bill-net': { code: 'VNPT', name: 'VNPT' }
    };

    async function loadPaymentBillers() {
      try {
        const data = await window.VCB.api.payments.getBillers();
        if (data.success) {
          dashState.billers = data.data.billers || [];
        }
      } catch (error) {
        console.info('Failed to load billers:', error);
      }
    }

    function findBillerForService(service, serviceLabel) {
      const category = SERVICE_BILLER_CATEGORY[service];
      const found = category ? (dashState.billers || []).find(b => b.category === category) : null;
      if (found) return { code: found.code, name: found.name };
      return SERVICE_BILLER_FALLBACK[service] || { code: service, name: serviceLabel };
    }

    function detectCarrier(phone) {
      const prefixes = {
        '032': 'VIETTEL', '033': 'VIETTEL', '034': 'VIETTEL', '035': 'VIETTEL',
        '036': 'VIETTEL', '037': 'VIETTEL', '038': 'VIETTEL', '039': 'VIETTEL',
        '058': 'VIETTEL', '059': 'VIETTEL', '096': 'VIETTEL', '097': 'VIETTEL',
        '098': 'VIETTEL', '099': 'VIETTEL',
        '070': 'MOBIFONE', '076': 'MOBIFONE', '077': 'MOBIFONE', '078': 'MOBIFONE',
        '079': 'MOBIFONE', '090': 'MOBIFONE', '093': 'MOBIFONE',
        '081': 'VINAPHONE', '082': 'VINAPHONE', '083': 'VINAPHONE', '084': 'VINAPHONE',
        '085': 'VINAPHONE', '088': 'VINAPHONE', '089': 'VINAPHONE'
      };
      const digits = String(phone).replace(/\D/g, '');
      return prefixes[digits.slice(0, 3)] || 'MOBILE';
    }

    async function loadNotifications() {
      const api = window.VCB.api.notifications;
      if (!api) return;
      try {
        const countData = await api.getUnreadCount();
        const unread = countData && countData.data ? (countData.data.unreadCount || 0) : 0;
        if (notificationBadge) {
          notificationBadge.textContent = unread;
          notificationBadge.classList.toggle('hidden', unread <= 0);
        }
        if (notificationTitle) {
          notificationTitle.textContent = `Thông báo (${unread} mới)`;
        }
        const listData = await api.getNotifications({ limit: 10 });
        const items = listData && listData.data ? (listData.data.notifications || []) : [];
        const listEl = notificationPopover ? notificationPopover.querySelector('.notification-popover__list') : null;
        if (listEl) {
          listEl.innerHTML = items.length
            ? items.map(n => `
              <li class="notification-item${n.is_read ? '' : ' unread'}" data-notification-id="${escapeHtml(n.id)}">
                ${escapeHtml(n.title || n.message || '')}<time>${escapeHtml(n.created_at ? new Date(n.created_at).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '')}</time>
              </li>
            `).join('')
            : '<li class="notification-item">Không có thông báo nào.</li>';
        }
      } catch (error) {
        console.info('Failed to load notifications:', error);
      }
    }

    function fmtVND(amount) {
      return new Intl.NumberFormat('vi-VN').format(Math.abs(amount)) + ' ₫';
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
      const overviewIncome = document.querySelector('#section-overview .stat-value.text-income');
      if (overviewIncome) overviewIncome.textContent = '+' + fmtVND(dashState.monthlyIncome);

      if (dashState.checkingAccountNumber) {
        const overviewAccountNumber = document.querySelector('#section-overview .account-card.primary .account-number');
        if (overviewAccountNumber) overviewAccountNumber.textContent = 'STK: ' + dashState.checkingAccountNumber;
        const accountsAccountNumber = document.querySelector('#section-accounts .account-card.primary .account-number');
        if (accountsAccountNumber) accountsAccountNumber.textContent = 'Số TK: ' + dashState.checkingAccountNumber;
      }

      if (dashState.creditCard) {
        const cardTitle = `${dashState.creditCard.card_name || 'Thẻ tín dụng'} ${dashState.creditCard.card_number_masked || ''}`.trim();
        const cardsPanelTitle = document.querySelector('#section-cards .dash-panel__title');
        if (cardsPanelTitle && cardTitle) cardsPanelTitle.textContent = cardTitle;
        const loansPanelTitle = document.querySelector('#section-loans .dash-panel__title');
        if (loansPanelTitle && cardTitle) loansPanelTitle.textContent = cardTitle;
      }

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
          <td data-label="Ngày giờ">${escapeHtml(t.time)}</td>
          <td data-label="Mô tả">${escapeHtml(t.desc)}</td>
          <td data-label="Danh mục"><span class="category ${escapeHtml(t.cat)}">${escapeHtml(t.catLabel)}</span></td>
          <td class="text-right ${t.amount >= 0 ? 'text-income' : 'text-expense'}" data-label="Số tiền">${t.amount >= 0 ? '+' : '-'}${fmtVND(t.amount)}</td>
          <td data-label="Trạng thái"><span class="status success">${escapeHtml(t.status)}</span></td>
        </tr>
      `).join('');

      const recentBody = document.getElementById('transactionsBody');
      const fullBody = document.getElementById('transactionsFullBody');
      const emptyRow = `<tr><td colspan="5" class="transactions-empty">Chưa có giao dịch nào. Giao dịch sẽ hiện ở đây sau khi bạn thực hiện chuyển tiền, thanh toán hoặc nạp thẻ.</td></tr>`;
      if (recentBody) recentBody.innerHTML = dashState.transactions.length ? renderRows(dashState.transactions.slice(0, 5)) : emptyRow;
      if (fullBody) fullBody.innerHTML = dashState.transactions.length ? renderRows(dashState.transactions) : emptyRow;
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
          window.location.href = siteUrl('pages/cards/dang-ky-the/index.html?cardId=vcb-visa-classic');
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

      notificationPopover.addEventListener('click', async function(e) {
        e.stopPropagation();
        const item = e.target.closest('.notification-item[data-notification-id]');
        if (item && item.classList.contains('unread')) {
          item.classList.remove('unread');
          const api = window.VCB.api.notifications;
          if (api && typeof api.markRead === 'function') {
            try {
              await api.markRead(item.dataset.notificationId);
            } catch (markError) {
              console.error('Failed to mark notification read:', markError);
            }
          }
          loadNotifications();
        }
      });

      markNotificationsRead?.addEventListener('click', async function() {
        const api = window.VCB.api.notifications;
        if (api && typeof api.markAllRead === 'function') {
          try {
            await api.markAllRead();
          } catch (markAllError) {
            console.error('Failed to mark all notifications read:', markAllError);
          }
        }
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
      window.location.href = siteUrl('index.html');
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
    const BANK_CODES = {
      'Vietcombank': 'VCB',
      'BIDV': 'BIDV',
      'VietinBank': 'CTG',
      'Techcombank': 'TCB',
      'MBBank': 'MBB'
    };

    document.getElementById('transferForm')?.addEventListener('submit', async function(e) {
      e.preventDefault();
      const account = document.getElementById('transferAccount').value.trim();
      const receiver = document.getElementById('transferReceiver').value.trim();
      const bank = document.getElementById('transferBank').value;
      const amount = parseInt(document.getElementById('transferAmount').value, 10);
      const note = document.getElementById('transferNote').value.trim();

      if (!account || !receiver || isNaN(amount) || amount < 10000) {
        showFeedback('transferFeedback', 'Vui lòng nhập đầy đủ thông tin và số tiền tối thiểu 10.000 ₫.', false);
        return;
      }
      if (amount > dashState.checkingBalance) {
        showFeedback('transferFeedback', 'Số dư tài khoản thanh toán không đủ.', false);
        return;
      }
      if (!dashState.checkingAccountId) {
        showFeedback('transferFeedback', 'Không xác định được tài khoản nguồn. Vui lòng tải lại trang.', false);
        return;
      }

      setFormPending(this, true);
      try {
        const res = await dashApiRequest('POST', '/accounts/transfer', {
          fromAccountId: dashState.checkingAccountId,
          toAccountNumber: account,
          toAccountName: receiver,
          toBankCode: BANK_CODES[bank] || bank,
          amount: amount,
          purpose: note || 'Chuyển tiền VCB Digibank'
        });
        showFeedback('transferFeedback', res.message || `Chuyển thành công ${fmtVND(amount)} tới ${receiver}.`, true);
        this.reset();
        await loadDashboardData();
      } catch (err) {
        showFeedback('transferFeedback', err.message || 'Chuyển tiền thất bại. Vui lòng thử lại.', false);
      } finally {
        setFormPending(this, false);
      }
    });

    // Payment Form
    document.getElementById('paymentForm')?.addEventListener('submit', async function(e) {
      e.preventDefault();
      const serviceSelect = document.getElementById('paymentService');
      const service = serviceSelect.value;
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
      if (!dashState.checkingAccountId) {
        showFeedback('paymentFeedback', 'Không xác định được tài khoản nguồn. Vui lòng tải lại trang.', false);
        return;
      }

      setFormPending(this, true);
      try {
        let res;
        if (service === 'topup') {
          if (!/^\d{9,11}$/.test(code.replace(/\D/g, ''))) {
            showFeedback('paymentFeedback', 'Số điện thoại không hợp lệ.', false);
            return;
          }
          res = await window.VCB.api.payments.topupPhone(
            dashState.checkingAccountId,
            code,
            amount,
            detectCarrier(code)
          );
        } else {
          const biller = findBillerForService(service, serviceLabel);
          res = await dashApiRequest('POST', '/payments/pay-bill', {
            accountId: dashState.checkingAccountId,
            billerCode: biller.code,
            billerName: biller.name,
            customerReference: code,
            amount: amount
          });
        }
        showFeedback('paymentFeedback', res.message || `Thanh toán thành công ${fmtVND(amount)} (${serviceLabel}).`, true);
        this.reset();
        await loadDashboardData();
      } catch (err) {
        showFeedback('paymentFeedback', err.message || 'Thanh toán thất bại. Vui lòng thử lại.', false);
      } finally {
        setFormPending(this, false);
      }
    });

    // Card Lock & Limit
    document.getElementById('toggleCardLockBtn')?.addEventListener('click', async function() {
      const card = dashState.creditCard;
      if (!card) {
        showFeedback('cardManageFeedback', 'Không tìm thấy thẻ tín dụng. Vui lòng tải lại trang.', false);
        return;
      }
      this.disabled = true;
      try {
        const res = await dashApiRequest('PUT', `/cards/my/cards/${card.id}/status`, {
          action: dashState.cardLocked ? 'unblock' : 'block'
        });
        dashState.cardLocked = !dashState.cardLocked;
        card.status = dashState.cardLocked ? 'blocked' : 'active';
        renderDashboardState();
        showFeedback(
          'cardManageFeedback',
          res.message || (dashState.cardLocked ? 'Thẻ đã được tạm khóa an toàn.' : 'Thẻ đã được mở khóa.'),
          true
        );
      } catch (err) {
        showFeedback('cardManageFeedback', err.message || 'Thao tác thẻ thất bại. Vui lòng thử lại.', false);
      } finally {
        this.disabled = false;
      }
    });

    document.getElementById('cardLimitForm')?.addEventListener('submit', async function(e) {
      e.preventDefault();
      const card = dashState.creditCard;
      if (!card) {
        showFeedback('cardManageFeedback', 'Không tìm thấy thẻ tín dụng. Vui lòng tải lại trang.', false);
        return;
      }
      const newLimit = parseInt(document.getElementById('newCardLimit').value, 10);
      if (isNaN(newLimit) || newLimit <= 0) {
        showFeedback('cardManageFeedback', 'Hạn mức không hợp lệ.', false);
        return;
      }
      const onlinePay = document.getElementById('toggleOnlinePay')?.checked !== false;

      setFormPending(this, true);
      try {
        const res = await dashApiRequest('PUT', `/cards/my/cards/${card.id}/limits`, {
          monthlyLimit: newLimit,
          onlineLimit: onlinePay ? newLimit : 0
        });
        dashState.creditLimit = newLimit;
        renderDashboardState();
        showFeedback('cardManageFeedback', res.message || `Đã cập nhật hạn mức thẻ thành ${fmtVND(newLimit)}.`, true);
      } catch (err) {
        showFeedback('cardManageFeedback', err.message || 'Cập nhật hạn mức thất bại. Vui lòng thử lại.', false);
      } finally {
        setFormPending(this, false);
      }
    });

    // Savings Form
    document.getElementById('savingsForm')?.addEventListener('submit', async function(e) {
      e.preventDefault();
      const termRaw = document.getElementById('savingsTerm').value;
      const termMonths = parseInt(termRaw, 10) || 12;
      const amount = parseInt(document.getElementById('savingsAmount').value, 10);
      if (isNaN(amount) || amount < 1000000) {
        showFeedback('savingsFeedback', 'Số tiền gửi tiết kiệm tối thiểu là 1.000.000 ₫.', false);
        return;
      }
      if (amount > dashState.checkingBalance) {
        showFeedback('savingsFeedback', 'Số dư tài khoản thanh toán không đủ.', false);
        return;
      }
      if (!dashState.checkingAccountId) {
        showFeedback('savingsFeedback', 'Không xác định được tài khoản nguồn. Vui lòng tải lại trang.', false);
        return;
      }

      const product = findSavingsProduct(termMonths);
      const rollover = document.getElementById('savingsRollover')?.value || 'auto-all';
      const fallbackRate = parseFloat((termRaw.split('|')[1] || '').replace('%', '')) || 0;

      setFormPending(this, true);
      try {
        const res = await dashApiRequest('POST', '/savings', {
          accountId: dashState.checkingAccountId,
          productCode: product ? product.code : 'SAVINGS_' + termMonths + 'M',
          productName: product ? product.name : 'Tiết kiệm ' + termMonths + ' tháng',
          principalAmount: amount,
          interestRate: product ? product.interestRate : fallbackRate,
          termMonths: termMonths,
          autoRenewal: rollover !== 'close'
        });
        showFeedback('savingsFeedback', res.message || `Mở thành công sổ tiết kiệm số tiền ${fmtVND(amount)}.`, true);
        this.reset();
        await loadDashboardData();
      } catch (err) {
        showFeedback('savingsFeedback', err.message || 'Mở sổ tiết kiệm thất bại. Vui lòng thử lại.', false);
      } finally {
        setFormPending(this, false);
      }
    });

    // Repay Credit Card Debt / Loan
    document.getElementById('repayCreditForm')?.addEventListener('submit', async function(e) {
      e.preventDefault();
      const amount = parseInt(document.getElementById('repayAmount').value, 10);
      if (isNaN(amount) || amount <= 0) {
        showFeedback('loanFeedback', 'Vui lòng nhập số tiền thanh toán hợp lệ.', false);
        return;
      }
      if (!dashState.checkingAccountId) {
        showFeedback('loanFeedback', 'Không xác định được tài khoản nguồn. Vui lòng tải lại trang.', false);
        return;
      }

      const creditCard = dashState.creditCard;
      const activeLoan = (dashState.loans || []).find(l => l.status === 'active');
      if (!creditCard && !activeLoan) {
        showFeedback('loanFeedback', 'Bạn không có thẻ tín dụng hoặc khoản vay nào để thanh toán.', true);
        return;
      }
      if (creditCard && (dashState.creditDebt || 0) <= 0 && !activeLoan) {
        showFeedback('loanFeedback', 'Thẻ tín dụng của bạn không có dư nợ cần thanh toán.', true);
        return;
      }

      setFormPending(this, true);
      try {
        let res;
        if (creditCard) {
          res = await dashApiRequest('POST', `/cards/my/cards/${creditCard.id}/repay`, {
            fromAccountId: dashState.checkingAccountId,
            amount: amount,
            paymentType: 'custom'
          });
        } else {
          res = await dashApiRequest('POST', `/loans/${activeLoan.id}/repay`, {
            fromAccountId: dashState.checkingAccountId,
            amount: amount
          });
        }
        showFeedback('loanFeedback', res.message || `Đã thanh toán ${fmtVND(amount)} dư nợ.`, true);
        this.reset();
        await loadDashboardData();
      } catch (err) {
        showFeedback('loanFeedback', err.message || 'Thanh toán thất bại. Vui lòng thử lại.', false);
      } finally {
        setFormPending(this, false);
      }
    });

    // Settings Form
    document.getElementById('settingsForm')?.addEventListener('submit', async function(e) {
      e.preventDefault();
      const newName = document.getElementById('settingsDisplayName').value.trim();
      if (!newName) {
        showFeedback('settingsFeedback', 'Tên hiển thị không được để trống.', false);
        return;
      }

      setFormPending(this, true);
      try {
        const res = await window.VCB.api.auth.updateProfile({ fullName: newName });
        dashState.displayName = newName;
        sessionStorage.setItem('vcb_display_name', newName);
        renderDashboardState();
        showFeedback('settingsFeedback', (res && res.message) || 'Đã lưu cài đặt tài khoản thành công.', true);
      } catch (err) {
        showFeedback('settingsFeedback', err.message || 'Không lưu được cài đặt. Vui lòng thử lại.', false);
      } finally {
        setFormPending(this, false);
      }
    });
    // Logout handler
    document.getElementById('logoutBtn')?.addEventListener('click', async function(e) {
      e.preventDefault();
      if (confirm('Bạn có chắc chắn muốn đăng xuất?')) {
        try {
          await window.VCB.api.logout();
          window.location.href = siteUrl('pages/auth/login.html');
        } catch (error) {
          console.error('Logout error:', error);
          // Force logout even if API fails
          window.location.href = siteUrl('pages/auth/login.html');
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
