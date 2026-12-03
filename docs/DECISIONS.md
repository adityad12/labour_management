# Decisions log — `redesign` branch

Each entry: the options, what was chosen, who chose, and why.

---

## D1. Old `redesign-ui` branch — delete locally and on GitHub
- **Options:** keep on GitHub as a backup · delete everywhere
- **Chosen (by owner):** delete everywhere (2026-12-03).
- **Why:** start the redesign fresh from `main` instead of carrying over the earlier attempt (5 unmerged commits, 277 files).

## D2. Visual direction — farm-friendly, mobile-first
- **Options:** farm-friendly (green, big touch targets, bottom nav) · modern SaaS (neutral, sidebar, dense tables) · minimal clean-up of the current layout
- **Chosen (by owner):** farm-friendly.
- **Why:** the users are farm owners on Android phones, often outdoors, using English, Hindi and Marathi. Large text and buttons, high contrast and one-thumb navigation matter more than data density. It also matches the existing PWA theme colour `#2E7D32`.

## D2b. Visual direction revised: quiet and minimal (supersedes D2)
- **Why:** after seeing D2 the owner found the colours heavy and the UX unchanged.
- **Chosen (by owner):** subtle colours, a minimalistic site, and a freer UX, with the same functionality.
- **What that means in code:** neutral stone surfaces with hairline borders, near-black primary buttons, one muted sage accent (only the logo dot and small icons), and colour only for meaning (soft green / amber / red for present / half / absent and money in / owed / out).
- **UX changes (same features, fewer steps):**
  - Attendance: every worker in one list with inline Present / Half / Absent buttons. Before, you opened a swiper and marked one card at a time.
  - Attendance sub-pages: a shared tab bar (Today · Edit today · Previous days · By date) instead of three link cards.
  - Edit today: an "Edit" button per row instead of a global edit mode.
  - Workers and Archive: a "⋯" menu per row (Edit / Archive / Delete permanently) with a confirm dialog, instead of global edit/delete modes and the browser's `confirm()`.
  - Charts: large radial charts replaced by thin progress bars with the same numbers.
  - Dashboard: today's attendance first, with one action; the money figures in one row; other actions as small buttons.
  - Account menu: a dropdown on desktop, a sheet on phones.
  - Removed the full-screen spinner shown on every navigation.

## D2c. Colour returned, softly (refines D2b)
- **Why:** the owner found D2b "too bland", with "everything black and white". Features should have colour, e.g. borrowed in red.
- **Chosen (by owner):** keep the light, minimal layout, but colour by meaning.
- **What that means in code:**
  - Primary actions, active nav and active tabs are soft green (`brand-600`), not black.
  - Every money/status value has a fixed colour: borrowed / owes / absent = red (`bad`), due salary / pending / half day = amber (`warn`), salary paid = blue (`info`), repaid / present / you're owed = green (`good`).
  - Icons sit in tinted chips (`IconChip`), avatars get a pastel colour from the name, and progress bars are amber until complete, then green.

## D3. Test runner — Vitest + local MongoDB test database
- **Options:** Vitest + local MongoDB · Jest + local MongoDB · Vitest + mongodb-memory-server
- **Chosen (by owner):** Vitest + local MongoDB (`mongodb://127.0.0.1:27017/farmeasy_test`).
- **Why:** Vitest supports ES modules and the `@/` alias with little config. A MongoDB service is already running on this PC, so nothing needs downloading. The `.env` database is a MongoDB Atlas cluster that may hold real data, so `tests/setup.js` **refuses to run** against any non-local URI.

## D4. Bug-fix scope — everything, including API security
- **Options:** fix UI and API bugs incl. missing auth/ownership checks · fix UI only and file API bugs as tickets
- **Chosen (by owner):** fix all.
- **Why:** several API routes had no login check, or checked login but not *ownership*, so one owner could read or change another owner's workers. Fixing these doesn't change anything for legitimate users.

## D5. One shared auth helper (`src/lib/session.js`) instead of per-route `getToken` / `getServerSession`
- **Options:** patch each route in place · one helper every route calls
- **Chosen (by Claude, conventional):** one helper.
- **Why:** routes used three different patterns (`getToken` with and without `secureCookie`, plus `getServerSession`) and checked different fields (`token.sub` vs `token.id`). One function means one place to get right and one thing to mock in tests. It omits `secureCookie`, so next-auth infers it from `NEXTAUTH_URL` the same way it named the cookie when setting it. The old `secureCookie: NODE_ENV === "production"` broke `next start` over plain http.

## D7. Design tokens in Tailwind v4 `@theme` + a small set of shared UI components
- **Options:** keep styling inline per page (as on `main`) · add a component library (shadcn/ui, MUI) · our own tokens + ~10 small components
- **Chosen (by Claude, conventional):** own tokens (`src/app/globals.css`) + components in `src/app/components/ui/`.
- **Why:** on `main` every page hand-wrote its own button and card classes, so they drifted (5 different blues). A UI library would add a large dependency and its own look. Tailwind v4 `@theme` variables (e.g. `--color-brand-600`) automatically become classes (`bg-brand-600`), so one palette change restyles the whole app.

## D8. Devanagari font (Noto Sans Devanagari)
- **Options:** rely on the phone's system font for Hindi/Marathi · load Noto Sans Devanagari via `next/font`
- **Chosen (by Claude, conventional):** load it with `next/font/google`, the same mechanism the app already uses for Geist.
- **Why:** Geist has no Devanagari glyphs, so Hindi and Marathi fell back to whatever font the device had, with uneven sizes. `next/font` downloads the font at build time and serves it from the app itself, so users' browsers never contact Google.

## D9. Mobile navigation: bottom bar with all six sections
- **Options:** hamburger menu (as on `main`) · bottom bar with 5 items + "More" · bottom bar with all 6
- **Chosen (by Claude):** all 6 in the bottom bar. Account actions (language, edit profile, archive, change password, install app, logout, delete account) are in a sheet opened from the avatar in the header.
- **Why:** the daily actions (attendance, payouts) are one tap away with a thumb, and nothing that was reachable before became harder to reach. Six icons fit at 360px wide; labels truncate gracefully in Hindi and Marathi.

## D10. Server enforces the same limits the forms already enforced
- **Examples:** repay ≤ borrowed amount; repay-from-salary ≤ min(due salary, loan); password strength; can't edit attendance that a payout has locked.
- **Chosen (by Claude, conventional):** enforce on the server too.
- **Why:** this doesn't change behaviour for the app's own forms, because the forms already blocked these cases. It stops a direct API call, or a race between two tabs, from corrupting balances.

## D11. Removed an unreachable server-side "below daily wage" check in `/api/salary/pay`
- **Options:** fix it to use `wageAmount` · remove it
- **Chosen (by Claude):** remove it.
- **Why:** it read `worker.dailyWage`, which doesn't exist, so it never fired. "Fixing" it would make the server reject payments the page had already confirmed through its own warning dialog, which would change behaviour. The payouts page's warning is the one users actually see, and it's unchanged.

## D6. IST day boundaries in one helper (`src/lib/dates.js`)
- **Options:** keep each route's own date maths · shared helper
- **Chosen (by Claude, conventional):** shared helper.
- **Why:** the routes mixed server-local time, UTC (`toISOString`) and IST. On a UTC server (Vercel), "today" was wrong between 00:00 and 05:30 IST. The app is India-only (₹, Hindi, Marathi), so every day boundary is now Asia/Kolkata.
