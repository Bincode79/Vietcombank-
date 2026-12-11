// Trang chu + trang noi dung dung chung (tach tu script.js o dot 24, giu nguyen logic):
// can window.__VCB_RUNTIME co siteUrl/escapeHtml/showToast tu runtime.js nap truoc.
(function() {
  'use strict';
  const { siteUrl, escapeHtml, showToast } = window.__VCB_RUNTIME;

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

})();
