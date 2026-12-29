#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
PY="$ROOT_DIR/services/catalog-service/.venv/bin/python"

echo "1) Creating isolated PostgreSQL databases for all microservices..."
docker exec -i ecommerce-postgres-1 psql -U "${POSTGRES_USER:-ecommerce_dev}" -d "${POSTGRES_DB:-ecommerce_dev}" < "$ROOT_DIR/scripts/init-databases.sql"

SERVICES=(
  catalog-service
  inventory-service
  pricing-service
  identity-service
  customer-service
  cart-service
  order-service
  payment-service
  shipping-service
  search-service
  notification-service
  analytics-service
)

echo "2) Applying Django migrations across all 12 services..."
for svc in "${SERVICES[@]}"; do
  echo "  -> Migrating $svc"
  (cd "$ROOT_DIR/services/$svc" && "$PY" manage.py migrate --noinput)
done

echo "3) Seeding GENSWAG Catalog starter data..."
(cd "$ROOT_DIR/services/catalog-service" && "$PY" manage.py seed_catalog)

echo "All 12 PostgreSQL databases migrated and ready!"
