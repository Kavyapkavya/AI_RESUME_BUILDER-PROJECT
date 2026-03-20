import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },

  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'placehold.co',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'picsum.photos',
        port: '',
        pathname: '/**',
      },
    ],
  },

  async rewrites() {
    return [
      {
        source: '/api/adzuna/:path*',
        destination: 'https://api.adzuna.com/v1/api/:path*',
      },
    ];
  },

  webpack: (config, { isServer }) => {
    // ✅ 1. Fix pdfjs-dist imports for browser builds
    config.resolve.alias = {
      ...(config.resolve.alias || {}),
      'pdfjs-dist/build/pdf': 'pdfjs-dist/build/pdf.mjs',
      'pdfjs-dist/build/pdf.worker': 'pdfjs-dist/build/pdf.worker.mjs',
    };

    // ✅ 2. Prevent 'canvas' module errors on client-side
    config.resolve.fallback = {
      ...(config.resolve.fallback || {}),
      canvas: false,
    };

    // ✅ 3. Ensure pdfjs-dist doesn’t try to bundle server-side
    if (isServer) {
      config.externals = [
        ...(config.externals || []),
        { 'pdfjs-dist': 'commonjs pdfjs-dist' },
      ];
    }

    return config;
  },
};

export default nextConfig;
