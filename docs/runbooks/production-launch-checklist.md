# GENSWAG — Production Launch Checklist

## Completed by Engineering
- [x] **12 independent Django microservices** with models, migrations, health probes, OpenAPI schemas, Dockerfiles, and `pytest` suites.
- [x] **Multi-DB setup script:** `scripts/migrate-all-services.sh` + `scripts/init-databases.sql` creates and migrates all 12 isolated PostgreSQL 17 databases.
- [x] **Shared HS256 JWT + RBAC authentication** (`catalog/api/permissions.py` and `config/auth.py` across all 11 other services). Forged tokens and unauthorized roles return `403`.
- [x] **Local + S3/LocalStack media adapter:** Real `boto3` presigned PUT + `head_object` metadata verification when `CATALOG_S3_ENABLED=true`, and CSRF-safe `/media-local/` PUT/GET with path-traversal protection for zero-config local dev.
- [x] **Local CORS middleware** across all 12 services (`:3000` Storefront, `:3001` Admin).
- [x] **Complete GENSWAG Storefront & Admin Portal** (responsive mobile/tablet/desktop, 7 unique original lookbook photos, Auth/Sign Out, Cart Drawer, PLP Filters, PDP zoom/PIN/size chart/sticky mobile bar, 10-step Product Wizard with real drag-and-drop media upload, persistent CRUD across Products, Categories, Inventory, Pricing/Coupons, Orders).
- [x] **Payment webhook security:** Real HMAC-SHA256 signature verification (`X-Razorpay-Signature`, `Stripe-Signature`), idempotent deduplication, and full/partial refund accounting (zero card/CVV stored).
- [x] **CI/CD, Terraform & Test Harnesses:** `.github/workflows/ci.yml`, `infrastructure/terraform/modules/aws-foundation/main.tf`, `tests/e2e/genswag.spec.ts` (Playwright), `scripts/load-test.js` (k6).

## Final Manual Step Left for You (Live Payments)
1. **Razorpay (India):**
   - Create a Razorpay account and copy your sandbox/live keys into `.env` / AWS Secrets Manager:
     - `RAZORPAY_KEY_ID`
     - `RAZORPAY_KEY_SECRET`
     - `RAZORPAY_WEBHOOK_SECRET`
   - Point Razorpay webhook to `https://<your-domain>/api/v1/payments/webhooks/razorpay/`.
   - Replace the sandbox modal in `apps/storefront/src/app/checkout/page.tsx` with Razorpay Checkout JS (`https://checkout.razorpay.com/v1/checkout.js`).
2. **Stripe (International):**
   - Create a Stripe account and copy your test/live keys into `.env` / AWS Secrets Manager:
     - `STRIPE_SECRET_KEY`
     - `STRIPE_PUBLISHABLE_KEY`
     - `STRIPE_WEBHOOK_SECRET`
   - Point Stripe webhook to `https://<your-domain>/api/v1/payments/webhooks/stripe/`.
   - Replace the sandbox modal with Stripe Elements (`@stripe/react-stripe-js`).
3. **Production AWS secrets & deploy (only when ready):**
   - Set strong `DJANGO_SECRET_KEY`, shared `IDENTITY_JWT_SECRET`, `DJANGO_DEBUG=false`, `CATALOG_S3_ENABLED=true`, `CATALOG_MEDIA_BUCKET`, and `CATALOG_MEDIA_CDN_URL`.
   - Run `terraform init && terraform plan` in `infrastructure/terraform/` and review before applying.
