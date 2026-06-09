import { getBackendApiBase } from '@/lib/backendUrl';

export type AstrologerMeta = {
  slug: string;
  name: string;
  tagline: string;
};

export async function fetchAstrologerListSlugs(): Promise<string[]> {
  try {
    const res = await fetch(
      `${getBackendApiBase()}/api/v1/astrologers?page=1&size=100&status=approved&verified=true`,
      { next: { revalidate: 3600 } },
    );
    if (!res.ok) return [];
    const json = (await res.json()) as { data?: { slug: string }[] };
    return (json.data ?? []).map((row) => row.slug).filter(Boolean);
  } catch {
    return [];
  }
}

export async function fetchAstrologerMeta(param: string): Promise<AstrologerMeta | null> {
  try {
    const res = await fetch(
      `${getBackendApiBase()}/api/v1/astrologers/${encodeURIComponent(param)}`,
      { next: { revalidate: 300 } },
    );
    if (!res.ok) return null;
    const row = (await res.json()) as {
      slug: string;
      display_name?: string;
      name?: string;
      tagline?: string;
    };
    return {
      slug: row.slug,
      name: row.display_name || row.name || 'Astrologer',
      tagline: row.tagline || '',
    };
  } catch {
    return null;
  }
}
