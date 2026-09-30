/** @type {import('next').NextConfig} */

const nextConfig = {
  reactStrictMode: true,
  output: "standalone",
  typescript: {
    ignoreBuildErrors: false,
  },
  images: {
    unoptimized: true,
  },
  experimental: {
    optimizePackageImports: [
      "lucide-react",
      "framer-motion",
      "decimal.js",
      "sonner",
      "@radix-ui/react-select",
      "@radix-ui/react-switch",
    ],
  },
  env: {
    NEXT_PUBLIC_API_URL:
      process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1",
    NEXT_PUBLIC_STORE_URL:
      process.env.NEXT_PUBLIC_STORE_URL || "https://neuvante.vercel.app",
  },
};

module.exports = nextConfig;
