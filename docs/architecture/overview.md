# Architecture Overview — Kinetik Supply International Ecommerce Platform

## System Architecture

```mermaid
flowchart LR
    SF["Storefront (Next.js :3000)"] --> CAT["Catalog (:8001)"]
    SF --> INV["Inventory (:8002)"]
    SF --> PRC["Pricing (:8003)"]
    SF --> IDN["Identity (:8004)"]
    SF --> CRT["Cart (:8006)"]
    SF --> ORD["Order (:8007)"]
    SF --> PAY["Payment (:8008)"]
    SF --> SHP["Shipping (:8009)"]
    SF --> SRC["Search (:8010)"]

    ADM["Admin Portal (Next.js :3001)"] --> CAT
    ADM --> INV
    ADM --> PRC
    ADM --> IDN
    ADM --> ORD
    ADM --> ANL["Analytics (:8012)"]

    CAT --> S3["AWS S3 / MinIO + CloudFront"]
    PAY --> RZP["Razorpay (India)"]
    PAY --> STR["Stripe (Global)"]
    SHP --> SHIP["Shiprocket / DHL / FedEx"]
    NTF["Notification (:8011)"] --> MAIL["Mailpit / AWS SES"]
    CAT --> BUS["Outbox -> SQS / EventBridge"]
    BUS --> SRC
    BUS --> NTF
    BUS --> ANL
```

## Service Ownership Matrix

| Service | Port | Owned Database Env | Core Entities |
| --- | --- | --- | --- |
| `catalog-service` | `8001` | `CATALOG_DB_*` | Brand, Category, Collection, Tag, SizeSystem, SizeTemplate, SizeChart, Product, Options, Variants, ProductMedia, OutboxEvent |
| `inventory-service` | `8002` | `INVENTORY_DB_*` | Warehouse, StockLocation, InventoryItem, StockMovement, StockReservation |
| `pricing-service` | `8003` | `PRICING_DB_*` | PriceList, PriceEntry (integer minor units), Promotion, Coupon |
| `identity-service` | `8004` | `IDENTITY_DB_*` | UserAccount, Role, UserRole, AdminInvitation, AuditLog, TOTP MFA |
| `customer-service` | `8005` | `CUSTOMER_DB_*` | CustomerProfile, CustomerAddress (India + International) |
| `cart-service` | `8006` | `CART_DB_*` | Cart, CartItem, WishlistItem |
| `order-service` | `8007` | `ORDER_DB_*` | Order, OrderItem snapshots, OrderStatusHistory, ReturnRequest |
| `payment-service` | `8008` | `PAYMENT_DB_*` | PaymentTransaction, PaymentRefund, WebhookEvent (no card/CVV stored) |
| `shipping-service` | `8009` | `SHIPPING_DB_*` | ShippingRateRule, Shipment, ShipmentTrackingEvent |
| `search-service` | `8010` | `SEARCH_DB_*` | IndexedProduct, SearchQueryLog |
| `notification-service` | `8011` | `NOTIFICATION_DB_*` | NotificationTemplate, NotificationLog |
| `analytics-service` | `8012` | `ANALYTICS_DB_*` | AnalyticsEvent, KPI Summary |

## Security Rules Enforced
- Zero cross-service database joins.
- Zero pricing or inventory fields stored in Catalog.
- Zero card numbers or CVV stored in Payment Service.
- Server-authoritative quotes from Pricing Service; atomic `select_for_update()` reservations in Inventory Service.
- HMAC-SHA256 webhook verification (`X-Razorpay-Signature`, `Stripe-Signature`) with idempotent event deduplication.
- Presigned S3 uploads with server-generated `object_key` and MIME/size validation; never trusts client URLs.
