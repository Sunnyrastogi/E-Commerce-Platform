import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://genswag.in";
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/shop", "/products/", "/collections", "/info/"],
        disallow: ["/checkout", "/account", "/orders", "/cart"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
