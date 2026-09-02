# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a web app for tracking the time of each participant during a Hyrox Competition. During the Hyrox Competition, each participant has to go through eight exercises: Ski Erg, Sled Push, Sled Pull, Burpee Broad Jump, Rowing, Farmers Carry, Sandbag Lunges, Wall Balls. In between each exercise, there is a 1km run. The Hyrox Tracker app has two screens: one for adding participants and tracking their times and one for viewing the tracked time results of all participants. Each participant has a name, email and starting time. For each participant, the total time has to be tracked and the time for each exercise (split times). When a participant has finished all exercises, their results should be saved in a pdf which is then sent automatically to their email address. The function to add participants should only be visible for the admin user.

## Commands

- `npm run dev` — start the Next.js dev server (Turbopack) at http://localhost:3000
- `npm run build` — production build
- `npm run start` — serve the production build
- `npm run lint` — ESLint (flat config via `eslint-config-next`)
- `npm test` — run the full Vitest suite (currently no test files exist — `vitest run` exits 1 with "No test files found" until one is added)
- `npx vitest run path/to/file.test.tsx` — run a single test file
- `npx vitest run -t "test name"` — run tests matching a name
- `npx tsc --noEmit` — type-check without emitting

## Backend (Firebase)

This app is wired to a Firebase project (`hyrox-tracker-puehl`):

- `lib/firebase.ts` initializes the client SDK (`auth`, `db` for Firestore) from `NEXT_PUBLIC_FIREBASE_*` env vars, which live in `.env.local` (gitignored, not committed).
- `lib/auth-context.tsx` exposes an `AuthProvider`/`useAuth()` React context (wraps the root layout in `app/layout.tsx`) that tracks Firebase Auth state via `onAuthStateChanged`.
- Email/Password is the only enabled Auth provider (`firebase.json` → `auth.providers`).
- `firestore.rules` / `firestore.indexes.json` are deployed with `npx firebase-tools deploy --only firestore` (or `--only auth` for provider changes) — not via the Firebase console.
- This app has exactly one admin account (`jcpuehl@gmail.com`) and no self-service sign-up — there is intentionally no "regular user" tier. `firestore.rules` hardcodes that account's UID in an `isAdmin()` helper. The `participants` collection is publicly readable; creating/deleting a participant, or editing fields like name/email/scheduled `startTime`, is admin-only. Updates that touch only `status`, `splits`, or `actualStartTime` (the live race-tracking fields written by `ParticipantTracker`) are allowed for anyone, logged in or not — race-day volunteers run the timer from the public page without an admin login. If the admin account is ever recreated, the UID in `firestore.rules` must be updated and redeployed.

## Email & PDF results (Resend)

