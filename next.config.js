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

  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          // The portfolio shows this demo in a frame, so allow it and nobody else
          {
            key: "Content-Security-Policy",
            value: "frame-ancestors 'self' https://shumail.vercel.app https://staging-shumail.vercel.app",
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
