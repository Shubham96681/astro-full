import type { Astrologer } from '@/content/astrologersData';
import { bioToParagraphs } from '@/content/astrologerFullBios';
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
  const fullBio = row.bio?.trim() ?? '';
  const shortBio =
    bioToParagraphs(fullBio)[0] ||
    fullBio.slice(0, 280) ||
    'Experienced astrologer offering personalized Vedic guidance.';
  return {
    id: row.id,
    slug,
    name: row.display_name || row.name,
    specialty: row.primary_expertise || row.expertise?.[0] || '',
    title: row.title,
    tagline: row.tagline,
    bio: shortBio,
    bioLong: fullBio,
    rating: row.rating,
    reviews: row.total_reviews,
    consultations: row.consultation_count,
    exp: row.experience_years,
    pricePerMinute: row.price_per_minute,
    online: row.is_live,
    languages: Array.isArray(row.languages) ? row.languages.join(', ') : row.languages,
    specialities: (row.specialities ?? []).map((s) => ({ title: s.name, description: s.description })),
    avatar: row.profile_image,
    portrait: row.cover_image ?? row.profile_image,
  };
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

export async function fetchAstrologerByParam(param: string): Promise<Astrologer | undefined> {
  const res = await fetch(`/api/astrologers/${encodeURIComponent(param)}`, {
    headers: { Accept: 'application/json' },
  });
  if (res.ok) {
    return mapAstrologerFromApi((await res.json()) as ApiAstrologerPublic);
  }
  if (useStaticAstrologerFallback) {
    const { resolveAstrologerParam } = await import('@/content/astrologersData');
    return resolveAstrologerParam(param);
  }
  return undefined;
}
