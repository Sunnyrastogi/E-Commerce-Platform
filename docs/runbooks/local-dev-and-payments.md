# Local Development & Payment Sandbox Runbook

## 1. Local Infrastructure
```bash
docker compose up -d
# Optional local AWS S3 + SQS emulator (LocalStack on :4566)
docker compose --profile media up -d localstack
```

## 2. Running Microservices Locally
Each service is independently deployable under `services/<service-name>/`.
```bash
# Example: Catalog Service (:8001)
cd services/catalog-service
uv sync --dev
uv run python manage.py migrate
uv run python manage.py seed_catalog
uv run python manage.py runserver 8001
```

## 3. Running Frontend Apps
```bash
# From repository root (after installing pnpm dependencies with internet access)
pnpm install
pnpm dev:storefront   # http://localhost:3000
pnpm dev:admin        # http://localhost:3001
```

## 4. Razorpay & Stripe Sandbox Credentials (Not Invented)
Set these in your local environment / AWS Secrets Manager before enabling live sandbox capture:
```bash
# India (Razorpay)
RAZORPAY_KEY_ID=rzp_test_...
RAZORPAY_KEY_SECRET=...
RAZORPAY_WEBHOOK_SECRET=...

# International (Stripe)
STRIPE_SECRET_KEY=sk_test_...
STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
```

## 5. Verification Status Distinction
- **Verified in sandbox:** Django checks, additive migrations, `ruff`, and `pytest` across all 12 microservices using `config.settings_test` (in-memory SQLite), including Razorpay/Stripe HMAC-SHA256 webhook signature verification and duplicate event rejection.
- **Requires local network/credentials to execute:** `pnpm install && pnpm build`, live PostgreSQL 17 migration runs against Docker Postgres, MinIO/AWS S3 uploads, and real external Razorpay/Stripe sandbox transactions.
