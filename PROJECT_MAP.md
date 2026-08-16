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
| Expiry notification banner | `src/components/SubscriptionAlerts.tsx` |
| Expiry alerts hook | `src/hooks/useSubscriptionAlerts.ts` |
| Notifications bell | `src/components/NotificationsBell.tsx` |
| API: login | `src/app/api/auth/login/route.ts` |
| API: customers | `src/app/api/customers/route.ts`, `src/app/api/customers/[phone]/route.ts` |
| API: orders | `src/app/api/orders/route.ts` |
| API: packages | `src/app/api/packages/route.ts`, `src/app/api/packages/[id]/route.ts` |
| API: users | `src/app/api/users/route.ts`, `src/app/api/users/[id]/route.ts` |
| Pages | `src/app/admin/page.tsx`, `src/app/staff/page.tsx`, `src/app/user/page.tsx`, `src/app/admin/customers/*`, `src/app/admin/packages`, `src/app/admin/reports`, `src/app/admin/users` |
| UI kit | `src/components/ui/Button.tsx`, `src/components/ui/Input.tsx` |
| Tests | `src/tests/types.test.ts` (type-check), `src/tests/subscriptions.test.ts` (node:test) |

## Features Added (latest)

1. **Open session** — JWT expiry extended from `24h` to `30d` (configurable via `JWT_EXPIRES_IN`); existing localStorage persistence keeps the user logged in across visits.
2. **Subscription expiry (60 days) + notifications** — `subscriptions.end_date` column (nullable, additive). New subscriptions get `end_date = now + SUBSCRIPTION_DURATION_DAYS` (default 60). Alerts shown for subscriptions expiring within 7 days and expired ones on the admin dashboard and staff page; expiry shown in customer table + order-taking card.
3. **Order-taking control (admin)** — `subscriptions.taking_orders` column (nullable, additive). NULL = auto (follow expiry), TRUE = admin allows, FALSE = admin blocks. Expired subscriptions cannot take orders (blocked in `createOrder` and UI) but the package/balance stays visible (nothing is auto-deleted). Admin can toggle "Taking Orders" on/off per customer from the admin customers table.
4. **Add customer applies the selected package** — `POST /api/customers` now accepts `packageId` and creates the subscription (counts + `end_date`) for the new customer instead of only inserting the customer row.
5. **Notifications bell** — bell icon in the Navigation (admin, staff, user pages). Click toggles a dropdown: pressing the bell again (or clicking outside / the ×) dismisses it. Alerts show expired/expiring subscriptions and low balance (`≤ 2` meals and/or salads remaining). Logic: `buildSubscriptionNotifications` in `src/lib/subscriptions.ts` (tested).

## Migration (non-destructive, keeps existing data)

```sql
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS end_date TIMESTAMP WITH TIME ZONE;
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS taking_orders BOOLEAN DEFAULT NULL;
```

Existing rows keep `end_date = NULL` (treated as "no expiry") and `taking_orders = NULL` (auto mode) — no data is erased.

## Env Vars

- `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN` (default `30d`), `SUBSCRIPTION_DURATION_DAYS` (default `60`), `NODE_ENV`, `NEXT_PUBLIC_APP_URL`.

## Known limitations / follow-ups

- Expiry applies only to subscriptions created after this change (older rows have no `end_date`).
- No automated background job marks subscriptions expired; expiry is evaluated lazily (on load and at order time).
