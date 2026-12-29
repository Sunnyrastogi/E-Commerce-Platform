import type { CurrencyCode, ProductDetail, ProductSummary } from "@kinetik/frontend-types";
import { SERVICE_URLS } from "@kinetik/frontend-utils";

export const SEED_PRODUCTS: ProductDetail[] = [
  {
    id: "11111111-1111-1111-1111-111111111101",
    name: "Monolith 280GSM Oversized Tee",
    slug: "monolith-280gsm-oversized-tee",
    short_description: "Heavyweight combed cotton tee engineered with a boxy drop-shoulder drape.",
    description:
      "Cut from 280GSM long-staple combed cotton and enzyme-washed for a dense, structured handfeel that holds its silhouette wear after wear. Designed between Mumbai and Seoul for everyday global rotation.",
    status: "ACTIVE",
    gender: "UNISEX",
    product_type: "Oversized T-Shirt",
    fit_type: "Oversized",
    fabric: "100% Combed Cotton",
    material_composition: "100% Organic Cotton · 280 GSM Single Jersey",
    pattern: "Solid",
    neck_type: "Ribbed Crew Neck",
    sleeve_type: "Drop-Shoulder Half Sleeve",
    occasion: "Everyday Streetwear",
    season: "AW26",
    care_instructions: "Machine wash cold inside out. Do not tumble dry. Low iron on reverse.",
    country_of_origin: "India",
    manufacturer_info: "GENSWAG Atelier, Tiruppur, Tamil Nadu",
    fit_guidance: "Intentionally oversized with dropped shoulders. Take your true size for the signature drape or size down once for a relaxed fit.",
    brand_name: "GENSWAG",
    brand_slug: "genswag",
    primary_image_url: "/images/product-tee-obsidian.jpg",
    hover_image_url: "/images/hero-concrete.jpg",
    color_swatches: [
      { id: "c-obs", value: "Obsidian", code: "obsidian", hex_color: "#111113", swatch_url: null },
      { id: "c-chk", value: "Chalk", code: "chalk", hex_color: "#F2EFEA", swatch_url: null },
      { id: "c-slt", value: "Slate", code: "slate", hex_color: "#54606E", swatch_url: null },
    ],
    available_sizes: ["XS", "S", "M", "L", "XL", "XXL"],
    categories: [{ id: "cat-tees", name: "Oversized Tees", slug: "oversized-tees" }],
    mrp_minor: 199900,
    price_minor: 149900,
    currency: "INR",
    badge: "BESTSELLER",
    seo_title: "Monolith 280GSM Oversized Tee | GENSWAG",
    seo_description: "Heavyweight 280GSM oversized cotton streetwear tee.",
    variants: [
      { id: "v1", product: "11111111-1111-1111-1111-111111111101", sku: "MNT-OBS-S", barcode: "", combination_key: "", is_active: true, selections: [{ option_id: "o-sz", option_name: "Size", option_type: "SIZE", option_value_id: "s-s", value: "S", code: "s", hex_color: "" }, { option_id: "o-cl", option_name: "Colour", option_type: "COLOR", option_value_id: "c-obs", value: "Obsidian", code: "obsidian", hex_color: "#111113" }] },
      { id: "v2", product: "11111111-1111-1111-1111-111111111101", sku: "MNT-OBS-M", barcode: "", combination_key: "", is_active: true, selections: [{ option_id: "o-sz", option_name: "Size", option_type: "SIZE", option_value_id: "s-m", value: "M", code: "m", hex_color: "" }, { option_id: "o-cl", option_name: "Colour", option_type: "COLOR", option_value_id: "c-obs", value: "Obsidian", code: "obsidian", hex_color: "#111113" }] },
      { id: "v3", product: "11111111-1111-1111-1111-111111111101", sku: "MNT-OBS-L", barcode: "", combination_key: "", is_active: true, selections: [{ option_id: "o-sz", option_name: "Size", option_type: "SIZE", option_value_id: "s-l", value: "L", code: "l", hex_color: "" }, { option_id: "o-cl", option_name: "Colour", option_type: "COLOR", option_value_id: "c-obs", value: "Obsidian", code: "obsidian", hex_color: "#111113" }] },
    ],
    media: [
      { id: "m1", product: "11111111-1111-1111-1111-111111111101", option_value: null, variant: null, media_type: "IMAGE", role: "FRONT", upload_status: "READY", object_key: "seed/monolith-front.jpg", url: "/images/product-tee-obsidian.jpg", content_type: "image/jpeg", alt_text: "Monolith Oversized Tee front view", sort_order: 0, is_primary: true },
      { id: "m2", product: "11111111-1111-1111-1111-111111111101", option_value: null, variant: null, media_type: "IMAGE", role: "MODEL", upload_status: "READY", object_key: "seed/monolith-editorial.jpg", url: "/images/hero-concrete.jpg", content_type: "image/jpeg", alt_text: "Monolith editorial look", sort_order: 1, is_primary: false },
    ],
    resolved_size_chart: {
      id: "sc-tops",
      name: "Oversized Tops Size Guide",
      code: "oversized-tops-in",
      unit: "IN",
      base_unit: "IN",
      columns: [
        { key: "chest", label: "Chest" },
        { key: "shoulder", label: "Shoulder" },
        { key: "length", label: "Length" },
      ],
      measurement_notes: "Garment measurements taken flat. Allow +/- 0.5 in tolerance.",
      fit_guidance: "Drop-shoulder relaxed cut. Size down for a closer fit.",
      rows: [
        { id: "r1", size_label: "XS", display_order: 0, measurements: { chest: 40, shoulder: 19.5, length: 27 } },
        { id: "r2", size_label: "S", display_order: 1, measurements: { chest: 42, shoulder: 20.5, length: 28 } },
        { id: "r3", size_label: "M", display_order: 2, measurements: { chest: 44, shoulder: 21.5, length: 29 } },
        { id: "r4", size_label: "L", display_order: 3, measurements: { chest: 46, shoulder: 22.5, length: 30 } },
        { id: "r5", size_label: "XL", display_order: 4, measurements: { chest: 48, shoulder: 23.5, length: 31 } },
        { id: "r6", size_label: "XXL", display_order: 5, measurements: { chest: 50, shoulder: 24.5, length: 31.5 } },
      ],
    },
  },
  {
    id: "11111111-1111-1111-1111-111111111102",
    name: "Boxy Loopback 420GSM Hoodie",
    slug: "boxy-loopback-heavy-hoodie",
    short_description: "Cropped boxy hoodie in brushed French terry with double-lined hood.",
    description:
      "Built for layered city climates. Features a zero-drawstring architectural hood, heavy-gauge rib cuffs, and deep kangaroo pocket crafted in 420GSM loopback cotton fleece.",
    status: "ACTIVE",
    gender: "UNISEX",
    product_type: "Hoodie",
    fit_type: "Oversized",
    fabric: "420GSM French Terry",
    material_composition: "100% Cotton Fleece · 420 GSM",
    pattern: "Solid",
    neck_type: "Double-Lined Hood",
    sleeve_type: "Long Drop Sleeve",
    occasion: "Travel & Streetwear",
    season: "AW26",
    care_instructions: "Cold gentle wash. Dry flat in shade.",
    country_of_origin: "India",
    manufacturer_info: "GENSWAG Atelier, Bengaluru",
    fit_guidance: "Boxy torso hitting just below the waist. True to size.",
    brand_name: "GENSWAG",
    brand_slug: "genswag",
    primary_image_url: "/images/product-hoodie-ash.jpg",
    hover_image_url: "/images/hero-concrete.jpg",
    color_swatches: [
      { id: "c-ash", value: "Ash Grey", code: "ash-grey", hex_color: "#9CA3AF", swatch_url: null },
      { id: "c-void", value: "Void Black", code: "void-black", hex_color: "#0D0D0F", swatch_url: null },
    ],
    available_sizes: ["XS", "S", "M", "L", "XL"],
    categories: [{ id: "cat-hoodies", name: "Hoodies", slug: "hoodies" }],
    mrp_minor: 399900,
    price_minor: 289900,
    currency: "INR",
    badge: "NEW DROP",
    seo_title: "Boxy Loopback 420GSM Hoodie | GENSWAG",
    seo_description: "Heavyweight French terry streetwear hoodie.",
    variants: [],
    media: [
      { id: "m3", product: "11111111-1111-1111-1111-111111111102", option_value: null, variant: null, media_type: "IMAGE", role: "FRONT", upload_status: "READY", object_key: "seed/hoodie-front.jpg", url: "/images/product-hoodie-ash.jpg", content_type: "image/jpeg", alt_text: "Boxy Loopback Hoodie front view", sort_order: 0, is_primary: true },
    ],
    resolved_size_chart: {
      id: "sc-tops",
      name: "Oversized Tops Size Guide",
      code: "oversized-tops-in",
      unit: "IN",
      base_unit: "IN",
      columns: [
        { key: "chest", label: "Chest" },
        { key: "shoulder", label: "Shoulder" },
        { key: "length", label: "Length" },
      ],
      measurement_notes: "Garment measurements taken flat.",
      fit_guidance: "Boxy cropped silhouette.",
      rows: [
        { id: "hr1", size_label: "S", display_order: 0, measurements: { chest: 46, shoulder: 22, length: 26 } },
        { id: "hr2", size_label: "M", display_order: 1, measurements: { chest: 48, shoulder: 23, length: 27 } },
        { id: "hr3", size_label: "L", display_order: 2, measurements: { chest: 50, shoulder: 24, length: 28 } },
        { id: "hr4", size_label: "XL", display_order: 3, measurements: { chest: 52, shoulder: 25, length: 29 } },
      ],
    },
  },
  {
    id: "11111111-1111-1111-1111-111111111103",
    name: "Utility Ripstop Cargo Pant",
    slug: "utility-ripstop-cargo-pant",
    short_description: "Articulated knee pleats, storm pockets, and cinch hem toggles.",
    description: "Engineered from water-repellent cotton-nylon ripstop with concealed gusset pockets and internal drawcord cuffs.",
    status: "ACTIVE",
    gender: "MEN",
    product_type: "Cargo Trousers",
    fit_type: "Relaxed",
    fabric: "Cotton Nylon Ripstop",
    material_composition: "70% Cotton, 30% Nylon Ripstop",
    pattern: "Solid",
    neck_type: "",
    sleeve_type: "",
    occasion: "Utility & Travel",
    season: "AW26",
    care_instructions: "Machine wash cold. Line dry.",
    country_of_origin: "India",
    manufacturer_info: "GENSWAG Atelier, Mumbai",
    fit_guidance: "Mid-rise relaxed straight leg. Adjustable hem.",
    brand_name: "GENSWAG",
    brand_slug: "genswag",
    primary_image_url: "/images/utility-ripstop-cargo-pant.jpg",
    hover_image_url: "/images/hero-concrete.jpg",
    color_swatches: [
      { id: "c-olv", value: "Olive Drab", code: "olive-drab", hex_color: "#4A5240", swatch_url: null },
      { id: "c-trm", value: "Tarmac", code: "tarmac", hex_color: "#1F2124", swatch_url: null },
    ],
    available_sizes: ["28", "30", "32", "34", "36", "38"],
    categories: [{ id: "cat-cargos", name: "Cargos & Trousers", slug: "cargos-trousers" }],
    mrp_minor: 349900,
    price_minor: 259900,
    currency: "INR",
    badge: "LIMITED",
    seo_title: "Utility Ripstop Cargo Pant | GENSWAG",
    seo_description: "Water-repellent utility cargo trousers.",
    variants: [],
    media: [
      { id: "m4", product: "11111111-1111-1111-1111-111111111103", option_value: null, variant: null, media_type: "IMAGE", role: "LIFESTYLE", upload_status: "READY", object_key: "seed/cargo-front.jpg", url: "/images/hero-concrete.jpg", content_type: "image/jpeg", alt_text: "Utility Ripstop Cargo Pant", sort_order: 0, is_primary: true },
    ],
    resolved_size_chart: null,
  },
  {
    id: "11111111-1111-1111-1111-111111111104",
    name: "Studio Acid-Wash Graphic Tee",
    slug: "studio-acid-wash-graphic-tee",
    short_description: "Vintage enzyme acid-wash tee with tonal architectural back graphic.",
    description: "Every garment displays unique highs and lows from small-batch pigment dyeing.",
    status: "ACTIVE",
    gender: "MEN",
    product_type: "Graphic T-Shirt",
    fit_type: "Relaxed",
    fabric: "100% Cotton Single Jersey",
    material_composition: "100% Cotton · 240 GSM",
    pattern: "Graphic",
    neck_type: "Crew Neck",
    sleeve_type: "Half Sleeve",
    occasion: "Casual",
    season: "AW26",
    care_instructions: "Wash separately cold.",
    country_of_origin: "India",
    manufacturer_info: "GENSWAG Atelier, Tiruppur",
    fit_guidance: "Relaxed everyday fit.",
    brand_name: "GENSWAG",
    brand_slug: "genswag",
    primary_image_url: "/images/studio-acid-wash-graphic-tee.jpg",
    hover_image_url: "/images/hero-concrete.jpg",
    color_swatches: [
      { id: "c-chr", value: "Charcoal", code: "charcoal", hex_color: "#2A2B2E", swatch_url: null },
      { id: "c-oxb", value: "Oxblood", code: "oxblood", hex_color: "#5E2329", swatch_url: null },
    ],
    available_sizes: ["S", "M", "L", "XL", "XXL"],
    categories: [{ id: "cat-tees", name: "Oversized Tees", slug: "oversized-tees" }],
    mrp_minor: 179900,
    price_minor: 129900,
    currency: "INR",
    badge: "SALE",
    seo_title: "Studio Acid-Wash Graphic Tee | GENSWAG",
    seo_description: "Pigment-dyed graphic streetwear tee.",
    variants: [],
    media: [
      { id: "m5", product: "11111111-1111-1111-1111-111111111104", option_value: null, variant: null, media_type: "IMAGE", role: "FRONT", upload_status: "READY", object_key: "seed/acid-tee.jpg", url: "/images/product-tee-obsidian.jpg", content_type: "image/jpeg", alt_text: "Acid wash tee", sort_order: 0, is_primary: true },
    ],
    resolved_size_chart: null,
  },
  {
    id: "11111111-1111-1111-1111-111111111105",
    name: "Cropped Ribbed Tech Tank",
    slug: "cropped-ribbed-tech-tank",
    short_description: "Second-skin organic rib tank built for studio-to-street layering.",
    description: "Four-way stretch micro-rib cotton blend with clean bound neckline and sculpted armhole.",
    status: "ACTIVE",
    gender: "WOMEN",
    product_type: "Top",
    fit_type: "Slim",
    fabric: "Organic Rib Cotton",
    material_composition: "94% Organic Cotton, 6% Elastane",
    pattern: "Ribbed",
    neck_type: "Scoop Neck",
    sleeve_type: "Sleeveless",
    occasion: "Everyday Layering",
    season: "AW26",
    care_instructions: "Machine wash cold gentle.",
    country_of_origin: "India",
    manufacturer_info: "GENSWAG Atelier, Bengaluru",
    fit_guidance: "Body-skimming slim fit. Size up if between sizes.",
    brand_name: "GENSWAG",
    brand_slug: "genswag",
    primary_image_url: "/images/cropped-ribbed-tech-tank.jpg",
    hover_image_url: "/images/hero-concrete.jpg",
    color_swatches: [
      { id: "c-alb", value: "Alabaster", code: "alabaster", hex_color: "#F6F4EF", swatch_url: null },
      { id: "c-esp", value: "Espresso", code: "espresso", hex_color: "#3D2B24", swatch_url: null },
    ],
    available_sizes: ["XXS", "XS", "S", "M", "L"],
    categories: [{ id: "cat-women", name: "Women", slug: "women" }],
    mrp_minor: 119900,
    price_minor: 89900,
    currency: "INR",
    badge: "NEW",
    seo_title: "Cropped Ribbed Tech Tank | GENSWAG",
    seo_description: "Organic ribbed streetwear tank top.",
    variants: [],
    media: [
      { id: "m6", product: "11111111-1111-1111-1111-111111111105", option_value: null, variant: null, media_type: "IMAGE", role: "FRONT", upload_status: "READY", object_key: "seed/tank.jpg", url: "/images/product-hoodie-ash.jpg", content_type: "image/jpeg", alt_text: "Cropped ribbed tank", sort_order: 0, is_primary: true },
    ],
    resolved_size_chart: null,
  },
  {
    id: "11111111-1111-1111-1111-111111111106",
    name: "Apex Low Court Sneaker",
    slug: "apex-low-court-sneaker",
    short_description: "Full-grain leather upper, suede toe guard, and vulcanized cup sole.",
    description: "Low-profile minimalist court silhouette engineered for multi-city mileage with memory-foam footbed.",
    status: "ACTIVE",
    gender: "UNISEX",
    product_type: "Sneaker",
    fit_type: "Regular",
    fabric: "Full-Grain Leather & Suede",
    material_composition: "Upper: Leather/Suede · Sole: 100% Natural Rubber",
    pattern: "Colourblock",
    neck_type: "",
    sleeve_type: "",
    occasion: "Daily Rotation",
    season: "AW26",
    care_instructions: "Wipe with damp cloth. Protect suede before first wear.",
    country_of_origin: "India",
    manufacturer_info: "GENSWAG Footwear Lab, Agra",
    fit_guidance: "Fits true to UK size. Half sizes should size up.",
    brand_name: "GENSWAG",
    brand_slug: "genswag",
    primary_image_url: "/images/apex-low-court-sneaker.jpg",
    hover_image_url: "/images/hero-concrete.jpg",
    color_swatches: [
      { id: "c-bn", value: "Bone / Ink", code: "bone-ink", hex_color: "#E7E1D6", swatch_url: null },
      { id: "c-crb", value: "Carbon", code: "carbon", hex_color: "#18181B", swatch_url: null },
    ],
    available_sizes: ["UK 6", "UK 7", "UK 8", "UK 9", "UK 10", "UK 11"],
    categories: [{ id: "cat-footwear", name: "Footwear", slug: "footwear" }],
    mrp_minor: 599900,
    price_minor: 449900,
    currency: "INR",
    badge: "DROP 01",
    seo_title: "Apex Low Court Sneaker | GENSWAG",
    seo_description: "Full-grain leather low court sneaker.",
    variants: [],
    media: [
      { id: "m7", product: "11111111-1111-1111-1111-111111111106", option_value: null, variant: null, media_type: "IMAGE", role: "SIDE", upload_status: "READY", object_key: "seed/sneaker.jpg", url: "/images/hero-concrete.jpg", content_type: "image/jpeg", alt_text: "Apex Low Court Sneaker", sort_order: 0, is_primary: true },
    ],
    resolved_size_chart: null,
  },
];

