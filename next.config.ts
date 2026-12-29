import type { NextConfig } from 'next';

import { SITE_URL } from './src/lib/site';

const nextConfig: NextConfig = {
  async redirects() {
    return [
      {
        // /api stays reachable on the old host, so a tab still open there can sync offline entries
        source: '/:path((?!api/).*)',
        has: [
          {
            type: 'host',
            value: '(?:www\\.dia-balance\\.app|dia-balance-production\\.up\\.railway\\.app)',
          },
        ],
        destination: `${SITE_URL}/:path`,
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
