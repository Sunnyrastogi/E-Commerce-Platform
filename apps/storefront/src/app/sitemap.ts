import type { MetadataRoute } from "next";
import { SEED_PRODUCTS } from "@/lib/catalog";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://genswag.in";
  const staticRoutes = ["/", "/shop", "/collections", "/search", "/info/about", "/info/shipping", "/info/returns", "/info/privacy", "/info/terms"].map(
    (path) => ({
      url: `${baseUrl}${path}`,
      lastModified: new Date(),
      changeFrequency: "daily" as const,
      priority: path === "/" ? 1 : 0.7,
    })
  );
  const productRoutes = SEED_PRODUCTS.map((p) => ({
    url: `${baseUrl}/products/${p.slug}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: 0.9,
  }));
  return [...staticRoutes, ...productRoutes];
}
