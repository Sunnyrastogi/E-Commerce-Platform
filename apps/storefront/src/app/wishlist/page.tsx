"use client";

import { Button } from "@kinetik/ui";
import Link from "next/link";
import { ProductCard } from "@/components/ProductCard";
import { SEED_PRODUCTS } from "@/lib/catalog";
import { useStore } from "@/store/useStore";

export default function WishlistPage() {
  const { wishlist } = useStore();
  const saved = SEED_PRODUCTS.filter((p) => wishlist.includes(p.slug));

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-black uppercase tracking-tight">Wishlist</h1>
      {saved.length === 0 ? (
        <div className="mt-10 border border-black/15 bg-white p-14 text-center">
          <p className="text-sm text-neutral-600">No saved pieces yet.</p>
          <Link href="/shop" className="mt-5 inline-block"><Button>Explore Drops</Button></Link>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-6 lg:grid-cols-3">
          {saved.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      )}
    </div>
  );
}
