import type { MetadataRoute } from 'next';

import { fetchAstrologerListSlugs } from '@/lib/server/astrologerMeta';
import { getDivineStoreProductCatalog } from '@/lib/storeProducts';
import { astrologerDetailPath, divineStoreProductPath, ROUTES } from '@/routes/paths';
import { absoluteUrl } from '@/lib/seo/site';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: absoluteUrl(ROUTES.home), lastModified: now, changeFrequency: 'weekly', priority: 1 },
    { url: absoluteUrl(ROUTES.kundali), lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    { url: absoluteUrl(ROUTES.astrologers), lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    { url: absoluteUrl(ROUTES.astrologersJoin), lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    { url: absoluteUrl(ROUTES.divineStore), lastModified: now, changeFrequency: 'daily', priority: 0.85 },
    { url: absoluteUrl('/privacy'), lastModified: now, changeFrequency: 'yearly', priority: 0.3 },
    { url: absoluteUrl('/terms'), lastModified: now, changeFrequency: 'yearly', priority: 0.3 },
    { url: absoluteUrl('/refund'), lastModified: now, changeFrequency: 'yearly', priority: 0.3 },
    { url: absoluteUrl('/legal/benchmark'), lastModified: now, changeFrequency: 'yearly', priority: 0.2 },
  ];

  const slugs = await fetchAstrologerListSlugs();
  const astrologerRoutes: MetadataRoute.Sitemap = slugs.map((slug) => ({
    url: absoluteUrl(astrologerDetailPath({ slug })),
    lastModified: now,
    changeFrequency: 'weekly',
    priority: 0.75,
  }));

  let productRoutes: MetadataRoute.Sitemap = [];
  try {
    const products = await getDivineStoreProductCatalog();
    productRoutes = products.map((p) => ({
      url: absoluteUrl(divineStoreProductPath(p.id)),
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.7,
    }));
  } catch {
    productRoutes = [];
  }

  return [...staticRoutes, ...astrologerRoutes, ...productRoutes];
}
