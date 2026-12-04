import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // The "Add product" form sends a photo (5 MB max) and a .glb model (20 MB max) in one request.
    serverActions: { bodySizeLimit: "26mb" },
    // /dashboard runs through proxy.ts, which buffers request bodies up to this size.
    proxyClientMaxBodySize: "26mb",
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
