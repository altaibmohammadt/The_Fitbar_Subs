# PROJECT_MAP.md

Map of The Fitbar Subscribers (root = merged full-stack Next.js 14 app; `frontend/` and `backend/` are legacy split copies).

## Architecture

- **Frontend**: React/Next.js App Router (`src/app/`), Tailwind CSS, client components.
- **Backend**: Next.js API routes (`src/app/api/`), raw `pg` pool, parameterized queries (`src/lib/database.ts`, `src/lib/models.ts`).
- **Auth**: JWT (`src/lib/auth.ts`), localStorage-persisted session (`src/lib/contexts/AuthContext.tsx`), role guards (`src/lib/middleware.ts`).
- **DB**: PostgreSQL (Neon). Schema: `schema.sql` (fresh install) + non-destructive `ALTER TABLE` migrations.

## Key Files

| Area | Path |
| --- | --- |
| Login page / redirect | `src/app/page.tsx` |
| Auth context (session persistence) | `src/lib/contexts/AuthContext.tsx` |
| JWT token issue/verify | `src/lib/auth.ts` |
| DB pool | `src/lib/database.ts` |
| All data-access functions | `src/lib/models.ts` |
| Types | `src/types/index.ts` |
| Shared subscription expiry helpers | `src/lib/subscriptions.ts` |
| Localization (en/ar) | `src/lib/i18n.ts`, `src/hooks/useLocale.ts` |
| Polling hook | `src/hooks/usePolling.ts` |
| Pure API request helper + hook | `src/lib/apiRequest.ts`, `src/hooks/useApi.ts` |
| Excel (.xlsx) exporter (zero-dependency) | `src/lib/exportExcel.ts` |
| Expiry notification banner | `src/components/SubscriptionAlerts.tsx` |
| Expiry alerts hook | `src/hooks/useSubscriptionAlerts.ts` |
| Notifications bell | `src/components/NotificationsBell.tsx` |
| API: login | `src/app/api/auth/login/route.ts` |
| API: customers | `src/app/api/customers/route.ts`, `src/app/api/customers/[phone]/route.ts`, `src/app/api/customers/[phone]/renew/route.ts` |
| API: cron subscription check | `src/app/api/cron/subscription-check/route.ts` |
| API: orders | `src/app/api/orders/route.ts` |
| API: packages | `src/app/api/packages/route.ts`, `src/app/api/packages/[id]/route.ts` |
| API: users | `src/app/api/users/route.ts`, `src/app/api/users/[id]/route.ts` |
| Pages | `src/app/admin/page.tsx`, `src/app/staff/page.tsx`, `src/app/user/page.tsx`, `src/app/admin/customers/*`, `src/app/admin/packages`, `src/app/admin/reports`, `src/app/admin/users` |
| UI kit | `src/components/ui/Button.tsx`, `src/components/ui/Input.tsx` |
| Tests | `src/tests/subscriptions.test.ts`, `src/tests/apiRequest.test.ts` (node:test) |
| Backup helper | `scripts/backup.ps1` |

## Features Added (latest)

