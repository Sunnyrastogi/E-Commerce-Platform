import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@kinetik/ui", "@kinetik/frontend-types", "@kinetik/frontend-utils"],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
