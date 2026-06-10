import { canonicalAstrologerSlug } from '@/lib/astrologerSlug';

const LEGACY_SLUG_SUFFIX = /^[a-f0-9]{8}$/;

/** `shrikant-53bba0d1` → `shrikant` */
export function astrologerSlugBase(slug: string): string {
  if (!slug.includes('-')) return slug;
  const base = slug.slice(0, slug.lastIndexOf('-'));
  const suffix = slug.slice(slug.lastIndexOf('-') + 1);
  if (base && LEGACY_SLUG_SUFFIX.test(suffix)) return base;
  return slug;
}

type MatchableAstrologer = {
  id: string;
  slug: string;
  name?: string;
  display_name?: string;
};

export function readableAstrologerSlugTitle(param: string): string {
  return astrologerSlugBase(param)
    .split('-')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export function astrologerParamMatches(row: MatchableAstrologer, param: string): boolean {
  if (!param) return false;
  if (row.id === param || row.slug === param) return true;

  const displayName = row.display_name || row.name;
  if (canonicalAstrologerSlug(row.slug, displayName) === param) return true;

  const rowBase = astrologerSlugBase(row.slug);
  const paramBase = astrologerSlugBase(param);
  if (rowBase && rowBase === paramBase) return true;
  if (row.slug.startsWith(`${paramBase}-`)) return true;
  if (param.startsWith(`${rowBase}-`)) return true;

  return false;
}
