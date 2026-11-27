/* ============================================================
   HEZRON ASCENSION — auth pages (index split / sign-in / create)
   ============================================================ */

function initTabs() {
  const tabs = $$('.auth__tabs button');
  const panes = $$('[data-pane]');
  const sync = name => {
    tabs.forEach(t => t.classList.toggle('is-active', t.dataset.tab === name));
    panes.forEach(p => p.classList.toggle('hide', p.dataset.pane !== name));
    const url = name === 'signup' ? 'create-account.html' : 'index.html';
    try { history.replaceState(null, '', url); } catch { /* file:// or locked history — tabs still work */ }
    $$('#eyebrowNode').forEach(e => { e.textContent = name === 'signup' ? 'Create a profile' : 'Hezron account'; });
    const hero = $('#heroTitle'), heroSub = $('#heroSub'), stats = $('#heroStats');
    if (!hero) return;
    if (name === 'signup') {
      hero.innerHTML = 'Make every set<br><span class="grad-text">count.</span>';
      heroSub.textContent = 'Keep your equipment, target muscles, and workout preferences ready for the next session.';
      stats.innerHTML = statRow('Local', 'Browser storage', '') + statRow('Private', 'No cloud profile', '') + statRow('Free', 'Full workout flow', '');
    } else {
      hero.innerHTML = 'Build a workout.<br><span class="grad-text">Track every set.</span>';
      heroSub.textContent = 'Choose your equipment and target muscles, generate a practical routine, and log the work from one simple app.';
      stats.innerHTML = statRow('3', 'Workout steps', '') + statRow('Offline', 'Local storage', 'accent') + statRow('Free', 'No account needed', '');
    }
  };
  tabs.forEach(t => t.addEventListener('click', () => sync(t.dataset.tab)));
  const initial = location.pathname.includes('create-account') ? 'signup' : 'signin';
  sync(initial);
}

function statRow(val, label, cls) {
  return `<div class="auth__stat"><b class="${cls}">${val}</b><span>${label}</span></div>`;
}

