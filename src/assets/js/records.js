/* ============================================================
   HEZRON ASCENSION — history, profile, admin console
   ============================================================ */

const DAY_MS = 86400000;

const dayKey = d => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const daysAgo = n => {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - n);
  return d;
};

const displayDay = d => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

const weekStart = value => {
  const d = value instanceof Date ? new Date(value) : new Date(value + 'T00:00:00');
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d.getTime();
};

// Streak and consistency are training metrics: logins and idle days must not
// count as workouts. Calendar cell states read S.days separately.
// Only finished sessions count as workouts; the day log also holds login and
// idle days, which must not light up the calendar as training days.
const loggedDates = () => [
  ...(S.history?.iso ? [S.history.iso] : []),
  ...(S.past || []).map(p => p.iso).filter(Boolean),
];
const sessionDates = loggedDates;

const weekStreak = (workoutDays = sessionDates()) => {
  const weeks = new Set(workoutDays.map(iso => weekStart(iso)));
  // Walk by calendar date, not by fixed 7×24h blocks: the latter skips an hour
  // across daylight-saving changes and silently breaks the streak.
  const cursor = new Date();
  cursor.setHours(0, 0, 0, 0);
  cursor.setDate(cursor.getDate() - ((cursor.getDay() + 6) % 7));
  let n = 0;
  while (weeks.has(cursor.getTime())) { n++; cursor.setDate(cursor.getDate() - 7); }
  return n;
};

// Both the day log and saved sessions describe training days. Read them through
// one helper so the calendar, the streak and the consistency rate cannot drift.
const savedSessions = () => [...(S.history ? [S.history] : []), ...(S.past || [])];
const workoutDays = () => globalThis.WorkoutData?.workoutDates?.(S.days, savedSessions()) ?? sessionDates();

const monthTrainingDays = (dates, now) => {
  const prefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  return new Set(dates.filter(iso => iso.startsWith(prefix)).map(iso => +iso.slice(8, 10)));
};

const convertUnitValue = (value, from, to = S.units) => {
  return globalThis.WorkoutData?.convertWeight(value, from, to) ?? value;
};

/* PR values were historically stored as display strings ("36 KG", "+32 KG").
   Parse the load and re-render it in the athlete's current unit standard. */
const formatPrLoad = value => {
  const raw = String(value ?? '').trim();
  const match = raw.match(/^(\+?)\s*([\d.]+)\s*(kgs?|lbs?)?$/i);
  if (!match) return raw;
  const n = parseFloat(match[2]);
  if (!Number.isFinite(n)) return raw;
  const from = match[3] ? (match[3].toLowerCase().startsWith('kg') ? 'kg' : 'lb') : S.units;
  const converted = Math.round(convertUnitValue(n, from) * 10) / 10;
  return `${match[1]}${Number.isInteger(converted) ? converted : converted.toFixed(1)} ${S.units.toUpperCase()}`;
};

/* Seed past sessions the first time stage 06 is opened, so the log,
   chart and calendar describe a real training history rather than zeros. */
function seedHistory() {
  // The archived sessions are seeded once, independently of whatever the most
  // recent live session was — finishing a workout must not erase the log.
  // Archived rows carry full per-set detail (weights in pounds, as logged) so
  // the detail modal shows that session's work — never today's session.
  let seededPast = false;
  if (!S.past || S.past.some(p => !p.exercises?.length)) {
    seededPast = true;
    const mk = (name, muscle, sets) => ({ name, muscle, sets: sets.map(([w, r], i) => ({ n: i + 1, weight: w, reps: r })) });
    const d2 = daysAgo(2), d4 = daysAgo(4), d6 = daysAgo(6), d9 = daysAgo(9);
    S.past = [
      { d: displayDay(d2), iso: dayKey(d2), t: 'Lower Body Quad & Posterior Chain', dur: 54, badges: ['1 PR'], ic: 'leg', exercises: [
        mk('Barbell Back Squat', 'Legs', [[225, 10], [245, 8], [265, 6], [275, 5]]),
        mk('Romanian Deadlift', 'Back', [[185, 10], [205, 8], [225, 8]]),
        mk('Walking Lunge', 'Legs', [[95, 12], [115, 10], [135, 8]]),
      ] },
      { d: displayDay(d4), iso: dayKey(d4), t: 'Push & Deltoid Focus', dur: 46, badges: [], ic: 'fire', exercises: [
        mk('Flat Barbell Bench Press', 'Chest', [[185, 10], [205, 8], [225, 6]]),
        mk('Seated Barbell Press', 'Shoulders', [[115, 10], [135, 8], [155, 6]]),
        mk('Dumbbell Lateral Raise', 'Shoulders', [[25, 15], [30, 12], [35, 12]]),
      ] },
      { d: displayDay(d6), iso: dayKey(d6), t: 'Pull & Lat Width Session', dur: 52, badges: ['1 PR'], ic: 'guard', exercises: [
        mk('Weighted Pull-Up', 'Back', [[45, 8], [70, 6], [90, 5]]),
        mk('Barbell Bent-Over Row', 'Back', [[185, 10], [205, 8], [225, 6]]),
        mk('Cable Face Pull', 'Shoulders', [[70, 15], [80, 12], [90, 12]]),
      ] },
      { d: displayDay(d9), iso: dayKey(d9), t: 'Restorative Mobility & Core', dur: 35, badges: ['Deload'], ic: 'heart', exercises: [
        mk('Cable Crunch', 'Abs', [[90, 15], [100, 12], [110, 12]]),
        mk('Hyperextension', 'Back', [[25, 15], [35, 12], [45, 12]]),
      ] },
    ];
    // Aggregates derive from the authored sets so the log, the detail modal
    // and the totals can never contradict each other.
    S.past.forEach(p => {
      p.sets = p.exercises.reduce((t, e) => t + e.sets.length, 0);
      p.vol = p.exercises.reduce((t, e) => t + e.sets.reduce((s, x) => s + x.weight * x.reps, 0), 0);
    });
    persist('past');
  }

  if (S.history && S.history.exercises?.length) return;

  // If history was deliberately cleared, keep it cleared; only the initial
  // bootstrap should invent a demo session.
  if (!seededPast) return;

  S.history = {
    title: 'Upper Body Hypertrophy',
    date: 'Today', iso: dayKey(new Date()), time: '08:14 AM', duration: 48,
    volume: 1772, unit: 'kg', totalSets: 6, loggedSets: 6, prs: 2,
    prSets: [
      { ex: 'Inclined Dumbbell Bench Press', n: 3 },
      { ex: 'Seated Dumbbell Overhead Press', n: 3 },
    ],
    exercises: [
      { name: 'Inclined Dumbbell Bench Press', muscle: 'Chest', sets: [
        { n: 1, weight: 30, reps: 12 }, { n: 2, weight: 34, reps: 10 }, { n: 3, weight: 36, reps: 8 }] },
      { name: 'Seated Dumbbell Overhead Press', muscle: 'Shoulders', sets: [
        { n: 1, weight: 22, reps: 12 }, { n: 2, weight: 25, reps: 10 }, { n: 3, weight: 27, reps: 10 }] },
    ],
  };
  persist('history');
}

