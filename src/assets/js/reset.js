/* Password recovery pages only. Kept separate from auth.js because that
   handler assumes #siEmail/#siPw and rewrites the URL through its tabs. */
(() => {
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const GENERIC = 'If that account exists, a reset link has been sent.';

  const query = new URLSearchParams(location.search);
  const emailField = $('#rsEmail');
  if (emailField) emailField.value = query.get('email') || '';
  const tokenField = $('#rsToken');
  if (tokenField) tokenField.value = query.get('token') || '';

  const submit = async (form, event) => {
    event.preventDefault();
    const button = $('[data-reset-submit]', form);
    const original = button?.innerHTML;
    const isReset = form.id === 'resetForm';

    const email = (isReset ? $('#rsEmail') : $('#frEmail')).value.trim();
    if (!EMAIL.test(email)) {
      toast('Enter a valid email address');
      return;
    }

    let body = { email };
    if (isReset) {
      const token = $('#rsToken').value.trim();
      const password = $('#rsPw').value;
      const confirmation = $('#rsPw2').value;
      if (!token) { toast('This reset link is missing its token'); return; }
      if (password.length < 8) { toast('Use at least eight characters'); return; }
      if (password !== confirmation) { toast('Passwords do not match'); return; }
      body = { token, email, password, password_confirmation: confirmation };
    }

    if (button) { button.disabled = true; button.textContent = 'Working…'; }
    try {
      const path = isReset ? '/api/reset-password' : '/api/forgot-password';
      const response = await fetch(window.HEZRON_API + path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw data;
      toast(isReset ? (data.message || 'Password reset.') : GENERIC);
      form.reset();
      if (isReset) setTimeout(() => { location.href = 'index.html'; }, 1200);
    } catch (error) {
      toast(error?.message || (isReset ? 'Unable to reset the password right now' : GENERIC));
    } finally {
      if (button) { button.disabled = false; button.innerHTML = original; }
    }
  };

  $('#forgotForm')?.addEventListener('submit', event => submit($('#forgotForm'), event));
  $('#resetForm')?.addEventListener('submit', event => submit($('#resetForm'), event));
})();
