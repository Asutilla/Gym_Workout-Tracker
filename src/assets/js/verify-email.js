/* Consumes the signed query string from the verification email. */
(async () => {
  const status = $('#veStatus');
  if (!status) return;

  const query = new URLSearchParams(location.search);
  const payload = {
    id: query.get('id') || '',
    hash: query.get('hash') || '',
    expires: Number(query.get('expires')) || 0,
    signature: query.get('signature') || '',
  };

  if (!payload.id || !payload.signature) {
    status.textContent = 'This verification link is invalid or has expired.';
    return;
  }

  try {
    const response = await fetch(`${window.HEZRON_API}/api/email/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await response.json().catch(() => ({}));
    if (response.ok) {
      try {
        const raw = localStorage.getItem('hezron.ascension.v1');
        const state = raw ? JSON.parse(raw) : {};
        if (state.auth) {
          state.auth.verified = true;
          localStorage.setItem('hezron.ascension.v1', JSON.stringify(state));
        }
      } catch { /* private mode */ }
    }
    status.textContent = response.ok
      ? 'Email verified. You can sign in now.'
      : (data.message || 'We could not verify that link.');
  } catch {
    status.textContent = 'Unable to reach the verification server. Try again later.';
  }
})();
