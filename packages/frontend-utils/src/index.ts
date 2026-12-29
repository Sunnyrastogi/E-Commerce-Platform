import type { CurrencyCode, MarketConfig } from "@kinetik/frontend-types";

export const MARKETS: MarketConfig[] = [
  { country: "IN", currency: "INR", label: "India (INR)", symbol: "₹", locale: "en-IN" },
  { country: "US", currency: "USD", label: "United States (USD)", symbol: "$", locale: "en-US" },
  { country: "GB", currency: "GBP", label: "United Kingdom (GBP)", symbol: "£", locale: "en-GB" },
  { country: "DE", currency: "EUR", label: "Europe (EUR)", symbol: "€", locale: "en-IE" },
];

export function formatMoney(amountMinor: number, currency: CurrencyCode = "INR"): string {
  const market = MARKETS.find((m) => m.currency === currency) ?? MARKETS[0];
  const value = amountMinor / 100;
  return new Intl.NumberFormat(market.locale, {
    style: "currency",
    currency,
    maximumFractionDigits: currency === "INR" ? 0 : 2,
  }).format(value);
}

export function computeDiscountPercent(mrpMinor: number, priceMinor: number): number {
  if (!mrpMinor || mrpMinor <= priceMinor) return 0;
  return Math.round(((mrpMinor - priceMinor) / mrpMinor) * 100);
}

export function convertMeasurement(value: number, from: "IN" | "CM", to: "IN" | "CM"): number {
  if (from === to) return value;
  const converted = from === "IN" ? value * 2.54 : value / 2.54;
  return Math.round(converted * 10) / 10;
}

export const SERVICE_URLS = {
  catalog: process.env.NEXT_PUBLIC_CATALOG_API_URL ?? "http://127.0.0.1:8001/api/v1",
  inventory: process.env.NEXT_PUBLIC_INVENTORY_API_URL ?? "http://127.0.0.1:8002/api/v1",
  pricing: process.env.NEXT_PUBLIC_PRICING_API_URL ?? "http://127.0.0.1:8003/api/v1",
  identity: process.env.NEXT_PUBLIC_IDENTITY_API_URL ?? "http://127.0.0.1:8004/api/v1",
  customer: process.env.NEXT_PUBLIC_CUSTOMER_API_URL ?? "http://127.0.0.1:8005/api/v1",
  cart: process.env.NEXT_PUBLIC_CART_API_URL ?? "http://127.0.0.1:8006/api/v1",
  order: process.env.NEXT_PUBLIC_ORDER_API_URL ?? "http://127.0.0.1:8007/api/v1",
  payment: process.env.NEXT_PUBLIC_PAYMENT_API_URL ?? "http://127.0.0.1:8008/api/v1",
  shipping: process.env.NEXT_PUBLIC_SHIPPING_API_URL ?? "http://127.0.0.1:8009/api/v1",
  search: process.env.NEXT_PUBLIC_SEARCH_API_URL ?? "http://127.0.0.1:8010/api/v1",
  notification: process.env.NEXT_PUBLIC_NOTIFICATION_API_URL ?? "http://127.0.0.1:8011/api/v1",
  analytics: process.env.NEXT_PUBLIC_ANALYTICS_API_URL ?? "http://127.0.0.1:8012/api/v1",
};

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}