/* Frequency panel. Kept separate from initHistory so logging or removing a
   rest day refreshes the calendar and counts without rebinding page events. */
function renderFrequency() {
  if (!$('#hiCal')) return;
  const now = new Date();
  const dates = workoutDays();
  const monthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const stateOf = iso => globalThis.WorkoutData?.dayState?.(iso, S.days, dates) || '';
  const recent = dates.filter(iso => now.getTime() - new Date(iso + 'T12:00:00').getTime() <= 28 * DAY_MS).length;
  const restDays = Object.keys(S.days || {}).filter(iso => iso.startsWith(monthPrefix) && stateOf(iso) === 'rest').length;

  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const leadBlanks = (new Date(now.getFullYear(), now.getMonth(), 1).getDay() + 6) % 7; // Monday start
  const cells = [];
  for (let i = 0; i < leadBlanks; i++) cells.push('<div class="cal__d is-empty"></div>');
  for (let d = 1; d <= daysInMonth; d++) {
    const isToday = d === now.getDate();
    const key = `${monthPrefix}-${String(d).padStart(2, '0')}`;
    const state = stateOf(key);
    cells.push(`<div class="cal__d ${state ? `is-${state}` : ''}"${isToday ? ' style="outline:1px solid var(--accent)"' : ''}>${isToday ? 'Today' : d}</div>`);
  }
  $('#hiCal').innerHTML = ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(d => `<div class="cal__dow">${d}</div>`).join('') + cells.join('');
  const legend = $('#hiLegend');
  if (legend) legend.innerHTML = `
    <span><i class="cal__key is-login"></i> Signed in</span>
    <span><i class="cal__key is-workout"></i> Workout</span>
    <span><i class="cal__key is-rest"></i> Rest day</span>`;
  const consistency = $('#hiConsistency');
  if (consistency) consistency.textContent = `${(recent / 4).toFixed(1)} workouts / wk`;
  const restCount = $('#hiRestDays');
  if (restCount) restCount.textContent = `${restDays} ${restDays === 1 ? 'day' : 'days'}`;
  const restButton = $('#hiRestAdd');
  if (restButton) {
    // The date input is filled just after the first render, so fall back to
    // today when reading the label on that first pass or after a reload.
    const selected = $('#hiRestDate')?.value || dayKey(now);
    restButton.textContent = S.days?.[selected]?.rest ? 'Remove rest day' : 'Log rest day';
  }
}

