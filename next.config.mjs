const RBXCDN_HOSTS = [
  "tr.rbxcdn.com",
  ...Array.from({ length: 10 }, (_, i) => `t${i}.rbxcdn.com`),
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  outputFileTracingIncludes: {
    "/api/og/[slug]": ["./assets/fonts/**", "./node_modules/next/dist/compiled/@vercel/og/**"],
    "/opengraph-image": ["./assets/fonts/**", "./node_modules/next/dist/compiled/@vercel/og/**"],
  },
  images: {
    // Roblox thumbnails rarely change — long TTL cuts repeat transformations.
    minimumCacheTTL: 2678400,
    formats: ["image/webp"],
    qualities: [75],
    deviceSizes: [96, 150, 200, 380, 512],
    imageSizes: [40, 48, 56, 96, 150, 200],
    remotePatterns: [
      { protocol: "https", hostname: "**.rbxcdn.com" },
      { protocol: "https", hostname: "**.roblox.com" },
      { protocol: "https", hostname: "thumbnails.roblox.com" },
      ...RBXCDN_HOSTS.map((hostname) => ({
        protocol: "https",
        hostname,
      })),
    ],
  },
};

export default nextConfig;
