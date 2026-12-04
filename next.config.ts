import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  serverExternalPackages: ['kuromoji'],
  outputFileTracingIncludes: { '/': ['./node_modules/kuromoji/dict/*.dat.gz'] },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*.supabase.co',
        pathname: '/storage/v1/object/public/**',
      },
    ],
  },
};

export default nextConfig;
