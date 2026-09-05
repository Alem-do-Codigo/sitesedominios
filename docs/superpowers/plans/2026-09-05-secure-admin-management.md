# Secure Admin User Management Implementation Plan

> **For Codex:** Execute this plan one task at a time with TDD and one atomic commit per logical change.

**Goal:** Complete the administration area with secure user listing, permitted profile editing, client promotion, password recovery, and client deletion.

**Architecture:** Keep ordinary profile updates behind the existing RLS grants. Put every Supabase Auth Admin operation in one `admin-users` Edge Function that validates the caller with `assertAdmin`, exposes an allowlisted response, and accepts a small action union. The browser continues to use the existing authenticated Edge invocation path; no service-role key or password is exposed to it.

**Tech Stack:** React, Supabase JS/Auth, Supabase Edge Functions (Deno), Node built-in test runner, existing assert-based frontend tests.

## Security boundaries

- Read roles only from `app_metadata`; never trust `user_metadata.role`.
- Permit only `client -> admin` promotion. Do not demote or delete admins because already-issued access JWTs remain valid until expiry.
- Delete only non-admin clients, never the caller, and re-read the target immediately before deletion.
- Never let an administrator choose or view a password. Send the existing Supabase recovery email instead.
- Update only `full_name`, `company_name`, and `phone` through the existing RLS/grants.
- Do not add schema, plan, or module management. The current schema has no plan fields and `active_modules` has no admin update grant.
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

- [ ] Add failing tests proving that list responses expose only `id`, `email`, `role`, and relevant timestamps.
- [ ] Add failing tests proving promotion rejects self, missing users, admins, and roles other than `admin`.
- [ ] Add failing tests proving deletion rejects self/admin targets and never calls `deleteUser` after rejection.
- [ ] Run `npm run test:edge` and confirm the expected RED failure.
- [ ] Implement the minimum dependency-injected functions for list, promotion, and client deletion.
- [ ] Run `npm run test:edge` and confirm GREEN.
- [ ] Commit the tested domain logic as `test: define secure admin user operations`.

### Task 3: Expose one authenticated Edge Function

**Files:**
- Create: `supabase/functions/admin-users/index.ts`
- Modify: `supabase/config.toml`
- Modify: `package.json`

- [ ] Add one action-based handler using `withSupabase({ auth: 'user' })`, `assertAdmin`, and `jsonBody`.
- [ ] Validate action, target ID, page, and page size at the trust boundary.
- [ ] Use only `ctx.supabaseAdmin.auth.admin` for Auth Admin calls.
- [ ] Register the function consistently with the existing local configuration.
- [ ] Add the function to `typecheck:edge`.
- [ ] Run `npm run test:edge` and `npm run typecheck:edge`.
- [ ] Inspect the staged diff and commit as `feat: add secure admin user endpoint`.

### Task 4: Add frontend service contracts by TDD

**Files:**
- Modify: `src/utils/publishService.js`
- Modify: `src/utils/publishPayloads.js`
- Modify: `tests/frontend-core.test.js`

- [ ] Add failing payload tests for list, promotion, and deletion actions.
- [ ] Add failing service tests proving calls use the existing authenticated `invoke` path.
- [ ] Run `npm run test:frontend` and confirm RED.
- [ ] Implement only the required payload builders and service exports.
- [ ] Run `npm run test:frontend` and confirm GREEN.
- [ ] Inspect the staged diff and commit as `feat: add admin user service contracts`.

### Task 5: Add safe user management to the dashboard

**Files:**
- Modify: `src/pages/AdminDashboard.jsx`
- Create or modify only if reuse is not sufficient: `src/utils/adminUsers.js`
- Test: `tests/frontend-core.test.js`

- [ ] Add a failing pure-logic test for allowlisted profile update payloads if a helper is required.
- [ ] Load the Auth user list and merge it with existing profiles by user ID.
- [ ] Add inline editing for `full_name`, `company_name`, and `phone` using the existing RLS-protected profile update.
- [ ] Add a promotion action only for clients, with explicit confirmation.
- [ ] Add password recovery using `resetPasswordForEmail` and `/update-password`.
- [ ] Add typed confirmation before deleting a client and remove the row only after the Edge call succeeds.
- [ ] Keep per-user pending state so unrelated rows remain usable.
- [ ] Run `npm run test:frontend`, focused ESLint, and `npm run build`.
- [ ] Inspect the staged diff and commit as `feat: complete secure admin user management`.

### Task 6: Document and verify the complete increment

**Files:**
- Modify: `CHANGELOG.md`
- Modify if operational detail changed: `docs/runbook-cloudflare-supabase.md`

- [ ] Document the new administration capabilities and explicit safety limits.
- [ ] Run `npm test`.
- [ ] Run `npm run typecheck:edge`.
- [ ] Run focused ESLint for every changed JavaScript/JSX file.
- [ ] Run `npm run build`.
- [ ] Run `git diff --check` and review every staged diff.
- [ ] Commit documentation separately as `docs: document secure admin user management`.
- [ ] Report commits and any environment-dependent verification not available locally; do not push.
