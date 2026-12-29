"use client";

import type { ProductDetail } from "@kinetik/frontend-types";
import { computeDiscountPercent, formatMoney } from "@kinetik/frontend-utils";
import { Badge, Button } from "@kinetik/ui";
import {
  Check,
  ChevronDown,
  Heart,
  MapPin,
  Ruler,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { useEffect, useState } from "react";
import { ProductCard } from "@/components/ProductCard";
import { SizeChartModal } from "@/components/SizeChartModal";
import { SEED_PRODUCTS, convertSeedPrice } from "@/lib/catalog";
import { useStore } from "@/store/useStore";

export function ProductDetailClient({ product }: { product: ProductDetail }) {
  const { currency, addToCart, wishlist, toggleWishlist, recordViewed, recentlyViewed } = useStore();
  const [selectedImage, setSelectedImage] = useState(
    product.media[0]?.url ?? product.primary_image_url ?? "/images/product-tee-obsidian.jpg"
  );
  const [selectedColor, setSelectedColor] = useState(product.color_swatches[0]);
  const [selectedSize, setSelectedSize] = useState(
    product.available_sizes[1] ?? product.available_sizes[0] ?? "M"
  );
  const [zoomed, setZoomed] = useState(false);
  const [showChart, setShowChart] = useState(false);
  const [added, setAdded] = useState(false);
  const [pincode, setPincode] = useState("");
  const [etaMsg, setEtaMsg] = useState<string | null>(null);
  const [openSection, setOpenSection] = useState<string>("details");

  useEffect(() => {
    recordViewed(product.slug);
  }, [product.slug, recordViewed]);

  const mrp = convertSeedPrice(product.mrp_minor ?? 199900, currency);
  const price = convertSeedPrice(product.price_minor ?? 149900, currency);
  const discount = computeDiscountPercent(mrp, price);
  const wishlisted = wishlist.includes(product.slug);

  const matchedSku =
    product.variants.find((v) => v.selections.some((s) => s.value === selectedSize))?.sku ??
    `${product.slug.slice(0, 6).toUpperCase()}-${selectedSize.replace(/\s+/g, "")}`;

  function handleAddToCart() {
    addToCart(
      {
        sku: matchedSku,
        product_slug: product.slug,
        product_name: product.name,
        size_label: selectedSize,
        color_name: selectedColor?.value ?? "Default",
        color_hex: selectedColor?.hex_color ?? "#111111",
        unit_price_minor: price,
        mrp_minor: mrp,
        quantity: 1,
        image_url: selectedImage,
      },
      true
    );
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  }

  async function checkDelivery(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = pincode.trim();
    if (cleaned.length < 5) {
      setEtaMsg("Enter a valid PIN / postal code.");
      return;
    }
    try {
      const res = await fetch("http://127.0.0.1:8009/api/v1/shipping/quote/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          country_code: currency === "INR" ? "IN" : "US",
          subtotal_minor: price,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          options?: Array<{ carrier: string; service_name: string; rate_minor: number; eta: string }>;
        };
        if (data.options && data.options.length > 0) {
          const opt = data.options[0];
          setEtaMsg(
            `${opt.carrier} ${opt.service_name} to ${cleaned} · ${opt.eta} · ${
              opt.rate_minor === 0 ? "FREE" : formatMoney(opt.rate_minor, currency)
            }`
          );
          return;
        }
      }
    } catch {
      // Fallback when shipping-service (:8009) isn't running locally
    }
    setEtaMsg(
      currency === "INR"
        ? `Delivering to ${cleaned} in 2-4 business days via Express Air · COD available.`
        : `International delivery to ${cleaned} in 4-7 business days via DHL Express.`
    );
  }

  const related = SEED_PRODUCTS.filter((p) => p.slug !== product.slug).slice(0, 3);
  const recentItems = SEED_PRODUCTS.filter(
    (p) => recentlyViewed.includes(p.slug) && p.slug !== product.slug
  ).slice(0, 3);

  return (
    <div className="mx-auto max-w-7xl px-4 pb-28 pt-6 sm:px-6 sm:pt-10 lg:px-8 lg:pb-16">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
        {/* Multi-image Gallery with Hover Zoom */}
        <div className="lg:col-span-7">
          <div
            onClick={() => setZoomed((z) => !z)}
            className="relative aspect-[3/4] w-full cursor-zoom-in overflow-hidden bg-[#E5E2DC]"
          >
            <img
              src={selectedImage}
              alt={product.name}
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = "/images/monolith-280gsm-oversized-tee.jpg";
              }}
              className={`h-full w-full object-cover transition-transform duration-300 ${
                zoomed ? "scale-150 cursor-zoom-out" : "hover:scale-105"
              }`}
            />
            <span className="absolute bottom-3 right-3 bg-black/60 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-white">
              {zoomed ? "Tap to reset" : "Tap to zoom"}
            </span>
          </div>
          {product.media.length > 1 ? (
            <div className="mt-3 grid grid-cols-4 gap-2 sm:gap-3">
              {product.media.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setSelectedImage(m.url);
                    setZoomed(false);
                  }}
                  className={`aspect-[3/4] overflow-hidden border-2 ${
                    selectedImage === m.url ? "border-[#0E0E10]" : "border-transparent"
                  }`}
                >
                  <img src={m.url} alt={m.alt_text} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {/* Sticky Purchase Column */}
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-24">
            <div className="flex flex-wrap items-center gap-2">
              {product.badge ? <Badge tone="accent">{product.badge}</Badge> : null}
              <Badge tone="neutral">{product.fit_type || "Standard Fit"}</Badge>
              <span className="ml-auto font-mono text-[10px] text-neutral-500">SKU: {matchedSku}</span>
            </div>

            <h1 className="mt-3 text-2xl font-black uppercase tracking-tight sm:text-3xl">
              {product.name}
            </h1>
            <p className="mt-1.5 text-xs text-neutral-600">{product.short_description}</p>

            <div className="mt-4 flex items-baseline gap-3">
              <span className="text-2xl font-black">{formatMoney(price, currency)}</span>
              {discount > 0 ? (
                <>
                  <span className="text-sm text-neutral-400 line-through">
                    {formatMoney(mrp, currency)}
                  </span>
                  <span className="text-sm font-bold text-[#E11D2E]">{discount}% OFF</span>
                </>
              ) : null}
            </div>
            <p className="mt-1 text-[11px] text-neutral-500">Inclusive of applicable taxes.</p>

            {/* Colour Swatches */}
            {product.color_swatches.length > 0 ? (
              <div className="mt-6">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em]">
                  Colour: <span className="font-normal text-neutral-600">{selectedColor?.value}</span>
                </p>
                <div className="mt-2.5 flex gap-2.5">
                  {product.color_swatches.map((sw) => (
                    <button
                      key={sw.id}
                      type="button"
                      onClick={() => setSelectedColor(sw)}
                      title={sw.value}
                      className={`h-9 w-9 border-2 transition ${
                        selectedColor?.id === sw.id
                          ? "border-[#0E0E10] ring-2 ring-black/20"
                          : "border-black/20"
                      }`}
                      style={{ backgroundColor: sw.hex_color }}
                    />
                  ))}
                </div>
              </div>
            ) : null}

            {/* Size Matrix + Guide Trigger */}
            <div className="mt-6">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em]">Select Size</p>
                {product.resolved_size_chart ? (
                  <button
                    type="button"
                    onClick={() => setShowChart(true)}
                    className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-[0.14em] underline underline-offset-4"
                  >
                    <Ruler className="h-3.5 w-3.5" /> Size Guide
                  </button>
                ) : null}
              </div>
              <div className="mt-2.5 grid grid-cols-5 gap-2 sm:grid-cols-6">
                {product.available_sizes.map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setSelectedSize(size)}
                    className={`border py-2.5 text-xs font-bold uppercase transition ${
                      selectedSize === size
                        ? "border-[#0E0E10] bg-[#0E0E10] text-white"
                        : "border-black/20 bg-white hover:border-[#0E0E10]"
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
              {product.fit_guidance ? (
                <p className="mt-2 text-xs text-neutral-600">{product.fit_guidance}</p>
              ) : null}
              <p className="mt-1.5 text-[11px] font-semibold text-amber-700">
                Fast moving — limited stock in size {selectedSize}.
              </p>
            </div>

            {/* Desktop CTAs */}
            <div className="mt-7 hidden gap-3 sm:flex">
              <Button onClick={handleAddToCart} className="flex-1 py-4">
                {added ? (
                  <>
                    <Check className="h-4 w-4" /> Added to Bag
                  </>
                ) : (
                  "Add to Bag"
                )}
              </Button>
              <Button variant="outline" onClick={() => toggleWishlist(product.slug)} aria-label="Wishlist">
                <Heart className={`h-4 w-4 ${wishlisted ? "fill-[#E11D2E] text-[#E11D2E]" : ""}`} />
              </Button>
            </div>

            {/* PIN / Postal Code Delivery Checker (PUMA-inspired) */}
            <form onSubmit={checkDelivery} className="mt-6 border border-black/15 bg-white p-4">
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em]">
                <MapPin className="h-3.5 w-3.5" /> Check Delivery &amp; COD
              </p>
              <div className="mt-2.5 flex gap-2">
                <input
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                  placeholder={currency === "INR" ? "Enter 6-digit PIN code" : "Enter postal code"}
                  className="flex-1 border border-black/20 px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="bg-[#0E0E10] px-4 py-2 text-[10px] font-bold uppercase tracking-[0.14em] text-white"
                >
                  Check
                </button>
              </div>
              {etaMsg ? <p className="mt-2 text-xs font-medium text-emerald-700">{etaMsg}</p> : null}
            </form>

            {/* Expandable Accordions */}
            <div className="mt-6 divide-y divide-black/10 border-y border-black/10">
              {[
                {
                  key: "details",
                  title: "Description & Fabric",
                  content: (
                    <div className="space-y-2 text-xs leading-relaxed text-neutral-700">
                      <p>{product.description}</p>
                      <p><strong>Material:</strong> {product.material_composition || product.fabric}</p>
                      <p><strong>Care:</strong> {product.care_instructions || "Machine wash cold inside out."}</p>
                    </div>
                  ),
                },
                {
                  key: "origin",
                  title: "Origin & Manufacturer",
                  content: (
                    <div className="space-y-1 text-xs text-neutral-700">
                      <p><strong>Country of Origin:</strong> {product.country_of_origin || "India"}</p>
                      <p><strong>Manufactured by:</strong> {product.manufacturer_info || "GENSWAG Atelier"}</p>
                    </div>
                  ),
                },
                {
                  key: "shipping",
                  title: "Shipping & 14-Day Returns",
                  content: (
                    <div className="space-y-2 text-xs text-neutral-700">
                      <p className="flex items-center gap-2"><Truck className="h-3.5 w-3.5" /> Dispatched within 24 hours across India &amp; globally via DHL/FedEx.</p>
                      <p className="flex items-center gap-2"><ShieldCheck className="h-3.5 w-3.5" /> 14-day hassle-free exchange or refund on unworn items.</p>
                    </div>
                  ),
                },
              ].map((sec) => (
                <div key={sec.key}>
                  <button
                    type="button"
                    onClick={() => setOpenSection(openSection === sec.key ? "" : sec.key)}
                    className="flex w-full items-center justify-between py-4 text-left text-[11px] font-black uppercase tracking-[0.14em]"
                  >
                    {sec.title}
                    <ChevronDown
                      className={`h-4 w-4 transition-transform ${
                        openSection === sec.key ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {openSection === sec.key ? <div className="pb-4">{sec.content}</div> : null}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Complete the Look / Related */}
      <section className="mt-20">
        <h2 className="border-b border-black/10 pb-3 text-xl font-black uppercase tracking-tight">
          Complete the Look
        </h2>
        <div className="mt-6 grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3">
          {related.map((item) => (
            <ProductCard key={item.id} product={item} />
          ))}
        </div>
      </section>

      {recentItems.length > 0 ? (
        <section className="mt-16">
          <h2 className="border-b border-black/10 pb-3 text-xl font-black uppercase tracking-tight">
            Recently Viewed
          </h2>
          <div className="mt-6 grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3">
            {recentItems.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      ) : null}

      {/* Sticky Mobile Bottom Add-to-Bag Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-3 border-t border-black/15 bg-[#F8F7F4]/95 px-4 py-3 backdrop-blur sm:hidden">
        <div>
          <p className="text-sm font-black">{formatMoney(price, currency)}</p>
          <p className="text-[10px] font-semibold uppercase text-neutral-500">Size {selectedSize}</p>
        </div>
        <Button onClick={handleAddToCart} className="flex-1 py-3">
          {added ? "Added!" : "Add to Bag"}
        </Button>
      </div>

      {showChart && product.resolved_size_chart ? (
        <SizeChartModal chart={product.resolved_size_chart} onClose={() => setShowChart(false)} />
      ) : null}
    </div>
  );
}
