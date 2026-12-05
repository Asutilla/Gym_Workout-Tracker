/* ============================================================
   HEZRON ASCENSION — application layer
   Vanilla JS. No build step. No dependencies.
   ============================================================ */

/* ------------------------------------------------------------------
   0. Tiny helpers
   ------------------------------------------------------------------ */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined || v === false) continue;
    if (k === "class") n.className = v;
    else if (k === "html") n.innerHTML = v;
    else if (k === "text") n.textContent = v;
    else if (k.startsWith("on") && typeof v === "function")
      n.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === "dataset") Object.assign(n.dataset, v);
    else n.setAttribute(k, v === true ? "" : v);
  }
  kids.flat().forEach((c) => {
    if (c != null)
      n.append(c.nodeType ? c : document.createTextNode(String(c)));
  });
  return n;
};

const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const fmt = (n) => Number(n).toLocaleString("en-US");
const mmss = (s) =>
  `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const uid = () => Math.random().toString(36).slice(2, 9);

const ICONS = {
  user: '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/></svg>',
  at: '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
  lock: '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>',
  eye: '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>',
  check:
    '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><path d="m4 12 5 5L20 6"/></svg>',
  search:
    '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  clock:
    '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  dumbbell:
    '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><path d="M3 9v6M6 7v10M18 7v10M21 9v6M6 12h12"/></svg>',
  play: '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>',
  swap: '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><path d="M4 8h13l-3-3M20 16H7l3 3"/></svg>',
  x: '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  arrow:
    '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  back: '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><path d="M19 12H5M11 18l-6-6 6-6"/></svg>',
  moon: '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><path d="M20 14a8 8 0 1 1-10-10 7 7 0 0 0 10 10z"/></svg>',
  menu: '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><path d="M3 6h18M3 12h18M3 18h18"/></svg>',
  save: '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 4v6h8V4M8 20v-6h8v6"/></svg>',
  reset:
    '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><path d="M3 12a9 9 0 1 0 3-6.7M3 4v5h5"/></svg>',
  target:
    '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/></svg>',
  logout:
    '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/></svg>',
  down: '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><path d="M12 4v14M6 13l6 6 6-6"/></svg>',
  up: '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><path d="M12 20V6M6 11l6-6 6 6"/></svg>',
  flag: '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><path d="M5 21V4M5 4h13l-3 4 3 4H5"/></svg>',
  edit: '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><path d="M4 20h4L20 8l-4-4L4 16z"/></svg>',
  warn: '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><path d="M12 3 2 20h20L12 3zM12 9v5M12 17h.01"/></svg>',
  download:
    '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><path d="M12 3v13M7 12l5 5 5-5M4 21h16"/></svg>',
  share:
    '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m9 11 6-4M9 13l6 4"/></svg>',
  shuffle:
    '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg>',
  scale:
    '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><path d="M12 3v18M4 7h16M7 7l-3 6h6zM17 7l-3 6h6z"/></svg>',
  print:
    '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><path d="M7 8V3h10v5M5 8h14v7H5zM8 15h8v6H8z"/></svg>',
  note: '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><path d="M4 4h16v16H4zM8 9h8M8 13h8M8 17h5"/></svg>',
  plus: '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  video:
    '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><rect x="2" y="6" width="14" height="12" rx="2"/><path d="m16 11 6-3v8l-6-3"/></svg>',
  heart:
    '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><path d="M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.5A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z"/></svg>',
  grid: '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><rect x="4" y="4" width="7" height="7"/><rect x="13" y="4" width="7" height="7"/><rect x="4" y="13" width="7" height="7"/><rect x="13" y="13" width="7" height="7"/></svg>',
  gaugeIcon:
    '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><path d="M4 18a8 8 0 1 1 16 0"/><path d="m12 14 4-4"/></svg>',
  leg: '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="5" r="2.5"/><path d="M12 8v6l-3 8M12 14l4 6"/></svg>',
  chest:
    '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><path d="M6 5c2-1.5 4-1.5 6 0 2-1.5 4-1.5 6 0v6c0 3-3 5-6 7-3-2-6-4-6-7zM12 5v11M6 9c2 0 3 1 4 2M18 9c-2 0-3 1-4 2"/></svg>',
  back: '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><path d="M8 4c-3 1-4 4-4 7 0 4 3 7 8 9 5-2 8-5 8-9 0-3-1-6-4-7M12 6v12M8 8c1 2 2 3 4 4M16 8c-1 2-2 3-4 4"/></svg>',
  shoulders:
    '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><path d="M4 12c1-4 4-7 8-7s7 3 8 7M4 12c0 2 1 4 3 4s3-2 3-4M20 12c0 2-1 4-3 4s-3-2-3-4M9 20h6"/></svg>',
  traps:
    '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><path d="m12 4-8 5h5l3 4 3-4h5zM9 9v7M15 9v7M9 16h6"/></svg>',
  biceps:
    '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><path d="M6 21v-5c0-4 1-7 4-9l2-2 3 3-3 3c3-1 6 1 6 4 0 3-2 5-5 5H9l-3 2zM10 8c1 2 1 4 0 6"/></svg>',
  triceps:
    '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><path d="M6 21v-5c0-4 1-7 4-9l2-2 3 3-3 3c3-1 6 1 6 4 0 3-2 5-5 5H9l-3 2zM15 9c-2 2-3 5-2 8"/></svg>',
  forearms:
    '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><path d="M8 3h5l1 8c1 5 2 8 4 10H8c1-4 1-8 0-12zM9 12h5M8 17h7"/></svg>',
  abs: '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><path d="M7 4h10v13c0 2-3 4-5 4s-5-2-5-4zM12 4v17M7 9h10M7 13h10M7 17h10"/></svg>',
  obliques:
    '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><path d="M8 4h8v5l3 4-2 8H7l-2-8 3-4zM8 9c2 2 3 5 3 8M16 9c-2 2-3 5-3 8M8 4l-1 5M16 4l1 5"/></svg>',
  quads:
    '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><path d="M8 3h8l-1 9c0 4-1 7-3 9-2-2-3-5-3-9zM9 8c2 1 4 1 6 0M11 12v6M13 12v6"/></svg>',
  glutes:
    '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><path d="M5 10c0-2 2-4 4-4 2 0 3 1 3 3 0-2 1-3 3-3s4 2 4 4c0 5-3 8-7 9-4-1-7-4-7-9zM12 9v10"/></svg>',
  hamstrings:
    '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><path d="M8 3h8l-1 9c0 4-1 7-3 9-2-2-3-5-3-9zM9 8c2 1 4 1 6 0M10 12c2 1 3 3 3 6M14 12c-2 1-3 3-3 6"/></svg>',
  calves:
    '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><path d="M9 3c2 0 4 2 4 5 0 2-1 3-1 5l1 7H9c-1-3-2-5-2-8 0-2 1-3 1-5 0-2 0-4 1-4zM10 13c1 1 2 1 3 0"/></svg>',
  barbell:
    '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><path d="M2 12h20M5 7v10M8 8v8M16 8v8M19 7v10"/></svg>',
  pause:
    '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></svg>',
  calendar:
    '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/></svg>',
  trophy:
    '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><path d="M8 4h8v5c0 3-2 5-4 5s-4-2-4-5zM8 6H4v2c0 2 2 4 4 4M16 6h4v2c0 2-2 4-4 4M12 14v4M8 21h8M9 18h6"/></svg>',
  fingerprint:
    '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><path d="M12 4c-4 0-7 3-7 7 0 3 1 5 2 7M12 4c4 0 7 3 7 7 0 4-1 7-3 9M8 12c0-2 2-4 4-4s4 2 4 4c0 3-1 6-2 8M12 11c1 0 1 1 1 2 0 3-1 6-2 7M10 21c1-2 2-5 2-8"/></svg>',
  guard:
    '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/></svg>',
  fire: '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><path d="M12 22c4 0 7-2.7 7-6.5 0-5-4.5-6.5-4-11.5-3 2-4 4.5-4 6.5-1-.5-1.5-2-1.5-3.5C7 9 5 11.5 5 15.5 5 19.3 8 22 12 22z"/></svg>',
  hand: '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><path d="M8 12V5a1.5 1.5 0 0 1 3 0v6M11 11V4a1.5 1.5 0 0 1 3 0v7M14 11V6a1.5 1.5 0 0 1 3 0v8c0 4-2.5 7-6.5 7S5 19 5 16v-3.5A1.5 1.5 0 0 1 6.5 11z"/></svg>',
  trap: '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><path d="M4 5h16M8 5v14M16 5v14M12 5v9M8 14h8"/></svg>',
  bench:
    '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><path d="M3 14h18M6 14l-2 6M18 14l2 6M7 8h10M9 8v6M15 8v6"/></svg>',
  cable:
    '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><path d="M4 5h16M7 5v14M17 5v6M12 11v8"/></svg>',
  band: '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><path d="M8 4c0 6 3 8 3 12M16 4c0 6-3 8-3 12"/></svg>',
  plate:
    '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/></svg>',
  ez: '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><path d="M4 10h10a3 3 0 0 1 0 6H8M8 10l3-3M8 16l3 3"/></svg>',
  smith:
    '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><path d="M3 8h18M6 8v8M18 8v8M6 12h12"/></svg>',
  legpress:
    '<svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><path d="M4 6h9v12H4zM13 9h5v6h-5M18 12h3"/></svg>',
};
const icon = (k, cls = "") =>
  `<span class="${cls}" style="display:inline-flex">${ICONS[k] || ""}</span>`;

/* ------------------------------------------------------------------
   1. Catalog data — exercises, equipment, muscles
   ------------------------------------------------------------------ */
// `zone` is the percentage position of the clickable hot-spot on the dual
// anatomical map image (front figure on the left half, posterior on the right).
// `zone` coordinates retired with the dot map — selection is per muscle
// region on the SVG body map now, so positions live with the artwork.
const MUSCLES = [
  {
    id: "chest",
    name: "Chest",
    sub: "Pectoralis major",
    icon: "chest",
    group: "upper",
  },
  {
    id: "back",
    name: "Back",
    sub: "Lats & Rhomboids",
    icon: "back",
    group: "upper",
  },
  {
    id: "shoulders",
    name: "Shoulders",
    sub: "Deltoids",
    icon: "shoulders",
    group: "upper",
  },
  {
    id: "traps",
    name: "Traps",
    sub: "Trapezius",
    icon: "traps",
    group: "upper",
  },
  {
    id: "biceps",
    name: "Biceps",
    sub: "Biceps brachii",
    icon: "biceps",
    group: "upper",
  },
  {
    id: "triceps",
    name: "Triceps",
    sub: "Triceps brachii",
    icon: "triceps",
    group: "upper",
  },
  {
    id: "forearms",
    name: "Forearms",
    sub: "Flexors & extensors",
    icon: "forearms",
    group: "upper",
  },
  {
    id: "abs",
    name: "Abs",
    sub: "Rectus abdominis",
    icon: "abs",
    group: "core",
  },
  {
    id: "obliques",
    name: "Obliques",
    sub: "External obliques",
    icon: "obliques",
    group: "core",
  },
  {
    id: "quads",
    name: "Quads",
    sub: "Quadriceps femoris",
    icon: "quads",
    group: "lower",
  },
  {
    id: "glutes",
    name: "Glutes",
    sub: "Gluteus maximus",
    icon: "glutes",
    group: "lower",
  },
  {
    id: "hamstrings",
    name: "Hamstrings",
    sub: "Posterior thighs",
    icon: "hamstrings",
    group: "lower",
  },
  {
    id: "calves",
    name: "Calves",
    sub: "Gastrocnemius",
    icon: "calves",
    group: "lower",
  },
];

const EQUIPMENT = [
  {
    id: "dumbbells",
    name: "Dumbbells",
    desc: "Adjustable or fixed pairs",
    cat: "free",
    icon: "dumbbell",
    alt: "Adjustable or fixed pairs",
  },
  {
    id: "barbell",
    name: "Barbell",
    desc: "Olympic or standard bars",
    cat: "free",
    icon: "barbell",
    alt: "Olympic or standard bars",
  },
  {
    id: "bench",
    name: "Adjustable Bench",
    desc: "Flat, incline, and decline angles",
    cat: "free",
    icon: "bench",
    alt: "Flat, incline, and decline angles",
  },
  {
    id: "bodyweight",
    name: "Bodyweight",
    desc: "Push-ups, dips, floor exercises",
    cat: "body",
    icon: "hand",
    alt: "Push-ups, dips, floor exercises",
  },
  {
    id: "cable",
    name: "Cable Machine",
    desc: "Dual pulley crossover tower",
    cat: "machine",
    icon: "cable",
    alt: "Dual pulley crossover tower",
  },
  {
    id: "bands",
    name: "Resistance Bands",
    desc: "Loop bands, tubes, handles",
    cat: "body",
    icon: "band",
    alt: "Loop bands, tubes, handles",
  },
  {
    id: "smith",
    name: "Smith Machine",
    desc: "Fixed trajectory track bar",
    cat: "machine",
    icon: "smith",
    alt: "Fixed trajectory track bar",
  },
  {
    id: "legpress",
    name: "Leg Press",
    desc: "45-degree sled or horizontal platform",
    cat: "machine",
    icon: "legpress",
    alt: "45-degree sled or horizontal platform",
  },
  {
    id: "ezbar",
    name: "EZ Curl Bar",
    desc: "Cambered ergonomic barbell",
    cat: "free",
    icon: "ez",
    alt: "Cambered ergonomic barbell",
  },
  {
    id: "plates",
    name: "Weight Plates",
    desc: "Olympic disks & bumper plates",
    cat: "free",
    icon: "plate",
    alt: "Olympic disks & bumper plates",
  },
];

// `let` because the API-backed catalogue replaces records in place. Keep the
// same array reference: bestFor() uses indexOf() as a tie-break and several
// modules capture the array at load time.
let EXERCISES = [
  {
    id: "inclinedb",
    name: "Inclined Dumbbell Bench Press",
    short: "Incline DB Press",
    primary: "chest",
    secondary: ["shoulders", "triceps"],
    equip: ["dumbbells", "bench"],
    pattern: "Press",
    tier: "Tier II",
    video: null,
    cue: "Set bench to 30-45°. Keep shoulder blades retracted firmly against the pad and lower dumbbells with controlled tempo.",
    targets: ["Upper Pectorals", "Anterior Deltoids", "Triceps Brachii"],
    mistakes: [
      "Flaring elbows at 90° puts harsh stress on shoulder joints.",
      "Bouncing weights or lifting hips off the bench under load.",
    ],
  },
  {
    id: "flatdb",
    name: "Flat Dumbbell Bench Press",
    short: "Flat DB Press",
    primary: "chest",
    secondary: ["triceps", "shoulders"],
    equip: ["dumbbells", "bench"],
    pattern: "Press",
    tier: "Tier II",
    video: null,
    cue: "Press shoulder blades into the bench. Drive through the triceps and keep wrists stacked directly over elbows.",
    targets: ["Mid Pectorals", "Triceps Brachii", "Anterior Deltoids"],
    mistakes: [
      "Flaring elbows to 90° transfers load onto the shoulder joint.",
      "Losing lower-back arch as the set progresses.",
    ],
  },
  {
    id: "decline",
    name: "Decline Dumbbell Press",
    short: "Decline DB Press",
    primary: "chest",
    secondary: ["shoulders"],
    equip: ["dumbbells", "bench"],
    pattern: "Press",
    tier: "Tier III",
    video: null,
    cue: "The decline angle biases the sternal and lower pectoral fibers. Keep your feet secured and bring the dumbbells together over the lower chest.",
    targets: ["Sternal & Lower Pectorals", "Triceps Brachii"],
    mistakes: ["Feet lifting off the floor during the concentric."],
  },
  {
    id: "ohp",
    name: "Seated Dumbbell Overhead Press",
    short: "Seated DB Press",
    primary: "shoulders",
    secondary: ["triceps", "chest"],
    equip: ["dumbbells", "bench"],
    pattern: "Press",
    tier: "Tier II",
    video: null,
    cue: "Brace the lower back into the pad. Press in a slight arc so the dumbbells finish over the mid-foot, not in front of the head.",
    targets: ["Anterior Deltoid", "Triceps Brachii"],
    mistakes: [
      "Over-extending the lumbar spine to clear the weights.",
      "Pressing forward around the head instead of straight up.",
    ],
  },
  {
    id: "lateral",
    name: "Standing Dumbbell Lateral Raise",
    short: "DB Lateral Raise",
    primary: "shoulders",
    secondary: ["traps"],
    equip: ["dumbbells"],
    pattern: "Isolation",
    tier: "Tier I",
    video: null,
    cue: "Lead with the elbows, raise to shoulder height, and avoid using torso momentum to swing the load.",
    targets: ["Lateral Deltoid", "Trapezius"],
    mistakes: [
      "Shrugging the traps to finish the rep.",
      "Swinging the torso to raise the load above parallel.",
    ],
  },
  {
    id: "rear",
    name: "Bent-Over Dumbbell Rear Delt Fly",
    short: "Rear Delt Fly",
    primary: "shoulders",
    secondary: ["back"],
    equip: ["dumbbells"],
    pattern: "Isolation",
    tier: "Tier II",
    video: null,
    cue: "Hinge to roughly 45°, keep a soft elbow, and sweep out to the sides with the shoulder blades gently retracted.",
    targets: ["Posterior Deltoid", "Rhomboids"],
    mistakes: [
      "Turning into a row instead of isolating the rear delt.",
      "Rounding the upper back under load.",
    ],
  },
  {
    id: "curl",
    name: "Dumbbell Bicep Curl",
    short: "DB Curl",
    primary: "biceps",
    secondary: ["forearms"],
    equip: ["dumbbells"],
    pattern: "Isolation",
    tier: "Tier I",
    video: null,
    cue: "Pin the elbows to the ribs, supinate through the concentric, and avoid swinging the torso for extra load.",
    targets: ["Biceps Brachii", "Brachialis", "Forearm Flexors"],
    mistakes: [
      "Elbows drifting forward, turning it into a front raise.",
      "Using body english to heave the weight up.",
    ],
  },
  {
    id: "hammer",
    name: "Hammer Curl",
    short: "Hammer Curl",
    primary: "biceps",
    secondary: ["forearms"],
    equip: ["dumbbells"],
    pattern: "Isolation",
    tier: "Tier I",
    video: null,
    cue: "Maintain a neutral grip throughout. The hammer path targets the brachialis and forearm flexors.",
    targets: ["Brachialis", "Biceps Brachii"],
    mistakes: ["Rotating the wrists into a supinated grip mid-rep."],
  },
  {
    id: "inclinecurl",
    name: "Incline Dumbbell Bicep Curl",
    short: "Incline DB Curl",
    primary: "biceps",
    secondary: [],
    equip: ["dumbbells", "bench"],
    pattern: "Isolation",
    tier: "Tier II",
    video: null,
    cue: "Long-head bias. Sit back against the incline pad and keep the upper arm fully extended at the bottom.",
    targets: ["Long Head", "Biceps Brachii"],
    mistakes: [
      "Leaning too far back and turning the set into a shoulder press.",
    ],
  },
  {
    id: "pushdown",
    name: "Cable Triceps Pushdown",
    short: "Triceps Pushdown",
    primary: "triceps",
    secondary: [],
    equip: ["cable"],
    pattern: "Isolation",
    tier: "Tier I",
    video: null,
    cue: "Lock the elbows against the torso and press to full extension, squeezing the triceps at the bottom.",
    targets: ["Lateral & Long Heads", "Triceps Brachii"],
    mistakes: [
      "Letting the elbows travel with the hands, reducing load on the triceps.",
    ],
  },
  {
    id: "skull",
    name: "Skull Crusher",
    short: "Skull Crusher",
    primary: "triceps",
    secondary: [],
    equip: ["barbell"],
    pattern: "Isolation",
    tier: "Tier III",
    video: null,
    cue: "Keep upper arms angled back and elbows pointing forward. Only the forearms should move.",
    targets: ["Long Head", "Triceps Brachii"],
    mistakes: [
      "Flaring the elbows out at the bottom, shifting load to the shoulders.",
    ],
  },
  {
    id: "rows",
    name: "Single-Arm Dumbbell Row",
    short: "Single-Arm DB Row",
    primary: "back",
    secondary: ["biceps", "traps"],
    equip: ["dumbbells", "bench"],
    pattern: "Pull",
    tier: "Tier II",
    video: null,
    cue: "Brace the torso flat and pull the elbow toward the hip. Pause a beat at the top of the contraction.",
    targets: ["Latissimus Dorsi", "Rhomboids", "Biceps Brachii"],
    mistakes: [
      "Rotating the torso to drag the weight up.",
      "Shrugging instead of retracting the shoulder blade.",
    ],
  },
  {
    id: "pulldown",
    name: "Lat Pulldown",
    short: "Lat Pulldown",
    primary: "back",
    secondary: ["biceps"],
    equip: ["cable"],
    pattern: "Pull",
    tier: "Tier I",
    video: null,
    cue: "Drive the elbows toward the back pockets. Initiate by depressing the shoulder blades before bending the elbows.",
    targets: ["Latissimus Dorsi", "Teres Major"],
    mistakes: ["Pulling behind the neck to cheat the range of motion."],
  },
  {
    id: "deadlift",
    name: "Dumbbell Deadlift",
    short: "DB Deadlift",
    primary: "back",
    secondary: ["hamstrings", "glutes", "traps"],
    equip: ["dumbbells"],
    pattern: "Hinge",
    tier: "Tier III",
    video: null,
    cue: "Bar path close to the shins, back flat, chest proud. Push the floor away rather than pulling with the arms.",
    targets: ["Erector Spinae", "Gluteus Maximus", "Hamstrings"],
    mistakes: [
      "Rounding the lower back at the bottom of the lift.",
      "Hips shooting up first, turning it into a stiff-legged deadlift.",
    ],
  },
  {
    id: "legpress",
    name: "Leg Press",
    short: "Leg Press",
    primary: "quads",
    secondary: ["glutes", "hamstrings"],
    equip: ["legpress"],
    pattern: "Squat",
    tier: "Tier I",
    video: null,
    cue: "Lower until the hips start to tuck, then drive through the whole foot. Keep knees tracking over toes.",
    targets: ["Quadriceps Femoris", "Gluteus Maximus"],
    mistakes: [
      "Hyperextending the lower back at the lockout.",
      "Letting the knees collapse inward under load.",
    ],
  },
  {
    id: "goblet",
    name: "Goblet Squat",
    short: "Goblet Squat",
    primary: "quads",
    secondary: ["glutes", "abs", "obliques"],
    equip: ["dumbbells"],
    pattern: "Squat",
    tier: "Tier I",
    video: null,
    cue: "Hold the weight at the sternum, sit between the hips, and keep the elbows inside the knees at depth.",
    targets: ["Quadriceps Femoris", "Gluteus Maximus"],
    mistakes: [
      "Heels lifting off the floor at the bottom.",
      "Chest collapsing forward before the hips pass parallel.",
    ],
  },
  {
    id: "rdl",
    name: "Romanian Deadlift",
    short: "RDL",
    primary: "hamstrings",
    secondary: ["glutes", "back"],
    equip: ["barbell"],
    pattern: "Hinge",
    tier: "Tier II",
    video: null,
    cue: "Push the hips back with a soft knee. Stop when the hamstrings hit full stretch and squeeze the glutes on the way up.",
    targets: ["Hamstrings", "Gluteus Maximus"],
    mistakes: [
      "Rounding the back instead of hinging at the hip.",
      "Treating it as a squat by dropping the bar too low.",
    ],
  },
  {
    id: "hipthrust",
    name: "Barbell Hip Thrust",
    short: "Hip Thrust",
    primary: "glutes",
    secondary: ["hamstrings"],
    equip: ["barbell", "bench"],
    pattern: "Hinge",
    tier: "Tier II",
    video: null,
    cue: "Tuck the chin and finish with ribs down to lock the hips out at the top without over-extending the lumbar spine.",
    targets: ["Gluteus Maximus", "Hamstrings"],
    mistakes: ["Hyperextending the lower back at the top of the lockout."],
  },
  {
    id: "calfraise",
    name: "Standing Calf Raise",
    short: "Calf Raise",
    primary: "calves",
    secondary: [],
    equip: ["bodyweight", "plates"],
    pattern: "Isolation",
    tier: "Tier I",
    video: null,
    cue: "Full stretch at the bottom, hard squeeze and a one-second hold at the top of every rep.",
    targets: ["Gastrocnemius", "Soleus"],
    mistakes: ["Bouncing out of the bottom of the stretch."],
  },
  {
    id: "crunch",
    name: "Lying Leg Raise & Crunch",
    short: "Leg Raise & Crunch",
    primary: "abs",
    secondary: ["obliques"],
    equip: ["bodyweight"],
    pattern: "Core",
    tier: "Tier I",
    video: null,
    cue: "Press the lower back flat into the mat. Curl the pelvis up rather than just lifting the legs.",
    targets: ["Rectus Abdominis", "Obliques"],
    mistakes: ["Pulling on the neck with the arms during the crunch."],
  },
  {
    id: "plank",
    name: "Weighted Plank",
    short: "Weighted Plank",
    primary: "abs",
    secondary: ["obliques", "shoulders"],
    equip: ["plates"],
    pattern: "Core",
    tier: "Tier II",
    video: null,
    cue: "Squeeze the glutes and brace as if bracing for impact. Head neutral, ribs down, hips level.",
    targets: ["Transverse Abdominis", "Rectus Abdominis"],
    mistakes: ["Letting the hips sag or pike, which shifts load off the core."],
  },
  {
    id: "sideplank",
    name: "Side Plank",
    short: "Side Plank",
    primary: "obliques",
    secondary: ["abs"],
    equip: ["bodyweight"],
    pattern: "Core",
    tier: "Tier I",
    video: null,
    cue: "Stack the shoulder over the elbow, brace the ribs down, and lift the hips until the body forms one line. Hold without letting the top hip roll forward.",
    targets: ["External Obliques", "Quadratus Lumborum", "Rectus Abdominis"],
    mistakes: [
      "Letting the hips sag toward the floor.",
      "Rotating the chest toward the floor instead of holding a stacked position.",
    ],
  },
  {
    id: "woodchop",
    name: "Cable Woodchop",
    short: "Cable Woodchop",
    primary: "obliques",
    secondary: ["abs"],
    equip: ["cable"],
    pattern: "Core",
    tier: "Tier II",
    video: null,
    cue: "Set the cable high, keep the arms long, and rotate through the ribcage while the hips stay stable. Control the return; do not let the stack pull you back.",
    targets: ["External Obliques", "Internal Obliques", "Rectus Abdominis"],
    mistakes: [
      "Pulling with the arms instead of rotating the torso.",
      "Letting the lower back round as the cable returns.",
    ],
  },
  {
    id: "dip",
    name: "Weighted Dips",
    short: "Weighted Dips",
    primary: "chest",
    secondary: ["triceps", "shoulders"],
    equip: ["bodyweight"],
    pattern: "Push",
    tier: "Tier III",
    video: null,
    cue: "Lean forward slightly to bias the chest, descend until the upper arm is parallel, then drive back to lockout.",
    targets: ["Lower Pectoralis", "Triceps Brachii"],
    mistakes: [
      "Dropping too deep and losing the shoulder-blade position.",
      "Flaring elbows out at the bottom.",
    ],
  },
  {
    id: "pushup",
    name: "Weighted Push-Up",
    short: "Weighted Push-Up",
    primary: "chest",
    secondary: ["triceps", "abs"],
    equip: ["bodyweight", "plates"],
    pattern: "Push",
    tier: "Tier I",
    video: null,
    cue: "One strict rep per breath. Squeeze the glutes and keep a rigid plank line from head to heel.",
    targets: ["Mid Pectorals", "Triceps Brachii"],
    mistakes: [
      "Sagging the hips or flaring up the shoulder blades at the bottom.",
    ],
  },
  {
    id: "shrug",
    name: "Barbell Shrug",
    short: "Barbell Shrug",
    primary: "traps",
    secondary: ["shoulders"],
    equip: ["barbell"],
    pattern: "Isolation",
    tier: "Tier I",
    video: null,
    cue: "Shrug the shoulders straight up, pause at the top, then lower fully under control instead of rolling the shoulders back.",
    targets: ["Upper Trapezius", "Lower Trapezius"],
    mistakes: [
      "Rolling the shoulders in circles instead of lifting straight up.",
      "Yanking from the floor and bouncing at the top.",
    ],
  },
  {
    id: "dbshrug",
    name: "Dumbbell Shrug",
    short: "DB Shrug",
    primary: "traps",
    secondary: [],
    equip: ["dumbbells"],
    pattern: "Isolation",
    tier: "Tier I",
    video: null,
    cue: "Hold a dumbbell in each hand at your sides. Squeeze the shoulder blades up and together, hold for a beat, then lower into a full stretch.",
    targets: ["Upper Trapezius", "Rhomboids"],
    mistakes: [
      "Bending the elbows to cheat the range of motion.",
      "Shrugging in circles instead of straight up.",
    ],
  },
  {
    id: "wristcurl",
    name: "Barbell Wrist Curl",
    short: "Wrist Curl",
    primary: "forearms",
    secondary: [],
    equip: ["barbell"],
    pattern: "Isolation",
    tier: "Tier I",
    video: null,
    cue: "Rest the forearms on the thighs with the wrists hanging off the edge. Flex the wrists up, squeeze, then lower slowly into the stretch.",
    targets: ["Forearm Flexors", "Wrist Flexors"],
    mistakes: [
      "Letting the bar roll down the palms instead of moving through the full wrist range.",
      "Swinging the torso to lift the load.",
    ],
  },
  {
    id: "farmers",
    name: "Farmer's Carry",
    short: "Farmer's Carry",
    primary: "forearms",
    secondary: ["traps", "abs"],
    equip: ["dumbbells"],
    pattern: "Pull",
    tier: "Tier II",
    video: null,
    cue: "Walk tall with a dumbbell in each hand, shoulders down, grip locked, and short controlled steps for the full distance.",
    targets: ["Forearm Flexors", "Trapezius", "Core"],
    mistakes: [
      "Letting the shoulders ride up toward the ears.",
      "Shuffling with a soft, leaning torso.",
    ],
  },
  {
    id: "slidecurl",
    name: "Sliding Leg Curl",
    short: "Sliding Leg Curl",
    primary: "hamstrings",
    secondary: ["glutes"],
    equip: ["bodyweight"],
    pattern: "Isolation",
    tier: "Tier I",
    video: null,
    cue: "Lie on your back with your heels on sliders or a towel. Drive the heels toward your hips, pause, then extend slowly without letting the hips drop.",
    targets: ["Hamstrings", "Gluteus Maximus"],
    mistakes: [
      "Lifting the hips off the floor at the top of the curl.",
      "Letting the knees drift wide under tension.",
    ],
  },
  {
    id: "glutebridge",
    name: "Bodyweight Glute Bridge",
    short: "Glute Bridge",
    primary: "glutes",
    secondary: ["hamstrings"],
    equip: ["bodyweight"],
    pattern: "Isolation",
    tier: "Tier I",
    video: null,
    cue: "Lie with knees bent and feet flat. Drive through the heels until the hips are level with the shoulders, squeeze, and lower under control.",
    targets: ["Gluteus Maximus", "Hamstrings"],
    mistakes: [
      "Pushing with the lower back instead of the glutes.",
      "Over-extending the lumbar spine at the top.",
    ],
  },
  {
    id: "seatedcalf",
    name: "Seated Dumbbell Calf Raise",
    short: "Seated Calf Raise",
    primary: "calves",
    secondary: [],
    equip: ["dumbbells", "bench"],
    pattern: "Isolation",
    tier: "Tier I",
    video: null,
    cue: "Sit with dumbbells on the knees and the balls of the feet on a step. Drop the heels fully, then rise as high as possible and hold at the top.",
    targets: ["Soleus", "Gastrocnemius"],
    mistakes: [
      "Rushing the stretch at the bottom.",
      "Using the knees to bounce the load.",
    ],
  },
];

// Alternatives offered by the swap station, ranked by biomechanical parity.
const ALTERNATIVES = {
  inclinedb: [
    {
      id: "inclinedb_alt1",
      name: "Flat Dumbbell Bench Press",
      equip: ["dumbbells", "bench"],
      match: 95,
      kind: "UPPER CHEST",
      tag: "MATCH",
      line: "High load capacity • Direct clavicular line of pull • Symmetrical balance demand",
      meter: "Hypertrophy Parity",
    },
    {
      id: "inclinedb_alt2",
      name: "Low-to-High Cable Fly",
      equip: ["cable"],
      match: 92,
      kind: "CABLES • DUAL PULLEY",
      tag: "ISOLATION",
      line: "Peak contraction focus • Continuous tension along the clavicular arc",
      meter: "Tension Curve",
    },
    {
      id: "inclinedb_alt3",
      name: "Smith Machine Incline Press",
      equip: ["smith"],
      match: 90,
      kind: "MACHINE • FIXED TRACK",
      tag: "STABLE HYPERTROPHY",
      line: "Maximum structural stability • High muscular failure safety margin",
      meter: "Failure Yield",
    },
    {
      id: "inclinedb_alt4",
      name: "Dumbbell Flat Press",
      equip: ["dumbbells", "bench"],
      match: 86,
      kind: "FREE WEIGHTS • BENCH",
      tag: "CLOSED KINETIC",
      line: "Zero extra gear • Serratus anterior engagement • Shoulder-friendly",
      meter: "Kinetic Parity",
    },
    {
      id: "inclinedb_alt5",
      name: "Dumbbell Floor Press",
      equip: ["dumbbells"],
      match: 84,
      kind: "FREE WEIGHTS • FLOOR",
      tag: "LIMITED ROM",
      line: "Eliminates shoulder-dislocation risk • Shortened stretch under load",
      meter: "Injury Buffer",
    },
  ],
  ohp: [
    {
      id: "ohp_alt1",
      name: "Standing Dumbbell Overhead Press",
      equip: ["dumbbells"],
      match: 96,
      kind: "FREE WEIGHTS • STANDING",
      tag: "CORE DEMAND",
      line: "Full anti-extension demand • Same press path without bench support",
      meter: "Stability Demand",
    },
    {
      id: "ohp_alt2",
      name: "Cable Overhead Press",
      equip: ["cable"],
      match: 90,
      kind: "CABLES • STANDING",
      tag: "ADJUSTABLE",
      line: "Variable resistance across the arc • Lower injury ceiling",
      meter: "Load Control",
    },
    {
      id: "ohp_alt3",
      name: "Barbell Military Press",
      equip: ["barbell"],
      match: 87,
      kind: "BARBELL • STANDING",
      tag: "STRICT",
      line: "High load potential • Strictest upright torso requirement",
      meter: "Strength Ceiling",
    },
    {
      id: "ohp_alt4",
      name: "Pike Push-Up",
      equip: ["bodyweight"],
      match: 82,
      kind: "BODYWEIGHT • DECLINE",
      tag: "GEAR-FREE",
      line: "Zero additional equipment • Inverted shoulder angle",
      meter: "Accessibility",
    },
  ],
  curl: [
    {
      id: "curl_alt1",
      name: "Incline Dumbbell Bicep Curl",
      equip: ["dumbbells", "bench"],
      match: 95,
      kind: "FREE WEIGHTS • INCLINE",
      tag: "LONG HEAD",
      line: "Extended stretch at the shoulder • Direct long-head bias",
      meter: "Stretch Depth",
    },
    {
      id: "curl_alt2",
      name: "Hammer Curl",
      equip: ["dumbbells"],
      match: 88,
      kind: "FREE WEIGHTS • NEUTRAL",
      tag: "BRACHIALIS",
      line: "Neutral grip • Recruits the brachialis and forearm flexors",
      meter: "Arm Coverage",
    },
    {
      id: "curl_alt3",
      name: "Cable Curl",
      equip: ["cable"],
      match: 86,
      kind: "CABLES • STANDING",
      tag: "CONSTANT LOAD",
      line: "Continuous tension through the whole range",
      meter: "Tension Curve",
    },
  ],
};

/* ------------------------------------------------------------------
   2. Persistence
   ------------------------------------------------------------------ */
const KEY = "hezron.ascension.v1";

const DEFAULTS = {
  // Local-day activity, keyed by YYYY-MM-DD. Kept across logout: it is history,
  // not a credential. See docs/automation/BACKLOG.md A15/A16.
  days: {},
  auth: { name: "", email: "", signedIn: false, remember: true },
  units: "kg",
  equipment: ["dumbbells", "barbell", "bench", "bodyweight"],
  muscles: ["chest", "shoulders", "biceps", "abs"],
  // User-editable programming defaults. "auto" rest keeps the per-pattern
  // intervals; a numeric value overrides every movement in the routine.
  defaults: { rest: "auto", sets: 3, repBias: "hypertrophy", warmup: 1 },
  routine: null,
  live: null,
  history: null,
  // PRs are earned, never seeded. A fresh athlete has an empty record book.
  prs: [],
};

// One source of truth for the profile editor and the generator: the profile
// reads this to render its defaults, and "Reset to defaults" restores it.
globalThis.HezronDefaults = structuredClone(DEFAULTS.defaults);

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return structuredClone(DEFAULTS);
    return { ...structuredClone(DEFAULTS), ...JSON.parse(raw) };
  } catch {
    return structuredClone(DEFAULTS);
  }
}

function save(patch) {
  const s = load();
  Object.assign(s, patch || {});
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* quota / private mode — state stays in memory */
  }
  return s;
}

let S = load();
const persist = (...keys) =>
  save(Object.fromEntries(keys.map((k) => [k, S[k]])));

/* ------------------------------------------------------------------
   API session
   A token can outlive the account it belongs to — password reset, user
   deleted, database reseeded. Any 401 therefore has to drop the token
   AND the cached profile, otherwise the shell keeps claiming "signed
   in" while every request fails, which is how the admin console used
   to strand itself bouncing between pages.
   ------------------------------------------------------------------ */
const API_BASE = window.HEZRON_API || "";
if (!API_BASE && typeof document !== "undefined")
  console.warn(
    "[hezron] assets/js/config.js did not load — API calls will fail",
  );
const TOKEN_KEY = "hezron.api.token";

function clearSession() {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* private mode */
  }
  S.auth = { name: "", email: "", signedIn: false, remember: true };
  persist("auth");
}

function expireSession() {
  clearSession();
  try {
    sessionStorage.setItem(
      "hezron.session.notice",
      "Session expired — sign in again.",
    );
  } catch {
    /* ignore */
  }
}

// One authoritative signed-in predicate: a cached profile alone is not a
// session, and a token alone must not survive a cleared profile.
function isSignedIn() {
  try {
    return !!(S.auth?.signedIn && localStorage.getItem(TOKEN_KEY));
  } catch {
    return false;
  }
}
globalThis.HezronAuth = { isSignedIn };

// fetch wrapper: bearer token in, dead sessions cleaned up on 401.
async function apiFetch(path, options = {}) {
  const token = (() => {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  })();
  const headers = { Accept: "application/json", ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(API_BASE + path, { ...options, headers });
  if (response.status === 401) expireSession();
  return response;
}

// Cross-tab / cross-page coherence without a framework.
window.addEventListener("storage", (e) => {
  if (e.key === KEY) S = load();
});

/* ------------------------------------------------------------------
   3. Routine generator
   ------------------------------------------------------------------ */
const TARGET_WEIGHTS = { primary: 1, secondary: 0.35 };

const EX_BY_ID = Object.fromEntries(EXERCISES.map((e) => [e.id, e]));
const MU_BY_ID = Object.fromEntries(MUSCLES.map((m) => [m.id, m]));
const EQ_BY_ID = Object.fromEntries(EQUIPMENT.map((e) => [e.id, e]));

// Swapped movements are stored as synthetic ids — rehydrate them from the
// persisted alt catalogue right here, on every page. routine.js used to do
// this, but it never runs on tracker.html, so any swapped movement crashed
// the live tracker with a TypeError on load.
S.alts = S.alts || {};
Object.entries(S.alts).forEach(([id, a]) => {
  if (EX_BY_ID[id]) return;
  EX_BY_ID[id] = { ...a, id, short: a.name };
});

// Replace the catalogue without breaking the references above: splice in
// place, rebuild the index, then re-apply the athlete's swapped movements.
function hydrateExercises(list) {
  if (!Array.isArray(list)) return false;
  // The API uses explicit `*_muscle` names; the generator uses short keys.
  // Keep the browser's 12-field record shape so no consumer has to change.
  const normalized = list.map((e) => ({
    id: e.id,
    name: e.name,
    short: e.short || e.short_name || e.name,
    primary: e.primary || e.primary_muscle,
    secondary: e.secondary || e.secondary_muscles || [],
    equip: e.equip || [],
    pattern: e.pattern || "Isolation",
    tier: e.tier || "I",
    video: e.video || e.clip_path || null,
    cue: e.cue || "",
    targets: e.targets || [],
    mistakes: e.mistakes || [],
    demo_steps: e.demo_steps || [],
    archived_at: e.archived_at || null,
  }));
  // Archived rows are tombstones: they resolve by id for old sessions but
  // never enter the generator's active catalogue.
  const active = normalized.filter((e) => !e.archived_at);
  EXERCISES.splice(0, EXERCISES.length, ...active);
  Object.keys(EX_BY_ID).forEach((key) => {
    delete EX_BY_ID[key];
  });
  normalized.forEach((ex) => {
    EX_BY_ID[ex.id] = ex;
  });
  Object.entries(S.alts || {}).forEach(([id, a]) => {
    if (EX_BY_ID[id]) return;
    EX_BY_ID[id] = { ...a, id, short: a.name };
  });
  return true;
}

function clearCachedAlts() {
  S.alts = {};
  persist("alts");
}

globalThis.HezronApp = { hydrateExercises, clearCachedAlts };

function compatible(exId, equipSet) {
  const ex = EX_BY_ID[exId];
  if (!ex) return false;
  return ex.equip.every((q) => equipSet.includes(q));
}

// A muscle is targeted directly (primary) or as a contributor (secondary).
// Weighted rows keep the whole catalog honest: every exercise declares its own
// target relationship instead of relying on a second hand-maintained pool map.
function targetRows(muscleId) {
  return EXERCISES.map((ex) => ({
    ex,
    weight:
      ex.primary === muscleId
        ? TARGET_WEIGHTS.primary
        : (ex.secondary || []).includes(muscleId)
          ? TARGET_WEIGHTS.secondary
          : 0,
  })).filter((row) => row.weight > 0);
}

function targetStats(muscleId, equipSet = []) {
  const rows = targetRows(muscleId);
  const totalWeight = rows.reduce((sum, row) => sum + row.weight, 0);
  const available = rows.filter((row) => compatible(row.ex.id, equipSet));
  const availableWeight = available.reduce((sum, row) => sum + row.weight, 0);

  return {
    totalCount: rows.length,
    availableCount: available.length,
    primaryCount: rows.filter((row) => row.ex.primary === muscleId).length,
    availablePrimary: available.filter((row) => row.ex.primary === muscleId)
      .length,
    coverage: totalWeight
      ? Math.round((availableWeight / totalWeight) * 100)
      : 0,
  };
}

// Rank direct targets first, then the heaviest compound before isolation.
function rankExerciseRows(rows) {
  const isCompound = (ex) =>
    ["Press", "Pull", "Squat", "Hinge", "Push"].includes(ex.pattern);
  rows.sort((a, b) => {
    if (a.weight !== b.weight) return b.weight - a.weight;

    const compoundA = isCompound(a.ex) ? 0 : 1;
    const compoundB = isCompound(b.ex) ? 0 : 1;
    if (compoundA !== compoundB) return compoundA - compoundB;

    return (
      b.ex.equip.length - a.ex.equip.length ||
      EXERCISES.indexOf(a.ex) - EXERCISES.indexOf(b.ex)
    );
  });
  return rows;
}

// Pick a direct target first, then the heaviest compound before isolation.
function bestFor(muscleId, equipSet = [], picked = new Set()) {
  const viable = targetRows(muscleId).filter(
    ({ ex }) => !picked.has(ex.id) && compatible(ex.id, equipSet),
  );
  return rankExerciseRows(viable)[0]?.ex.id ?? null;
}

// Give a muscle up to two distinct movements, preferring direct targets.
function pickForMuscle(muscleId, equipSet = [], picked = new Set(), count = 2) {
  const viable = targetRows(muscleId).filter(
    ({ ex }) => !picked.has(ex.id) && compatible(ex.id, equipSet),
  );
  const primary = rankExerciseRows(viable.filter((row) => row.weight === 1));
  const secondary = rankExerciseRows(viable.filter((row) => row.weight !== 1));
  const chosen = primary.concat(secondary).slice(0, count).map(({ ex }) => ex.id);
  chosen.forEach((id) => picked.add(id));
  return chosen;
}

function planSets(exId) {
  void EX_BY_ID[exId];
  return clamp(Number(S.defaults?.sets) || 3, 1, 6);
}

function restFor(exId) {
  const chosen = Number(S.defaults?.rest);
  if (Number.isFinite(chosen) && chosen > 0) return chosen;
  const p = EX_BY_ID[exId].pattern;
  return ["Press", "Pull", "Squat", "Hinge"].includes(p) ? 90 : 60;
}

function repsFor(exId, idx) {
  const p = EX_BY_ID[exId].pattern;
  const bias = S.defaults?.repBias;
  if (bias === "strength") {
    if (p === "Isolation") return ["8-10", "8-10", "10-12"][idx] || "8-10";
    if (p === "Core") return ["10-12", "10-12", "12-15"][idx] || "10-12";
    return ["4-6", "5-6", "4-6"][idx] || "4-6";
  }
  if (bias === "pump") {
    if (p === "Isolation") return ["15-20", "15-20", "20-25"][idx] || "15-20";
    if (p === "Core") return ["20-30", "20-30", "30-45"][idx] || "20-30";
    return ["10-12", "12-15", "12-15"][idx] || "10-12";
  }
  // Default: hypertrophy — preserves the original per-pattern programming.
  if (p === "Isolation") return ["12-15", "12-15", "15-20"][idx] || "12-15";
  if (p === "Core") return ["15-20", "15-20", "20-30"][idx] || "15-20";
  return ["8-12", "10-12", "8-12"][idx] || "8-12";
}

function baseWeight(exId, idx) {
  const ex = EX_BY_ID[exId];
  const comp = ["Press", "Pull", "Squat", "Hinge", "Push"].includes(ex.pattern);
  const base = comp ? ([45, 50, 55][idx] ?? 45) : ([15, 17.5, 20][idx] ?? 15);
  return ex.equip.includes("bodyweight") &&
    !ex.equip.some((e) =>
      ["dumbbells", "barbell", "cable", "machine"].includes(e),
    )
    ? 0
    : base;
}

function generateRoutine() {
  if (!S.muscles.length) return [];
  const picked = new Set();
  const chosen = [];
  for (const muscle of S.muscles) {
    chosen.push(...pickForMuscle(muscle, S.equipment, picked));
  }

  // Add the existing chest fallback when the routine has no pressing movement.
  const hasPress = chosen.some(
    (id) =>
      EX_BY_ID[id].pattern === "Press" || EX_BY_ID[id].primary === "chest",
  );
  if (!hasPress) {
    const fallback = bestFor("chest", S.equipment, picked);
    if (fallback) chosen.unshift(fallback);
  }

  const warmups = clamp(Number(S.defaults?.warmup) || 0, 0, 3);
  return chosen.map((id) => {
    const n = planSets(id);
    return {
      id,
      sets: Array.from({ length: n }, (_, s) => ({
        n: s + 1,
        type: s < warmups ? "WARMUP" : "WORKING",
        weight: baseWeight(id, s),
        reps: repsFor(id, s),
        done: false,
      })),
      rest: restFor(id),
    };
  });
}

function startLive(routine) {
  const key =
    globalThis.WorkoutData?.dayKey?.() ?? new Date().toISOString().slice(0, 10);
  S.days =
    globalThis.WorkoutData?.upsertDay?.(S.days, key, { sessionStart: true }) ??
    (S.days || {});
  persist("days");
  return {
    routine,
    exIdx: 0,
    setIdx: 0,
    elapsed: 0,
    restTotal: 0,
    restLeft: 0,
    resting: false,
    phase: "ready",
    startedAt: Date.now(),
    entries: [],
  };
}

/* ------------------------------------------------------------------
   4. Chrome: nav, hub, footer, toast, modal
   ------------------------------------------------------------------ */
const STAGES = [
  { n: "01", label: "Equipment", href: "equipment.html" },
  { n: "02", label: "Muscles", href: "muscles.html" },
  { n: "03", label: "Routine", href: "routine.html" },
  { n: "04", label: "Live Tracker", href: "tracker.html" },
  { n: "05", label: "Summary", href: "summary.html" },
  { n: "06", label: "History", href: "history.html" },
];
const CURRENT = document.body.dataset.stage || "";

function chrome() {
  const host = $("#chrome");
  // Auth screens are deliberately chrome-free in the design — full-bleed split.
  if (!host || document.body.dataset.stage === "auth") return;
  host.innerHTML = `
    <header class="topbar">
      <div class="topbar__in">
        <a class="brand" href="home.html" aria-label="Hezron Ascension home">
          <span class="brand__mark"><img src="assets/img/logo-mark.svg" alt="" width="18" height="18"></span>
          <span class="brand__name">Hezron <span>Ascension</span></span>
        </a>
        <button class="icon-btn menu-btn" id="menuBtn" aria-label="Toggle navigation">${ICONS.menu}</button>
        <nav class="nav" id="mainNav" aria-label="Workout stages">
          ${STAGES.map(
            (s) => `
            <a class="nav__item ${s.n === CURRENT ? "is-active" : ""} ${s.n === "04" ? "nav__item--live" : ""}"
               href="${s.href}" ${s.n === CURRENT ? 'aria-current="page"' : ""}>
              <i>${s.n}</i>${s.label}
            </a>`,
          ).join("")}
        </nav>
        <span class="spacer"></span>
        <button class="icon-btn" id="themeBtn" aria-label="Switch to light theme" aria-pressed="false" title="Toggle light / dark">${ICONS.moon}</button>
        <a class="icon-btn icon-btn--accent" href="profile.html" aria-label="Athlete profile" title="Athlete profile">${ICONS.user}</a>
      </div>
    </header>`;

  $("#menuBtn")?.addEventListener("click", () =>
    $("#mainNav").classList.toggle("is-open"),
  );
  const themeBtn = $("#themeBtn");
  const applyTheme = (on) => {
    document.body.classList.toggle("is-light", on);
    themeBtn?.setAttribute("aria-pressed", String(on));
    themeBtn?.setAttribute(
      "aria-label",
      on ? "Switch to dark theme" : "Switch to light theme",
    );
    try {
      localStorage.setItem(KEY + ".theme", on ? "light" : "dark");
    } catch {}
  };
  themeBtn?.addEventListener("click", () =>
    applyTheme(!document.body.classList.contains("is-light")),
  );
  applyTheme(localStorage.getItem(KEY + ".theme") === "light");
}

function hub() {
  const host = $("#hub");
  if (!host) return;
  const activeIdx = STAGES.findIndex((s) => s.n === CURRENT);
  const prev = STAGES[activeIdx - 1],
    next = STAGES[activeIdx + 1];
  host.className = "hub";
  host.innerHTML = `
    <div class="hub__hd">
      ${activeIdx >= 0 ? `Step ${CURRENT} of 6 · ${STAGES[activeIdx].label}` : "Workout navigator"}
      <button class="hub__close" aria-label="Collapse navigator">
        <svg width="1em" height="1em" aria-hidden="true" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>
      </button>
    </div>
    <div class="hub__bd">
      <div class="hub__row">
        ${prev ? `<button class="btn btn--sm" data-go="${prev.href}">&larr; ${prev.label}</button>` : '<button class="btn btn--sm" disabled>&larr; Prev</button>'}
        ${next ? `<button class="btn btn--sm btn--primary" data-go="${next.href}">${next.label} &rarr;</button>` : '<button class="btn btn--sm btn--primary" data-go="home.html">New workout &rarr;</button>'}
      </div>
      <div class="hub__label">Jump to step</div>
      <div class="hub__steps">
        ${STAGES.map((s) => `<a class="hub__step ${s.n === CURRENT ? "is-active" : ""}" href="${s.href}" title="${s.label}">${s.n}</a>`).join("")}
        <a class="hub__step" href="admin.html" title="Admin console">A</a>
      </div>
    </div>`;
  $$("[data-go]", host).forEach((b) =>
    b.addEventListener("click", () => {
      location.href = b.dataset.go;
    }),
  );
  const close = $(".hub__close", host);
  const setCollapsed = (on) => {
    host.classList.toggle("is-collapsed", on);
    $(".hub__close svg", host).innerHTML = on
      ? '<path d="M6 9l6 6 6-6"/>'
      : '<path d="M6 6l12 12M18 6 6 18"/>';
    $(".hub__close", host).setAttribute(
      "aria-label",
      on ? "Expand navigator" : "Collapse navigator",
    );
  };
  close?.addEventListener("click", () =>
    setCollapsed(!host.classList.contains("is-collapsed")),
  );
  // Keep the floating navigator compact until requested — expanded, it sits on
  // top of primary actions and page footers on every viewport size.
  setCollapsed(true);
}

function footer() {
  const host = $("#foot");
  if (!host) return;
  host.className = "foot";
  host.innerHTML = `
    <div class="wrap foot__in">
      <span class="foot__brand"><span class="brand__mark" style="width:22px;height:22px"><img src="assets/img/logo-mark.svg" alt="" width="18" height="18"></span> Hezron Ascension</span>
      <span class="dim">&bull; Zero-distraction workout architect.</span>
      <span class="spacer"></span>
      <nav class="foot__links">
        <a href="privacy.html">Privacy</a><a href="terms.html">Terms</a><a href="exercises.html">Form library</a><a href="admin.html">Console</a>
      </nav>
      <span>&copy; 2026 Hezron Ascension. All rights reserved.</span>
    </div>`;
}

let toastHost;
function toast(msg) {
  if (!toastHost) {
    toastHost = el("div", { class: "toast-wrap" });
    document.body.append(toastHost);
  }
  const t = el("div", {
    class: "toast",
    html: `<span style="color:var(--accent);display:inline-flex">${ICONS.check}</span><span>${esc(msg)}</span>`,
  });
  toastHost.append(t);
  const live = document.getElementById("srLive");
  if (live) live.textContent = msg;
  // Rapid actions (mashing the stepper) must not build an unbounded stack.
  while (toastHost.children.length > 3) toastHost.firstElementChild.remove();
  setTimeout(() => {
    t.classList.add("is-out");
    setTimeout(() => t.remove(), 220);
  }, 2400);
}

function openModal(id) {
  const m = typeof id === "string" ? $("#" + id) : id;
  if (!m) return;
  m.classList.add("is-open");
  document.body.style.overflow = "hidden";
  document.addEventListener("keydown", escClose);
}
function closeModal(id) {
  const m = typeof id === "string" ? $("#" + id) : id;
  if (!m) return;
  m.classList.remove("is-open");
  if (m.id === "formModal") globalThis.HezronDemos?.clearFormEmbed?.();
  if (!$$(".modal.is-open").length) document.body.style.overflow = "";
  document.removeEventListener("keydown", escClose);
}
function escClose(e) {
  if (e.key === "Escape") closeModal($$(".modal.is-open").pop());
}

function bindModals() {
  $$("[data-modal]").forEach((b) =>
    b.addEventListener("click", (e) => {
      e.preventDefault();
      openModal(b.dataset.modal);
    }),
  );
  $$(".modal").forEach((m) => {
    m.addEventListener("click", (e) => {
      if (e.target === m) closeModal(m);
    });
    $$("[data-close]", m).forEach((b) =>
      b.addEventListener("click", () => closeModal(m)),
    );
  });
}

/* CSV export — athlete-owned data, no paywall. */
function exportCsv(filename, rows) {
  const normalizeCsvRow = globalThis.WorkoutData?.normalizeCsvRow;
  const body = rows
    .map((r) =>
      (normalizeCsvRow
        ? normalizeCsvRow(r)
        : r.map((c) => String(c ?? "").replace(/"/g, '""'))
      ).join(","),
    )
    .join("\n");
  const blob = new Blob([body], { type: "text/csv;charset=utf-8" });
  const a = el("a", { href: URL.createObjectURL(blob), download: filename });
  document.body.append(a);
  a.click();
  a.remove();
  toast("CSV exported — athlete-owned");
}

function csvOfSession(session) {
  return globalThis.WorkoutData?.normalizeSessionCsv(session) || [];
}

/* Session title from the selected zones (shared by routine start + tracker auto-start). */
function routineTitle() {
  const names = S.muscles.map((id) => MU_BY_ID[id]?.name).filter(Boolean);
  if (!names.length) return "Workout Session";
  if (names.length === 1) return `${names[0]} Session`;
  const upper = names.filter((n) =>
    /Chest|Back|Shoulder|Bicep|Tricep|Forearm|Trap/i.test(n),
  );
  const lower = names.filter((n) => /Quad|Hamstring|Glute|Calf/i.test(n));
  const core = names.filter((n) => /Core|Abs|Oblique/i.test(n));
  const parts = [];
  if (upper.length) parts.push("Upper Body Hypertrophy");
  if (lower.length) parts.push("Lower Body Hypertrophy");
  if (core.length && !upper.length && !lower.length)
    parts.push("Core & Stability");
  return parts.join(" + ") || `${names.slice(0, 2).join(" + ")} Session`;
}

/* Build a session object out of the live tracker so summary/history/CSV agree. */
function sessionFromLive(live) {
  const exs = live.entries.map((e, i) => ({
    id: e.id,
    rest: live.routine.find((ex) => ex.id === e.id)?.rest,
    name: EX_BY_ID[e.id].name,
    muscle: MU_BY_ID[EX_BY_ID[e.id].primary]?.name || "—",
    sets: e.sets.map((s) => ({
      n: s.n,
      type: s.type,
      weight: s.weight,
      reps: s.reps,
      done: !!s.done,
    })),
  }));
  // Only logged sets count toward volume — finishing early must not inflate tonnage.
  const vol = exs.reduce(
    (t, ex) =>
      t +
      ex.sets
        .filter((x) => x.done)
        .reduce((s, x) => s + (x.weight * parseInt(x.reps, 10) || 0), 0),
    0,
  );
  const totalSets = exs.reduce((t, ex) => t + ex.sets.length, 0);
  const loggedSets = exs.reduce(
    (t, ex) => t + ex.sets.filter((x) => x.done).length,
    0,
  );
  const now = new Date();
  // Attribute the session to the day it was started, not the day it was saved.
  const started = new Date(live.startedAt || now.getTime());
  return {
    title: S.live?.title || "Workout Session",
    date: started.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }),
    iso:
      globalThis.WorkoutData?.dayKey?.(started) ??
      `${started.getFullYear()}-${String(started.getMonth() + 1).padStart(2, "0")}-${String(started.getDate()).padStart(2, "0")}`,
    time: new Date().toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    }),
    duration: Math.round((live.elapsed || 0) / 60),
    exercises: exs,
    volume: vol,
    unit: S.units,
    totalSets,
    loggedSets,
    // Minimum one minute so a quick test session doesn't report "0 mins".
    elapsedSec: Math.max(60, live.elapsed || 0),
  };
}

/* ------------------------------------------------------------------
   5. Shared render helpers used by multiple pages
   ------------------------------------------------------------------ */
/* Wire a pill group with a sliding active indicator. Shared by the equipment
   and muscle filters so both pages position and expose their state identically. */
function slidingFilter(group, onChange) {
  if (!group) return () => {};
  const buttons = $$("button", group);
  let indicator = $(".filter-indicator", group);
  if (!indicator) {
    indicator = el("span", {
      class: "filter-indicator",
      "aria-hidden": "true",
    });
    group.prepend(indicator);
  }
  const move = () => {
    const active = group.querySelector("button.is-active");
    if (!active) {
      indicator.style.width = "0";
      return;
    }
    indicator.style.left = active.offsetLeft + "px";
    indicator.style.width = active.offsetWidth + "px";
    buttons.forEach((b) =>
      b.setAttribute("aria-pressed", String(b === active)),
    );
  };
  buttons.forEach((b) =>
    b.addEventListener("click", () => {
      buttons.forEach((x) => x.classList.remove("is-active"));
      b.classList.add("is-active");
      move();
      onChange?.(b.dataset.filter, b);
    }),
  );
  window.addEventListener("resize", move);
  if (document.fonts?.ready) document.fonts.ready.then(move);
  requestAnimationFrame(move);
  return move;
}

function muscleChip(m) {
  return `<span class="chip chip--hot">${esc(m.name)}</span>`;
}

function fmtWeight(w) {
  if (w === 0 || w === "bw" || w === "BW") return "BW";
  return `${w} ${S.units === "kg" ? "kg" : "lb"}`;
}

/* Form demos are not bundled — resolve to a video search for the movement so
   the play affordance always lands somewhere relevant. */
function demoUrl(name) {
  return (
    "https://www.youtube.com/results?search_query=" +
    encodeURIComponent(`${name} exercise form`)
  );
}

/* Normalise a stored load ("80 LBS", "36 KG", 45) to kilograms so PR
   comparisons stay honest across unit standards. */
function kgOf(v) {
  if (typeof v === "number") return S.units === "lb" ? v / 2.20462 : v;
  const n = parseFloat(v);
  if (!isFinite(n)) return 0;
  return /lb/i.test(String(v)) ? n / 2.20462 : n;
}

function requireRoutine() {
  if (!S.routine || !S.routine.length) return false;
  return true;
}

function ensureRoutine() {
  if (S.routine && S.routine.length) return S.routine;
  const r = generateRoutine();
  if (r.length) {
    S.routine = r;
    persist("routine");
  }
  return S.routine;
}

document.addEventListener("DOMContentLoaded", () => {
  chrome();
  hub();
  footer();
  bindModals();
  // Unverified signup hint survives the redirect to the home cockpit.
  try {
    const notice = sessionStorage.getItem("hezron.verify.notice");
    if (notice) {
      sessionStorage.removeItem("hezron.verify.notice");
      toast(notice);
    }
  } catch {
    /* private mode */
  }

  // Screen-reader live region for state changes in the tracker.
  if (!$("#srLive")) {
    const n = el("div", {
      id: "srLive",
      class: "hide",
      role: "status",
      "aria-live": "polite",
      "aria-atomic": "true",
    });
    document.body.append(n);
  }
});
