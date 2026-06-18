import type { NextConfig } from 'next';

function backendRewriteBase(): string {
  const explicit = process.env.BACKEND_INTERNAL_URL?.trim();
  if (explicit) return explicit.replace(/\/$/, '');
  const port = process.env.BACKEND_PORT?.trim() || '8000';
  return `http://127.0.0.1:${port}`;
}

const nextConfig: NextConfig = {
  devIndicators: false,
  async redirects() {
    return [{ source: '/favicon.ico', destination: '/brand/favicon-32.png', permanent: false }];
  },
  async rewrites() {
    const backend = backendRewriteBase();
    return [
      {
        source: '/api/v1/:path*',
        destination: `${backend}/api/v1/:path*`,
      },
    ];
  },
  images: {
    unoptimized: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: false,
  },
};

export default nextConfig;
