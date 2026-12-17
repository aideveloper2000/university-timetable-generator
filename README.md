# University Timetable Generator

A modern, responsive university timetable generator that builds weekly timetables directly from your `menu.json` data — no mock data, no external university API. Deployed on Vercel.

Live demo: https://university-timetable-generator.vercel.app

## Data source

The application's single source of truth is `public/menu.json`, which contains:

- Academic term, department, study year/semester, cohort, and registration window
- Buckets with selection policies (`CHOOSE_COURSE`, `CHOOSE_FACULTY`), min/max selections, required and elective bucket IDs, parallel group numbers
- Offerings with course code/name, faculty, group/batch, seat counts, frozen status
- `sessions_by_offering_id`: actual scheduled sessions (day, slot code, course, faculty, room)
- `slot_definitions`: exact start/end times per slot (theory and lab), used for duration statistics and conflict detection

Replace `public/menu.json` with a newer version and redeploy — no code changes needed.

## Features

- **Home/Dashboard** — department, year, semester, window status, quick stats, saved timetables
- **Department & semester selection** — derived from `menu.json` only (preselected when a single option exists)
- **Timetable configuration** — one offering per bucket, with `CHOOSE_COURSE` / `CHOOSE_FACULTY` policies, `min_selection`/`max_selection`, `required_bucket_ids`, `elective_bucket_ids`, parallel groups, seat availability; fully booked offerings cannot be selected
- **Timetable generation** — actual scheduled sessions from `sessions_by_offering_id`, grouped by day and slot; no fabricated timings
- **Weekly timetable grid** — Monday–Friday, theory and lab rows, subject color coding, compact/comfortable toggle, responsive layout
- **Statistics** — sessions, class hours (from `slot_definitions`), subjects, faculty, free slots, earliest/latest class, daily summary
- **Conflict detection** — duplicate, overlapping, and faculty double-booking conflicts with clear messages
- **Saved timetables** — save/load/delete/rename with names, persisted in browser localStorage (references offering/session IDs only)
- **Export** — PDF, Excel, PNG, print-friendly, ICS calendar (weekly recurring events)
- Dark mode, toasts, loading states, responsive layout

## Tech stack

- React 19 + TypeScript, Vite
- Tailwind CSS, Lucide React icons
- React Router (client-side routing)
- jsPDF, ExcelJS, html-to-image (client-side exports)

## Project structure

```
university-timetable-generator/
├── public/
│   └── menu.json            # authoritative data source
├── src/
│   ├── components/          # Navbar, ThemeToggle, Toast, BucketCard, OfferingCard,
│   │                        # TimetableGrid, StatCards, ConflictPanel, ExportActions,
│   │                        # SavedTimetablesPanel
│   ├── context/             # TimetableContext (data, selections, saved timetables)
│   ├── lib/                 # dataService, timetableUtils, conflictDetection, statistics, exportUtils
│   ├── pages/               # Home, Configure, TimetableView, Saved
│   ├── types/timetable.ts   # TypeScript types for menu.json and derived models
│   ├── App.tsx, main.tsx, index.css
├── vercel.json              # SPA fallback rewrite
├── package.json
├── tailwind.config.js
└── tsconfig.app.json
```

## Setup and run locally

```bash
# Install dependencies
npm install

# Run the development server
npm run dev

# Production build
npm run build

# Preview the production build
npm run preview
```

`menu.json` is loaded from `/menu.json` at runtime, so the build works without any server-side API.

## Deployment to Vercel

1. Push this repository to GitHub.
2. Import the repository in Vercel (or run `vercel` and follow the prompts).
3. Vercel detects the Vite build (`npm run build`, output `dist`).
4. `vercel.json` rewrites all routes to `index.html` so client-side routing works on refresh.

No build-time secrets are required; `menu.json` ships with the app.

## JSON data integration

`src/lib/dataService.ts` loads and validates `menu.json`, builds UUID-based indexes (buckets, offerings), and provides:

- `getSessionsForOffering(data, offeringId)` — returns scheduled sessions for an offering, including sessions that cross-reference the offering via `offering_id` (parallel groups share sessions), deduplicated by session ID
- `isOfferingSelectable` — seat availability and frozen status
- `isBlocked` — offerings listed in `blocked_offering_ids` (shown as informational)
- `subjectColor(courseCode)` — deterministic color per subject for the grid

Selection policies from the JSON (`CHOOSE_COURSE`, `CHOOSE_FACULTY`) with `min_selection`/`max_selection` are enforced in `src/pages/Configure.tsx`.

## Testing

- TypeScript: `npx tsc -p tsconfig.app.json --noEmit` — clean
- Production build: `npm run build` — passes
- Verified in browser: data load, bucket/semester selection, offering selection with availability gating, timetable generation from real sessions, statistics, save/load/delete in localStorage, PDF/Excel/PNG/ICS/print exports, client-side routing on all routes

## Known limitations

- Saved timetables use browser localStorage (per-device, cleared if the user clears site data).
- ICS export anchors events to the upcoming Monday and recurs for 10 weeks (term dates are not in `menu.json`).
- Selection is gated on `seats_remaining > 0`; `blocked_offering_ids` is displayed as an informational badge.
- Saturday is rendered only when data contains Saturday sessions (this dataset is Monday–Friday).
