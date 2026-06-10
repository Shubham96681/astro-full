import { resolveAstrologerFromBackend } from '@/lib/server/resolveAstrologerFromBackend';
import { fetchAstrologerListRows } from '@/lib/server/fetchAstrologerList';

export type AstrologerMeta = {
  slug: string;
  name: string;
  tagline: string;
};

export async function fetchAstrologerListSlugs(): Promise<string[]> {
  const rows = await fetchAstrologerListRows();
  return rows.map((row) => row.slug).filter(Boolean);
}

export async function fetchAstrologerMeta(param: string): Promise<AstrologerMeta | null> {
  try {
    const row = await resolveAstrologerFromBackend(param, { next: { revalidate: 300 } });
    if (!row) return null;
    return {
      slug: row.slug,
      name: (row.display_name as string) || (row.name as string) || 'Astrologer',
      tagline: (row.tagline as string) || '',
    };
  } catch {
    return null;
  }
}
