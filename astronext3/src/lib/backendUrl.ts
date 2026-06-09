/**
 * astro-backend (FastAPI) base URL — server-only.
 * Set ASTRONEXT_API_URL in .env.local (never expose via NEXT_PUBLIC_*).
 */
export function getBackendApiBase(): string {
  return process.env.ASTRONEXT_API_URL ?? 'http://localhost:8000';
}
