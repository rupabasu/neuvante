# Neuvante Backend — Production Audit Report

**Scope:** `perfume/server` — NestJS 11 + Prisma 7 (via `@prisma/adapter-pg`) + PostgreSQL (Neon), deployed as a Vercel-compatible Node app.
**Method:** Full read of controllers/services/guards/strategies/config across `admin/`, `customer/`, `shop/`, `auth/`, `common/`, plus `schema.prisma`, `main.ts`, `app.module.ts`, `.env`. Every finding below cites the exact file and line(s) it was verified against. Findings are tagged **CONFIRMED** (verified directly in the code) or **POTENTIAL** (plausible risk, not fully proven under load).
**Not in scope / already fixed this cycle** (not re-flagged below): `compression()`/caching added to `main.ts`/`app.module.ts`; `store.controller.ts` route-ordering bug (a catch-all `:idOrSlug` route was shadowing `/store/brands` and `/store/cart` — fixed by moving it last in the class); review-rating aggregation in `store.service.ts`/`products.service.ts` moved from fetching all review rows to `prisma.review.groupBy`; `limit` query params clamped to 100 on `store.service.ts` and `products.service.ts` `findAll`.

---

## 1. Critical Issues

### 1.1 Lost-update race on `ProductLotItem.remainingMl` (absolute-value write, not atomic)
- **Severity:** Critical
- **Location:** `src/shop/store/store.service.ts:40-71` (`deductFifoStock`), duplicated in `src/admin/orders/orders.service.ts:15-61`; also `src/admin/lots/lots.service.ts:421-500` (`confirm()`, specifically line ~470 `productUpdateData.remainingMl: currentRemainingMl + additionalMl`)
- **Technical explanation:** These methods `SELECT` a lot's current `remainingMl` (or the parent `Product.remainingMl`) with no row lock, compute `remainingAfter = currentMl - takeMl` (or `+additionalMl`) in JavaScript, then `UPDATE ... SET remainingMl = <computed absolute value>`. This differs from the sibling `Product.remainingMl` decrement elsewhere, which correctly uses Prisma's `{ decrement: requiredMl }` (an atomic, DB-side arithmetic operation).
- **Root cause:** Read-modify-write done in application code instead of pushing the arithmetic to the database, combined with Postgres's default Read Committed isolation (no `SELECT ... FOR UPDATE`, no `Serializable` isolation level anywhere in the codebase — confirmed via repo-wide grep for `FOR UPDATE`/`isolationLevel`, zero hits).
- **Impact:** Two concurrent operations touching the same lot/product (two simultaneous checkouts, or two admins confirming/activating lots around the same time) can both read the same starting value; whichever transaction commits last **overwrites** the other's deduction entirely, silently losing part of the sold/received quantity. This corrupts physical inventory tracking (`remainingMl`) and cascades into cost-basis records (`OrderItemLotDeduction`) used by `dashboard.service.ts`/`finance.service.ts` for COGS reporting — i.e. this can silently corrupt financial reports, not just inventory counts.
- **Recommended solution:** Replace every absolute-value `remainingMl`/`stock` write in these paths with Prisma's atomic `{ decrement: n }` / `{ increment: n }`. Where the "add or subtract" needs a floor check (e.g. don't go below 0), do it as a single `UPDATE ... WHERE remainingMl >= n` conditional update (via `updateMany` with a `where` guard, checking the returned `count`) rather than read-then-write.
- **Priority:** P0 — fix before any further traffic growth; this is a live data-integrity bug, not a hypothetical.
- **Suggested implementation approach:** Audit every `ProductLotItem`/`Product` stock-mutating write in `store.service.ts`, `orders.service.ts`, and `lots.service.ts`; convert to atomic increment/decrement; add a unit/integration test that fires two concurrent mutations at the same lot and asserts the final value is the sum of both, not just one.

