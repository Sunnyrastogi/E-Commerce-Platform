import { ShopClient } from "@/components/ShopClient";
import { fetchProducts } from "@/lib/catalog";

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{ gender?: string; category?: string; fit?: string; q?: string }>;
}) {
  const params = await searchParams;
  const products = await fetchProducts();
  return (
    <ShopClient
      products={products}
      initialGender={params.gender}
      initialCategory={params.category}
      initialFit={params.fit}
      initialQuery={params.q}
    />
  );
}
