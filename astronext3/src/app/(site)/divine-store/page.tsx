import type { Metadata } from 'next';

import JagannathStorePage from '@/components/JagannathStorePage';
import {
  JG_STORE_HERO_SUBTITLE,
  JG_STORE_HERO_TITLE,
  JG_STORE_SECTION_DESC,
} from '@/content/siteCopy';
import { buildPageMetadata } from '@/lib/seo/metadata';
import { getDivineStoreProducts } from '@/lib/storeProducts';
import { ROUTES } from '@/routes/paths';

export const revalidate = 300;

export const metadata: Metadata = buildPageMetadata({
  title: `${JG_STORE_HERO_TITLE} — Divine Store | AstroNext`,
  description: `${JG_STORE_HERO_SUBTITLE} ${JG_STORE_SECTION_DESC}`,
  path: ROUTES.divineStore,
  keywords: ['jagannath store', 'spiritual products', 'rudraksha', 'mahaprasad puri'],
});

export default async function Page() {
  const { products, shopifyWarning } = await getDivineStoreProducts();
  return <JagannathStorePage products={products} shopifyWarning={shopifyWarning} />;
}
