# Precision Training Cockpit - Cross-Site Design

## Goal

Redesign every public and local app surface for Hezron Ascension as one coherent precision-training system. The app should feel like a serious workout tool: direct, fast, athletic, and data-led. It must not rely on military role-play, fabricated system claims, or decorative HUD chrome.

## Approved Direction

**Precision training cockpit**

- Preserve the incumbent dark/neutral palette and vermilion action accent.
- Replace military, biometric, and enterprise-security language with straightforward athlete and workout language.
- Retain the 3-stage workout builder and add it to the home, equipment, muscle, routine, tracker, summary, history, profile, and admin experiences as consistent wayfinding.
- Make the anatomical map the visual centerpiece where muscle selection is relevant.
- Use fewer, larger, quieter surfaces. Structure the UI with sections and tables rather than repeated dashboard cards.
- Keep all data honest. This static app must not present local-only or demo state as cloud, account, server, or athlete telemetry.

## Palette

- Page: `#08090A`
- Raised surface: `#131619`
- Secondary surface: `#191D21`
- Hairline: `#262B30`
- Primary text: `#EEF1F3`
- Secondary text: `#A8B0B6`
- Tertiary text: `#6D757C`
- Action: `#FF4B23`
- Action text: `#1A0600`
- Success: `#34D17B`
- Warning: `#FFB020`

Light mode remains supported and must use the same semantic tokens rather than hard-coded dark surfaces.

## Typography

- Preserve Archivo for display/type hierarchy.
- Preserve Inter for body copy.
- Preserve JetBrains Mono for genuine values, counts, units, and compact data labels.
- Remove uppercase styling and monospace costumes from descriptive copy.
- Keep one clear heading scale across pages instead of several unrelated page-specific sizes.

## Shared Shell

All in-app pages use:

1. A slim top bar with the Hezron mark, a 3-stage workout progress indicator, and theme/profile actions.
2. A restrained page header with the current title and one short purpose statement.
3. Sticky actions only where an action is required to continue or complete a task.
4. A clean footer.
5. The existing stage navigator, restyled to read as navigation rather than an experimental floating console.

Auth pages exclude the app shell and use a split layout, but retain the same brand and data vocabulary.

## Page Specifications

### Home

- Keep the anatomical map as the primary visual.
- Replace "Kinetic engine", "hardware lock", "tactical HUD", "mil-spec", and fabricated status claims.
- Use one direct headline and a primary "Build a workout" action.
- The four-stage section remains, but copy explains real use and no section is presented as backend telemetry.
- Add a real "last workout" or "start new workout" continuation state when data exists.

### Equipment

- Retain the equipment filter and selection grid.
- Remove oversize instrument styling; use consistent selection cards with clear selected/unselected states.
- The bottom action bar should show selected count and names, then the continue action.

### Muscles

- Replace the separated/hardware-style silhouette treatment with a cohesive anatomical SVG or sourced illustration.
- Muscle regions must be selectable shapes on the body, not floating dots.
- Selected regions use the orange action accent; preview and selected states remain distinct.
- Keep search, filters, bulk actions, and a live count.
- On small screens, the map precedes the controls and remains large enough to identify regions.

### Routine

- Keep exercise rows and the swap/form workflows.
- Replace pseudo-protocol copy with exercise, muscle, equipment, set, rest, and loading language.
- Swap and form dialogs retain focus, escape, and close behavior.
- No claim about synthesized or live calibration unless it reflects real app logic.

### Live Tracker

- Make the active set the primary surface.
- Keep rest timer, set controls, pause/cancel/finish actions visible.
- Move secondary movement information below or into a form dialog instead of surrounding the session with decorative HUD.
- Show tabular values in a clear, consistent unit format.

### Summary

- Lead with session outcome: title, duration, volume, sets, and personal records.
- Exercise detail remains grouped and scannable.
- Export, print, and share actions keep plain names and real behavior.
- Replace "session telemetry" and technical status copy.

### History

- Make volume trend and workout frequency useful, not decorative.
- Preserve real logged and seeded session behavior, and clearly distinguish no-history/cleared states.
- Past sessions use a compact list and a complete detail dialog.
- Search and range controls remain keyboard and mobile friendly.

### Profile

- Turn fake operator, sector, biometric, and encryption values into real preferences.
- General settings cover name, units, and rest defaults.
- Workout defaults cover routine and rest preferences.
- Data and local storage covers export and clearing local data.
- No heartbeat or live-sync data unless sourced from a real integration.

### Auth

- The sign-in/create-account experience must describe a normal account or local profile flow.
- Replace "tactical telemetry", "hardware encrypted", "FIPS", "node uptime", and callsign copy.
- Provide honest form validation and loading/error states.
- Authentication remains prototype-local; UI must not imply a secure backend exists.

### Admin

- Remove fabricated athletes, server metrics, and status claims.
- Present real static catalog and local browser information.
- Exercise library search/filter remains functional.
- Data tools export real catalog data and report local storage state honestly.
- Athlete management becomes a local profile/data-management section or is removed if no real backend exists.

## Interaction Rules

- `hover`: border/background shift and one small elevation change maximum.
- `press`: immediate state change.
- `selected`: accent border plus subtle action tint; never both a large glow and a large shadow.
- `focus`: visible 2px accent outline with 2px offset.
- `disabled`: reduced opacity plus `not-allowed` cursor.
- `success`: short toast with a plain action/result name.
- `empty`: explain what to do next.
- `mobile`: no page-level horizontal overflow; dense tables become cards or scroll inside a named region.

## Responsive

- Desktop: 1100px+ uses two-column layouts where the task benefits.
- Tablet: one primary column, with sticky action bars only when needed.
- Mobile: heading and action stack; map has a 320px minimum useful height; cards use full width.

## Verification

1. All 11 HTML surfaces build and load.
2. Every CTA resolves to an existing page or a real in-app action.
3. No fabricated status/configuration claims remain in visible copy.
4. Selector, routine, tracker, summary, history, profile, and auth interactions remain functional.
5. No console errors or page-level horizontal overflow at 1440px and 390px.
6. Keyboard focus is visible and dialogs support close/escape behavior.
7. A final visual review grades visual hierarchy, consistency, responsiveness, usability, accessibility, and craftsmanship.

## Scope Order

1. Shared shell, tokens, typography, navigation, and truthful copy.
2. Home and workout-builder pages.
3. Tracker and summary.
4. History and profile.
5. Auth and admin.

This is a single cross-site milestone, divided into five implementation phases.