function initHistory() {
  const host = $('#logList');
  if (!host) return;
  seedHistory();

  const s = S.history;
  // A finished session is both the current history entry and the newest
  // archive row. Count it once.
  const past = (S.past || []).filter(p => p.iso !== s?.iso);
  const now = new Date();
  const unit = S.units === 'kg' ? 'kg' : 'lb';

  // Archived volumes are pounds; convert for metric athletes so the total
  // agrees with the per-row figures below.
  const inUnit = v => Math.round(convertUnitValue(v, 'lb'));
  const currentVol = s ? Math.round(convertUnitValue(s.volume, s.unit || S.units)) : 0;
  const totalVol = currentVol + past.reduce((t, p) => t + inUnit(p.vol), 0);
  const totalSets = past.reduce((t, p) => t + p.sets, 0) + (s ? (s.loggedSets ?? s.totalSets) : 0);
  const sessionCount = past.length + (s ? 1 : 0);

  // Today's session uses `title` where the archived rows use `t`; normalise
  // so the log renders one shape regardless of origin.
  const currentIsToday = !!s && s.iso === dayKey(now);
  const currentLabel = displayDay(s?.iso ? new Date(s.iso + 'T12:00:00') : now);
  const rows = [
    // The seeded/live session volumes are stored in the unit standard active
    // when they were logged; archived rows were recorded in pounds.
    ...(s ? [{ ...s, unit: s.unit || S.units, vol: currentVol, t: s.title, d: currentLabel, isToday: currentIsToday, dur: s.duration, badges: s.prs ? [`${s.prs} PR`] : [], ic: 'dumbbell' }] : []),
    ...past.map(p => ({ ...p, unit: 'lb', vol: inUnit(p.vol), isToday: p.iso === dayKey(now) })),
  ];

  const dates = workoutDays();
  const monthDays = monthTrainingDays(dates, now);
  const recentSessions = dates.filter(iso => now.getTime() - new Date(iso + 'T12:00:00').getTime() <= 28 * DAY_MS).length;
  const streak = weekStreak(dates);

  $('#hiKicker').textContent = 'Training log';
  $('#hiTitle').textContent = 'Workout History';
  $('#hiStats').innerHTML = `
    <div class="stat">
      <div class="stat__top"><span class="label">Completed sessions</span>${ICONS.scale}</div>
      <b>${sessionCount}<em>${sessionCount === 1 ? 'workout' : 'workouts'}</em></b>
      <p>${past.length} archived${s ? ' · 1 current' : ''}</p>
    </div>
    <div class="stat">
      <div class="stat__top"><span class="label">Total volume</span>${ICONS.up}</div>
      <b>${fmt(totalVol)}<em>${unit}</em></b>
      <p>Across ${totalSets} logged sets</p>
    </div>
    <div class="stat">
      <div class="stat__top"><span class="label">Week streak</span>${ICONS.calendar}</div>
      <b>${streak}<em>${streak === 1 ? 'week' : 'weeks'}</em></b>
      <p>${monthDays.size} training ${monthDays.size === 1 ? 'day' : 'days'} this month</p>
    </div>`;

  // Series reflects the actual logged sessions, newest five, oldest first.
  const chartRows = rows.slice(0, 5).reverse();
  const chartVols = chartRows.map(r => Number(r.vol ?? r.volume) || 0);
  const peak = Math.max(...chartVols, 1);
  const avg = chartVols.reduce((t, v) => t + v, 0) / Math.max(1, chartVols.length);
  const k = v => v >= 1000 ? `${(v / 1000).toFixed(1)}k` : String(v);
  $('#hiChartUnit').textContent = `Avg ${k(avg)} ${unit} / session`;
  $('#hiChart').innerHTML = chartRows.map((r, i) => {
    const v = chartVols[i];
    const label = r.isToday ? 'Today' : (r.d || `Session ${i + 1}`).replace(/,.*/, '');
    return `
      <div class="chart__col">
        <div class="chart__bar ${v === peak ? 'is-hi' : ''}" style="height:${(v / peak) * 100}%"><b>${k(v)}</b></div>
        <span class="chart__lab">${esc(label)}</span>
      </div>`;
  }).join('');

  renderFrequency();

  const restInput = $('#hiRestDate');
  if (restInput) {
    restInput.value = dayKey(new Date());
    restInput.max = restInput.value;
    restInput.addEventListener('change', renderFrequency);
  }
  $('#hiRestAdd')?.addEventListener('click', () => {
    const iso = restInput?.value;
    if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) { toast('Choose a valid date first'); return; }
    const today = dayKey(new Date());
    if (iso > today) { toast('A rest day cannot be in the future'); return; }
    if (workoutDays().includes(iso)) { toast('That day already has a workout'); return; }
    const current = S.days?.[iso] || {};
    if (current.rest) {
      const stillActive = current.login || current.sessionStart || current.setsCompleted || current.workout;
      if (stillActive) {
        S.days = globalThis.WorkoutData.upsertDay(S.days, iso, { rest: false });
      } else {
        S.days = { ...(S.days || {}) };
        delete S.days[iso];
      }
      toast('Rest day removed');
    } else {
      S.days = globalThis.WorkoutData.upsertDay(S.days, iso, { rest: true });
      toast('Rest day logged');
    }
    persist('days');
    renderFrequency();
  });

  $('#hiPrs').innerHTML = (S.prs || []).slice(0, 4).map(p => `
    <div class="pr">
      <div class="pr__top"><b>${esc(p.muscle)}</b><span class="label">${esc(p.when)}</span></div>
      <h4>${esc(p.ex)}</h4>
      <div class="pr__val">${esc(formatPrLoad(p.val))}<em>${esc(p.sub)}</em></div>
      <p>${esc(p.delta)}</p>
    </div>`).join('');

  let query = '';
  let rangeMode = '30';
  const paint = () => {
    const cutoff = rangeMode === 'year'
      ? new Date(now.getFullYear(), 0, 1).getTime()
      : Date.now() - (Number(rangeMode) || 30) * DAY_MS;
    const list = rows
      .filter(r => !r.iso || new Date(r.iso + 'T12:00:00').getTime() >= cutoff)
      .filter(r => !query || (r.t || '').toLowerCase().includes(query));
    host.innerHTML = list.map(r => `
      <div class="log__row">
        <span class="log__ic">${ICONS[r.ic] || ICONS.dumbbell}</span>
        <div>
          <div class="log__meta">
            <span class="label">${esc(r.d)}</span>
            ${r.isToday ? '<span class="chip chip--accent">Today</span>' : ''}
            ${(r.badges || []).map(b => `<span class="chip ${b === 'Deload' ? 'chip--muted' : 'chip--hot'}">${esc(b)}</span>`).join('')}
            <span class="label">${esc(r.time || '')}</span>
          </div>
          <h3>${esc(r.t)}</h3>
          <p>${r.dur}m duration &bull; ${r.loggedSets ?? r.sets ?? r.totalSets} sets &bull; ${fmt(r.vol ?? r.volume)} ${unit} volume</p>
        </div>
        <button class="btn btn--sm" data-detail="${esc(r.t)}">View details</button>
      </div>`).join('') || `<p class="dim" style="padding:24px 0">${query ? `No sessions match "${esc(query)}".` : 'No sessions in this date range.'}</p>`;

    $$('[data-detail]', host).forEach(b => b.addEventListener('click', () => {
      const r = rows.find(x => x.t === b.dataset.detail);
      openSessionModal(r);
    }));
  };
  paint();

  $('#hiSearch')?.addEventListener('input', e => {
    query = e.target.value.trim().toLowerCase();
    paint();
  });

  $('#hiRange')?.addEventListener('click', e => {
    const b = e.target.closest('#hiRange button');
    if (!b) return;
    rangeMode = b.dataset.range || '30';
    $$('#hiRange button').forEach(x => {
      const active = x === b;
      x.classList.toggle('is-active', active);
      x.setAttribute('aria-pressed', String(active));
    });
    paint();
  });

  $('#hiNew').addEventListener('click', () => { S.routine = null; persist('routine'); location.href = 'equipment.html'; });

  $('#hiCsv').addEventListener('click', () => {
    const dates = workoutDays();
    const statusOf = iso => globalThis.WorkoutData?.dayState?.(iso, S.days, dates) || 'none';
    const out = [
      ['Date', 'Session', 'Duration (min)', 'Sets', 'Volume', 'Day status'],
      ...rows.map(r => [r.d, r.t, r.dur, r.loggedSets ?? r.sets ?? r.totalSets, r.vol ?? r.volume, statusOf(r.iso)]),
    ];
    exportCsv('hezron-training-log.csv', out);
  });

  $('#hiLoadMore').addEventListener('click', e => {
    const b = e.currentTarget;
    b.innerHTML = `Archive loaded — ${sessionCount} sessions total`;
    b.disabled = true;
  });

  function openSessionModal(r) {
    const detail = (r.exercises || []).length ? r.exercises : (S.history?.exercises || []);
    $('#smTitle').textContent = r.t;
    $('#smMeta').textContent = `${r.d} • ${r.dur} min • ${r.loggedSets ?? r.sets ?? r.totalSets} sets • ${fmt(r.vol ?? r.volume)} ${unit}`;
    $('#smBody').innerHTML = detail.map((ex, i) => `
      <div class="sum-ex" style="margin-bottom:12px">
        <div class="sum-ex__hd">
          <span class="sum-ex__no">${String(i + 1).padStart(2, '0')}</span>
          <div><b>${esc(ex.name)}</b><p>${esc(ex.muscle || '')}</p></div>
        </div>
        <table class="rx__table">
          <thead><tr><th>Set</th><th>Weight</th><th>Reps</th><th style="text-align:right">Status</th></tr></thead>
          <tbody>${ex.sets.map(x => `<tr>
            <td class="mono">${x.n}</td>
            <td class="num">${fmtWeight(Math.round(convertUnitValue(x.weight, r.unit || S.units)) * 10) / 10}</td>
            <td class="num">${esc(x.reps)} reps</td>
            <td class="tick">${ICONS.check}</td></tr>`).join('')}</tbody>
        </table>
      </div>`).join('');
    openModal('sessionModal');
  }
}

