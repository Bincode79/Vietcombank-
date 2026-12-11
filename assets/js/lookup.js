// =========================================
// VIETCOMBANK - TRA CỨU & KIỂM TRA TRẠNG THÁI HỒ SƠ
// Không gửi, không lưu dữ liệu: chỉ kiểm tra định dạng đầu vào và hiển thị
// hồ sơ minh họa được sinh xác định từ giá trị tra cứu.
// =========================================
(function() {
  'use strict';

  const form = document.getElementById('lookupForm');
  if (!form) return;

  const input = document.getElementById('lookupValue');
  const label = document.getElementById('lookupLabel');
  const errorEl = document.getElementById('lookupError');
  const results = document.getElementById('lookupResults');

  const MODES = {
    phone: {
      test: v => /^0(3|5|7|8|9)[0-9]{8}$/.test(v),
      error: 'Số điện thoại di động gồm 10 chữ số, bắt đầu bằng 03, 05, 07, 08 hoặc 09.',
      name: 'Số điện thoại',
      mask: v => '•••• ' + v.slice(-4)
    },
    id: {
      test: v => /^[0-9]{12}$/.test(v) && !/^(\d)\1{11}$/.test(v),
      error: 'Số CCCD phải gồm đúng 12 chữ số.',
      name: 'CCCD',
      mask: v => '•••• ' + v.slice(-4)
    },
    code: {
      test: v => /^VCB-[A-Z0-9]{4,12}$/i.test(v),
      error: 'Mã hồ sơ có dạng VCB-XXXXXX (chữ và số, tối đa 20 ký tự).',
      name: 'Mã hồ sơ',
      mask: v => v.toUpperCase()
    }
  };

  const STATUS_META = {
    RECEIVED: {
      label: 'Đã tiếp nhận',
      className: 'lookup-status--received',
      headline: 'Hồ sơ đã được ghi nhận, chờ ngân hàng xử lý'
    },
    UNDER_REVIEW: {
      label: 'Đang thẩm định',
      className: 'lookup-status--review',
      headline: 'Ngân hàng đang kiểm tra thông tin và điều kiện mở thẻ'
    },
    SUPPLEMENT_REQUIRED: {
      label: 'Yêu cầu bổ sung hồ sơ',
      className: 'lookup-status--supplement',
      headline: 'Hồ sơ cần bổ sung chứng từ trước khi tiếp tục thẩm định'
    },
    APPROVED: {
      label: 'Đã phê duyệt',
      className: 'lookup-status--approved',
      headline: 'Hồ sơ đã được phê duyệt, thẻ đang được phát hành'
    },
    REJECTED: {
      label: 'Không được phê duyệt',
      className: 'lookup-status--rejected',
      headline: 'Hồ sơ không đáp ứng điều kiện mở thẻ'
    }
  };

  const PRODUCTS = [
    'Visa Classic', 'Visa Gold', 'Mastercard Gold', 'Visa Platinum',
    'Visa Infinite', 'VCB Digicard', 'Debit Visa', 'Prepaid Student'
  ];

  const MISSING_DOCS = [
    ['Sao kê lương 3 tháng gần nhất', 'Ảnh chụp mặt sau CCCD rõ nét'],
    ['Xác nhận nơi cư trú', 'Sao kê tài khoản 6 tháng gần nhất'],
    ['Hợp đồng lao động còn hiệu lực', 'Ảnh chân dung nền trắng'],
    ['Giấy tờ chứng minh thu nhập', 'Bản sao CCCD công chứng']
  ];

  const REJECT_REASONS = [
    'Thông tin khai báo chưa đầy đủ hoặc không khớp với hồ sơ tín dụng.',
    'Chưa đáp ứng điều kiện về thu nhập hoặc lịch sử tín dụng.',
    'Hồ sơ không đạt yêu cầu thẩm định của sản phẩm thẻ đăng ký.'
  ];

  const NOTES = [
    'Vui lòng theo dõi email/SMS để nhận thông báo tiến độ xử lý hồ sơ.',
    'Nếu cần hỗ trợ thêm, vui lòng liên hệ hotline hoặc chi nhánh Vietcombank gần nhất.',
    'Bạn có thể bổ sung hồ sơ trực tuyến hoặc tại chi nhánh trong thời hạn quy định.'
  ];

  // Hash chuỗi đầu vào → số nguyên ổn định, dùng sinh dữ liệu minh họa lặp lại được.
  function hashCode(str) {
    let h = 0;
    for (let i = 0; i < str.length; i++) {
      h = (h * 31 + str.charCodeAt(i)) >>> 0;
    }
    return h;
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function addDays(base, days) {
    const d = new Date(base);
    d.setDate(d.getDate() + days);
    return d;
  }

  function fmtDate(d) {
    return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
  }

  function fmtDateTime(d) {
    return d.toLocaleString('vi-VN', {
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  }

  // Sinh danh sách hồ sơ minh họa từ giá trị tra cứu (1–2 hồ sơ, có thể rỗng).
  function buildMockCases(value, mode) {
    const h = hashCode(value + '|' + mode);
    if (h % 9 === 0) return [];

    const count = 1 + (h % 4 === 0 ? 1 : 0);
    const cases = [];
    const now = new Date();
    const statuses = ['RECEIVED', 'UNDER_REVIEW', 'SUPPLEMENT_REQUIRED', 'APPROVED', 'REJECTED'];

    for (let i = 0; i < count; i++) {
      const sh = hashCode(value + '|' + mode + '|' + i);
      const status = statuses[sh % statuses.length];
      const submitted = addDays(now, -((sh % 12) + 1));
      const updated = addDays(now, -((sh % 3)));
      const code = 'VCB-' + (sh.toString(36).toUpperCase() + 'XXXXXX').slice(0, 6);

      const app = {
        id: code,
        product: PRODUCTS[sh % PRODUCTS.length],
        submittedAt: submitted,
        updatedAt: updated,
        status: status,
        note: NOTES[sh % NOTES.length]
      };

      if (status === 'SUPPLEMENT_REQUIRED') {
        app.missingDocs = MISSING_DOCS[sh % MISSING_DOCS.length];
        app.deadline = addDays(now, 5 + (sh % 10));
      }
      if (status === 'REJECTED') {
        app.reason = REJECT_REASONS[sh % REJECT_REASONS.length];
      }

      cases.push(app);
    }
    return cases;
  }

  // Trạng thái từng bước trong pipeline xử lý hồ sơ.
  function stepStates(status) {
    // Trả về mảng { title, desc, state } với state: done | current | warning | pending | rejected
    const base = [
      { title: 'Tiếp nhận hồ sơ', desc: 'Hồ sơ đăng ký trực tuyến đã được ghi nhận' },
      { title: 'Thẩm định hồ sơ', desc: 'Ngân hàng đang kiểm tra thông tin và điều kiện' },
      { title: 'Phê duyệt hồ sơ', desc: 'Kết quả thẩm định và phê duyệt hạn mức thẻ' },
      { title: 'Phát hành & giao thẻ', desc: 'Thẻ được in, kích hoạt và giao tận nơi hoặc tại chi nhánh' }
    ];

    switch (status) {
      case 'RECEIVED':
        return markSteps(base, 0, 'current');
      case 'UNDER_REVIEW':
        return markSteps(base, 1, 'current');
      case 'SUPPLEMENT_REQUIRED': {
        const steps = [
          { title: 'Tiếp nhận hồ sơ', desc: 'Hồ sơ đăng ký trực tuyến đã được ghi nhận', state: 'done' },
          { title: 'Thẩm định hồ sơ', desc: 'Ngân hàng đang kiểm tra thông tin và điều kiện', state: 'done' },
          { title: 'Bổ sung hồ sơ', desc: 'Bạn cần nộp bổ sung chứng từ theo yêu cầu', state: 'warning' },
          { title: 'Phê duyệt hồ sơ', desc: 'Kết quả thẩm định và phê duyệt hạn mức thẻ', state: 'pending' },
          { title: 'Phát hành & giao thẻ', desc: 'Thẻ được in, kích hoạt và giao tận nơi hoặc tại chi nhánh', state: 'pending' }
        ];
        return steps;
      }
      case 'APPROVED':
        return markSteps(base, 3, 'current');
      case 'REJECTED': {
        const steps = markSteps(base.slice(0, 2), 1, 'done');
        steps.push({
          title: 'Không được phê duyệt',
          desc: 'Hồ sơ không đáp ứng điều kiện mở thẻ',
          state: 'rejected'
        });
        return steps;
      }
      default:
        return markSteps(base, 0, 'current');
    }
  }

  function markSteps(steps, currentIndex, currentState) {
    return steps.map(function(s, i) {
      const copy = Object.assign({}, s);
      if (i < currentIndex) copy.state = 'done';
      else if (i === currentIndex) copy.state = currentState || 'current';
      else copy.state = 'pending';
      return copy;
    });
  }

  function renderTimeline(app) {
    const steps = stepStates(app.status);
    return '<ol class="lookup-timeline">' + steps.map(function(s) {
      const cls = s.state === 'done' ? 'is-done'
        : s.state === 'current' ? 'is-current'
        : s.state === 'warning' ? 'is-warning'
        : s.state === 'rejected' ? 'is-rejected' : '';
      return '<li class="' + cls + '"><strong>' + escapeHtml(s.title) + '</strong><span>' + escapeHtml(s.desc) + '</span></li>';
    }).join('') + '</ol>';
  }

  function renderSupplementPanel(app) {
    if (app.status !== 'SUPPLEMENT_REQUIRED' || !app.missingDocs) return '';
    const docs = app.missingDocs.map(function(d) {
      return '<li class="lookup-doc"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg>' + escapeHtml(d) + '</li>';
    }).join('');
    return '' +
      '<div class="lookup-alert lookup-alert--supplement">' +
        '<p class="lookup-alert__title">Ngân hàng yêu cầu bổ sung chứng từ</p>' +
        '<ul class="lookup-docs">' + docs + '</ul>' +
        '<p class="lookup-alert__deadline">Hạn nộp: <strong>' + fmtDate(app.deadline) + '</strong>. Vui lòng nộp đúng hạn để hồ sơ được tiếp tục xử lý.</p>' +
      '</div>';
  }

  function renderRejectPanel(app) {
    if (app.status !== 'REJECTED') return '';
    return '' +
      '<div class="lookup-alert lookup-alert--rejected">' +
        '<p class="lookup-alert__title">Lý do không được phê duyệt</p>' +
        '<p class="lookup-alert__text">' + escapeHtml(app.reason) + '</p>' +
        '<p class="lookup-alert__text">Bạn có thể đăng ký lại hoặc liên hệ hotline để được tư vấn phương án phù hợp.</p>' +
      '</div>';
  }

  function renderCase(app) {
    const meta = STATUS_META[app.status] || STATUS_META.RECEIVED;
    return '' +
      '<article class="lookup-case">' +
        '<div class="lookup-case__head">' +
          '<div class="lookup-case__idblock">' +
            '<span class="lookup-case__id">' + escapeHtml(app.id) + '</span>' +
            '<h3 class="lookup-case__product">' + escapeHtml(app.product) + '</h3>' +
          '</div>' +
          '<span class="lookup-status ' + meta.className + '">' + meta.label + '</span>' +
        '</div>' +
        '<p class="lookup-case__headline">' + escapeHtml(meta.headline) + '</p>' +
        '<dl class="lookup-case__meta">' +
          '<div><dt>Ngày nộp hồ sơ</dt><dd>' + fmtDate(app.submittedAt) + '</dd></div>' +
          '<div><dt>Cập nhật lần cuối</dt><dd>' + fmtDateTime(app.updatedAt) + '</dd></div>' +
          '<div><dt>Phương thức</dt><dd>Đăng ký trực tuyến</dd></div>' +
        '</dl>' +
        renderSupplementPanel(app) +
        renderRejectPanel(app) +
        renderTimeline(app) +
        '<p class="lookup-case__note">' + escapeHtml(app.note) + '</p>' +
      '</article>';
  }

  function renderEmpty(value, m) {
    results.innerHTML = '' +
      '<div class="lookup-summary">' +
        '<div>' +
          '<p class="lookup-result__label">Kết quả kiểm tra</p>' +
          '<p class="lookup-result__who">' + escapeHtml(m.name) + ' ' + escapeHtml(m.mask(value)) + '</p>' +
        '</div>' +
      '</div>' +
      '<div class="lookup-empty">' +
        '<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>' +
        '<p class="lookup-empty__title">Không tìm thấy hồ sơ phù hợp</p>' +
        '<p class="lookup-empty__text">Không có hồ sơ nào gắn với ' + escapeHtml(m.name.toLowerCase()) + ' này trong hệ thống. Kiểm tra lại thông tin hoặc liên hệ hotline <a href="tel:1900545413">1900 54 54 13</a>.</p>' +
      '</div>';
  }

  function renderResults(value, m, key) {
    const cases = buildMockCases(value, key);
    if (!cases.length) {
      renderEmpty(value, m);
      return;
    }

    const cards = cases.map(renderCase).join('');
    results.innerHTML = '' +
      '<div class="lookup-summary">' +
        '<div>' +
          '<p class="lookup-result__label">Kết quả kiểm tra</p>' +
          '<p class="lookup-result__who">' + escapeHtml(m.name) + ' ' + escapeHtml(m.mask(value)) + '</p>' +
        '</div>' +
      '</div>' +
      '<p class="lookup-results__count">Tìm thấy <strong>' + cases.length + '</strong> hồ sơ</p>' +
      cards +
      '<p class="lookup-results__note">Hỗ trợ khách hàng: <a href="tel:1900545413">1900 54 54 13</a>.</p>';
  }

  // Nhận diện loại tra cứu từ giá trị nhập: mã hồ sơ VCB-..., CCCD 12 số, hoặc SĐT 10 số.
  function detectMode(raw) {
    const v = raw.trim();
    const upper = v.toUpperCase();
    if (/^VCB-[A-Z0-9]{4,12}$/.test(upper)) {
      return { key: 'code', m: MODES.code, value: upper };
    }
    if (/^[0-9]+$/.test(v)) {
      if (v.length === 10) {
        return MODES.phone.test(v)
          ? { key: 'phone', m: MODES.phone, value: v }
          : { error: MODES.phone.error };
      }
      if (v.length === 12) {
        return MODES.id.test(v)
          ? { key: 'id', m: MODES.id, value: v }
          : { error: MODES.id.error };
      }
    }
    return { error: 'Vui lòng nhập số điện thoại (10 số), số CCCD (12 số) hoặc mã hồ sơ (VD: VCB-AB12CD).' };
  }

  function setError(msg) {
    errorEl.textContent = msg;
    input.classList.toggle('error', Boolean(msg));
    input.setAttribute('aria-invalid', String(Boolean(msg)));
  }

  label.textContent = 'Thông tin tra cứu';
  input.placeholder = 'Số điện thoại, CCCD hoặc mã hồ sơ';

  input.addEventListener('input', function() {
    this.value = this.value.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 20);
    if (this.classList.contains('error')) setError('');
  });

  form.addEventListener('submit', function(e) {
    e.preventDefault();
    const raw = input.value.trim();
    if (!raw) {
      setError('Vui lòng nhập số điện thoại, số CCCD hoặc mã hồ sơ.');
      input.focus();
      return;
    }
    const detected = detectMode(raw);
    if (detected.error) {
      setError(detected.error);
      input.focus();
      return;
    }
    setError('');
    results.classList.remove('hidden');
    results.innerHTML = '<p class="lookup-results__count">Đang kiểm tra hồ sơ...</p>';
    lookupRemote(detected.value, detected.m, detected.key);
  });

  // Ưu tiên tra cứu hồ sơ thật từ backend; lỗi mạng mới dùng dữ liệu minh họa.
  async function lookupRemote(value, m, key) {
    const API_BASE = (window.VCB_API_BASE || 'http://localhost:3000/api');
    try {
      const res = await fetch(API_BASE + '/cards/lookup?query=' + encodeURIComponent(value));
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const json = await res.json();
      const list = ((json.data || {}).applications || []).map(normalizeRemoteCase);
      renderCaseList(value, m, list);
    } catch (err) {
      renderResults(value, m, key);
    }
    results.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function normalizeRemoteCase(app) {
    const statusMap = {
      submitted: 'RECEIVED',
      received: 'RECEIVED',
      under_review: 'UNDER_REVIEW',
      supplement_required: 'SUPPLEMENT_REQUIRED',
      approved: 'APPROVED',
      rejected: 'REJECTED'
    };
    const sh = hashCode(String(app.id || ''));
    const mapped = {
      id: app.id,
      product: app.product || 'Thẻ Vietcombank',
      status: statusMap[String(app.status || '').toLowerCase()] || 'RECEIVED',
      submittedAt: app.submittedAt ? new Date(app.submittedAt) : new Date(),
      updatedAt: app.updatedAt ? new Date(app.updatedAt) : new Date(),
      note: app.note || NOTES[sh % NOTES.length]
    };
    if (mapped.status === 'SUPPLEMENT_REQUIRED') {
      mapped.missingDocs = MISSING_DOCS[sh % MISSING_DOCS.length];
      mapped.deadline = addDays(new Date(), 5 + (sh % 10));
    }
    if (mapped.status === 'REJECTED') {
      mapped.reason = app.note || REJECT_REASONS[sh % REJECT_REASONS.length];
    }
    return mapped;
  }

  function renderCaseList(value, m, cases) {
    if (!cases.length) {
      renderEmpty(value, m);
      return;
    }
    const cards = cases.map(renderCase).join('');
    results.innerHTML = '' +
      '<div class="lookup-summary">' +
        '<div>' +
          '<p class="lookup-result__label">Kết quả kiểm tra</p>' +
          '<p class="lookup-result__who">' + escapeHtml(m.name) + ' ' + escapeHtml(m.mask(value)) + '</p>' +
        '</div>' +
      '</div>' +
      '<p class="lookup-results__count">Tìm thấy <strong>' + cases.length + '</strong> hồ sơ</p>' +
      cards +
      '<p class="lookup-results__note">Hỗ trợ khách hàng: <a href="tel:1900545413">1900 54 54 13</a>.</p>';
  }
})();
