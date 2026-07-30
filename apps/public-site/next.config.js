/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@clinic-saas/shared-types'],
  // Proxy /api/* -> backend NestJS. Dipakai apps/public-site/app/blog/page.tsx (BlogKlinik
  // admin, apiRequest() hard-code base "/api") supaya nggak perlu ubah kode FE-nya buat manggil
  // NEXT_PUBLIC_API_URL langsung — rewrite ini jalan di server Next.js, jadi browser tetap
  // request same-origin (gak butuh CORS di backend).
  async rewrites() {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';
    return [{ source: '/api/:path*', destination: `${apiUrl}/:path*` }];
  },
};

module.exports = nextConfig;
