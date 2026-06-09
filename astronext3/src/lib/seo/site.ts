/** Site-wide SEO constants and URL helpers */

export const SITE_NAME = 'AstroNext.ai';
export const SITE_LOCALE = 'en_IN';

const DEFAULT_SITE_URL = 'https://www.astronext.ai';

function normalizeOrigin(raw: string): string | null {
  const trimmed = raw.trim().replace(/\/$/, '');
  if (!trimmed) return null;
  try {
    const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    return new URL(withProtocol).origin;
  } catch {
    return null;
  }
}

/** Canonical origin for metadata, sitemap, and JSON-LD */
export function getSiteUrl(): string {
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const envOrigin = fromEnv ? normalizeOrigin(fromEnv) : null;
  if (envOrigin) return envOrigin;

  const vercel = process.env.VERCEL_URL?.trim();
  const vercelOrigin = vercel ? normalizeOrigin(vercel) : null;
  if (vercelOrigin) return vercelOrigin;

  return DEFAULT_SITE_URL;
}

export function absoluteUrl(path: string): string {
  const base = getSiteUrl();
  if (!path || path === '/') return base;
  return `${base}${path.startsWith('/') ? path : `/${path}`}`;
}

/** Default social preview (file-based route: /opengraph-image) */
export const DEFAULT_OG_IMAGE_PATH = '/opengraph-image';

export const NOINDEX_METADATA = {
  robots: {
    index: false,
    follow: false,
    googleBot: { index: false, follow: false },
  },
} as const;