- `RESEND_API_KEY` (also in `.env.local`) authorizes the [Resend](https://resend.com) client used for all outbound mail.
- `lib/generateResultsPdf.ts` builds a per-participant results PDF (`pdfkit`) from a `ParticipantForPdf` (name, email, `actualStartTime`, `splits`). `lib/results.ts` and `lib/resultsEmail.ts` compute split/total durations from `lib/hyroxExercises.ts`'s `HYROX_EXERCISE_ORDER` and format the results-email subject/body, which support `{{name}}`, `{{splits}}`, `{{totalTime}}` placeholders (`{{startTime}}` for the start-time email).
- PDF generation and the Resend call run server-side, in three API routes:
  - `app/api/send-results-emails/route.ts` — bulk results email + PDF attachment; called by `lib/resultsEmail.ts`'s `sendResultsEmails()`.
  - `app/api/send-start-emails/route.ts` — bulk start-time email, no PDF; called from `components/EmailEditor`.
  - `app/api/send-email/route.ts` — single-recipient results email + PDF; not called from anywhere in the current UI (see Known inconsistencies).
- `components/ParticipantTracker` auto-sends the results email when a participant finishes: `handleNext()` sets `status: "finished"` on the last exercise and calls `scheduleResultsEmail()`, which debounces for `RESULTS_EMAIL_DELAY_MS` and re-reads Firestore right before sending — so an `handleUndo()` inside that window (which clears the pending timeout) cancels the send. This is best-effort: failures are swallowed silently, and the admin can resend from `/emailEditor`'s Results tab.
- `/emailEditor` (`app/emailEditor/page.tsx` + `components/EmailEditor`) is the admin's manual mailer, fed by the same live `participants` `onSnapshot` pattern used elsewhere: a start-time-email tab (bulk, templated) and a results-email tab (bulk, templated, PDF-attached, reuses `lib/resultsEmail.ts`). It renders `ParticipantsSidebar` with `showStats={false}` and `enableRowActions`, unlike `/timeTracker`'s use of the same component.
- Sender address is hardcoded per-route: `send-results-emails`/`send-start-emails` use `Uetligym <welcome@uetligym.ch>`; the stale `send-email` route still uses `Hyrox Tracker <noreply@hyrox-tracker.com>`.

## Architecture

This is a Next.js 16 App Router project (React 19, Tailwind v4). Route segments under `app/` are real URL path prefixes (not route groups — no parentheses), so routes always include the segment name.

- `app/page.tsx` — `/` just `redirect()`s to `/timeTracker`; it isn't a real screen of its own.
- `app/resultsOverview/` — `layout.tsx` has no auth guard (results are meant to be publicly viewable, per the Backend section's Firestore rules). `page.tsx` (`/resultsOverview`) is the built-out leaderboard view: stat cards (Total Athletes, In Progress, Finished, Best Time) driven by a live `onSnapshot` on `participants`, plus `components/Leaderboard` (sorted by status then total time, scroll-collapsing the stat cards to expand the list). `preview/page.tsx` (`/resultsOverview/preview`) is a scratch page for previewing new UI components, not a real route.
- `app/timeTracker/` — **there is no auth guard here.** `layout.tsx` is a plain server component that always renders `Header` plus a `flex flex-1` row wrapper around `children`, for every visitor regardless of login state — logged-out and logged-in users see identical data and pages. Adding a participant is the one write gated by auth in the UI (`ParticipantsSidebar`'s `canAddParticipant` prop, driven by `!!useAuth().user` in `app/timeTracker/page.tsx`); the live race-tracking actions in `ParticipantTracker` (Start/Next/Undo/Reset) are not auth-gated in the UI since `firestore.rules` already allows anyone to write those specific fields (see Backend section). Pages here render fragments like `<ParticipantsSidebar /><main>...</main>` directly into that row wrapper, rather than supplying their own outer wrapper.
  - `/timeTracker` — start screen: `ParticipantsSidebar` (live `onSnapshot` on the public `participants` collection) drives a `selectedParticipantId` in `page.tsx`; selecting a participant renders `components/ParticipantTracker` instead of the empty-selection prompt. The tracker walks a participant through `lib/hyroxExercises.ts`'s `HYROX_EXERCISE_ORDER` (the 16 `HyroxExercises` segments from `lib/types.ts`), writing completion timestamps into the participant's `splits` map.
  - `/timeTracker/login` — the email/password login form, including a "Forgot password?" flow. There is no sign-up page — accounts aren't self-service (see Backend section).
  - `/timeTracker/participant`, `/timeTracker/participant/create`, `/timeTracker/participant/[id]` — still old placeholder pages (pre-redesign), rendering plain block content (`.page-content`/`.center-content` global classes) inside the layout's flex-row wrapper — works today only because those classes set their own explicit width/height rather than depending on the parent.

The root `app/layout.tsx` wraps everything in `AuthProvider`, so `useAuth()` is available in any client component anywhere in the tree.

`components/Header` is shared across the entire app (it's rendered once, from `app/timeTracker/layout.tsx`, since every route lives under `app/timeTracker/` or redirects there). It reads `useAuth()` itself: logged out shows a `LogIn` icon linking to `/timeTracker/login`; logged in shows a `LogOut` icon that calls Firebase `signOut` and redirects there. There is no more `components/Navbar`.

Path alias `@/*` maps to the repo root (configured in `tsconfig.json`), e.g. `@/lib/firebase`, `@/components/Header`.

Tests live under `tests/` (mirroring source structure) and use Vitest + jsdom + React Testing Library; setup is in `vitest.setup.ts`, config in `vitest.config.mts`. `vitest.config.mts` loads `NEXT_PUBLIC_*` vars from `.env.local` via Vite's `loadEnv` (Vitest doesn't do this automatically like Next.js does) — any component that touches `lib/firebase.ts` needs this to render in tests. Components using `next/navigation` hooks (e.g. `useRouter`) need that module mocked in the test file, since RTL's `render()` doesn't mount a Next.js router.

## Known inconsistencies

- `app/timeTracker/participant`, `app/timeTracker/participant/create`, `app/timeTracker/participant/[id]` are still old pre-redesign placeholder pages, unrelated to the current `ParticipantTracker`-based flow.
- `app/api/send-email/route.ts` is a superseded single-recipient send route: nothing in the UI calls it anymore (`ParticipantTracker` and `EmailEditor` both go through `send-results-emails`/`send-start-emails`), and its sender address (`Hyrox Tracker <noreply@hyrox-tracker.com>`) was never updated to match the other two routes.
