import type { MetadataRoute } from 'next';

import { absoluteUrl } from '@/lib/seo/site';

export default function robots(): MetadataRoute.Robots {
  const sitemap = absoluteUrl('/sitemap.xml');

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/api/',
          '/cart',
          '/checkout',
          '/checkout/',
          '/login',
          '/signup',
          '/dashboard',
          '/dashboard/',
          '/astrologers/booking/',
        ],
      },
    ],
    sitemap,
    host: absoluteUrl('/'),
  };
}
