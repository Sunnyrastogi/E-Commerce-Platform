export type CurrencyCode = "INR" | "USD" | "GBP" | "EUR";
export type CountryCode = "IN" | "US" | "GB" | "DE" | "AE" | "SG";

export interface MarketConfig {
  country: CountryCode;
  currency: CurrencyCode;
  label: string;
  symbol: string;
  locale: string;
}

export interface ColorSwatch {
  id: string;
  value: string;
  code: string;
  hex_color: string;
  swatch_url: string | null;
}

export interface ProductMediaItem {
  id: string;
  product: string;
  option_value: string | null;
  variant: string | null;
  media_type: "IMAGE" | "VIDEO";
  role: "FRONT" | "BACK" | "SIDE" | "DETAIL" | "LIFESTYLE" | "MODEL" | "SWATCH" | "VIDEO" | "OTHER";
  upload_status: "PENDING" | "READY" | "FAILED" | "DELETED";
  object_key: string;
  url: string;
  content_type: string;
  alt_text: string;
  sort_order: number;
  is_primary: boolean;
}

export interface VariantSelection {
  option_id: string;
  option_name: string;
  option_type: "SIZE" | "COLOR" | "TEXT" | "CUSTOM";
  option_value_id: string;
  value: string;
  code: string;
  hex_color: string;
}

export interface ProductVariant {
  id: string;
  product: string;
  sku: string;
  barcode: string;
  combination_key: string;
  is_active: boolean;
  selections: VariantSelection[];
}

export interface SizeChartColumn {
  key: string;
  label: string;
}

export interface SizeChartRow {
  id: string;
  size_label: string;
  display_order: number;
  measurements: Record<string, number>;
}

export interface ResolvedSizeChart {
  id: string;
  name: string;
  code: string;
  unit: "IN" | "CM";
  base_unit: "IN" | "CM";
  columns: SizeChartColumn[];
  measurement_notes: string;
  fit_guidance: string;
  rows: SizeChartRow[];
}

export interface ProductSummary {
  id: string;
  name: string;
  slug: string;
  short_description: string;
  status: "DRAFT" | "REVIEW" | "ACTIVE" | "ARCHIVED";
  gender: "MEN" | "WOMEN" | "UNISEX" | "KIDS";
  product_type: string;
  fit_type: string;
  fabric: string;
  season: string;
  brand_name: string | null;
  brand_slug: string | null;
  primary_image_url: string | null;
  hover_image_url: string | null;
  color_swatches: ColorSwatch[];
  available_sizes: string[];
  categories: Array<{ id: string; name: string; slug: string }>;
  // Enriched from Pricing Service on storefront (never stored in Catalog DB)
  mrp_minor?: number;
  price_minor?: number;
  currency?: CurrencyCode;
  badge?: string;
}

export interface ProductDetail extends ProductSummary {
  description: string;
  material_composition: string;
  pattern: string;
  neck_type: string;
  sleeve_type: string;
  occasion: string;
  care_instructions: string;
  country_of_origin: string;
  manufacturer_info: string;
  fit_guidance: string;
  resolved_size_chart: ResolvedSizeChart | null;
  variants: ProductVariant[];
  media: ProductMediaItem[];
  seo_title: string;
  seo_description: string;
}

export interface CartItem {
  sku: string;
  product_slug: string;
  product_name: string;
  size_label: string;
  color_name: string;
  color_hex: string;
  unit_price_minor: number;
  mrp_minor: number;
  quantity: number;
  image_url: string;
}

export type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "PROCESSING"
  | "PACKED"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED"
  | "RETURN_REQUESTED"
  | "RETURNED"
  | "REFUNDED";

export interface OrderRecord {
  id: string;
  order_number: string;
  customer_email: string;
  status: OrderStatus;
  currency: CurrencyCode;
  country_code: CountryCode;
  grand_total_minor: number;
  payment_provider: "RAZORPAY" | "STRIPE";
  created_at: string;
  items_count: number;
}
