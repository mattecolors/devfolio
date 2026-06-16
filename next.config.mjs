/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "**.rbxcdn.com" },
      { protocol: "https", hostname: "**.roblox.com" },
      { protocol: "https", hostname: "thumbnails.roblox.com" },
    ],
  },
};

export default nextConfig;