1. **Open session** — JWT expiry extended from `24h` to `30d` (configurable via `JWT_EXPIRES_IN`); existing localStorage persistence keeps the user logged in across visits.
2. **Subscription expiry (60 days) + notifications** — `subscriptions.end_date` column (nullable, additive). New subscriptions get `end_date = now + SUBSCRIPTION_DURATION_DAYS` (default 60). Alerts shown for subscriptions expiring within 7 days and expired ones on the admin dashboard and staff page; expiry shown in customer table + order-taking card.
3. **Order-taking control (admin)** — `subscriptions.taking_orders` column (nullable, additive). NULL = auto (follow expiry), TRUE = admin allows, FALSE = admin blocks. Expired subscriptions cannot take orders (blocked in `createOrder` and UI) but the package/balance stays visible (nothing is auto-deleted). Admin can toggle "Taking Orders" on/off per customer from the admin customers table.
4. **Add customer applies the selected package** — `POST /api/customers` now accepts `packageId` and creates the subscription (counts + `end_date`) for the new customer instead of only inserting the customer row.
5. **Notifications bell** — bell icon in the Navigation (admin, staff, user pages). Click toggles a dropdown: pressing the bell again (or clicking outside / the ×) dismisses it. Alerts show expired/expiring subscriptions and low balance (`≤ 2` meals and/or salads remaining). Per-item dismissal persisted in localStorage. Logic: `buildSubscriptionNotifications` in `src/lib/subscriptions.ts` (tested).
6. **Renew subscription** — `renewSubscription` in `src/lib/models.ts` extends `end_date` (from the current end date if still active, else from today) for 60 days and refills the balance from the package. Admin UI: renew button on the admin customers table and on the edit-customer page (POST `/api/customers/[phone]/renew`). Pure renewal-date logic in `getRenewalEndDate` (tested).
7. **Auto-mark expired subscriptions** — `autoBlockExpiredSubscriptions` (in `src/lib/models.ts`) sets `taking_orders = false` for expired subscriptions still in auto mode (non-destructive: keeps `active=true` and the balance/package). Runs lazily in `GET /api/customers` and via the daily cron endpoint `/api/cron/subscription-check` (guarded by `CRON_SECRET`, scheduled in `vercel.json`).
8. **Arabic / RTL** — `src/lib/i18n.ts` (flat en/ar dictionaries + `t(locale, key)`), `useLocale` sets `document.documentElement.dir/lang` and persists the choice in localStorage. Locale toggle button in the Navigation. Tables in admin, users, reports, and user views use `text-start`/`text-end` for clean RTL/LTR alignment.
9. **Live polling** — `usePolling(callback, delayMs)`; admin dashboard, staff, user, and reports pages refresh data every 60s (spinner suppressed on background polls).
10. **Configurable low-balance threshold** — `getLowBalanceThreshold()` reads `NEXT_PUBLIC_SUBSCRIPTION_LOW_BALANCE_THRESHOLD` (or `SUBSCRIPTION_LOW_BALANCE_THRESHOLD`), default `2`. Used by the bell/alerts and the balance coloring in the UI.
11. **Reports summary cards & Excel export** — admin reports page shows total customers, active subscriptions, expired, expiring soon, low balance, and total orders computed from loaded data. Replaced CSV export with genuine zero-dependency `.xlsx` export via `src/lib/exportExcel.ts` (UTF-8 Arabic, RTL, text phone numbers).
12. **Customers Excel export** — admin customers tab exports all customers (or filtered search results) to `.xlsx` with name, phone, package, remaining meals/salads, status, and a totals summary row.
13. **Full user management + read-only `user` role** — `src/app/admin/users/page.tsx` and `PUT/DELETE /api/users/[id]` now support editing users, dedicated password change with confirmation, password visibility toggles (`Eye`/`EyeOff`), search & role filter, self-delete/self-demotion protection, and last-admin protection (`countAdmins()`). Read-only `user` role is now supported across `schema.sql`, `models.ts`, `middleware.ts`, API routes, and UI.
14. **Auth error handling & delete fix** — shared `handleAuthError` helper in `src/lib/middleware.ts` returns proper `401`/`403` across `users` and `customers` API routes; `handleDeleteCustomer` in `src/app/admin/page.tsx` now uses `useApi().delete` so auth headers are sent.
15. **Broader test coverage** — `src/lib/apiRequest.ts` extracted as a pure helper (no `@/` imports) with its own test file. `npm test` compiles `subscriptions.ts` + `apiRequest.ts` + both test files and runs them (31 tests passing).
16. **DB backup** — backup commands (Neon Console Branch/Snapshot and `pg_dump` via `scripts/backup.ps1`).

## Migration (non-destructive, keeps existing data)

```sql
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS end_date TIMESTAMP WITH TIME ZONE;
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS taking_orders BOOLEAN DEFAULT NULL;

-- Allow read-only 'user' role in users table:
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('admin', 'staff', 'user'));
```

Existing rows keep `end_date = NULL` (treated as "no expiry") and `taking_orders = NULL` (auto mode) — no data is erased.

## Env Vars

- `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN` (default `30d`), `SUBSCRIPTION_DURATION_DAYS` (default `60`), `NODE_ENV`, `NEXT_PUBLIC_APP_URL`, `SUBSCRIPTION_LOW_BALANCE_THRESHOLD` / `NEXT_PUBLIC_SUBSCRIPTION_LOW_BALANCE_THRESHOLD` (default `2`), `CRON_SECRET`.

## Known limitations / follow-ups

- Expiry applies only to subscriptions created after this change (older rows have no `end_date`).
- No automated background job marks subscriptions expired on non-Vercel hosts; on Vercel the cron runs daily, elsewhere expiry is evaluated lazily (on load and at order time).
- Legacy `frontend/` and `backend/` directories remain in the repo root and can be removed/archived if no longer needed.
