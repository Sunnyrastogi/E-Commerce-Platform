"use client";

import { Minus, Plus, RefreshCw, IndianRupee } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { BrandLogo } from "@/components/BrandLogo";
import { InstagramCommunity } from "@/components/InstagramCommunity";

export function Footer() {
  const [whoOpen, setWhoOpen] = useState(false);

  return (
    <div className="mt-16">
      {/* Featured Customers & Creators Instagram Grid */}
      <InstagramCommunity />

      {/* Bold Crimson Brand Ribbon (inspired by reference footer) */}
      <div className="mt-16 bg-[#E11D2E] px-4 py-3 text-center text-sm font-black uppercase tracking-[0.18em] text-white sm:text-base">
        Homegrown Global Athleisure Brand
      </div>

      {/* Community Highlight Strip */}
      <div className="border-b border-black/10 bg-white px-4 py-6 text-center">
        <p className="text-xl font-medium tracking-tight text-[#0E0E10] sm:text-3xl">
          Crafted for <strong className="font-black">Everyday Motion</strong> · India &amp; Worldwide
        </p>
      </div>

      {/* Main Architectural Light-Grey Footer */}
      <footer className="bg-[#ECECEC] text-[#2A2A2E]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
            <div>
              <h3 className="text-xs font-black uppercase tracking-[0.12em] text-[#E11D2E]">
                Need Help
              </h3>
              <ul className="mt-4 space-y-2.5 text-xs font-medium">
                <li><Link href="/info/contact" className="hover:text-[#0E0E10]">Contact Us</Link></li>
                <li><Link href="/orders" className="hover:text-[#0E0E10]">Track Order</Link></li>
                <li><Link href="/info/returns" className="hover:text-[#0E0E10]">Returns &amp; Refunds</Link></li>
                <li><Link href="/info/shipping" className="hover:text-[#0E0E10]">Shipping &amp; FAQs</Link></li>
                <li><Link href="/account" className="hover:text-[#0E0E10]">My Account</Link></li>
              </ul>

              <div className="mt-5 space-y-2.5 text-[11px] font-semibold text-neutral-700">
                <p className="flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full border border-neutral-500">
                    <IndianRupee className="h-3 w-3" />
                  </span>
                  COD Available (India)
                </p>
                <p className="flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full border border-neutral-500">
                    <RefreshCw className="h-3 w-3" />
                  </span>
                  14 Days Easy Returns &amp; Exchanges
                </p>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-black uppercase tracking-[0.12em] text-[#E11D2E]">
                Company
              </h3>
              <ul className="mt-4 space-y-2.5 text-xs font-medium">
                <li><Link href="/info/about" className="hover:text-[#0E0E10]">About GENSWAG</Link></li>
                <li><Link href="/collections" className="hover:text-[#0E0E10]">Drops &amp; Capsules</Link></li>
                <li><Link href="/shop?gender=MEN" className="hover:text-[#0E0E10]">Men&apos;s Athleisure</Link></li>
                <li><Link href="/shop?gender=WOMEN" className="hover:text-[#0E0E10]">Women&apos;s Athleisure</Link></li>
                <li><Link href="/shop?category=footwear" className="hover:text-[#0E0E10]">Footwear Lab</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-black uppercase tracking-[0.12em] text-[#E11D2E]">
                More Info
              </h3>
              <ul className="mt-4 space-y-2.5 text-xs font-medium">
                <li><Link href="/info/terms" className="hover:text-[#0E0E10]">T&amp;C</Link></li>
                <li><Link href="/info/privacy" className="hover:text-[#0E0E10]">Privacy Policy</Link></li>
                <li><Link href="/info/shipping" className="hover:text-[#0E0E10]">International Shipping</Link></li>
                <li><Link href="/search" className="hover:text-[#0E0E10]">Search Catalog</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-black uppercase tracking-[0.12em] text-[#E11D2E]">
                Flagship Hubs
              </h3>
              <ul className="mt-4 space-y-2.5 text-xs font-medium">
                <li>Mumbai · Bandra West</li>
                <li>Bengaluru · Indiranagar</li>
                <li>Delhi NCR · Gurugram</li>
                <li>London · Shoreditch</li>
              </ul>
              <div className="mt-5">
                <BrandLogo tone="dark" size="sm" showTagline />
              </div>
            </div>
          </div>

          {/* App Experience + Social Row */}
          <div className="mt-12 flex flex-col items-center justify-between gap-6 border-t border-black/10 pt-8 md:flex-row">
            <div className="text-center md:text-left">
              <p className="text-[10px] font-black uppercase tracking-[0.16em] text-neutral-700">
                Experience the GENSWAG App (Coming Soon)
              </p>
              <div className="mt-2.5 flex justify-center gap-2 md:justify-start">
                <span className="inline-flex items-center rounded bg-[#0E0E10] px-3.5 py-2 text-[10px] font-bold uppercase tracking-[0.08em] text-white">
                  Google Play
                </span>
                <span className="inline-flex items-center rounded bg-[#0E0E10] px-3.5 py-2 text-[10px] font-bold uppercase tracking-[0.08em] text-white">
                  App Store
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold text-neutral-700">Follow Us:</span>
              {[
                { label: "IG", bg: "bg-[#D62976]", href: "https://instagram.com" },
                { label: "YT", bg: "bg-[#E11D2E]", href: "https://youtube.com" },
                { label: "X", bg: "bg-[#0E0E10]", href: "https://x.com" },
                { label: "FB", bg: "bg-[#1877F2]", href: "https://facebook.com" },
              ].map((soc) => (
                <a
                  key={soc.label}
                  href={soc.href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={soc.label}
                  className={`flex h-9 w-9 items-center justify-center rounded-full text-[10px] font-black text-white transition hover:scale-110 ${soc.bg}`}
                >
                  {soc.label}
                </a>
              ))}
            </div>
          </div>

          {/* Expandable Who We Are Accordion */}
          <div className="mt-8 border border-black/15 bg-white/50">
            <button
              type="button"
              onClick={() => setWhoOpen((o) => !o)}
              className="flex w-full items-center justify-between px-5 py-3.5 text-left text-xs font-black text-[#E11D2E]"
            >
              Who we are
              {whoOpen ? <Minus className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            </button>
            {whoOpen ? (
              <div className="border-t border-black/10 px-5 py-4 text-xs leading-relaxed text-neutral-700">
                GENSWAG is an international Gen-Z athleisure and streetwear label engineered between
                Mumbai and Seoul. We obsess over fabric weight (280GSM tees, 420GSM loopback fleece),
                configurable sizing (XXS–5XL, numeric waist 26–44, UK/US/EU footwear), and transparent
                global shipping across India, US, UK, and Europe.
              </div>
            ) : null}
          </div>

          {/* Bottom Payment & Shipping Partners Bar */}
          <div className="mt-8 flex flex-col items-center justify-between gap-4 border-t border-black/10 pt-6 text-[11px] lg:flex-row">
            <div className="flex flex-wrap items-center justify-center gap-2">
              <span className="font-semibold text-neutral-600">100% Secure Payment:</span>
              {["Razorpay", "UPI", "GPay", "Cards", "Stripe", "Apple Pay", "COD"].map((p) => (
                <span
                  key={p}
                  className="border border-black/15 bg-white px-2.5 py-1 text-[10px] font-bold text-[#0E0E10]"
                >
                  {p}
                </span>
              ))}
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <span className="font-semibold text-neutral-600">Shipping Partners:</span>
              {["Shiprocket", "DHL Express", "FedEx"].map((s) => (
                <span
                  key={s}
                  className="border border-black/15 bg-white px-2.5 py-1 text-[10px] font-bold text-[#0E0E10]"
                >
                  {s}
                </span>
              ))}
            </div>
          </div>

          <p className="mt-6 text-center text-[11px] font-semibold text-neutral-600">
            © GENSWAG 2026–27
          </p>
        </div>
      </footer>
    </div>
  );
}
