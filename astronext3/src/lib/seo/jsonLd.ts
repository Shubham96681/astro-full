import { FAQ_ITEMS, FOOTER_ABOUT, HOME_PAGE_TITLE, SUPPORT_EMAIL } from '@/content/siteCopy';
import type { JgProduct } from '@/content/jgStoreProducts';
import { absoluteUrl, SITE_NAME, getSiteUrl } from '@/lib/seo/site';

export function organizationJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE_NAME,
    url: getSiteUrl(),
    description: FOOTER_ABOUT,
    email: SUPPORT_EMAIL,
  };
}

export function websiteJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    url: getSiteUrl(),
    description: HOME_PAGE_TITLE,
    potentialAction: {
      '@type': 'SearchAction',
      target: `${getSiteUrl()}/astrologers?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };
}

export function faqPageJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ_ITEMS.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.a,
      },
    })),
  };
}

export function productJsonLd(product: JgProduct, path: string) {
  const base: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.desc || product.descLong,
    image: product.image?.startsWith('http') ? product.image : absoluteUrl(product.image),
    sku: String(product.id),
    brand: { '@type': 'Brand', name: product.vendor || SITE_NAME },
    offers: {
      '@type': 'Offer',
      url: absoluteUrl(path),
      priceCurrency: 'INR',
      price: product.price,
      availability: product.inStock
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
    },
  };
  if (product.reviews > 0) {
    base.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: product.rating,
      reviewCount: product.reviews,
    };
  }
  return base;
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}
