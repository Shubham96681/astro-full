/**
 * astro-backend (FastAPI) base URL — server-only.
 * Set ASTRONEXT_API_URL in .env.local (never expose via NEXT_PUBLIC_*).
 *
 * When the URL is the public site (astronext.ai / stage), server-side BFF calls
 * use loopback so FastAPI is reached on the same host — same pattern as stage.
 */
const PUBLIC_SITE_HOSTS = new Set(['astronext.ai', 'www.astronext.ai', 'stage.astronext.ai']);

function stripTrailingSlash(url: string): string {
  return url.replace(/\/$/, '');
}

/** Production API subdomain when frontend and FastAPI run on separate hosts. */
const PRODUCTION_API_ORIGIN = 'https://api.astronext.ai';

function internalBackendBase(): string {
  const explicit = process.env.BACKEND_INTERNAL_URL?.trim();
  if (explicit) return stripTrailingSlash(explicit);

  const configured = process.env.ASTRONEXT_API_URL?.trim();
  if (configured && isPublicSiteUrl(configured)) {
    try {
      const host = new URL(configured).hostname.toLowerCase();
      if (host === 'astronext.ai' || host === 'www.astronext.ai') {
        return PRODUCTION_API_ORIGIN;
      }
    } catch {
      /* fall through to loopback */
    }
  }

  const port = process.env.BACKEND_PORT?.trim() || '8000';
  return `http://127.0.0.1:${port}`;
}

function isPublicSiteUrl(url: string): boolean {
  try {
    return PUBLIC_SITE_HOSTS.has(new URL(url).hostname.toLowerCase());
  } catch {
    return false;
  }
}

export function getBackendApiBase(): string {
  const configured = process.env.ASTRONEXT_API_URL?.trim();
  if (!configured) return 'http://localhost:8000';
  if (isPublicSiteUrl(configured)) return internalBackendBase();
  return stripTrailingSlash(configured);
}

/** Payment routes — use local backend with test PayU when PAYMENTS_BACKEND_URL is set. */
export function getPaymentsBackendBase(): string {
  const payments = process.env.PAYMENTS_BACKEND_URL?.trim();
  if (payments) return stripTrailingSlash(payments);
  return getBackendApiBase();
}
