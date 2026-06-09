import type { Metadata } from 'next';

import HomePage from '@/components/HomePage';
import JsonLd from '@/components/seo/JsonLd';
import {
  HOME_PAGE_DESCRIPTION,
  HOME_PAGE_KEYWORDS,
  HOME_PAGE_TITLE,
} from '@/content/siteCopy';
import { faqPageJsonLd, organizationJsonLd, websiteJsonLd } from '@/lib/seo/jsonLd';
import { buildPageMetadata } from '@/lib/seo/metadata';
import { getDivineStoreProducts } from '@/lib/storeProducts';

export const revalidate = 300;

export const metadata: Metadata = buildPageMetadata({
  title: HOME_PAGE_TITLE,
  description: HOME_PAGE_DESCRIPTION,
  path: '/',
  keywords: [...HOME_PAGE_KEYWORDS],
  titleAbsolute: true,
});

export default async function Page() {
  const { products } = await getDivineStoreProducts();
  return (
    <>
      <JsonLd data={[organizationJsonLd(), websiteJsonLd(), faqPageJsonLd()]} />
      <HomePage products={products} />
    </>
  );
}
