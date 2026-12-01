// Shared data helpers exposed as globalThis.WorkoutData for the classic scripts.
// Consumers: assets/js/app.js (CSV export), assets/js/builder.js (equipment and
// muscle selection), assets/js/records.js (unit conversion), and the VM-based
// tests/export-data.test.js + tests/state-transitions.test.js, which load this
// file directly. Loaded by all 11 pages before the app scripts.
function changeEquipmentSelection(routine, equipment, nextEquipment) {
  return { equipment: nextEquipment ?? equipment, routine: null };
}

function changeMuscleSelection(routine, muscles, nextMuscles) {
  return { muscles: nextMuscles ?? muscles, routine: null };
}

function convertWeight(value, from, to) {
  const number = Number(value);
  if (!Number.isFinite(number) || from === to) return Number.isInteger(number) ? number : Math.round(number * 100) / 100;
  if (from === 'kg' && to === 'lb') return Math.round(number * 2.20462 * 100) / 100;
  if (from === 'lb' && to === 'kg') return Math.round(number / 2.20462 * 100) / 100;
  return number;
}

function clearHistory(state) {
  return { ...state, history: null, past: [] };
}

function normalizeCsvRow(row) {
  return row.map(value => {
    const text = String(value ?? '');
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  });
}

function normalizeSessionCsv(session) {
  const rows = [
    ['Workout', session.title],
    ['Date', session.date],
    ['Duration (min)', session.duration],
    [],
    ['#', 'Exercise', 'Muscle', 'Set', 'Type', 'Weight', 'Reps'],
  ];
  session.exercises.forEach((exercise, exerciseIndex) => {
    exercise.sets.forEach(set => {
      rows.push([
        exerciseIndex + 1,
        exercise.name,
        exercise.muscle,
        set.n,
        set.type,
        set.weight === 0 ? 'BW' : set.weight,
        set.reps,
      ]);
    });
  });
  return rows;
}

// The live tracker has one phase at a time. Only these transitions are legal;
// anything else is a no-op so a stray click cannot desync the timer.
function advancePhase(phase, action) {
  if (action === 'start' && phase === 'ready') return 'setActive';
  if (action === 'complete' && phase === 'setActive') return 'ready';
  if (action === 'rest' && phase === 'ready') return 'resting';
  if (action === 'end' && phase === 'resting') return 'ready';
  return phase;
}

// Older sessions have no `phase`; infer one from the fields they do have.
function hydratePhase(live) {
  if (['ready', 'setActive', 'resting'].includes(live?.phase)) return live.phase;
  if (live?.resting) return 'resting';
  const started = live?.entries?.some(entry => entry.sets?.some(set => set.status === 'started'));
  return started ? 'setActive' : 'ready';
}

// Day-level activity log. Keys are local YYYY-MM-DD dates, never UTC strings,
// so a workout at 11pm stays on the day the athlete experienced.
function wdDayKey(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function wdUpsertDay(days, key, patch) {
  const current = days?.[key] || {};
  return {
    ...(days || {}),
    [key]: {
      login: false, sessionStart: false, setsCompleted: 0, workout: false, rest: false,
      ...current, ...patch,
    },
  };
}

// Workout frequency must agree with both sources: the day log (a workout
// finished in this browser) and saved sessions (seeded or imported history).
// Dedupe by day so two sessions on one date count as one training day.
function wdWorkoutDates(days, sessions) {
  const fromDays = Object.entries(days || {}).filter(([, day]) => day?.workout).map(([iso]) => iso);
  const fromSessions = (sessions || []).map(session => session?.iso).filter(Boolean);
  return [...new Set([...fromSessions, ...fromDays])];
}

// One classifier for the calendar and the CSV so a day never shows two
// different states. An explicit rest day outranks a login; a saved workout
// outranks everything. Legacy days with no flags remain rest days.
function wdDayState(iso, days, workoutDates = []) {
  if (workoutDates.includes(iso)) return 'workout';
  const day = days?.[iso];
  if (!day) return '';
  if (day.workout) return 'workout';
  if (day.rest) return 'rest';
  if (day.login) return 'login';
  return 'rest';
}

function wdDayStats(days, monthPrefix) {
  const keys = Object.keys(days || {}).filter(key => key.startsWith(monthPrefix));
  const counts = { login: 0, workout: 0, rest: 0, total: keys.length };
  for (const key of keys) {
    const day = days[key] || {};
    if (day.workout) counts.workout++;
    else if (day.rest) counts.rest++;
    else if (day.login) counts.login++;
    else counts.rest++;
  }
  return counts;
}

if (typeof globalThis !== 'undefined') {
  globalThis.WorkoutData = {
    changeEquipmentSelection,
    changeMuscleSelection,
    convertWeight,
    clearHistory,
    normalizeCsvRow,
    normalizeSessionCsv,
    advancePhase,
    hydratePhase,
    dayKey: wdDayKey,
    upsertDay: wdUpsertDay,
    workoutDates: wdWorkoutDates,
    dayState: wdDayState,
    dayStats: wdDayStats,
  };
}
