import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  cacheComponents: false,
  partialPrefetching: false,
  // Step 14: hide the dev-only Next.js badge (dev server only; builds never show it).
  devIndicators: false,
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
};

export default nextConfig;