/* ---------------- PROFILE ---------------- */
function initProfile() {
  const host = $('#pfForm');
  if (!host) return;
  seedHistory();

  const name = S.auth.name || 'Alex Vance';
  $('#pfName').textContent = name;
  $('#pfInitials').textContent = name.split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();

  // Archived volumes are pounds; convert when the athlete works in metric so
  // the profile agrees with the history page instead of mixing standards.
  const toUnit = v => Math.round(convertUnitValue(v, 'lb'));
  const past = (S.past || []).filter(p => p.iso !== S.history?.iso);
  const sessionCount = past.length + (S.history ? 1 : 0);
  const totalVolume = () => Math.round(convertUnitValue(S.history?.volume || 0, S.history?.unit || S.units))
    + past.reduce((t, p) => t + toUnit(p.vol), 0);

  const paintStats = () => {
    const vol = totalVolume();
    const currentVol = Math.round(convertUnitValue(S.history?.volume || 0, S.history?.unit || S.units));
    $('#pfSessions').textContent = sessionCount;
    $('#pfVol').textContent = (vol / 1000).toFixed(1) + 'k';
    $('#pfVol').nextElementSibling.textContent = S.units === 'kg' ? 'kg moved' : 'lb moved';
    $('#pfStreak').textContent = weekStreak();

    const spark = [...(S.history ? [currentVol] : []), ...past.map(p => toUnit(p.vol))].slice(0, 12).reverse();
    const peak = Math.max(...spark, 1);
    $('#pfSpark').innerHTML = spark.map(v => `<i class="${v === peak ? 'is-hi' : ''}" style="height:${Math.max(4, (v / peak) * 100)}%"></i>`).join('');
  };
  paintStats();

  let tab = 'general';
  const TABS = {
    general: () => `
      <section class="panel" style="margin-bottom:16px">
        <div class="panel__hd"><h3 class="panel__title">Profile details</h3><span class="spacer"></span><span class="label">Core identity</span></div>
        <div class="panel__bd">
          <div class="field">
            <div class="field__hd"><span class="label">Display name</span></div>
            <input class="input" id="pfNameInput" />
          </div>
          <div class="field">
            <div class="field__hd"><span class="label">Email address</span></div>
            <input class="input" id="pfEmailInput" type="email" />
          </div>
          <div class="field" style="margin-bottom:0">
            <div class="field__hd"><span class="label">Weight unit</span></div>
            <div class="segmented" id="pfUnits">
              <button data-u="kg" class="${S.units === 'kg' ? 'is-active' : ''}">Metric (kg)</button>
              <button data-u="lb" class="${S.units === 'lb' ? 'is-active' : ''}">Imperial (lb)</button>
            </div>
            <p class="dim" style="font-size:12.5px;margin-top:8px">Applies this unit to workout loads and recorded volume.</p>
          </div>
        </div>
      </section>`,
    workouts: () => `
      <section class="panel" style="margin-bottom:16px">
        <div class="panel__hd"><h3 class="panel__title">Workout defaults</h3></div>
        <div class="panel__bd">
          ${[['Default rest interval', ['60s', '90s', '120s'], '90s'],
             ['Sets per movement', ['3', '4', '5'], '3'],
             ['Rep-range bias', ['Hypertrophy 8-12', 'Strength 4-6', 'Pump 12-20'], 'Hypertrophy 8-12'],
             ['Warmup sets', ['0', '1', '2'], '1']]
            .map(([lab, opts, def]) => `
              <div class="field">
                <div class="field__hd"><span class="label">${lab}</span></div>
                <div class="segmented" data-seg>
                  ${opts.map(o => `<button class="${o === def ? 'is-active' : ''}">${o}</button>`).join('')}
                </div>
              </div>`).join('')}
        </div>
      </section>`,
    data: () => `
      <section class="panel" style="margin-bottom:16px">
        <div class="panel__hd"><h3 class="panel__title">Data &amp; storage</h3><span class="spacer"></span><span class="label">Local-only storage</span></div>
        <div class="panel__bd">
          <div class="kv"><span>Storage engine</span><b>localStorage · ${S.units === 'kg' ? 'metric' : 'imperial'}</b></div>
          <div class="kv"><span>Sessions recorded</span><b>${sessionCount}</b></div>
          <div class="kv"><span>Lift library</span><b>${Object.keys(EX_BY_ID).length} movements</b></div>
          <div class="kv"><span>Gear registry</span><b>${S.equipment.length} units</b></div>
          <div class="kv" style="border-bottom:0"><span>Export</span><b>CSV · JSON</b></div>
          <div class="row row-wrap" style="margin-top:16px">
            <button class="btn btn--sm" id="pfExportCsv">${ICONS.download} Export training CSV</button>
            <button class="btn btn--sm" id="pfExportJson">${ICONS.note} Export JSON snapshot</button>
            <button class="btn btn--sm btn--quiet" id="pfWipe">${ICONS.reset} Clear local data</button>
          </div>
        </div>
      </section>`,
  };

  const paint = () => {
    host.innerHTML = TABS[tab]() + `
      <div class="row row-wrap" style="justify-content:flex-end">
        <button class="btn" id="pfReset">${ICONS.reset} Reset to defaults</button>
        <button class="btn btn--primary" id="pfSave">${ICONS.save} Save changes</button>
      </div>`;

    $$('#pfTabs button').forEach(b => b.classList.toggle('is-active', b.dataset.tab === tab));
    bind();
  };

  const bind = () => {
    // Rebuild the resend control with each render: paint() wipes #pfForm on
    // every tab switch and on "Reset to defaults".
    if (S.auth?.verified === false && !$('#pfResend')) {
      const button = el('button', {
        class: 'btn btn--sm btn--block', id: 'pfResend', type: 'button',
        html: `${ICONS.mail || ICONS.note} Resend verification email`,
      });
      button.addEventListener('click', async () => {
        const response = await apiFetch('/api/email/resend-verification', { method: 'POST' });
        const data = await response.json().catch(() => ({}));
        toast(response.ok ? (data.message || 'Verification email sent') : (data.message || 'Unable to send the email'));
      });
      $('#pfForm')?.append(button);
    }

    // Panel markup is regenerated on every tab switch, so seed inputs here.
    if ($('#pfNameInput')) { $('#pfNameInput').value = S.auth.name || 'Alex Vance'; $('#pfEmailInput').value = S.auth.email || ''; }

    $$('#pfUnits button').forEach(b => b.addEventListener('click', () => {
      S.units = b.dataset.u; persist('units');
      $$('#pfUnits button').forEach(x => x.classList.toggle('is-active', x === b));
      paintStats();
    }));
    $$('[data-seg] button').forEach(b => b.addEventListener('click', () => {
      b.parentElement.querySelectorAll('button').forEach(x => x.classList.remove('is-active'));
      b.classList.add('is-active');
    }));
    $('#pfSave')?.addEventListener('click', () => {
      const nameInput = $('#pfNameInput');
      const emailInput = $('#pfEmailInput');
      S.auth = {
        ...S.auth,
        name: nameInput ? nameInput.value.trim() || S.auth.name : S.auth.name,
        email: emailInput ? emailInput.value.trim() || S.auth.email : S.auth.email,
      };
      persist('auth');
      const nextName = S.auth.name || 'Alex Vance';
      $('#pfName').textContent = nextName;
      $('#pfInitials').textContent = nextName.split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
      toast('Profile saved');
    });
    $('#pfReset')?.addEventListener('click', () => {
      if (!confirm('Reset workout defaults and unit standard?')) return;
      S.units = 'kg'; persist('units'); paintStats(); paint(); toast('Defaults restored');
    });
    $('#pfExportCsv')?.addEventListener('click', () => {
      exportCsv('hezron-training.csv', [['Metric', 'Value'],
        ['Sessions', sessionCount], ['Total volume (' + S.units + ')', totalVolume()],
        ['Gear registered', S.equipment.join(', ')], ['Focus zones', S.muscles.map(id => MU_BY_ID[id]?.name).filter(Boolean).join(', ')]]);
    });
    $('#pfExportJson')?.addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
      const a = el('a', { href: URL.createObjectURL(blob), download: 'hezron-ascension.json' });
      document.body.append(a); a.click(); a.remove(); toast('Snapshot downloaded');
    });
    $('#pfWipe')?.addEventListener('click', () => {
      if (!confirm('Erase all local training data? This cannot be undone.')) return;
      localStorage.removeItem(KEY); location.reload();
    });
  };

  $$('#pfTabs button').forEach(b => b.addEventListener('click', () => { tab = b.dataset.tab; paint(); }));

  $('#pfExportCsvBtn')?.addEventListener('click', () => {
    exportCsv('hezron-training.csv', [['Metric', 'Value'],
      ['Sessions', sessionCount],
      ['Total volume (' + S.units + ')', totalVolume()],
      ['Gear registered', S.equipment.map(id => EQ_BY_ID[id]?.name).filter(Boolean).join(', ')],
      ['Focus zones', S.muscles.map(id => MU_BY_ID[id]?.name).filter(Boolean).join(', ')]]);
  });

  $('#pfLogout')?.addEventListener('click', async () => {
    const token = localStorage.getItem('hezron.api.token');
    if (token) {
      try {
        await apiFetch('/api/logout', { method: 'POST' });
      } catch {}
      localStorage.removeItem('hezron.api.token');
    }
    S.auth = { ...S.auth, signedIn: false };
    persist('auth');
    location.href = 'index.html';
  });

  paint();

  // Reconcile the cached flag with the server: verification may have happened
  // in another tab, and older cached profiles have no `verified` field.
  apiFetch('/api/user').then(async response => {
    if (!response.ok) return;
    const data = await response.json().catch(() => ({}));
    if (typeof data.user?.email_verified_at === 'undefined') return;
    const verified = data.user.email_verified_at != null;
    if (S.auth?.verified === verified) return;
    S.auth = { ...S.auth, verified };
    persist('auth');
    paint();
  }).catch(() => { /* offline: keep the cached flag */ });
}

