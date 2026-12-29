# Project Status

## Completed Milestones
- **Phase 0 — Repository Assessment & Architecture Plan** (2026-12-27)
  - Full inspection of existing monorepo, Docker Compose, `.env.example`, Catalog models, and migrations (`0001_initial`, `0002_productoption_...`).
- **Phase 1 — Catalog Domain Models & Migrations** (2026-12-27)
  - Added `Brand`, `Collection`, `ProductCollection`, `Tag`, `ProductTag`, `SizeSystem`, `SizeTemplate`, `SizeTemplateValue`, `CategorySizeTemplate`, `SizeChart`, `SizeChartRow`, `ProductMedia`, and `OutboxEvent`.
  - Upgraded existing Catalog models with rich fashion attributes, SEO fields, `REVIEW` workflow status, case-insensitive uniqueness, partial unique barcode/combination/primary constraints, and `unique_variant_option`.
  - Preserved `0001` & `0002`; added safe expand -> backfill -> enforce migrations `0003`, `0004`, `0005`.
- **Phase 2 — Catalog APIs, Services, Selectors, Media Uploads, Seed & OpenAPI** (2026-12-27)
  - Built service layer (status workflow, duplication, size template copy, variant matrix generator, presigned S3 upload flow, CSV preview/import/export), optimized selectors/facets, public & admin DRF APIs, `seed_catalog`, and exported `contracts/openapi/catalog-v1.yaml`.
- **Phases 3–5 & 9–13 — Complete 11 Additional Independent Microservices** (2026-12-27)
  - `inventory-service` (:8002): Warehouses, locations, `available = on_hand - reserved`, atomic `select_for_update()` reservation/release/commit, movements ledger.
  - `pricing-service` (:8003): Multi-currency price lists (INR/USD/GBP/EUR) in integer minor units, promotions, coupons, server-authoritative quotes.
  - `identity-service` (:8004): Registration, login, HS256 JWT + HttpOnly cookie, RBAC roles, RFC 6238 TOTP MFA, audit logs.
  - `customer-service` (:8005): Customer profiles and India/international addresses.
  - `cart-service` (:8006): Guest/customer carts, login merge, wishlist.
  - `order-service` (:8007): Order lifecycle state machine, immutable item snapshots, status history, return requests.
  - `payment-service` (:8008): Razorpay (India) & Stripe (Global) payment intents, HMAC-SHA256 webhook signature verification, idempotent deduplication, full/partial refunds (zero card/CVV storage).
  - `shipping-service` (:8009): Shiprocket/DHL/FedEx rate quoting with free-shipping thresholds, shipments, tracking events.
  - `search-service` (:8010): Indexed search, filtering, popular queries log.
  - `notification-service` (:8011): Templates and idempotent notification delivery logs.
  - `analytics-service` (:8012): Event ingestion and KPI summary endpoints.
- **Phases 6–8 — Shared Packages, KINETIK SUPPLY Storefront & Admin Portal** (2026-12-27)
  - Shared packages: `@kinetik/frontend-types`, `@kinetik/frontend-utils`, `@kinetik/ui`.
  - `apps/storefront` (:3000): Editorial streetwear storefront with 3 generated original lookbook photos, Home, Shop/PLP with filters, PDP with swatches/size selector/IN-CM size chart modal, Cart, Checkout (Razorpay/Stripe), Wishlist, Search, Collections, Account, Orders, Info/Policy pages.
  - `apps/admin` (:3001): Admin dashboard, 12-service matrix, Products, 10-step Product Creation Wizard, Sizing, Inventory, Pricing, Orders, RBAC Settings.
- **Phases 14–16 — Infrastructure, CI/CD, Contracts & Docs** (2026-12-27)
  - `Dockerfile` for all 12 microservices, MinIO S3-compatible profile in `docker-compose.yml`, `.github/workflows/ci.yml`, Terraform `aws-foundation` module, OpenAPI & event JSON schemas, `docs/architecture/overview.md`, and `docs/runbooks/local-dev-and-payments.md`.

## Verification Summary (Pre-Payment-Keys Complete)
- Branded completely to **GENSWAG** with **7 unique original editorial/studio lookbook photos** (hero + 6 distinct products — zero broken images).
- **JWT + RBAC Security:** Added verified HS256 JWT + role enforcement in `catalog/api/permissions.py` and `config/auth.py` across all 11 other services; locked down privileged endpoints (`identity` audit logs, `search` admin index, `catalog` admin APIs). Forged/customer JWT tests verify `403` rejection.
- **Media Upload Adapter:** Added real lazy `boto3` S3/LocalStack presigned PUT + `head_object` metadata verification (`CATALOG_S3_ENABLED=true`) and CSRF-safe `/media-local/` PUT/GET with path-traversal protection (`../` returns `404`).
- **Multi-DB, E2E & Load Testing:** Added `scripts/migrate-all-services.sh`, `scripts/init-databases.sql`, `tests/e2e/genswag.spec.ts` (Playwright), `scripts/load-test.js` (k6), and `docs/runbooks/production-launch-checklist.md`.
- **Verified checks:** `13/13` image files verified on disk, `apps/storefront` `tsc --noEmit` (**0 errors**), `apps/admin` `tsc --noEmit` (**0 errors**), `ruff check` (**All checks passed!**), and **12/12 microservices** (`manage.py check` + `pytest`: **39/39 passed**).
- **Security & Live Wiring Complete (pre-payment/AWS):** Aligned `IDENTITY_JWT_SECRET` across all 12 microservices (fails fast in prod when `DEBUG=false`), added object-level ownership isolation tests on `customer`, `cart`, and `order` services, added `robots.ts` / `sitemap.ts` / branded `not-found.tsx` / `error.tsx` on Storefront, wired live `shipping-service (:8009)` PIN quoting on PDP, added `LIVE JWT` / `PREVIEW ONLY` indicator in Admin header, and wired `Categories`, `Inventory`, `Orders`, `Customers`, and `Settings` (audit logs) to live authenticated microservice APIs via `serviceApi.ts`.
- **Flagship UI/UX Polish:** Added `Space Grotesk` + `Inter` Google Fonts, sculpted geometric `GS` athletic monogram logo (`BrandLogo.tsx` & `AdminBrandLogo.tsx`), kinetic brand DNA marquee ticker, hover Quick-Add size bar on cards, shoppable Instagram UGC section (`#GENSWAGFIT`), and redesigned light-grey reference footer with crimson ribbon, payment/shipping chips, and expandable `Who we are` accordion.
- **Only remaining manual step (per your request):** Adding your own live/sandbox **Razorpay** (`RAZORPAY_*`) and **Stripe** (`STRIPE_*`) credentials and swapping the checkout modal for Razorpay Checkout JS / Stripe Elements SDK.

## Requires Local Execution / External Credentials (Not Faked)
- `docker compose up -d` and `manage.py migrate` against live PostgreSQL 17 (sandbox blocks local TCP `5432` and Docker daemon).
- `pnpm install && pnpm --filter storefront typecheck && pnpm --filter admin typecheck && pnpm build` (requires internet access for npm registry).
- Live sandbox payment captures using your own `RAZORPAY_*` and `STRIPE_*` test keys.
- Production AWS Terraform apply (never run without explicit approval).
