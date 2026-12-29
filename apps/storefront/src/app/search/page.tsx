"use client";

import { X } from "lucide-react";
import { useState } from "react";
import { ProductCard } from "@/components/ProductCard";
import { SEED_PRODUCTS } from "@/lib/catalog";

const POPULAR = ["Oversized", "Hoodie", "Cargo", "Sneaker", "Cotton", "Graphic"];

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const results = SEED_PRODUCTS.filter((p) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.fabric.toLowerCase().includes(q) ||
      p.fit_type.toLowerCase().includes(q) ||
      p.product_type.toLowerCase().includes(q)
    );
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-black uppercase tracking-tight">Search GENSWAG</h1>
      <div className="relative mt-5 max-w-2xl">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search oversized tees, 420GSM hoodie, ripstop cargo, sneakers..."
          className="w-full border border-[#0E0E10] bg-white px-4 py-3 pr-10 text-sm outline-none"
        />
        {query ? (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label="Clear search"
            className="absolute right-3 top-3 text-neutral-500"
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-neutral-500">
          Popular:
        </span>
        {POPULAR.map((chip) => (
          <button
            key={chip}
            type="button"
            onClick={() => setQuery(chip)}
            className="border border-black/15 bg-white px-2.5 py-1 text-[10px] font-bold uppercase hover:bg-[#0E0E10] hover:text-white"
          >
            {chip}
          </button>
        ))}
      </div>

      <p className="mt-5 text-xs text-neutral-500">{results.length} matches</p>
      <div className="mt-4 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-3">
        {results.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </div>
  );
}
