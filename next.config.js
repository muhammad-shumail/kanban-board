/** @type {import('next').NextConfig} */
const nextConfig = {
  basePath: "/kanban-board",
  assetPrefix: "/kanban-board",
  trailingSlash: true,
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

  // The app lives under /kanban-board, so send the bare domain there
  async redirects() {
    return [{ source: "/", destination: "/kanban-board/", basePath: false, permanent: false }]
  },
}

module.exports = nextConfig
