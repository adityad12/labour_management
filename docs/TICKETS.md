# Tickets — found during the redesign, not fixed

These need a decision, a data migration or a dependency change, so they were
left out of the `redesign` branch on purpose. Most urgent first.

---

### T1. npm audit: 34 known vulnerabilities (8 critical, 19 high)
- **Where:** `package-lock.json`
- **What:** `npm audit` reports 34 advisories in installed packages.
- **Suggested:** run `npm audit` to see which packages are affected. `npm audit fix` covers the non-breaking ones; review anything that needs `--force` (major version bumps) one at a time.

### T2. Worker phone uniqueness is global across ALL owners
- **Where:** `src/app/api/workers/route.js` (`Worker.findOne({ phone })`), `src/models/worker.js` (index)
- **What:** if Owner A has a worker with phone 98765…, Owner B can't add a worker with that number ("Phone number already exists"). A labourer who works for two farms can only be on one account, and the error tells Owner B that the number exists somewhere else.
- **Also:** the schema index combines `sparse: true` with `partialFilterExpression: { $ne: null }`. MongoDB rejects that combination (and `$ne` isn't allowed in partial indexes), so the unique index probably was never created. Check with `db.workers.getIndexes()`.
- **Decision needed:** should phone numbers be unique per owner (index `{ OwnerId: 1, phone: 1 }`) or globally? Either way the index needs a migration.

### T3. Lint is broken: `eslint-config-next` version and missing `typescript`
- **Where:** `package.json` devDependencies
- **What:** `package.json` pins `eslint-config-next@15.4.5`, but 16.3.8 is installed, and it needs `typescript` to load its parser. `npx eslint src` crashes with "Cannot find module 'typescript'". The `next lint` script also no longer exists in Next 16.
- **Suggested:** set `eslint-config-next` to `16.x`, add `typescript` as a devDependency, and change the `lint` script to `eslint .`.

### T4. Install scripts blocked by npm `allowScripts`
- **Where:** npm config
- **What:** `npm install` skips install scripts for `@tailwindcss/oxide`, `sharp`, `unrs-resolver` and `esbuild`. Dev and build work today, but `sharp` (Next.js image optimisation) may fail in production.
- **Suggested:** `npm install-scripts ls`, then approve the ones you trust.

### T5. `npm` and `install` are listed as app dependencies
- **Where:** `package.json` dependencies
- **What:** probably from a mistyped `npm i npm install`. Nothing imports them.
- **Suggested:** `npm uninstall npm install`.

### T6. `legacy-peer-deps=true` in `.npmrc`
- **What:** this hides peer-dependency conflicts. It's likely related to how `node_modules` drifted from the lockfile (missing `framer-motion`, outdated React).
- **Suggested:** remove it and resolve whatever conflicts `npm install` reports.

### T7. `NEXTAUTH_URL` is `http://localhost:3000`, but the dev server runs on `127.0.0.1`
- **Where:** `.env`
- **What:** browsers treat `localhost` and `127.0.0.1` as different sites. Logging in at http://127.0.0.1:3000 can bounce you to `localhost` (Google OAuth callback, email links), where the session cookie doesn't exist.
- **Suggested:** browse the dev server at `http://localhost:3000`, or set `NEXTAUTH_URL=http://127.0.0.1:3000` locally.

### T8. Unused API routes
- `/api/owner/login`: login goes through next-auth, so this is a second, unthrottled password-check endpoint. Its 500 error was fixed, but the route should probably be deleted.
- `/api/salary/due/[Id]` and `/api/workers/due-salary` (without an id) are not called by any page. Both are now login- and owner-scoped.
- **Decision needed:** delete them, or keep them for a future mobile app?

### T9. Email enumeration on forgot-password / resend-verification / register
- **What:** "No account found with this email" tells anyone whether an email is registered.
- **Suggested:** always answer "If that account exists, we've sent an email". This is a UX trade-off, so it's your call.

### T10. No rate limiting on login / forgot-password / register
- **What:** password guessing and email-sending abuse are unthrottled.
- **Suggested:** a small per-IP limiter (e.g. Upstash Ratelimit on Vercel) on the auth routes.

### T11. Money operations aren't atomic
- **Where:** pay / repay / attendance routes
- **What:** each operation updates the worker, then writes a transaction log, as separate writes. If the server dies in between, balance and ledger disagree. Two simultaneous requests can also both pass the "amount ≤ balance" check.
- **Suggested:** MongoDB transactions (`session.withTransaction`), or a conditional `findOneAndUpdate({ dueSalary: { $gte: amount } }, { $inc: … })`.

### T12. Archiving a worker deletes their salary and borrow history
- **Where:** `src/app/api/workers/archive-delete/[id]/route.js`
- **What:** archiving keeps name and wage but hard-deletes attendance and all transactions, so past ledger entries for that worker disappear. This is the current, intended-looking behaviour, so it wasn't changed.
- **Decision needed:** should archived workers keep their history?

### T13. Many UI strings are English-only
- Login, register, reset-password, verify-email, toasts and activity sentences ("Ramesh borrowed ₹200") are hard-coded English, unchanged from `main`. Moving them into `src/locales/*` would complete the Hindi/Marathi experience.

### T14. Next.js generated `AGENTS.md` and `CLAUDE.md` in the project root
- These appeared when the dev server first started (Next 16 `agentRules`). They're untracked and not part of this branch.
- **Decision needed:** keep them, delete them and set `agentRules: false` in `next.config.mjs`, or gitignore them.
