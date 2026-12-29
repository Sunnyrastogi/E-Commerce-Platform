"use client";

import type { ProductSummary } from "@kinetik/frontend-types";
import { computeDiscountPercent, formatMoney } from "@kinetik/frontend-utils";
import { Badge } from "@kinetik/ui";
import { Heart, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { convertSeedPrice } from "@/lib/catalog";
import { useStore } from "@/store/useStore";

export function ProductCard({ product }: { product: ProductSummary }) {
  const { currency, wishlist, toggleWishlist, addToCart } = useStore();
  const [hovered, setHovered] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const wishlisted = wishlist.includes(product.slug);

  const mrp = convertSeedPrice(product.mrp_minor ?? 199900, currency);
  const price = convertSeedPrice(product.price_minor ?? 149900, currency);
  const discount = computeDiscountPercent(mrp, price);

  const primaryImg = product.primary_image_url ?? "/images/monolith-280gsm-oversized-tee.jpg";
  const hoverImg = product.hover_image_url ?? primaryImg;

  function quickAdd(size: string) {
    addToCart(
      {
        sku: `${product.slug.slice(0, 6).toUpperCase()}-${size.replace(/\s+/g, "")}`,
        product_slug: product.slug,
        product_name: product.name,
        size_label: size,
        color_name: product.color_swatches[0]?.value ?? "Signature",
        color_hex: product.color_swatches[0]?.hex_color ?? "#111113",
        unit_price_minor: price,
        mrp_minor: mrp,
        quantity: 1,
        image_url: primaryImg,
      },
      true
    );
  }

  return (
    <div
      className="group relative flex flex-col"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#E6E3DD]">
        <Link href={`/products/${product.slug}`} className="block h-full w-full">
          <img
            src={imgFailed ? "/images/monolith-280gsm-oversized-tee.jpg" : hovered ? hoverImg : primaryImg}
            alt={product.name}
            loading="lazy"
            decoding="async"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          />
        </Link>

        {product.badge ? (
          <Badge
            tone={product.badge === "SALE" ? "accent" : "neutral"}
            className="absolute left-2.5 top-2.5 shadow-sm"
          >
            {product.badge}
          </Badge>
        ) : null}

        <button
          type="button"
          onClick={() => toggleWishlist(product.slug)}
          aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
          className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-[#0B0B0D] shadow-sm transition hover:scale-110"
        >
          <Heart className={`h-3.5 w-3.5 ${wishlisted ? "fill-[#E11D2E] text-[#E11D2E]" : ""}`} />
        </button>

        {/* Frictionless Hover Quick-Add Size Bar (Gymshark/Snitch-inspired) */}
        {product.available_sizes.length > 0 ? (
          <div className="absolute inset-x-0 bottom-0 translate-y-full bg-[#0B0B0D]/95 p-2.5 text-white backdrop-blur transition-transform duration-200 group-hover:translate-y-0">
            <p className="mb-1.5 flex items-center justify-center gap-1 text-[9px] font-bold uppercase tracking-[0.16em] text-neutral-300">
              <ShoppingBag className="h-3 w-3" /> Quick Add
            </p>
            <div className="flex flex-wrap justify-center gap-1">
              {product.available_sizes.slice(0, 6).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    quickAdd(sz);
                  }}
                  className="min-w-[30px] border border-white/25 px-1.5 py-1 text-[10px] font-bold uppercase transition hover:border-white hover:bg-white hover:text-[#0B0B0D]"
                >
                  {sz}
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      <div className="mt-3">
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-neutral-500">
          {product.fit_type || product.product_type}
        </p>
        <Link
          href={`/products/${product.slug}`}
          className="mt-0.5 block text-sm font-semibold leading-snug text-[#0B0B0D] transition hover:text-[#E11D2E]"
        >
          {product.name}
        </Link>
      </div>

      <div className="mt-1.5 flex items-center gap-2 text-sm">
        <span className="font-bold text-[#0B0B0D]">{formatMoney(price, currency)}</span>
        {discount > 0 ? (
          <>
            <span className="text-xs text-neutral-400 line-through">{formatMoney(mrp, currency)}</span>
            <span className="text-[11px] font-bold text-[#E11D2E]">{discount}% OFF</span>
          </>
        ) : null}
      </div>

      {product.color_swatches.length > 0 ? (
        <div className="mt-2 flex items-center gap-1.5">
          {product.color_swatches.slice(0, 5).map((sw) => (
            <span
              key={sw.id}
              title={sw.value}
              className="h-3.5 w-3.5 rounded-full border border-black/25"
              style={{ backgroundColor: sw.hex_color || "#111111" }}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