export const SLUG_IMAGE_MAP: Record<string, string> = {
  "monolith-280gsm-oversized-tee": "/images/monolith-280gsm-oversized-tee.jpg",
  "boxy-loopback-heavy-hoodie": "/images/boxy-loopback-heavy-hoodie.jpg",
  "studio-acid-wash-graphic-tee": "/images/studio-acid-wash-graphic-tee.jpg",
  "utility-ripstop-cargo-pant": "/images/utility-ripstop-cargo-pant.jpg",
  "apex-low-court-sneaker": "/images/apex-low-court-sneaker.jpg",
  "cropped-ribbed-tech-tank": "/images/cropped-ribbed-tech-tank.jpg",
};

export function resolveProductImage(slug: string, rawUrl: string | null | undefined): string {
  const local = SLUG_IMAGE_MAP[slug];
  if (!rawUrl || rawUrl.startsWith("/media-proxy/") || rawUrl.includes("/seed/")) {
    return local ?? "/images/monolith-280gsm-oversized-tee.jpg";
  }
  return rawUrl;
}

function hydrateProductImages<T extends ProductSummary>(product: T): T {
  const fallback = resolveProductImage(product.slug, product.primary_image_url);
  return {
    ...product,
    primary_image_url: fallback,
    hover_image_url:
      product.hover_image_url && !product.hover_image_url.startsWith("/media-proxy/")
        ? product.hover_image_url
        : fallback,
    media:
      "media" in product && Array.isArray((product as unknown as ProductDetail).media)
        ? (product as unknown as ProductDetail).media.map((m) => ({
            ...m,
            url: resolveProductImage(product.slug, m.url),
          }))
        : undefined,
  } as T;
}

