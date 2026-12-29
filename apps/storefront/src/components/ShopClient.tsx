"use client";

import type { ProductSummary } from "@kinetik/frontend-types";
import { SlidersHorizontal, X } from "lucide-react";
import { useMemo, useState } from "react";
import { ProductCard } from "@/components/ProductCard";

const GENDERS = ["ALL", "MEN", "WOMEN", "UNISEX"];
const FITS = ["Oversized", "Relaxed", "Regular", "Slim"];
const SIZES = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "28", "30", "32", "34", "UK 8", "UK 9"];

export function ShopClient({
  products,
  initialGender = "ALL",
  initialCategory = "",
  initialFit = "",
  initialQuery = "",
}: {
  products: ProductSummary[];
  initialGender?: string;
  initialCategory?: string;
  initialFit?: string;
  initialQuery?: string;
}) {
  const [gender, setGender] = useState(initialGender ? initialGender.toUpperCase() : "ALL");
  const [selectedFits, setSelectedFits] = useState<string[]>(initialFit ? [initialFit] : []);
  const [selectedSizes, setSelectedSizes] = useState<string[]>([]);
  const [category, setCategory] = useState(initialCategory);
  const [search, setSearch] = useState(initialQuery);
  const [sort, setSort] = useState("featured");
  const [drawerOpen, setDrawerOpen] = useState(false);

  const toggle = (list: string[], val: string, setter: (v: string[]) => void) =>
    setter(list.includes(val) ? list.filter((x) => x !== val) : [...list, val]);

  const activeCount =
    (gender !== "ALL" ? 1 : 0) +
    selectedFits.length +
    selectedSizes.length +
    (category ? 1 : 0) +
    (search ? 1 : 0);

  const filtered = useMemo(() => {
    const out = products.filter((p) => {
      if (gender !== "ALL" && p.gender !== gender && p.gender !== "UNISEX") return false;
      if (category && !p.categories.some((c) => c.slug === category)) return false;
      if (selectedFits.length > 0 && !selectedFits.includes(p.fit_type)) return false;
      if (
        selectedSizes.length > 0 &&
        !selectedSizes.some((sz) => p.available_sizes.includes(sz))
      ) {
        return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          p.fabric.toLowerCase().includes(q) ||
          p.product_type.toLowerCase().includes(q)
        );
      }
      return true;
    });

    if (sort === "price_asc") return [...out].sort((a, b) => (a.price_minor ?? 0) - (b.price_minor ?? 0));
    if (sort === "price_desc") return [...out].sort((a, b) => (b.price_minor ?? 0) - (a.price_minor ?? 0));
    if (sort === "name_asc") return [...out].sort((a, b) => a.name.localeCompare(b.name));
    return out;
  }, [products, gender, category, selectedFits, selectedSizes, search, sort]);

  function clearAll() {
    setGender("ALL");
    setSelectedFits([]);
    setSelectedSizes([]);
    setCategory("");
    setSearch("");
  }

  const filterPanel = (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] font-black uppercase tracking-[0.16em]">Gender</p>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {GENDERS.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGender(g)}
              className={`border px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] ${
                gender === g ? "border-[#0E0E10] bg-[#0E0E10] text-white" : "border-black/20 bg-white"
              }`}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="text-[11px] font-black uppercase tracking-[0.16em]">Category</p>
        <div className="mt-2.5 space-y-1.5 text-xs">
          {[
            { label: "All Categories", slug: "" },
            { label: "Oversized Tees", slug: "oversized-tees" },
            { label: "Hoodies & Fleece", slug: "hoodies" },
            { label: "Cargos & Trousers", slug: "cargos-trousers" },
            { label: "Footwear", slug: "footwear" },
          ].map((c) => (
            <button
              key={c.slug}
              type="button"
              onClick={() => setCategory(c.slug)}
              className={`block w-full px-2.5 py-1.5 text-left ${
                category === c.slug ? "bg-[#0E0E10] font-bold text-white" : "hover:bg-black/5"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="text-[11px] font-black uppercase tracking-[0.16em]">Fit</p>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {FITS.map((fit) => (
            <button
              key={fit}
              type="button"
              onClick={() => toggle(selectedFits, fit, setSelectedFits)}
              className={`border px-2.5 py-1 text-[10px] font-bold uppercase ${
                selectedFits.includes(fit)
                  ? "border-[#0E0E10] bg-[#0E0E10] text-white"
                  : "border-black/20 bg-white"
              }`}
            >
              {fit}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="text-[11px] font-black uppercase tracking-[0.16em]">Size</p>
        <div className="mt-2.5 grid grid-cols-4 gap-1.5">
          {SIZES.map((sz) => (
            <button
              key={sz}
              type="button"
              onClick={() => toggle(selectedSizes, sz, setSelectedSizes)}
              className={`border py-1.5 text-[10px] font-bold ${
                selectedSizes.includes(sz)
                  ? "border-[#0E0E10] bg-[#0E0E10] text-white"
                  : "border-black/20 bg-white"
              }`}
            >
              {sz}
            </button>
          ))}
        </div>
      </div>

      {activeCount > 0 ? (
        <button
          type="button"
          onClick={clearAll}
          className="w-full border border-[#E11D2E] py-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#E11D2E] hover:bg-[#E11D2E] hover:text-white"
        >
          Clear All Filters ({activeCount})
        </button>
      ) : null}
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      {/* Header + Pinned Sort/Filter Bar */}
      <div className="flex flex-col gap-4 border-b border-black/10 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#E11D2E]">
            GENSWAG Catalog
          </p>
          <h1 className="mt-1 text-2xl font-black uppercase tracking-tight sm:text-3xl">
            {category ? category.replace("-", " ") : gender === "ALL" ? "All Streetwear" : gender}
          </h1>
          <p className="mt-1 text-xs text-neutral-600">{filtered.length} products</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="inline-flex items-center gap-1.5 border border-[#0E0E10] bg-white px-3.5 py-2 text-[11px] font-bold uppercase tracking-[0.14em] lg:hidden"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Filters {activeCount > 0 ? `(${activeCount})` : ""}
          </button>

          <select
            aria-label="Sort products"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="border border-black/20 bg-white px-3 py-2 text-[11px] font-bold uppercase tracking-[0.12em]"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="name_asc">Name: A to Z</option>
          </select>
        </div>
      </div>

      {/* Main Grid with Desktop Sticky Filter Sidebar */}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <aside className="hidden lg:col-span-3 lg:block">
          <div className="sticky top-28">{filterPanel}</div>
        </aside>

        <div className="lg:col-span-9">
          {filtered.length === 0 ? (
            <div className="border border-black/15 bg-white p-12 text-center">
              <p className="text-sm font-semibold text-neutral-700">No styles match your filters.</p>
              <button
                type="button"
                onClick={clearAll}
                className="mt-4 bg-[#0E0E10] px-5 py-2.5 text-xs font-bold uppercase tracking-[0.14em] text-white"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 md:grid-cols-3">
              {filtered.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile & Tablet Filter Drawer */}
      {drawerOpen ? (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50 lg:hidden">
          <button type="button" className="flex-1" onClick={() => setDrawerOpen(false)} aria-label="Close filter overlay" />
          <div className="flex h-full w-80 max-w-[90vw] flex-col bg-[#F8F7F4] p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-black/10 pb-3">
              <span className="text-xs font-black uppercase tracking-[0.16em]">Filters</span>
              <button type="button" onClick={() => setDrawerOpen(false)} aria-label="Close filters">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 flex-1 overflow-y-auto">{filterPanel}</div>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="mt-4 w-full bg-[#0E0E10] py-3 text-xs font-bold uppercase tracking-[0.14em] text-white"
            >
              Show {filtered.length} Results
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
