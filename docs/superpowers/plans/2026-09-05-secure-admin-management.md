# Secure Admin User Management Implementation Plan

> **For Codex:** Execute this plan one task at a time with TDD and one atomic commit per logical change.

**Goal:** Complete the administration area with secure user listing, permitted profile editing, client promotion, and password recovery. Client deletion stays disabled until Cloudflare Pages and Storage cleanup can be guaranteed.

**Architecture:** Keep self-profile updates behind the existing RLS grants. Put administrative profile updates and every Supabase Auth Admin operation in one `admin-users` Edge Function that validates the caller with `assertAdmin`, revalidates the current Auth role, exposes allowlisted responses, and accepts only list, profile update, or promotion actions. The browser continues to use the existing authenticated Edge invocation path; no service-role key or password is exposed to it.

**Tech Stack:** React, Supabase JS/Auth, Supabase Edge Functions (Deno), Node built-in test runner, existing assert-based frontend tests.

## Security boundaries

- Read roles only from `app_metadata`; never trust `user_metadata.role`.
- Permit only `client -> admin` promotion. Do not demote administrators because already-issued access JWTs remain valid until expiry.
- Revalidate the actor against Auth before every list, administrative profile update, or promotion operation, then re-read the promotion target.
- Reject client deletion until Cloudflare Pages and Storage cleanup is complete and retry-safe.
- Never let an administrator choose or view a password. Send the existing Supabase recovery email instead.
- Update only `full_name`, `company_name`, and `phone`; direct RLS updates are limited to the user's own profile.
- Do not add plan or module management schema. The current schema has no plan fields and `active_modules` has no admin update grant.
- Do not push or open a pull request without separate authorization.

### Task 1: Commit the secure project overview

**Files:**
- Modify: `src/pages/AdminDashboard.jsx`
- Create: `src/utils/adminProjectRows.js`
- Test: `tests/frontend-core.test.js`

- [x] Add the client/project/hosting overview, search, status filter, domain configuration, and responsive admin shell.
- [x] Run `npm run test:frontend`.
- [x] Run focused ESLint and inspect the staged diff.
- [x] Commit as `feat: restore secure admin project overview`.

### Task 2: Add the Auth Admin domain logic by TDD

**Files:**
- Create: `supabase/functions/_shared/admin-users.js`
- Modify: `supabase/functions/tests/edge-core.test.mjs`

- [x] Add failing tests proving that list responses expose only `id`, `email`, `role`, and relevant timestamps.
- [x] Add failing tests proving promotion rejects self, missing users, admins, and protected roles.
- [x] Add a failing test proving `delete_client` is rejected without calling `deleteUser`.
- [x] Run `npm run test:edge` and confirm the expected RED failures.
- [x] Implement the minimum dependency-injected functions for list and promotion, with deletion explicitly rejected.
- [x] Run `npm run test:edge` and confirm GREEN.
- [x] Commit the domain logic and safety correction as `a15810c`, `b427555`, and `cb462f6`.

### Task 3: Expose one authenticated Edge Function

**Files:**
- Create: `supabase/functions/admin-users/index.ts`
- Modify: `supabase/config.toml`
- Modify: `package.json`

- [x] Add one action-based handler using `withSupabase({ auth: 'user' })`, `assertAdmin`, and `jsonBody`.
- [x] Validate action, target ID, page, and page size at the trust boundary.
- [x] Use only `ctx.supabaseAdmin.auth.admin` for Auth Admin calls.
- [x] Register the function consistently with the existing local configuration.
- [x] Add the function to `typecheck:edge`.
- [x] Run `npm run test:edge`.
- [x] Run the Edge typecheck with Deno 2 through `npx`.
- [x] Inspect the staged diff and commit as `feat: add secure admin user endpoint` (`124635b`).

### Task 4: Add frontend service contracts by TDD

**Files:**
- Modify: `src/utils/publishService.js`
- Modify: `src/utils/publishPayloads.js`
- Modify: `tests/frontend-core.test.js`

- [x] Add failing payload tests for list and promotion actions.
- [x] Add failing service tests proving calls use the existing authenticated `invoke` path.
- [x] Run `npm run test:frontend` and confirm RED.
- [x] Implement only the required payload builders and service exports.
- [x] Run `npm run test:frontend` and confirm GREEN.
- [x] Inspect the staged diff and commit as `feat: add admin user service contracts` (`363eb76`).

### Task 5: Add safe user management to the dashboard

**Files:**
- Modify: `src/pages/AdminDashboard.jsx`
- Create or modify only if reuse is not sufficient: `src/utils/adminUsers.js`
- Test: `tests/frontend-core.test.js`

- [x] Add a failing pure-logic test for allowlisted profile update payloads.
- [x] Load the Auth user list and merge it with existing profiles by user ID.
- [x] Add inline editing for `full_name`, `company_name`, and `phone` through the revalidated `admin-users` Edge Function.
- [x] Add a promotion action only for clients, with explicit confirmation.
- [x] Add password recovery using `resetPasswordForEmail` and `/update-password`.
- [x] Keep client deletion unavailable in both UI and endpoint until external cleanup is safe.
- [x] Keep per-user pending state so unrelated rows remain usable.
- [x] Run `npm run test:frontend`, focused ESLint, and `npm run build`.
- [x] Inspect the staged diff and commit profile editing and account management as `ffea8bf` and `5390fe1`.

### Task 6: Document and verify the complete increment

**Files:**
- Modify: `CHANGELOG.md`
- Modify if operational detail changed: `docs/runbook-cloudflare-supabase.md`

- [x] Document the new administration capabilities and explicit safety limits.
- [x] Run `npm test` (frontend core and 50 Edge tests pass).
- [x] Run the Edge typecheck with Deno 2 through `npx`.
- [x] Run focused ESLint for every changed JavaScript/JSX file.
- [x] Run `npm run build`.
- [x] Run `git diff --check` and review every staged diff.
- [x] Commit documentation separately as `docs: document secure admin user management`.
- [x] Report commits and any environment-dependent verification not available locally; do not push.

Local browser QA reached the expected `/login` guard, but the protected admin content could not be exercised without a local Auth session and `VITE_SUPABASE_URL`. No authentication bypass or production-session copy was used.

The new profile RLS pgTAP cases could not run locally because Docker Desktop returned HTTP 500 while inspecting the existing Supabase database container; CI remains the clean-database gate for the migration.