export function convertSeedPrice(priceMinorInr: number, currency: CurrencyCode): number {
  const rates: Record<CurrencyCode, number> = {
    INR: 1,
    USD: 0.012,
    GBP: 0.0095,
    EUR: 0.011,
  };
  return Math.round(priceMinorInr * rates[currency]);
}

export async function fetchProducts(params?: {
  gender?: string;
  category?: string;
  q?: string;
  fit?: string;
  sort?: string;
}): Promise<ProductSummary[]> {
  try {
    const query = new URLSearchParams();
    if (params?.gender) query.set("gender", params.gender);
    if (params?.category) query.set("category", params.category);
    if (params?.q) query.set("q", params.q);
    if (params?.fit) query.set("fit", params.fit);
    if (params?.sort) query.set("sort", params.sort);

    const res = await fetch(`${SERVICE_URLS.catalog}/catalog/products/?${query.toString()}`, {
      next: { revalidate: 30 },
    });
    if (!res.ok) throw new Error("Catalog unreachable");
    const data = (await res.json()) as { results?: ProductSummary[] };
    if (data.results && data.results.length > 0) {
      return data.results.map((item) => hydrateProductImages(item));
    }
  } catch {
    // Graceful fallback when Catalog Service isn't running locally yet.
  }

  return SEED_PRODUCTS.filter((p) => {
    if (params?.gender && p.gender !== params.gender.toUpperCase() && p.gender !== "UNISEX") {
      return false;
    }
    if (params?.category && !p.categories.some((c) => c.slug === params.category)) return false;
    if (params?.fit && p.fit_type.toLowerCase() !== params.fit.toLowerCase()) return false;
    if (params?.q) {
      const q = params.q.toLowerCase();
      return (
        p.name.toLowerCase().includes(q) ||
        p.fabric.toLowerCase().includes(q) ||
        p.product_type.toLowerCase().includes(q)
      );
    }
    return true;
  }).map((item) => hydrateProductImages(item));
}

export async function fetchProductBySlug(slug: string): Promise<ProductDetail | null> {
  try {
    const res = await fetch(`${SERVICE_URLS.catalog}/catalog/products/${slug}/`, {
      next: { revalidate: 30 },
    });
    if (res.ok) {
      const item = (await res.json()) as ProductDetail;
      return hydrateProductImages(item);
    }
  } catch {
    // Fall through to seed lookup for offline UI preview.
  }
  const found = SEED_PRODUCTS.find((p) => p.slug === slug);
  return found ? hydrateProductImages(found) : null;
}
