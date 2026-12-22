import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  cacheComponents: false,
  partialPrefetching: false,
  // Step 14: hide the dev-only Next.js badge (dev server only; builds never show it).
  devIndicators: false,
  // next dev prints the arguments of every server action, which put passwords in the terminal.
  logging: { serverFunctions: false },
  // Step 18: Purchase orders became Goods received.
  async redirects() {
    return [{ source: '/purchase-orders', destination: '/goods-received', permanent: false }];
  },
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
