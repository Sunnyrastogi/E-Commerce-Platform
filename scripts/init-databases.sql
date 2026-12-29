-- Create isolated PostgreSQL databases for every microservice in local dev.
-- Run once against your running Postgres container:
-- docker exec -i ecommerce-postgres-1 psql -U ecommerce_dev -d ecommerce_dev < scripts/init-databases.sql

SELECT 'CREATE DATABASE inventory_service' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'inventory_service')\gexec
SELECT 'CREATE DATABASE pricing_service' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'pricing_service')\gexec
SELECT 'CREATE DATABASE identity_service' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'identity_service')\gexec
SELECT 'CREATE DATABASE customer_service' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'customer_service')\gexec
SELECT 'CREATE DATABASE cart_service' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'cart_service')\gexec
SELECT 'CREATE DATABASE order_service' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'order_service')\gexec
SELECT 'CREATE DATABASE payment_service' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'payment_service')\gexec
SELECT 'CREATE DATABASE shipping_service' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'shipping_service')\gexec
SELECT 'CREATE DATABASE search_service' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'search_service')\gexec
SELECT 'CREATE DATABASE notification_service' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'notification_service')\gexec
SELECT 'CREATE DATABASE analytics_service' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'analytics_service')\gexec
