"use client";

import type { ProductSummary } from "@kinetik/frontend-types";
import { Button } from "@kinetik/ui";
import { ArrowRight, Globe, RefreshCw, ShieldCheck, Sparkles, Truck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { ProductCard } from "@/components/ProductCard";

const STORY_TILES = [
  { label: "Oversized", href: "/shop?category=oversized-tees", img: "/images/monolith-280gsm-oversized-tee.jpg" },
  { label: "Hoodies", href: "/shop?category=hoodies", img: "/images/boxy-loopback-heavy-hoodie.jpg" },
  { label: "Graphics", href: "/shop?q=graphic", img: "/images/studio-acid-wash-graphic-tee.jpg" },
  { label: "Women", href: "/shop?gender=WOMEN", img: "/images/cropped-ribbed-tech-tank.jpg" },
  { label: "Cargos", href: "/shop?category=cargos-trousers", img: "/images/utility-ripstop-cargo-pant.jpg" },
  { label: "Sneakers", href: "/shop?category=footwear", img: "/images/apex-low-court-sneaker.jpg" },
];

const MARQUEE_ITEMS = [
  "COMFORT IS THE FLEX",
  "280GSM COMBED COTTON",
  "420GSM FRENCH TERRY",
  "XXS TO 5XL INCLUSIVE SIZING",
  "BUILT FOR INDIA · WORN WORLDWIDE",
  "14-DAY HASSLE-FREE EXCHANGES",
];

const TABS = ["All Drops", "Bestsellers", "New Arrivals", "Men", "Women"] as const;

export function HomeClient({ products }: { products: ProductSummary[] }) {
  const [activeTab, setActiveTab] = useState<(typeof TABS)[number]>("All Drops");
  const [email, setEmail] = useState("");
  const [joined, setJoined] = useState(false);

  const visibleProducts = products.filter((p) => {
    if (activeTab === "All Drops") return true;
    if (activeTab === "Bestsellers") return p.badge === "BESTSELLER" || p.badge === "LIMITED";
    if (activeTab === "New Arrivals")
      return p.badge === "NEW DROP" || p.badge === "NEW" || p.badge === "DROP 01";
    if (activeTab === "Men") return p.gender === "MEN" || p.gender === "UNISEX";
    if (activeTab === "Women") return p.gender === "WOMEN" || p.gender === "UNISEX";
    return true;
  });

  return (
    <div>
      {/* Mobile-First Category Story Strip */}
      <section className="border-b border-black/10 bg-white lg:hidden">
        <div className="no-scrollbar flex gap-3 overflow-x-auto px-4 py-3.5">
          {STORY_TILES.map((tile) => (
            <Link key={tile.label} href={tile.href} className="flex shrink-0 flex-col items-center gap-1.5">
              <div className="h-16 w-16 overflow-hidden rounded-full border-2 border-[#0B0B0D] p-[2px]">
                <img src={tile.img} alt={tile.label} className="h-full w-full rounded-full object-cover" />
              </div>
              <span className="max-w-[70px] truncate text-[10px] font-bold uppercase tracking-[0.06em]">
                {tile.label}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Flagship Editorial Hero */}
      <section className="relative h-[78vh] min-h-[520px] w-full overflow-hidden bg-[#0B0B0D] sm:h-[84vh]">
        <img
          src="/images/hero-concrete.jpg"
          alt="GENSWAG Comfort Is The Flex Campaign"
          className="h-full w-full object-cover opacity-80"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0D]/92 via-[#0B0B0D]/30 to-[#0B0B0D]/15" />

        <div className="absolute inset-x-0 bottom-0 mx-auto max-w-7xl px-4 pb-12 sm:px-6 sm:pb-16 lg:px-8">
          <div className="inline-flex items-center gap-1.5 bg-[#E11D2E] px-3 py-1 text-[10px] font-black uppercase tracking-[0.22em] text-white">
            <Sparkles className="h-3 w-3" /> AW26 · Drop 01 · Live Now
          </div>

          <h1 className="font-display mt-4 max-w-4xl text-4xl font-bold uppercase leading-[0.9] tracking-[-0.02em] text-[#F8F7F4] sm:text-6xl lg:text-[78px]">
            Comfort Is
            <br />
            The <span className="text-[#E11D2E] italic">Flex.</span>
          </h1>

          <p className="mt-4 max-w-xl text-xs leading-relaxed text-neutral-200 sm:text-base">
            Heavyweight athleisure engineered to feel effortless. Tailored for real movement,
            crafted for India, shipped worldwide.
          </p>

          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/shop">
              <Button variant="secondary" className="px-7 py-3.5">
                Shop the Drop <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
            <Link href="/shop?gender=MEN">
              <Button variant="outline" className="border-white/80 text-white hover:bg-white hover:text-[#0B0B0D]">
                Men
              </Button>
            </Link>
            <Link href="/shop?gender=WOMEN">
              <Button variant="outline" className="border-white/80 text-white hover:bg-white hover:text-[#0B0B0D]">
                Women
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Kinetic Brand DNA Marquee Ticker */}
      <div className="overflow-hidden border-y border-black/15 bg-[#0B0B0D] py-3 text-[#F8F7F4]">
        <div className="animate-marquee gap-10 whitespace-nowrap text-[11px] font-bold uppercase tracking-[0.22em]">
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
            <span key={idx} className="inline-flex items-center gap-10">
              <span>{item}</span>
              <span className="h-1.5 w-1.5 rotate-45 bg-[#E11D2E]" />
            </span>
          ))}
        </div>
      </div>

      {/* Asymmetrical Editorial Trio */}
      <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 sm:pt-16 lg:px-8">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
          <Link
            href="/shop?category=oversized-tees"
            className="group relative aspect-[4/5] overflow-hidden bg-[#E6E3DD] md:col-span-7 md:aspect-[16/11]"
          >
            <img
              src="/images/monolith-280gsm-oversized-tee.jpg"
              alt="280GSM Oversized Tees"
              className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">
              <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#E11D2E]">
                Signature Block
              </p>
              <h2 className="font-display mt-1.5 text-3xl font-bold uppercase tracking-tight text-white sm:text-4xl">
                Move Loud. Drape Clean.
              </h2>
              <p className="mt-1 text-xs text-neutral-300">280GSM enzyme-washed combed cotton tees.</p>
              <span className="mt-4 inline-flex items-center gap-1.5 border-b-2 border-white pb-0.5 text-[11px] font-bold uppercase tracking-[0.16em] text-white">
                Explore Tees <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </Link>

          <Link
            href="/shop?category=hoodies"
            className="group relative aspect-[4/5] overflow-hidden bg-[#E6E3DD] md:col-span-5 md:aspect-auto"
          >
            <img
              src="/images/boxy-loopback-heavy-hoodie.jpg"
              alt="420GSM Boxy Hoodies"
              className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">
              <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#E11D2E]">
                Fleece Lab
              </p>
              <h2 className="font-display mt-1.5 text-2xl font-bold uppercase tracking-tight text-white sm:text-3xl">
                Secure The Fleece.
              </h2>
              <p className="mt-1 text-xs text-neutral-300">420GSM French terry · Zero-drawstring hood.</p>
              <span className="mt-4 inline-flex items-center gap-1.5 border-b-2 border-white pb-0.5 text-[11px] font-bold uppercase tracking-[0.16em] text-white">
                Shop Hoodies <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </Link>
        </div>
      </section>

      {/* Interactive Tabbed Drop Lineup */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 sm:pt-20 lg:px-8">
        <div className="flex flex-col gap-4 border-b border-black/10 pb-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#E11D2E]">
              Most Wanted
            </p>
            <h2 className="font-display mt-1 text-2xl font-bold uppercase tracking-tight sm:text-4xl">
              Own Your Daily Rotation
            </h2>
          </div>

          <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
            {TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`shrink-0 border px-3.5 py-2 text-[10px] font-bold uppercase tracking-[0.14em] transition ${
                  activeTab === tab
                    ? "border-[#0B0B0D] bg-[#0B0B0D] text-white"
                    : "border-black/15 bg-white text-neutral-700 hover:border-[#0B0B0D]"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-x-3 gap-y-9 sm:gap-x-5 lg:grid-cols-3 lg:gap-x-6">
          {(visibleProducts.length > 0 ? visibleProducts : products).map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>

        <div className="mt-12 text-center">
          <Link href="/shop">
            <Button variant="outline" className="px-10 py-4">
              View All Styles
            </Button>
          </Link>
        </div>
      </section>

      {/* Editorial Manifesto + Shop by Fit */}
      <section className="mx-auto mt-20 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 overflow-hidden border border-black/15 bg-[#0B0B0D] text-[#F8F7F4] lg:grid-cols-12">
          <div className="flex flex-col justify-center p-8 sm:p-12 lg:col-span-5">
            <p className="text-[10px] font-bold uppercase tracking-[0.26em] text-[#E11D2E]">
              Engineered Fit Philosophy
            </p>
            <h2 className="font-display mt-3 text-3xl font-bold uppercase leading-[0.95] sm:text-4xl">
              Style That Moves With You.
            </h2>
            <p className="mt-4 text-xs leading-relaxed text-neutral-300">
              Every silhouette is wear-tested for humid Mumbai commutes, late-night city flights,
              and weekend studio runs — with real IN/CM charts and XXS to 5XL inclusive sizing.
            </p>
            <div className="mt-7 grid grid-cols-2 gap-2.5">
              {["Oversized", "Relaxed", "Regular", "Slim"].map((fit) => (
                <Link
                  key={fit}
                  href={`/shop?fit=${fit}`}
                  className="flex items-center justify-between border border-white/20 px-3.5 py-2.5 text-xs font-bold uppercase tracking-[0.1em] transition hover:border-[#E11D2E] hover:bg-[#E11D2E]"
                >
                  {fit} <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 lg:col-span-7">
            <img
              src="/images/utility-ripstop-cargo-pant.jpg"
              alt="Utility ripstop cargos"
              className="h-full min-h-[260px] w-full object-cover"
            />
            <img
              src="/images/apex-low-court-sneaker.jpg"
              alt="Apex low court sneakers"
              className="h-full min-h-[260px] w-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Conversion Trust Strip */}
      <section className="mx-auto mt-14 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-4 border border-black/10 bg-white p-6 md:grid-cols-4 md:p-8">
          <div className="flex items-start gap-3">
            <Truck className="mt-0.5 h-5 w-5 shrink-0 text-[#E11D2E]" />
            <div>
              <p className="text-xs font-black uppercase">Free Express Ship</p>
              <p className="mt-0.5 text-[11px] text-neutral-600">Over ₹1,999 in India</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <RefreshCw className="mt-0.5 h-5 w-5 shrink-0 text-[#E11D2E]" />
            <div>
              <p className="text-xs font-black uppercase">14-Day Exchange</p>
              <p className="mt-0.5 text-[11px] text-neutral-600">Easy door-step swaps</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Globe className="mt-0.5 h-5 w-5 shrink-0 text-[#E11D2E]" />
            <div>
              <p className="text-xs font-black uppercase">Global Shipping</p>
              <p className="mt-0.5 text-[11px] text-neutral-600">US, UK, EU via DHL/FedEx</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#E11D2E]" />
            <div>
              <p className="text-xs font-black uppercase">Secure Checkout</p>
              <p className="mt-0.5 text-[11px] text-neutral-600">Razorpay UPI · Stripe</p>
            </div>
          </div>
        </div>
      </section>

      {/* GENSWAG Club Drop Access */}
      <section className="mx-auto mt-16 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden bg-[#0B0B0D] px-6 py-12 text-center text-[#F8F7F4] sm:px-10 sm:py-16">
          <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-[#E11D2E]">
            GENSWAG Club · Private Access
          </p>
          <h2 className="font-display mt-2 text-2xl font-bold uppercase tracking-tight sm:text-4xl">
            Claim 10% Off Your First Fit
          </h2>
          <p className="mx-auto mt-2 max-w-md text-xs text-neutral-400">
            First dibs on limited capsules, secret restocks, and instant code{" "}
            <strong className="font-mono text-white">DROP10</strong> at checkout.
          </p>
          {joined ? (
            <p className="mt-6 text-sm font-bold text-emerald-400">
              Welcome to the Club! Use code <span className="font-mono underline">DROP10</span>.
            </p>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (email.includes("@")) setJoined(true);
              }}
              className="mx-auto mt-6 flex max-w-md flex-col gap-2 sm:flex-row"
            >
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email address"
                className="flex-1 bg-white px-4 py-3 text-sm text-[#0B0B0D] outline-none"
              />
              <Button type="submit" variant="secondary" className="px-7 py-3">
                Join Now
              </Button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