/* ---------------- ADMIN ---------------- */
function initAdmin() {
  const host = $('#admLib');
  if (!host) return;

  // The API cache is authoritative when present; bundled data is the fallback.
  let library = globalThis.HezronCatalogue?.loadCache?.() || EXERCISES.map(e => ({
    id: e.id, name: e.name, short_name: e.short, primary_muscle: e.primary,
    secondary_muscles: e.secondary, equip: e.equip, pattern: e.pattern, tier: e.tier,
    clip_path: null, demo_steps: [], cue: e.cue, targets: e.targets, mistakes: e.mistakes,
  }));
  const archived = new Set();
  library.forEach(e => { if (e.archived_at) archived.add(e.id); });

  const renderMeta = () => {
  $('#admStats').innerHTML = `
    <div class="stat"><div class="stat__top"><span class="label">Total athletes</span>${ICONS.user}</div>
      <b>${Object.keys(S.history || {}).length ? '1' : '0'}</b><p>Saved sessions</p><div class="gauge"><i style="width:72%"></i></div></div>
    <div class="stat"><div class="stat__top"><span class="label">Active workouts today</span>${ICONS.dumbbell}</div>
      <b>${S.muscles?.length || 0}</b><p>Muscle groups focused</p><div class="gauge"><i style="width:58%"></i></div></div>
    <div class="stat"><div class="stat__top"><span class="label">Exercise library items</span>${ICONS.grid}</div>
      <b>${Object.keys(EX_BY_ID).length}</b><p>Movements</p><div class="gauge"><i style="width:41%"></i></div></div>
    <div class="stat"><div class="stat__top"><span class="label">System latency</span>${ICONS.gaugeIcon || ICONS.clock}</div>
      <b>${EQUIPMENT.filter(e => S.equipment.includes(e.id)).length}</b><p>Equipment selected</p><div class="gauge"><i style="width:24%"></i></div></div>`;

  const focusCounts = m => library.filter(e => e.primary_muscle === m).length;
  $('#admPills').innerHTML = `
    <button class="pill is-active" data-f="all">All (${library.length})</button>
    ${['chest', 'back', 'triceps', 'quads', 'biceps', 'shoulders'].map(m =>
      `<button class="pill" data-f="${m}">${esc(MU_BY_ID[m].name)} (${focusCounts(m)})</button>`).join('')}`;
  };

  const reloadLibrary = async () => {
    try {
      const response = await apiFetch('/api/admin/exercises?with_archived=1');
      if (response.ok) {
        const data = await response.json();
        if (Array.isArray(data.exercises)) {
          library = data.exercises;
          archived.clear();
          library.forEach(e => { if (e.archived_at) archived.add(e.id); });
        }
      }
    } catch { /* keep the current list */ }
  };

  let filter = 'all';
  const paintLib = () => {
    const list = library.filter(e => filter === 'all' || e.primary_muscle === filter || e.secondary_muscles?.includes(filter));
    host.innerHTML = `
      <table class="admin-table">
        <thead><tr>
          <th>Exercise name</th><th>Equipment required</th><th>Primary agonist</th>
          <th>Difficulty</th><th>Status</th><th style="text-align:right">Operations</th>
        </tr></thead>
        <tbody>${list.map(e => `
          <tr>
            <td><b><span class="accent">▪</span> ${esc(e.name)}</b></td>
            <td class="mono">${esc((e.equip || []).map(q => (EQ_BY_ID[q]?.name || q).toUpperCase()).join(', '))}</td>
            <td><span class="chip chip--muted">${esc(MU_BY_ID[e.primary_muscle]?.name || e.primary_muscle)}</span></td>
            <td class="mono accent">${esc(e.tier)}</td>
            <td class="mono"><span style="color:${archived.has(e.id) ? 'var(--warn)' : 'var(--ok)'}">▪ ${archived.has(e.id) ? 'ARCHIVED' : 'ACTIVE'}</span></td>
            <td style="text-align:right" class="row" data-id="${esc(e.id)}">
              <button class="btn btn--sm" data-edit="${esc(e.name)}">Edit / swap demo video</button>
              ${archived.has(e.id)
                ? `<button class="btn btn--sm" data-restore="${esc(e.id)}">Restore</button>`
                : `<button class="btn btn--sm btn--quiet" data-archive="${esc(e.id)}">Archive</button>`}
            </td>
          </tr>`).join('')}</tbody>
      </table>`;
    $$('#admPills .pill').forEach(b => b.addEventListener('click', () => {
      $$('#admPills .pill').forEach(x => x.classList.remove('is-active'));
      b.classList.add('is-active'); filter = b.dataset.f; paintLib();
    }));
    $$('[data-edit]', host).forEach(b => b.addEventListener('click', () => openExercise(b.closest('[data-id]').dataset.id)));
    $$('[data-archive]', host).forEach(b => b.addEventListener('click', async () => {
      const response = await apiFetch(`/api/admin/exercises/${encodeURIComponent(b.dataset.archive)}`, { method: 'DELETE' });
      if (!response.ok) { toast('Could not archive that exercise'); return; }
      archived.add(b.dataset.archive); renderMeta(); paintLib(); toast('Exercise archived');
    }));
    $$('[data-restore]', host).forEach(b => b.addEventListener('click', async () => {
      const response = await apiFetch(`/api/admin/exercises/${encodeURIComponent(b.dataset.restore)}/restore`, { method: 'POST' });
      if (!response.ok) { toast('Could not restore that exercise'); return; }
      archived.delete(b.dataset.restore); renderMeta(); paintLib(); toast('Exercise restored');
    }));
  };

  const clipSelect = $('#aeClip');
  if (clipSelect) clipSelect.innerHTML = MUSCLES.map(m =>
    `<option value="assets/media/demos/${m.id}.mp4">${esc(m.name)}</option>`).join('');

  const fillExercise = e => {
    $('#aeId').value = e?.id || '';
    $('#aeName').value = e?.name || '';
    $('#aeShort').value = e?.short_name || '';
    $('#aePrimary').value = e?.primary_muscle || 'chest';
    $('#aeSecondary').value = (e?.secondary_muscles || []).join(', ');
    $('#aeEquip').value = (e?.equip || []).join(', ');
    $('#aePattern').value = e?.pattern || 'Press';
    $('#aeTier').value = e?.tier || 'I';
    $('#aeClip').value = e?.clip_path || 'assets/media/demos/chest.mp4';
    $('#aeCue').value = e?.cue || '';
    $('#aeTargets').value = (e?.targets || []).join(', ');
    $('#aeMistakes').value = (e?.mistakes || []).join(', ');
    $('#aeSteps').value = (e?.demo_steps || []).join('\n');
    if (!e && !$('#aeSteps').value.trim()) {
      $('#aeSteps').value = ['Describe the setup.', 'Describe the movement.', 'Describe the finish.', 'Note a common mistake.'].join('\n');
    }
    $('#aeId').disabled = !!e;
  };

  const openExercise = id => {
    fillExercise(library.find(e => e.id === id));
    $('#aeTitle').textContent = id ? 'Edit exercise' : 'New exercise';
    openModal('adminExerciseModal');
  };

  const splitList = value => value.split(',').map(s => s.trim()).filter(Boolean);
  $('#aeSave')?.addEventListener('click', async () => {
    const payload = {
      id: $('#aeId').value.trim(), name: $('#aeName').value.trim(),
      short_name: $('#aeShort').value.trim(), primary_muscle: $('#aePrimary').value.trim(),
      secondary_muscles: splitList($('#aeSecondary').value), equip: splitList($('#aeEquip').value),
      pattern: $('#aePattern').value.trim(), tier: $('#aeTier').value.trim(),
      clip_path: $('#aeClip').value, cue: $('#aeCue').value.trim(),
      demo_steps: splitList($('#aeSteps').value), targets: splitList($('#aeTargets').value),
      mistakes: splitList($('#aeMistakes').value),
    };
    const existing = library.find(e => e.id === payload.id);
    const method = existing ? 'PUT' : 'POST';
    const path = existing ? `/api/admin/exercises/${encodeURIComponent(payload.id)}` : '/api/admin/exercises';
    const response = await apiFetch(path, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    if (!response.ok) { toast('Could not save that exercise'); return; }
    const data = await response.json().catch(() => ({}));
    const saved = data.exercise || payload;
    library = existing ? library.map(e => e.id === saved.id ? saved : e) : [...library, saved];
    closeModal('adminExerciseModal');
    renderMeta();
    paintLib();
    toast(existing ? 'Exercise updated' : 'Exercise created');
    reloadLibrary();
  });

  renderMeta();
  paintLib();

  const storageKeys = Object.keys(localStorage).filter(k => k.startsWith(KEY));
  const storageBytes = storageKeys.reduce((n, k) => n + localStorage.getItem(k).length, 0);
  $('#admUsers').innerHTML = `
    <div class="admin-local-grid">
      <div class="admin-local-card">
        <span class="label">Local profile</span>
        <b>${esc(S.auth?.name || 'Not configured')}</b>
        <p>${esc(S.auth?.email || 'No profile details saved')}</p>
      </div>
      <div class="admin-local-card">
        <span class="label">Stored preferences</span>
        <b>${storageKeys.length} keys</b>
        <p>${storageBytes < 1024 ? `${storageBytes} bytes` : `${(storageBytes / 1024).toFixed(1)} KB`} in browser storage</p>
      </div>
      <div class="admin-local-card">
        <span class="label">Last workout</span>
        <b>${esc(S.history?.title || 'None yet')}</b>
        <p>${esc(S.history?.date || 'No session saved')}</p>
      </div>
    </div>
    <div class="row row-wrap" style="margin-top:16px">
      <button class="btn btn--sm" id="admClearProfile">Clear local profile</button>
      <button class="btn btn--sm" id="admExportProfile">Export profile data</button>
    </div>`;
  $('#admClearProfile')?.addEventListener('click', () => {
    S.auth = { signedIn: false };
    persist('auth');
    toast('Local profile cleared');
  });
  $('#admExportProfile')?.addEventListener('click', () => {
    exportCsv('hezron-local-profile.csv', [['Setting', 'Value'], ['Name', S.auth?.name || ''], ['Email', S.auth?.email || ''], ['Units', S.units], ['Rest seconds', S.rest]]);
  });
  const token = localStorage.getItem('hezron.api.token');
  if (token) {
    apiFetch('/api/admin/users')
      .then(async response => {
        if (!response.ok) throw new Error('Forbidden');
        return response.json();
      })
      .then(data => {
        const users = data.users || [];
        $('#admUsers').innerHTML = `
          <div class="table-scroll"><table class="admin-table">
            <thead><tr><th>User</th><th>Email</th><th>Role</th><th>Unit</th><th>Joined</th></tr></thead>
            <tbody>${users.map(user => `
              <tr>
                <td><b>${esc(user.display_name || user.name)}</b></td>
                <td class="mono">${esc(user.email)}</td>
                <td><span class="chip ${user.role === 'admin' ? 'chip--accent' : 'chip--muted'}">${esc(user.role)}</span></td>
                <td class="mono">${esc(user.unit)}</td>
                <td class="mono dim">${esc(user.created_at ? new Date(user.created_at).toLocaleDateString() : '—')}</td>
              </tr>`).join('')}</tbody>
          </table></div>`;
      })
      .catch(() => {
        // apiFetch already dropped a dead token — send the athlete to sign-in
        // instead of leaving a half-empty console behind.
        if (!localStorage.getItem('hezron.api.token')) {
          location.replace('index.html?expired=1');
          return;
        }
        $('#admUsers').innerHTML = '<p class="dim">Administrator access could not be loaded from the database.</p>';
      });
  }
  $('#admNewEx').addEventListener('click', () => openExercise(null));
  $('#admPurge').addEventListener('click', async () => {
    globalThis.HezronCatalogue?.purge?.();
    const response = await apiFetch('/api/admin/cache/purge', { method: 'POST' });
    if (!response.ok) { toast('Cache purge failed'); return; }
    toast('Cache purged');
  });
  $('#admSnap').addEventListener('click', () => {
    exportCsv('hezron-database-snapshot.csv', [['Movement', 'Primary', 'Equipment', 'Tier'],
      ...Object.values(EX_BY_ID).map(e => [e.name, MU_BY_ID[e.primary].name, e.equip.join(', '), e.tier])]);
  });
  $('#admSearch').addEventListener('input', e => {
    const q = e.target.value.toLowerCase();
    $$('#admLib tbody tr').forEach(tr => {
      tr.style.display = tr.textContent.toLowerCase().includes(q) ? '' : 'none';
    });
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initHistory();
  initProfile();
  initAdmin();
});