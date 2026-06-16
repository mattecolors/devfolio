const RBXCDN_HOSTS = [
  "tr.rbxcdn.com",
  ...Array.from({ length: 10 }, (_, i) => `t${i}.rbxcdn.com`),
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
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
