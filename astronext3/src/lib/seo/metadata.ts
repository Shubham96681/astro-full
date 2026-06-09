import type { Metadata } from 'next';

import { SITE_HEADING } from '@/content/siteCopy';
import { DEFAULT_OG_IMAGE_PATH, SITE_LOCALE, SITE_NAME, absoluteUrl, getSiteUrl } from '@/lib/seo/site';

export type PageSeoInput = {
  title: string;
  description: string;
  path?: string;
  keywords?: string[];
  noIndex?: boolean;
  openGraphType?: 'website' | 'article' | 'profile';
  /** Skip root layout title template (e.g. home page title already includes brand) */
  titleAbsolute?: boolean;
};

/** Shared page metadata (canonical, OG, Twitter) */
export function buildPageMetadata({
  title,
  description,
  path = '/',
  keywords,
  noIndex = false,
  openGraphType = 'website',
  titleAbsolute = false,
}: PageSeoInput): Metadata {
  const canonical = absoluteUrl(path);
  const ogImage = absoluteUrl(DEFAULT_OG_IMAGE_PATH);

  const metadata: Metadata = {
    title: titleAbsolute ? { absolute: title } : title,
    description,
    keywords: keywords?.length ? [...keywords] : undefined,
    alternates: { canonical },
    openGraph: {
      type: openGraphType,
      locale: SITE_LOCALE,
      url: canonical,
      siteName: SITE_NAME,
      title,
      description,
      images: [{ url: ogImage, width: 1200, height: 630, alt: SITE_NAME }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImage],
    },
  };

  if (noIndex) {
    metadata.robots = {
      index: false,
      follow: false,
      googleBot: { index: false, follow: false },
    };
  }

  return metadata;
}

export function rootLayoutMetadata(): Metadata {
  return {
    metadataBase: new URL(getSiteUrl()),
    title: {
      default: `Astronext.ai — ${SITE_HEADING}`,
      template: `%s | Astronext.ai`,
    },
    description:
      "Astronext.ai — India's most trusted platform of astrology. AI Kundli Patra, birth chart analysis, verified astrologers, Divine Store, and home puja booking.",
    openGraph: {
      type: 'website',
      locale: SITE_LOCALE,
      siteName: SITE_NAME,
      images: [{ url: DEFAULT_OG_IMAGE_PATH, width: 1200, height: 630, alt: SITE_NAME }],
    },
    twitter: {
      card: 'summary_large_image',
      site: '@astronext',
    },
  };
}