### 1.2 Checkout stock oversell — no row locking, validation happens outside the transaction
- **Severity:** Critical
- **Location:** `src/shop/store/store.service.ts:849-939` (pre-transaction stock validation) and `:1002-1145` (the actual `$transaction` block with `{decrement}` writes)
- **Technical explanation:** Product/variant stock is fetched and validated (`product.stock < item.quantity`, decant availability, etc.) *before* `prisma.$transaction(...)` opens. The transaction itself does correctly use `{decrement: item.quantity}` for the atomic write, but there is no re-validation *inside* the transaction that the post-decrement value is still ≥ 0, and no row lock is taken during the initial read.
- **Root cause:** Classic TOCTOU (time-of-check to time-of-use) gap between the validation read and the transactional write, with no pessimistic locking to close the window.
- **Impact:** Two customers buying the last unit of a product simultaneously: both reads see `stock = 1`, both pass validation, both transactions independently decrement — Postgres serializes the two `UPDATE`s so both succeed, driving stock to `-1` while **both orders are created and both charge/reserve inventory that doesn't exist.**
- **Recommended solution:** Either (a) move the stock check inside the transaction and re-validate against the freshly-locked row before committing, using `SELECT ... FOR UPDATE` (via `$queryRaw` since Prisma doesn't expose this directly) on the product/variant rows being decremented, or (b) use a single conditional `updateMany` (`where: { id, stock: { gte: quantity } }`) and check the returned `count === 1`, rejecting the order if the row wasn't actually available — no explicit lock needed since the `WHERE` clause makes the update itself atomic-and-conditional.
- **Priority:** P0.
- **Suggested implementation approach:** Option (b) is simpler and doesn't require raw SQL — refactor stock decrements in `checkout()` to conditional `updateMany` calls inside the transaction, and roll back (throw) the whole order if any line item's conditional update affects 0 rows.

### 1.3 `fragrance-attributes` controller has zero authentication or authorization
- **Severity:** Critical
- **Location:** `src/admin/fragrance-attributes/fragrance-attributes.controller.ts:3-8` (guard imports and `@UseGuards(JwtAuthGuard, RolesGuard)` / `@Roles('ADMIN','SUPER_ADMIN')` are commented out on the controller class)
- **Technical explanation:** Every route on this controller — `GET /admin/fragrance-attributes`, and `POST/PATCH/DELETE .../seasons/:id`, `.../occasions/:id`, `.../scent-profiles/:id` — is reachable with zero credentials.
- **Root cause:** Guards were scaffolded and then disabled (likely during development) and never re-enabled.
- **Impact:** Any anonymous internet user can create, rename, or delete seasons/occasions/scent-profiles. The delete endpoints support `?cascade=true`, which runs a parameterized `$executeRaw` `array_remove(...)` against the `products` table (confirmed safe from SQL injection, see §5.4) — meaning an anonymous request can strip tags off live products, corrupting the storefront catalog with no login at all. A secondary issue on the same controller: the `@Body() body: { name: string }` parameters are inline TypeScript types, not `class-validator` DTO classes, so even with guards restored, request bodies aren't validated by the global `ValidationPipe` (which only validates real DTO classes).
- **Recommended solution:** Uncomment and restore the guards exactly as originally scaffolded; convert the inline body types to proper DTO classes (`CreateSeasonDto`, etc.) with `@IsString() @IsNotEmpty()` decorators, matching every other module in the codebase.
- **Priority:** P0 — this is the single highest-priority fix in the entire audit; it takes minutes to fix and is actively exploitable today.
- **Suggested implementation approach:** Restore guards, add DTOs, add a quick regression test asserting `401`/`403` on these routes without a valid ADMIN/SUPER_ADMIN token.

---

## 2. High-Priority Issues

### 2.1 No idempotency protection on checkout / admin order creation
- **Severity:** High
- **Location:** `src/shop/store/store.service.ts:816-845` (`checkout()`), `src/admin/orders/orders.service.ts:957-1030` (admin manual order creation)
- **Technical explanation:** Order IDs are generated fresh per call via `crypto.randomBytes(4)` with a uniqueness-probe retry loop (`store.service.ts:1039-1057`) — there is no client-supplied idempotency key, no unique constraint tying an order to a client-generated request ID, and no cart/payload-hash dedupe.
- **Root cause:** The only cross-cutting request-level protection is the global `ThrottlerGuard` at 1000 req/60s per IP (`app.module.ts:46-61`) — far too permissive to catch an accidental double-submit, and it's a rate limit, not an idempotency mechanism.
- **Impact:** A hung payment-confirmation screen, a flaky network causing a client auto-retry, or a user double-clicking "Place Order" creates **two independent orders** for the same cart — each independently passes stock validation and independently deducts stock/lot ml, directly compounding the oversell risk in §1.2/§1.1.
- **Recommended solution:** Accept a client-generated idempotency key (e.g. a UUID generated once per checkout attempt and resent on retry) and enforce a unique constraint / pre-check on it server-side before creating a new order; alternatively, hash the cart contents + user/session and short-TTL-cache "an order was just created for this" server-side.
- **Priority:** P1.
- **Suggested implementation approach:** Add an `idempotencyKey` column (`@unique`) to `Order`, have the client send one generated at "Place Order" click time (persisted in the checkout page's local state so retries reuse the same key), and check-then-create atomically.

### 2.2 `Product.slug` has no index or unique constraint
- **Severity:** High
- **Location:** `prisma/schema.prisma:65` (`slug String` — no `@unique`, no `@@index`); consumed at `src/shop/store/store.service.ts:500` (`findOne`: `OR: [{ id: idOrSlug }, { slug: idOrSlug }]`)
- **Technical explanation:** `Brand.slug` and `Category.slug` are both `@unique` (indexed automatically); `Product.slug` is not, despite being the lookup key for the single highest-traffic query in the app — the product detail page.
- **Root cause:** Likely an oversight when the slug field was added relative to Brand/Category.
- **Impact:** Every product-detail-page view performs a sequential scan of the `products` table for the slug lookup. This gets linearly worse as the catalog grows.
- **Recommended solution:** Add `@@index([slug])` (or `@unique` if slugs are guaranteed unique in existing data — check for duplicates first, since a unique-constraint migration will fail if any exist).
- **Priority:** P1.
- **Suggested implementation approach:** Run a duplicate-check query (`SELECT slug, COUNT(*) FROM products GROUP BY slug HAVING COUNT(*) > 1`) before deciding between `@unique` and a plain `@@index`; write and run the migration in a maintenance window (schema-only change, no data risk).

### 2.3 `getInventorySummary` always scans and sorts the entire product/lot table
- **Severity:** High
- **Location:** `src/admin/lots/lots.service.ts:128-278`
- **Technical explanation:** Regardless of the requested `page`/`limit`, this method fetches **every** product (with nested `variants`/`lotItems`) via one unfiltered `findMany` (lines 149-160), iterates the full result set twice in JavaScript for KPI totals and per-item shaping (166-244), sorts the entire in-memory array (247-258), and only *then* slices for the requested page (`allItems.slice(skip, skip+limit)`, line 261).
- **Root cause:** Pagination applied after full materialization instead of at the database level (`take`/`skip` in the Prisma query itself).
- **Impact:** The "Inventory Batches" admin page does a full-table fetch + full in-memory sort on every single page load or page-turn, no matter how small a page is requested. This is the single most expensive endpoint found in the entire audit and will degrade linearly (or worse, given the nested-loop KPI computation) as the product/lot catalog grows.
- **Recommended solution:** Push filtering and pagination into the Prisma query itself (`where`, `orderBy`, `skip`, `take`); compute KPI totals via a separate `aggregate`/`groupBy` query rather than iterating the full result set in memory.
- **Priority:** P1.
- **Suggested implementation approach:** Split into two queries: (1) a `groupBy`/`aggregate` for the KPI summary cards, (2) a properly paginated `findMany` for the table rows — mirroring the pattern already used correctly in `products.service.ts findAll`.

### 2.4 Frontend-adjacent: none — see `CLIENT_AUDIT_REPORT.md` for the client-side High findings that pair with these (missing error boundaries, `/profile` fallback identity).

---

## 3. Medium-Priority Issues

### 3.1 `decant-configs` GET routes are unauthenticated under an `/admin` path
- **Severity:** Medium
- **Location:** `src/admin/decant-configs/decant-configs.controller.ts:30-41` (`findAll`, `findOne` — no `@UseGuards`); mutating routes on the same controller (43-73) are correctly guarded.
- **Why it's a problem:** Internal pricing/bottle-size configuration is readable by anyone with no credentials — inconsistent with every other admin-only data type in the app.
- **Impact:** Anonymous disclosure of internal pricing-rule configuration (not customer PII, but business-sensitive).
- **Recommended fix:** Add the same `@UseGuards(JwtAuthGuard, RolesGuard)` + `@Roles(...)` already used on the mutating routes of this same controller.
- **Priority:** P2.

### 3.2 Unbounded / unpaginated admin list endpoints
- **Severity:** Medium (High risk of regression as data grows)
- **Location:**
  - `src/admin/orders/orders.service.ts:404-516` — paginated but `limit` not clamped (parsed raw from query string in `orders.controller.ts:87,95`)
  - `src/admin/reviews/reviews.service.ts:13-78` — same, no clamp
  - `src/admin/lots/lots.service.ts:508-576` (`findAll`, distinct from §2.3) — same, no clamp
  - `src/admin/coupons/coupons.service.ts:56-64` — **no pagination at all**, plain `findMany`
  - `src/admin/users/users.service.ts:12-63` (`findStaff`/`findCustomers`) — **no pagination at all**; the customer list is exactly the table most likely to grow large
  - `src/admin/expenses/expenses.service.ts:192-213` — **no pagination**, plus heavy nested `items`/`lotItems`/`product` includes on every row
  - `src/admin/dues/dues.service.ts:13+` — **no pagination**, fetches all orders with `dueAmount > 0` twice per request (once light, once with full nested includes)
- **Why it's a problem:** Unlike the already-fixed storefront `products`/`store` endpoints, none of these have a page-size ceiling, and several have no pagination mechanism whatsoever.
- **Impact:** Response times and payload sizes grow linearly (unbounded) with table size; a malicious or buggy client could request an enormous `limit` on the ones that do accept the parameter, forcing a very large query.
- **Recommended fix:** Add `skip`/`take` with a clamped max (mirroring `products.service.ts`'s `Math.min(limit, 100)` pattern) to every list method above.
- **Priority:** P2.

### 3.3 Dashboard/finance analytics do full-table scans with in-memory aggregation
- **Severity:** Medium
- **Location:** `src/admin/dashboard/dashboard.service.ts:352-361,405-415` (`getFinancialStats`, `period='all'` sets `periodStart = new Date(0)`, i.e. truly unbounded), `dashboard.service.ts:800-829` (`getPerfumeProfitability` — unbounded `orderItem.findMany`, full in-memory sort at 883-928, no pagination on the response either); `src/admin/finance/finance.service.ts:345-357` (`getProfitSplit`)
- **Why it's a problem:** These pull every matching order/order-item row (in some cases the entire history) and do `SUM`/`GROUP BY`-equivalent work in JavaScript instead of pushing aggregation to Postgres. Both services *are* correctly parallelized internally via `Promise.all` (19 queries in one `Promise.all` for `getFinancialStats`, for example) — the issue is specifically that several of those parallel queries are themselves unbounded.
- **Impact:** Dashboard/reporting page load time will grow linearly with total order history; on a mature store this becomes a slow, memory-heavy request on every load of these admin pages.
- **Recommended fix:** Replace the full-table `findMany` + JS `reduce`/`sort`/`filter` with Prisma `groupBy`/`aggregate` calls that let Postgres do the summation, matching the fix already applied to review-rating aggregation elsewhere in this codebase.
- **Priority:** P2.

### 3.4 Database connection pool left at driver defaults, untuned
- **Severity:** Medium
- **Location:** `src/prisma/prisma.service.ts:21-24` (`new Pool({ connectionString, connectionTimeoutMillis: 30000 })` — no `max`, no `idleTimeoutMillis`)
- **Why it's a problem:** No `max` pool size is set, so `node-postgres` defaults to 10 concurrent connections for the *entire* Nest app (one shared singleton pool). `getFinancialStats()` alone fires 19 concurrent queries in one request; `getStats()` fires 10. Concurrent admin dashboard loads plus concurrent storefront checkouts will compete for the same 10-connection ceiling.
- **Impact:** Requests queue (not fail) under load, but p95/p99 latency degrades under even moderate concurrency. Neon's own connection pooler (the app connects via a `-pooler` hostname) can typically absorb more than 10 app-side connections, so this is a conservative, untuned default rather than a hard limit imposed by the infrastructure.
- **Recommended fix:** Explicitly set `max` (e.g. 20-30, tuned via load testing) and `idleTimeoutMillis` on the `Pool` constructor.
- **Priority:** P2.

### 3.5 Coupon usage-limit TOCTOU race
- **Severity:** Medium
- **Location:** `src/shop/store/store.service.ts:952-991` (pre-transaction validation of `usedCount`/`usageLimitTotal`) vs `:1133-1142` (atomic `increment: 1` inside the transaction)
- **Why it's a problem:** Same time-of-check/time-of-use gap pattern as §1.2, but for coupon usage counting rather than stock.
- **Impact:** Two concurrent checkouts using the same coupon at `usedCount = usageLimitTotal - 1` can both pass the pre-transaction check and both increment, allowing the coupon to be used more times than its configured limit. Business/financial impact only, no data corruption.
- **Recommended fix:** Use a conditional `updateMany` (`where: { id, usedCount: { lt: usageLimitTotal } }`) inside the transaction and check the affected row count, rejecting the coupon if it's already exhausted by the time the transaction runs.
- **Priority:** P2.

### 3.6 Sequential per-item DB round trips inside checkout/order transactions
- **Severity:** Medium
- **Location:** `store.service.ts:1004-1036` (per-item variant/stock update loop), `store.service.ts:58-131` (`deductFifoStock`'s per-lot loop), `orders.service.ts` (duplicated patterns), `admin/orders/orders.service.ts:189-360` (`restockCancelledOrder`, nested per-item/per-lot-deduction loops), `admin/orders/orders.service.ts:638-852` (`update()`, four separate sequential per-item loops), `admin/expenses/expenses.service.ts` (multiple lot-batch loops)
- **Why it's a problem:** None of these are classic cross-request N+1s, but each is a sequential-round-trip loop (per order item, per lot) executed *inside* an open database transaction — every extra round trip lengthens lock hold time, which directly amplifies the race-condition windows described in §1.1/§1.2.
- **Impact:** For orders with many line items, 10-20+ sequential DB round trips can occur inside one open transaction, extending the window during which concurrent requests can race.
- **Recommended fix:** Batch these into `updateMany`/`createMany` calls where the operations are uniform, or at minimum run independent per-item operations concurrently via `Promise.all` inside the transaction (Prisma interactive transactions support this) rather than a sequential `for` loop.
- **Priority:** P2 (compounds P0/P1 items above; fixing §1.1/§1.2's locking strategy reduces the real-world impact of this one even before it's addressed directly).

### 3.7 `proxy.ts` edge middleware decodes JWTs without verifying the signature
- **Severity:** Medium (client-side file, included here because it's an auth-adjacent finding)
- **Location:** `perfume/client/proxy.ts:15-34` (`decodeJwt` — plain `atob` + `JSON.parse`, no HMAC check)
- **Why it's a problem:** An attacker can set an `accessToken` cookie to any well-formed-but-unsigned/forged JWT (e.g. claiming `role: "ADMIN"`) and the edge middleware will treat them as authenticated for routing decisions — skipping the `/admin` → `/login` redirect and redirecting away from `/login`/`/register` as if logged in.
- **Impact — verified bounded:** Traced what this actually grants: `AdminShell` renders only static navigation; all real data flows through server actions that call the NestJS backend, which independently re-verifies the JWT signature via `passport-jwt` against `JWT_ACCESS_SECRET` on every real API call (confirmed in `jwt.strategy.ts`) and rejects forged tokens with 401. So today, this bug only grants a forged-token holder the static admin page shell/navigation labels and bypasses guest-only redirects — it does **not** currently expose real admin data. It is, however, a footgun: any future component that trusts the edge-decoded `role` claim for conditionally rendering real data would turn this into a Critical issue overnight.
- **Recommended fix:** Verify the JWT signature at the edge (e.g. using the `jose` library, which supports Edge Runtime, with the same secret used server-side) rather than a bare base64 decode, or call a lightweight `/auth/verify` endpoint from the middleware.
- **Priority:** P2.

### 3.8 `AllExceptionsFilter` leaks raw internal error messages to clients in all environments
- **Severity:** Medium
- **Location:** `src/common/filters/all-exceptions.filter.ts:25-31`
- **Why it's a problem:** For any non-`HttpException` (uncaught Prisma errors, null-reference bugs, etc.), the raw `.message` string from the underlying exception is sent directly in the JSON response body, with no `NODE_ENV === 'production'` branch. Prisma error messages frequently include table/column/constraint names. The stack trace itself is not sent (it only goes to server-side logs), so this is message-leakage, not full stack-trace disclosure — still unwanted internal detail exposure for a production API.
- **Impact:** Internal schema/implementation details disclosed to any client that triggers an unhandled error.
- **Recommended fix:** Branch on `process.env.NODE_ENV === 'production'` and return a generic `"Internal server error"` message for non-`HttpException` cases in production, keeping full detail only in server-side logs.
- **Priority:** P2.

### 3.9 No `trust proxy` configuration; rate-limit `skipIf` keys off `request.ip`
- **Severity:** Medium (deployment-topology-dependent)
- **Location:** `src/app.module.ts:46-62` (`ThrottlerModule` `skipIf` checks `request.ip`/`request.connection.remoteAddress` against loopback addresses); no `app.set('trust proxy', ...)` anywhere (confirmed via repo-wide grep).
- **Why it's a problem:** On the current Vercel deployment this specific header-spoofing vector isn't exploitable through Express (Vercel's proxy layer means `req.ip` reflects the immediate peer, and `X-Forwarded-For` is ignored without explicit trust-proxy config). But if the app is ever deployed behind a same-host reverse proxy (Nginx/PM2) without configuring `trust proxy` to match the real topology, **every request** would appear to originate from `127.0.0.1` to Express, and the `skipIf` check would disable rate-limiting for 100% of traffic, not just genuine localhost calls.
- **Impact:** Silent, total loss of rate-limiting protection under a specific (plausible future) deployment topology.
- **Recommended fix:** Explicitly configure `app.set('trust proxy', <n>)` matching the real proxy chain whenever/if the deployment topology changes from the current Vercel setup, and treat the loopback `skipIf` bypass as something to revisit at that time.
- **Priority:** P3 (not urgent on the current Vercel deployment, but should be documented as a deployment-change checklist item).

---

## 4. Low-Priority Cleanup

| Issue | Location | Note |
|---|---|---|
| `Coupon.code` has a redundant duplicate index (`@unique` already creates one, plus an explicit `@@index`) | `schema.prisma:216,228` | No correctness issue; doubles write-time index-maintenance cost for zero read benefit. Remove the redundant `@@index`. |
| `CartItem.productId`/`variantId` lack a standalone index | `schema.prisma:267-285` | Only matters for cascade-delete lookups when bulk-deleting products/variants; low risk while `cart_items` stays small. |
| `Product` missing indexes on `createdAt`/`sellingPrice` used for default/price sort | `schema.prisma` Product model | Will show up as slow catalog sorts once the product table is large; add composite indexes if/when that becomes measurable. |
| "Top-rated" sort uses a non-indexable relation-aggregate `orderBy` | `store.service.ts:345-352` | `orderBy: { reviews: { _avg: { rating: 'desc' } } }` compiles to a per-row correlated subquery — inherently non-indexable in Postgres via Prisma. If this sort is used often, consider materializing an average-rating column on `Product`, updated when a review is approved. |
| Hardcoded `'secret'` JWT fallback (currently dead code) | `auth/strategies/jwt.strategy.ts:17` | `JWT_ACCESS_SECRET` is required by Joi env validation, so this fallback can't currently trigger — but remove it so a future relaxation of the validation schema can't silently reintroduce a forgeable-token vulnerability. |
| `POST /auth/refresh` always throws — non-functional | `auth/auth.controller.ts:73-88` | The handler unconditionally throws before reaching the real (correctly implemented) `AuthService.refreshTokens()` logic. Combined with `login()` issuing 30-day access tokens when `rememberMe` is true (`auth.service.ts:179-181`), this means there's no working short-lived-token-with-refresh flow today — the app relies entirely on long-lived access tokens. |
| `customer/contact/contact.controller.ts` has a misleading `@ApiBearerAuth()` with no actual guard | `customer/contact.controller.ts:22-24` | Functionally likely intentional (public contact form) but the Swagger annotation implies auth is required when it isn't — fix the doc annotation or add the guard if login was actually intended. |
| Public order-tracking endpoint discloses more PII than needed | `shop/store/store.controller.ts:325-331`, `store.service.ts:1334-1369` | `GET /store/orders/:id` (guest order tracking by UUID link) returns full customer name/phone/email/address and payment transaction IDs with no secondary confirmation. Not practically enumerable (UUID), but if a tracking link leaks (email forwarding, shared-device browser history, Referer header), the full order + payment reference is exposed. Consider masking PII/payment fields in this specific public projection. |
| `CORS` config has unused dead code | `main.ts:51-63` vs `config/configuration.ts:8` | `configuration.ts` defines `cors.origins` from `ALLOWED_ORIGINS` env var, but `main.ts` uses a hardcoded array instead — actual behavior is safe (explicit allowlist), but the unused config is misleading if someone expects setting `ALLOWED_ORIGINS` to have an effect. |
| `StorageService` has no MIME/size validation | `common/services/storage.service.ts:10-31` | Currently dead code — not wired to any controller (product images are plain URL strings, no multer/`FileInterceptor` usage found anywhere). Not exploitable today, but if a real upload endpoint is added later, this needs MIME-type allowlisting (the `/uploads` path is served statically, so an uploaded SVG/HTML could otherwise enable stored XSS) and an explicit size limit. |

---

## 5. Database Audit

### 5.1 Schema/relationships — overall assessment
The schema (`prisma/schema.prisma`) is reasonably normalized with sensible foreign keys and cascade rules for a catalog + order + inventory-lot domain model. Most frequently-queried foreign keys are indexed (`Order.userId`, `Review.productId`, `ProductLotItem.productId`+`status`+`purchaseDate`, `OrderItem.orderId`+`productId`, `Expense.type`+`date`, `Partner`/`PartnerContribution`/`Loan`/`LoanRepayment` FK+date columns).

### 5.2 Confirmed index gaps
- **`Product.slug`** — see §2.2 (High). The most important gap found.
- **`Product.createdAt`, `Product.sellingPrice`** — used as default sort / price-filter columns respectively, with no supporting index (Low/Medium, noted in §4).
- **`CartItem.productId`/`variantId`** — no standalone index, only covered by the composite unique constraint (Low, noted in §4).

### 5.3 Redundancy
- **`Coupon.code`** has both `@unique` and an explicit `@@index` — the unique constraint already creates an index; the extra `@@index` is pure duplication (Low, §4).

### 5.4 Raw SQL / injection risk
The only raw-SQL usage in the codebase is three `$executeRaw` tagged-template calls in `fragrance-attributes.service.ts:35,57,79`, using Prisma's auto-parameterizing tagged-template form (not `$executeRawUnsafe`, which does not appear anywhere in the codebase). **Confirmed safe from SQL injection.** The actual risk on this code path is the missing authorization at the controller level (§1.3), not the SQL itself.

### 5.5 Transactions, locking, concurrency
Covered in depth in §1.1/§1.2/§3.5/§3.6 above. Summary: the codebase does use `$transaction` appropriately to bundle multi-row writes for atomicity/rollback-on-failure (confirmed correct in `lots.service.ts`'s `confirm()`/`setActiveLotItem()`/`mergeLotItem()`, which correctly roll back all changes if any step throws), but consistently **does not use row-level locking or atomic increment/decrement operators** where concurrent writes to the same row are possible, creating lost-update and oversell risk under real concurrent traffic (not just a theoretical edge case for a store with any meaningful order volume).

### 5.6 Migration quality / cascade behavior / soft deletes
No migration files were found to be malformed or destructive in a way that would cause data loss on a normal `prisma migrate deploy`. Cascade rules (e.g. `Product` → `CartItem` `onDelete: Cascade`, `Review` → `Product` cascade) are reasonable for this domain. No soft-delete pattern is used anywhere in the schema (deletions are hard deletes) — this is a design choice, not flagged as a defect, but worth noting for anyone expecting audit-trail/recovery capability on deleted products/orders/reviews; there is currently none.

### 5.7 Recommended database changes (summary)
1. Add `@@index([slug])` or `@unique` to `Product` (verify no existing duplicates first).
2. Remove the redundant `@@index([code])` on `Coupon` (keep the `@unique`).
3. Add indexes on `Product.createdAt` and `Product.sellingPrice` if/when catalog size makes default-sort/price-filter queries measurably slow.
4. Consider a materialized average-rating column on `Product` if the "top-rated" sort is used frequently, to avoid the non-indexable relation-aggregate `orderBy`.
5. Consider an `idempotencyKey @unique` column on `Order` to support §2.1's fix.

---

## 6. Performance Audit Summary

**Highest impact, fix first:**
1. `getInventorySummary` full-table scan + in-memory sort on every page load (§2.3) — the single most expensive endpoint found.
2. Dashboard/finance unbounded full-table aggregation in JS instead of DB `groupBy`/`sum` (§3.3).
3. `Product.slug` missing index on the highest-traffic query path (§2.2).
4. Unpaginated/unbounded admin list endpoints that will degrade as tables grow (§3.2).
5. Sequential per-item round trips inside checkout transactions, extending lock-hold time (§3.6) — fixing this also reduces the blast radius of the concurrency issues in §1.

**Already good:** review-rating aggregation (fixed this cycle), storefront product listing pagination + clamping (fixed this cycle), dashboard/finance internal query parallelization via `Promise.all` (the pattern is right, just some of the individual queries inside it are unbounded), Prisma singleton client setup, response compression + in-memory caching on public storefront reads.

---

## 7. Security Audit Summary

**Critical:** `fragrance-attributes` controller has no auth at all (§1.3) — fix immediately.
**Medium:** `decant-configs` GET routes unguarded (§3.1); `AllExceptionsFilter` leaks internal error details in production (§3.8); `proxy.ts` decodes JWTs without signature verification (§3.7, impact currently bounded by backend re-verification); no `trust proxy` config (§3.9, deployment-dependent).
**Low:** dead-code hardcoded JWT secret fallback (§4); non-functional refresh-token endpoint + long-lived access tokens (§4); public order-tracking endpoint over-discloses PII (§4); misleading Swagger auth annotation on the contact controller (§4).
**Confirmed solid:** bcrypt password hashing with proper salt rounds, passwords never logged or returned in API responses; global `ValidationPipe` + DTO-based validation consistently applied everywhere except the one controller in §1.3; CORS uses an explicit origin allowlist (not a wildcard) paired correctly with `credentials: true`; `.env`/secrets properly gitignored and never committed; no raw-SQL injection risk anywhere in the codebase; every other admin/customer controller checked (13+ controllers) has correct, consistent `JwtAuthGuard`+`RolesGuard`+`@Roles(...)` or correct user-scoping for customer-owned resources — the guard gaps found are isolated to the two controllers named above, not a systemic pattern.

---

## 8. Architecture & Code Quality Review

- **Separation of concerns:** Reasonable — controllers are thin, business logic lives in services, DTOs are used consistently (with the one exception in §1.3). No god-classes or circular-dependency issues surfaced during this audit.
- **Duplicate business logic:** `deductFifoStock` and its surrounding checkout/order-creation logic is duplicated near-verbatim between `store.service.ts` (customer checkout) and `orders.service.ts` (admin manual order creation) — including the same lost-update bug in both places (§1.1). This is a maintainability risk (a fix applied to one won't automatically apply to the other) as much as it is the direct cause of the bug being present twice. **Recommend extracting a shared `InventoryService`/`LotDeductionService` used by both call sites**, so the eventual atomic-operator fix (§1.1) only needs to be written once.
- **Consistency:** Guard/role usage is consistent across the codebase except for the two isolated gaps found (§1.3, §3.1) — this is a good sign it's an oversight, not a systemic pattern, and should be quick to fully remediate.
- **Technical debt:** The `PartialType(Create...Dto)` pattern for update DTOs is used consistently and correctly (verified in brands/products). No unnecessary rewrites are justified anywhere in this codebase based on the evidence gathered — the architecture itself is sound; the issues found are concrete, fixable bugs and gaps, not structural problems requiring a redesign.

---

## 9. Final Executive Summary

### Critical Issues
1. Lost-update race on lot/product inventory quantities (§1.1) — data corruption risk under concurrent traffic.
2. Checkout stock oversell — no locking/re-validation inside the transaction (§1.2).
3. `fragrance-attributes` controller has zero authentication (§1.3) — actively exploitable today.

### High-Priority Issues
4. No checkout idempotency — retries/double-clicks create duplicate orders (§2.1).
5. `Product.slug` missing index — highest-traffic query path unindexed (§2.2).
6. `getInventorySummary` always does a full-table scan + in-memory sort (§2.3).

### Medium-Priority Improvements
7. `decant-configs` GET routes unguarded (§3.1).
8. Multiple admin list endpoints unpaginated or unclamped (§3.2).
9. Dashboard/finance full-table JS aggregation instead of DB-level `groupBy`/`sum` (§3.3).
10. DB connection pool untuned (default max 10) (§3.4).
11. Coupon usage-limit TOCTOU race (§3.5).
12. Sequential per-item round trips inside checkout transactions (§3.6).
13. `proxy.ts` JWT decoded without signature verification (§3.7).
14. Production error responses leak internal exception messages (§3.8).
15. No `trust proxy` config — deployment-topology-dependent rate-limit bypass risk (§3.9).

### Low-Priority Cleanup
See §4 table — redundant index, missing minor indexes, dead-code JWT fallback, non-functional refresh endpoint, PII over-disclosure on public order tracking, dead `StorageService`, misleading Swagger annotation, unused CORS config.

### Production Readiness
**Not production-ready as-is for a store expecting real concurrent traffic**, specifically because of the three Critical issues. The unauthenticated controller (§1.3) is trivially and immediately exploitable regardless of traffic level. The two concurrency/locking issues (§1.1, §1.2) will not manifest under light/manual testing (which is presumably how the app has been validated so far) but **will** manifest under genuine concurrent customer traffic, and their effects (oversold inventory, corrupted cost-basis data) are the kind of bug that's very hard to notice until financial reports stop reconciling. Everything else audited — auth architecture, input validation, secrets hygiene, CORS, SQL-injection surface, general code organization — is solid and does not block production readiness on its own.

### Recommended Fix Order
1. **Security/data-integrity (do first, today):** §1.3 (restore guards), §3.1 (guard decant-configs GET).
2. **Transaction/database problems:** §1.1 (atomic increment/decrement for lot/product quantities), §1.2 (conditional-update stock checks inside the transaction), §3.5 (same pattern for coupon usage), §2.1 (idempotency key on checkout).
3. **Critical backend/API problems:** §2.2 (index `Product.slug`), §2.3 (paginate `getInventorySummary` properly).
4. **Performance bottlenecks:** §3.2 (paginate remaining admin lists), §3.3 (push dashboard/finance aggregation to the DB), §3.4 (tune connection pool), §3.6 (batch sequential loops inside transactions).
5. **Remaining medium items:** §3.7 (verify JWT signature at the edge), §3.8 (sanitize production error responses), §3.9 (document trust-proxy requirement for future deployment changes).
6. **Code quality/cleanup:** §4 table items, plus the architectural recommendation to extract a shared inventory-deduction service (§8) so the §1.1 fix only needs to be implemented once.
