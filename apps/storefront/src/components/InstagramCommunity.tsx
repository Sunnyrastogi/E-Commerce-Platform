"use client";

import { ExternalLink, Heart, Instagram, MapPin, ShoppingBag, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

interface IgPost {
  id: string;
  handle: string;
  city: string;
  likes: string;
  badge: string;
  caption: string;
  img: string;
  productName: string;
  productHref: string;
  profileUrl: string;
}

const IG_POSTS: IgPost[] = [
  {
    id: "ig1",
    handle: "@arjun.moves",
    city: "Mumbai",
    likes: "2.4k",
    badge: "FEATURED",
    caption: "Morning espresso run in the 420GSM Boxy Hoodie + Utility Cargos. Zero sag after 10 washes.",
    img: "/images/ig-community-1.jpg",
    productName: "Boxy Loopback 420GSM Hoodie",
    productHref: "/products/boxy-loopback-heavy-hoodie",
    profileUrl: "https://instagram.com/arjun.moves",
  },
  {
    id: "ig2",
    handle: "@meera.kicks",
    city: "Delhi NCR",
    likes: "3.1k",
    badge: "CREATOR",
    caption: "Golden hour athleisure rotation. The ribbed tank holds shape from gym to dinner.",
    img: "/images/ig-community-2.jpg",
    productName: "Cropped Ribbed Tech Tank",
    productHref: "/products/cropped-ribbed-tech-tank",
    profileUrl: "https://instagram.com/meera.kicks",
  },
  {
    id: "ig3",
    handle: "@dev.streetfit",
    city: "London",
    likes: "1.8k",
    badge: "STYLE DROP",
    caption: "Bone / Ink Apex Lows paired with clean studio neutrals. Daily rotation sorted.",
    img: "/images/ig-community-3.jpg",
    productName: "Apex Low Court Sneaker",
    productHref: "/products/apex-low-court-sneaker",
    profileUrl: "https://instagram.com/dev.streetfit",
  },
  {
    id: "ig4",
    handle: "@genswag.club",
    city: "Mumbai",
    likes: "5.6k",
    badge: "COMMUNITY",
    caption: "Concrete plaza session with the crew. Tag #GENSWAGFIT after your delivery to get featured!",
    img: "/images/ig-community-4.jpg",
    productName: "Monolith 280GSM Oversized Tee",
    productHref: "/products/monolith-280gsm-oversized-tee",
    profileUrl: "https://instagram.com/genswag.club",
  },
  {
    id: "ig5",
    handle: "@rohan.metrofit",
    city: "Hyderabad",
    likes: "2.9k",
    badge: "STREET PIC",
    caption: "Metro steps OOTD. That 280GSM drop-shoulder boxy drape hits completely different.",
    img: "/images/ig-community-5.jpg",
    productName: "Monolith 280GSM Oversized Tee",
    productHref: "/products/monolith-280gsm-oversized-tee",
    profileUrl: "https://instagram.com/rohan.metrofit",
  },
  {
    id: "ig6",
    handle: "@tanya.matcha",
    city: "Bengaluru",
    likes: "4.2k",
    badge: "CREATOR",
    caption: "Iced matcha + Indiranagar mornings in the softest ash-grey fleece hoodie I own.",
    img: "/images/ig-community-6.jpg",
    productName: "Boxy Loopback 420GSM Hoodie",
    productHref: "/products/boxy-loopback-heavy-hoodie",
    profileUrl: "https://instagram.com/tanya.matcha",
  },
  {
    id: "ig7",
    handle: "@kabir.drops",
    city: "Pune",
    likes: "1.5k",
    badge: "NEW DROP",
    caption: "Acid-wash charcoal tone looks even sharper under natural daylight. Instant favorite.",
    img: "/images/ig-community-7.jpg",
    productName: "Studio Acid-Wash Graphic Tee",
    productHref: "/products/studio-acid-wash-graphic-tee",
    profileUrl: "https://instagram.com/kabir.drops",
  },
  {
    id: "ig8",
    handle: "@siddharth.wear",
    city: "Chandigarh",
    likes: "2.2k",
    badge: "FIT CHECK",
    caption: "Utility ripstop cargos feel breathable all day with clean cinched cuffs.",
    img: "/images/ig-community-8.jpg",
    productName: "Utility Ripstop Cargo Pant",
    productHref: "/products/utility-ripstop-cargo-pant",
    profileUrl: "https://instagram.com/siddharth.wear",
  },
];

export function InstagramCommunity() {
  const [active, setActive] = useState<IgPost | null>(null);

  return (
    <section className="mx-auto mt-20 max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="flex flex-col items-start justify-between gap-4 border-b border-black/10 pb-5 sm:flex-row sm:items-end">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.2em] text-[#E11D2E]">
            <Instagram className="h-3.5 w-3.5" /> Spotted on Instagram
          </p>
          <h2 className="font-display mt-1.5 text-2xl font-bold uppercase tracking-tight sm:text-3xl">
            Worn by Creators &amp; You
          </h2>
          <p className="mt-1 text-xs text-neutral-600">
            Sample community showcase — tag <strong>@genswag.club</strong> or{" "}
            <strong>#GENSWAGFIT</strong> after your order to get featured here.
          </p>
        </div>
        <a
          href="https://instagram.com/genswag.club"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 border border-[#0E0E10] bg-white px-4 py-2 text-[10px] font-bold uppercase tracking-[0.14em] transition hover:bg-[#0E0E10] hover:text-white"
        >
          <Instagram className="h-3.5 w-3.5" /> Follow @genswag.club
        </a>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        {IG_POSTS.map((post) => (
          <button
            key={post.id}
            type="button"
            onClick={() => setActive(post)}
            className="group relative aspect-square overflow-hidden bg-[#E5E2DC] text-left"
          >
            <img
              src={post.img}
              alt={`${post.handle} wearing ${post.productName}`}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent opacity-85 transition group-hover:opacity-100" />
            <span className="absolute left-2.5 top-2.5 bg-white/95 px-2 py-0.5 text-[9px] font-black uppercase tracking-[0.12em] text-[#0E0E10]">
              {post.badge}
            </span>
            <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-bold text-white">
              <Heart className="h-2.5 w-2.5 fill-[#E11D2E] text-[#E11D2E]" /> {post.likes}
            </span>
            <div className="absolute inset-x-0 bottom-0 p-3 text-white">
              <p className="flex items-center gap-1 text-xs font-bold">
                <Instagram className="h-3 w-3 shrink-0" />
                <span className="truncate">{post.handle}</span>
              </p>
              <p className="mt-0.5 flex items-center gap-1 text-[10px] text-neutral-300">
                <MapPin className="h-2.5 w-2.5 shrink-0" /> {post.city}
              </p>
            </div>
          </button>
        ))}
      </div>

      {/* Shoppable Lightbox */}
      {active ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="grid w-full max-w-2xl grid-cols-1 overflow-hidden bg-white shadow-2xl sm:grid-cols-2">
            <div className="aspect-square bg-[#E5E2DC]">
              <img src={active.img} alt={active.handle} className="h-full w-full object-cover" />
            </div>
            <div className="flex flex-col justify-between p-6">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <a
                    href={active.profileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-black hover:text-[#E11D2E]"
                  >
                    <Instagram className="h-4 w-4 text-[#E11D2E]" />
                    {active.handle}
                    <ExternalLink className="h-3 w-3 opacity-60" />
                  </a>
                  <button type="button" onClick={() => setActive(null)} aria-label="Close post">
                    <X className="h-5 w-5" />
                  </button>
                </div>
                <p className="mt-1 flex items-center gap-1 text-[11px] text-neutral-500">
                  <MapPin className="h-3 w-3" /> {active.city} · {active.likes} likes
                </p>
                <p className="mt-4 text-xs leading-relaxed text-neutral-700">{active.caption}</p>
                <p className="mt-3 text-[10px] font-bold uppercase tracking-[0.14em] text-[#E11D2E]">
                  #GENSWAGFIT · Sample Community Post
                </p>
              </div>
              <div className="mt-6 border-t border-black/10 pt-4">
                <p className="text-[10px] font-bold uppercase text-neutral-500">Featured Piece</p>
                <p className="mt-0.5 text-sm font-black">{active.productName}</p>
                <Link
                  href={active.productHref}
                  onClick={() => setActive(null)}
                  className="mt-3 inline-flex w-full items-center justify-center gap-2 bg-[#0E0E10] py-3 text-xs font-bold uppercase tracking-[0.14em] text-white hover:bg-[#E11D2E]"
                >
                  <ShoppingBag className="h-3.5 w-3.5" /> Shop This Look
                </Link>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
