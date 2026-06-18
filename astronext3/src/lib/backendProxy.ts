/** Parse a FastAPI (or proxy) response body into JSON-safe data for BFF routes. */
export function parseBackendResponse(
  raw: string,
  status: number,
  fallbackDetail: string,
): { data: Record<string, unknown>; status: number } {
  if (!raw.trim()) {
    return { data: {}, status };
  }

  try {
    return { data: JSON.parse(raw) as Record<string, unknown>, status };
  } catch {
    const trimmed = raw.trim();
    const looksLikeHtml =
      trimmed.startsWith('<!DOCTYPE') ||
      trimmed.startsWith('<html') ||
      trimmed.startsWith('<HTML');

    let detail = fallbackDetail;
    if (looksLikeHtml) {
      detail =
        status === 404
          ? 'Backend API not found — set BACKEND_INTERNAL_URL=https://api.astronext.ai on the frontend server.'
          : 'Backend returned an invalid response — check BACKEND_INTERNAL_URL and that FastAPI is running.';
    }

    return { data: { detail }, status: status >= 400 ? status : 502 };
  }
}
