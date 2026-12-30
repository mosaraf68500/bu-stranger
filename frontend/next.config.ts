import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'standalone',
  // The repo root has its own package.json (dev scripts); keep tracing scoped to this app.
  outputFileTracingRoot: process.cwd(),
  cacheComponents: true,
  partialPrefetching: true,
  // Native Skia binary used to render share cards; must not be bundled.
  serverExternalPackages: ['@napi-rs/canvas'],
  // Card fonts, illustrations and the BU logo are read from disk at runtime; make sure they ship with the standalone server.
  outputFileTracingIncludes: {
    '/api/recap/[id]/image': ['./assets/**/*'],
  },
  poweredByHeader: false,
  // `npm run dev:lan` sets this so phones on the same Wi-Fi can load dev assets.
  allowedDevOrigins: process.env.LAN_HOST ? [process.env.LAN_HOST] : [],
  turbopack: {
    root: process.cwd(),
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
};

export default nextConfig;
