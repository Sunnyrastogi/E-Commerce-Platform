import { HomeClient } from "@/components/HomeClient";
import { fetchProducts } from "@/lib/catalog";

export default async function HomePage() {
  const products = await fetchProducts();
  return <HomeClient products={products} />;
}
