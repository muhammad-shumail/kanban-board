/** @type {import('next').NextConfig} */
const nextConfig = {
  basePath: "/kanban-board",
  assetPrefix: "/kanban-board",
  trailingSlash: true,
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  // Enable standalone output for better deployment
  output: "standalone",

  // Configure headers for reverse proxy
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "X-Frame-Options",
            value: "SAMEORIGIN",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
        ],
      },
    ]
  },

  // Handle rewrites for API routes
  async rewrites() {
    return [
      {
        source: "/kanban-board/api/:path*",
        destination: "/api/:path*",
      },
    ]
  },
}

module.exports = nextConfig
