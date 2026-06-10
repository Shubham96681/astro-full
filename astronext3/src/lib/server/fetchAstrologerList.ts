import { getBackendApiBase } from '@/lib/backendUrl';

export type AstrologerListRow = {
  id: string;
  slug: string;
  name?: string;
  display_name?: string;
  tagline?: string;
  [key: string]: unknown;
};

const LIST_QUERY = new URLSearchParams({
  page: '1',
  size: '100',
  status: 'approved',
  verified: 'true',
});

function listUrl(): string {
  return `${getBackendApiBase()}/api/v1/astrologers?${LIST_QUERY}`;
}

/** Shared upstream list — uses Next fetch cache (revalidate 60s). */
export async function fetchAstrologerListRows(): Promise<AstrologerListRow[]> {
  try {
    const res = await fetch(listUrl(), {
      headers: { Accept: 'application/json' },
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return [];
    const json = (await res.json()) as { data?: AstrologerListRow[] };
    return json.data ?? [];
  } catch {
    return [];
  }
}
