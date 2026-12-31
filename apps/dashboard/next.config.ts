import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  cacheComponents: false,
  partialPrefetching: false,
  // Step 14: hide the dev-only Next.js badge (dev server only; builds never show it).
  devIndicators: false,
  // next dev prints the arguments of every server action, which put passwords in the terminal.
  logging: { serverFunctions: false },
  // Goods received and purchase orders are tabs of the Vendors page now.
  async redirects() {
    return [
      { source: '/goods-received', destination: '/vendors?tab=received', permanent: false },
      { source: '/goods-received/new', destination: '/vendors/receipts/new', permanent: false },
      { source: '/purchase-orders', destination: '/vendors?tab=orders', permanent: false },
    ];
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
