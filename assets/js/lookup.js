// =========================================
// VIETCOMBANK - TRA CỨU HỒ SƠ MỞ THẺ (bản mô phỏng)
// Không gửi, không lưu dữ liệu: chỉ kiểm tra định dạng và hiển thị trạng thái minh họa.
// =========================================
(function() {
  'use strict';

  const form = document.getElementById('lookupForm');
  if (!form) return;

  const input = document.getElementById('lookupValue');
  const label = document.getElementById('lookupLabel');
  const errorEl = document.getElementById('lookupError');
  const result = document.getElementById('lookupResult');
  const who = document.getElementById('lookupWho');

  const MODES = {
    phone: {
      label: 'Số điện thoại đăng ký',
      placeholder: '0900000000 (ví dụ giả lập)',
      maxLength: 10,
      test: v => /^0(3|5|7|8|9)[0-9]{8}$/.test(v),
      error: 'Số điện thoại di động gồm 10 chữ số, bắt đầu bằng 03, 05, 07, 08 hoặc 09.',
      name: 'Số điện thoại'
    },
    id: {
      label: 'Số CCCD đăng ký',
      placeholder: '012345678901 (ví dụ giả lập)',
      maxLength: 12,
      test: v => /^[0-9]{12}$/.test(v) && !/^(\d)\1{11}$/.test(v),
      error: 'Số CCCD phải gồm đúng 12 chữ số.',
      name: 'CCCD'
    }
  };

  function mode() {
    return MODES[form.querySelector('input[name="lookupBy"]:checked')?.value] || MODES.phone;
  }

  function setError(msg) {
    errorEl.textContent = msg;
    input.classList.toggle('error', Boolean(msg));
    input.setAttribute('aria-invalid', String(Boolean(msg)));
  }

  function applyMode() {
    const m = mode();
    label.textContent = m.label;
    input.placeholder = m.placeholder;
    input.maxLength = m.maxLength;
    input.value = input.value.slice(0, m.maxLength);
    setError('');
    result.classList.add('hidden');
  }

  form.querySelectorAll('input[name="lookupBy"]').forEach(r => r.addEventListener('change', applyMode));

  input.addEventListener('input', function() {
    this.value = this.value.replace(/\D/g, '').slice(0, mode().maxLength);
    if (this.classList.contains('error')) setError('');
  });

  form.addEventListener('submit', function(e) {
    e.preventDefault();
    const m = mode();
    const value = input.value.trim();
    if (!value) {
      setError('Vui lòng nhập ' + m.label.toLowerCase() + '.');
      input.focus();
      return;
    }
    if (!m.test(value)) {
      setError(m.error);
      input.focus();
      return;
    }
    setError('');
    who.textContent = m.name + ' •••• ' + value.slice(-4);
    result.classList.remove('hidden');
    result.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  applyMode();
})();
