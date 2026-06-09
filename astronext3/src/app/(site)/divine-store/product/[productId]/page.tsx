import type { Metadata } from 'next';

import JgProductDetailPage from '@/components/JgProductDetailPage';
import JsonLd from '@/components/seo/JsonLd';
import { breadcrumbJsonLd, productJsonLd } from '@/lib/seo/jsonLd';
import { buildPageMetadata } from '@/lib/seo/metadata';
import { getDivineStoreProductById, getDivineStoreProductCatalog } from '@/lib/storeProducts';
import { divineStoreProductPath, parseRouteId, ROUTES } from '@/routes/paths';

type Props = {
  params: Promise<{ productId: string }>;
};

export const revalidate = 300;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { productId: productIdParam } = await params;
  const productId = parseRouteId(productIdParam);
  const product = productId ? await getDivineStoreProductById(productId) : null;

  if (!product) {
    return buildPageMetadata({
      title: 'Product Not Found',
      description: 'This Divine Store product could not be found.',
      path: ROUTES.divineStore,
      noIndex: true,
    });
  }

  const path = divineStoreProductPath(product.id);
  return buildPageMetadata({
    title: `${product.name} — Divine Store`,
    description: product.desc || product.descLong,
    path,
    keywords: [product.category, product.name, 'spiritual products', 'astronext store'],
  });
}

export default async function Page({ params }: Props) {
  const { productId: productIdParam } = await params;
  const productId = parseRouteId(productIdParam);
  const [product, catalog] = await Promise.all([
    productId ? getDivineStoreProductById(productId) : Promise.resolve(null),
    getDivineStoreProductCatalog(),
  ]);

  const path = product ? divineStoreProductPath(product.id) : ROUTES.divineStore;

  return (
    <>
      {product ? (
        <JsonLd
          data={[
            productJsonLd(product, path),
            breadcrumbJsonLd([
              { name: 'Home', path: ROUTES.home },
              { name: 'Divine Store', path: ROUTES.divineStore },
              { name: product.name, path },
            ]),
          ]}
        />
      ) : null}
      <JgProductDetailPage product={product} catalog={catalog} />
    </>
  );
}