function initAuthForms() {
  // password visibility
  $$('[data-toggle-pw]').forEach(b => b.addEventListener('click', () => {
    const i = $('#' + b.dataset.togglePw);
    if (!i) return;
    const on = i.type === 'password';
    i.type = on ? 'text' : 'password';
    b.innerHTML = ICONS.eye;
    // Same glyph either way; only the fill state signals visibility.
    b.style.opacity = on ? '1' : '.6';
    b.setAttribute('aria-label', on ? 'Hide password' : 'Show password');
  }));

  // strength meter on the signup password
  const pw = $('#suPw'), meter = $('#pwMeter'), hint = $('#pwHint');
  if (pw && meter) {
    const fill = el('i', { style: 'display:block;height:100%;width:0;background:#ff4b23;border-radius:3px;transition:width .3s,width .3s' });
    meter.append(fill);
    pw.addEventListener('input', () => {
      const v = pw.value;
      let score = 0;
      if (v.length >= 8) score++;
      if (/[A-Z]/.test(v)) score++;
      if (/[0-9]/.test(v)) score++;
      if (/[^A-Za-z0-9]/.test(v)) score++;
      const pct = (score / 4) * 100;
      fill.style.width = pct + '%';
      fill.style.background = score <= 1 ? '#ff4b23' : score === 2 ? '#ffb020' : '#34d17b';
      if (hint) hint.textContent = v ? (score <= 1 ? 'Weak — add length, numbers, symbols' : score === 2 ? 'Fair — mix in symbols' : 'Strong encryption key') : 'Min 8 characters';
    });
  }

  // live form validation — sign-in fields included so neither form submits unchecked
  const rules = {
    '#suName': v => v.trim().length >= 2 || 'Enter your full name',
    '#suEmail': v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || 'Enter a valid email',
    '#suPw': v => v.length >= 8 || 'Minimum 8 characters',
    '#suPw2': v => v === (pw?.value || '') || 'Passwords do not match',
    '#siEmail': v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || 'Enter a valid email',
    '#siPw': v => v.length >= 1 || 'Enter your password',
  };
  Object.entries(rules).forEach(([sel, fn]) => {
    const f = $(sel);
    if (!f) return;
    f.addEventListener('blur', () => {
      if (!f.value) return;
      const r = fn(f.value);
      setFieldState(f, r === true, r === true ? '' : r);
    });
    f.addEventListener('input', () => setFieldState(f, true, ''));
  });

  $$('form[data-auth]').forEach(form => {
    form.addEventListener('submit', e => {
      e.preventDefault();
      let ok = true;
      $$('input, .check input', form).forEach(f => {
        if (f.type === 'checkbox' || f.type === 'hidden') return;
        // Empty fields used to skip validation entirely — blank credentials sailed through.
        if (!f.value || !String(f.value).trim()) { setFieldState(f, false, 'Required'); ok = false; return; }
        const rule = Object.entries(rules).find(([sel]) => sel === '#' + f.id);
        if (rule) {
          const r = rule[1](f.value);
          if (r !== true) { setFieldState(f, false, r); ok = false; }
        }
      });
      // All lookups are scoped to the SUBMITTED form. Both panes live in one
      // DOM, so a global $('#terms') grabbed the hidden signup form's terms
      // box and gated every sign-in behind a checkbox the user couldn't see.
      const terms = form.querySelector('#terms');
      if (terms && !terms.checked) { toast('Accept the terms to continue'); ok = false; }
      const pwField = form.querySelector('#suPw');
      const conf = form.querySelector('#suPw2');
      if (conf && conf.value && pwField && conf.value !== pwField.value) {
        setFieldState(conf, false, 'Passwords do not match'); ok = false;
      }
      if (!ok) { toast('Check the highlighted fields'); return; }

      const btn = $('[data-submit]', form);
      btn.disabled = true;
      btn.innerHTML = `<span style="opacity:.8">Opening profile</span>`;

      const name = form.querySelector('#suName')?.value.trim();
      const email = form.dataset.auth === 'signup'
        ? form.querySelector('#suEmail').value.trim()
        : form.querySelector('#siEmail').value.trim();
      const rememberBox = form.querySelector('#remember');
      const isSignup = form.dataset.auth === 'signup';
      const password = form.querySelector(isSignup ? '#suPw' : '#siPw')?.value || '';
      const payload = isSignup
        ? { name: name || email.split('@')[0], email, password, password_confirmation: form.querySelector('#suPw2')?.value || '', unit: S.units }
        : { email, password };

      fetch(isSignup ? `${window.HEZRON_API}/api/register` : `${window.HEZRON_API}/api/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(payload),
      })
        .then(async response => {
          const data = await response.json().catch(() => ({}));
          if (!response.ok) throw data;
          return data;
        })
        .then(data => {
          const user = data.user;
          localStorage.setItem('hezron.api.token', data.token);
          S.auth = {
            name: user.display_name || user.name || email.split('@')[0],
            email: user.email,
            signedIn: true,
            remember: rememberBox?.checked ?? true,
            role: user.role,
            unit: user.unit,
            verified: user.email_verified_at != null,
          };
          persist('auth');
          const day = globalThis.WorkoutData?.dayKey?.();
          if (day) {
            S.days = globalThis.WorkoutData?.upsertDay?.(S.days, day, { login: true }) ?? (S.days || {});
            persist('days');
          }
          if (user.unit === 'lb' || user.unit === 'kg') {
            S.units = user.unit;
            persist('units');
          }
          const unverifiedSignup = isSignup && user.email_verified_at === null;
          if (unverifiedSignup) {
            try { sessionStorage.setItem('hezron.verify.notice', 'Check your email to verify your account'); } catch { /* ignore */ }
          }
          toast(unverifiedSignup
            ? 'Account created — check your email to verify your account'
            : (isSignup ? 'Account created' : 'Signed in'));
          // Give the verification hint time to be read before navigating.
          setTimeout(() => { location.href = 'home.html'; }, unverifiedSignup ? 1800 : 620);
        })
        .catch(error => {
          btn.disabled = false;
          btn.innerHTML = isSignup ? 'Create account' : 'Sign in';
          const message = error?.errors?.email?.[0]
            || error?.message
            || 'Unable to connect to the authentication server';
          toast(message);
        });
    });
  });

  // social / passkey buttons are prototype affordances
  $$('[data-stub]').forEach(b => b.addEventListener('click', () => {
    toast(`${b.textContent.trim()} — prototype only, no provider wired`);
  }));
}

function setFieldState(input, ok, msg) {
  const wrap = input.closest('.field') || input.parentElement;
  let note = $('.field__err', wrap);
  input.style.borderColor = ok ? '' : 'var(--accent)';
  if (!ok) {
    if (!note) { note = el('div', { class: 'field__err' }); wrap.append(note); }
    note.className = 'field__err';
    note.style.cssText = 'color:var(--accent);font-family:var(--font-mono);font-size:10px;letter-spacing:.1em;text-transform:uppercase;margin-top:6px';
    note.textContent = msg;
  } else if (note) note.remove();
}

// Captured before initTabs() rewrites the URL, which strips the query string.
const LANDED_EXPIRED = /(?:[?&])expired=1(?:&|$)/.test(location.search);

document.addEventListener('DOMContentLoaded', () => {
  if ($('.auth__tabs')) initTabs();
  if ($('form[data-auth]')) initAuthForms();
  announceExpiredSession();
});

// A 401 elsewhere in the app drops the session and lands here; say why instead
// of showing a blank sign-in form the athlete did not ask for.
function announceExpiredSession() {
  let notice = '';
  try {
    notice = sessionStorage.getItem('hezron.session.notice') || '';
    sessionStorage.removeItem('hezron.session.notice');
  } catch { /* private mode — fall back to the query flag */ }
  if (!notice && !LANDED_EXPIRED) return;
  toast(notice || 'Session expired — sign in again.');
}