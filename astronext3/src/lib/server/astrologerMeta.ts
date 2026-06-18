import { lookupCanonicalTagline } from '@/content/canonicalTaglines';
import { resolveAstrologerFromBackend } from '@/lib/server/resolveAstrologerFromBackend';
import { fetchAstrologerListRows } from '@/lib/server/fetchAstrologerList';
import { canonicalAstrologerSlug } from '@/lib/astrologerSlug';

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
    const name = (row.display_name as string) || (row.name as string) || 'Astrologer';
    const slug = canonicalAstrologerSlug(String(row.slug ?? ''), name);
    return {
      slug,
      name,
      tagline: lookupCanonicalTagline(slug, name) || ((row.tagline as string) ?? ''),
    };
  } catch {
    return null;
  }
}
