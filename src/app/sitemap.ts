import type { MetadataRoute } from 'next';

import { SITE_URL } from '@/lib/site';

export default function sitemap(): MetadataRoute.Sitemap {
  return ['/', '/request-access', '/about', '/privacy', '/health-data-privacy', '/terms'].map(
    (path) => ({ url: `${SITE_URL}${path}` }),
  );
}
