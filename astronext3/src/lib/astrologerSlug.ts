/** Public profile slug — readable name + short unique suffix. */

export function slugifyAstrologerName(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    || 'astrologer';
}

/** Keep professional slug shape like `shrikant-53bba0d1`. */
export function canonicalAstrologerSlug(slug: string, name?: string): string {
  if (!slug) return slugifyAstrologerName(name ?? 'astrologer');
  return slug;
}

/** Static fallback slugs for local seed data. */
export function astrologerShareSlug(name: string, id: number): string {
  const suffix = id.toString(16).padStart(8, '0');
  return `${slugifyAstrologerName(name)}-${suffix}`;
}
