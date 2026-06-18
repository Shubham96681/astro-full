import type { Astrologer } from '@/content/astrologersData';
import { bioToParagraphs, fullBioForSlug } from '@/content/astrologerFullBios';
import { lookupCanonicalTagline } from '@/content/canonicalTaglines';
import { normalizeSessionPrices, resolveAstrologerPricing } from '@/content/astrologerPricing';
import { astrologerParamMatches } from '@/lib/astrologerParamMatch';
import { canonicalAstrologerSlug } from '@/lib/astrologerSlug';

const ASTRO_PROXY = '/api/astrologers';

const useStaticAstrologerFallback = process.env.NODE_ENV === 'development';

export type ApiAstrologerPublic = {
  id: string;
  slug: string;
  name: string;
  display_name: string;
  title: string;
  tagline: string;
  bio: string;
  primary_expertise: string;
  expertise: string[];
  rating: number;
  total_reviews: number;
  consultation_count: number;
  experience_years: number;
  price_per_minute: number;
  session_prices?: Record<string, number> | null;
  is_live: boolean;
  languages: string[];
  specialities: { name: string; description: string }[];
  profile_image: string;
  cover_image: string | null;
};

type ApiListResponse = {
  total: number;
  page: number;
  size: number;
  pages: number;
  data: ApiAstrologerPublic[];
};

export function mapAstrologerFromApi(row: ApiAstrologerPublic): Astrologer {
  const displayName = row.display_name || row.name;
  const slug = canonicalAstrologerSlug(row.slug, displayName);
  const apiBio = row.bio?.trim() ?? '';
  const fullBio = apiBio || fullBioForSlug(slug) || '';
  const shortBio =
    bioToParagraphs(fullBio)[0] ||
    fullBio.slice(0, 280) ||
    'Experienced astrologer offering personalized Vedic guidance.';
  const mapped: Astrologer = {
    id: row.id,
    slug,
    name: row.display_name || row.name,
    specialty: row.primary_expertise || row.expertise?.[0] || '',
    title: row.title,
    tagline: lookupCanonicalTagline(slug, displayName) || row.tagline,
    bio: shortBio,
    bioLong: fullBio,
    rating: row.rating,
    reviews: row.total_reviews,
    consultations: row.consultation_count,
    exp: row.experience_years,
    pricePerMinute: row.price_per_minute,
    sessionPrices: normalizeSessionPrices(row.session_prices),
    online: row.is_live,
    languages: Array.isArray(row.languages) ? row.languages.join(', ') : row.languages,
    specialities: (row.specialities ?? []).map((s) => ({ title: s.name, description: s.description })),
    avatar: row.profile_image,
    portrait: row.cover_image ?? row.profile_image,
  };
  return resolveAstrologerPricing(mapped);
}

export async function fetchAstrologersFromApi(): Promise<Astrologer[]> {
  const res = await fetch(`${ASTRO_PROXY}?page=1&size=100`);
  if (!res.ok) {
    if (useStaticAstrologerFallback) {
      const { ASTROLOGERS } = await import('@/content/astrologersData');
      return ASTROLOGERS;
    }
    return [];
  }
  const json = (await res.json()) as ApiListResponse;
  if (!json.data?.length) {
    if (useStaticAstrologerFallback) {
      const { ASTROLOGERS } = await import('@/content/astrologersData');
      return ASTROLOGERS;
    }
    return [];
  }
  return json.data.map(mapAstrologerFromApi);
}

async function findAstrologerInList(param: string): Promise<Astrologer | undefined> {
  const listRes = await fetch(`${ASTRO_PROXY}?page=1&size=100`, {
    headers: { Accept: 'application/json' },
  });
  if (!listRes.ok) return undefined;
  const json = (await listRes.json()) as ApiListResponse;
  const row = json.data?.find((a) => astrologerParamMatches(a, param));
  return row ? mapAstrologerFromApi(row) : undefined;
}

export async function fetchAstrologerByParam(param: string): Promise<Astrologer | undefined> {
  const res = await fetch(`/api/astrologers/${encodeURIComponent(param)}`, {
    headers: { Accept: 'application/json' },
  });
  if (res.ok) {
    return mapAstrologerFromApi((await res.json()) as ApiAstrologerPublic);
  }

  const fromList = await findAstrologerInList(param);
  if (fromList) return fromList;

  if (useStaticAstrologerFallback) {
    const { resolveAstrologerParam } = await import('@/content/astrologersData');
    return resolveAstrologerParam(param);
  }
  return undefined;
}
