import { slugifyAstrologerName } from '@/lib/astrologerSlug';
import type { Astrologer, SessionPrices } from './astrologersData';

export const CONSULTATION_DURATIONS = [15, 30, 45, 60] as const;
export type ConsultationDuration = (typeof CONSULTATION_DURATIONS)[number];

/** Mirrors backend canonical_session_prices.py — used when API omits session_prices. */
const CANONICAL_15_MIN_BY_SLUG: Record<string, number> = {
  'pramod-sharma': 1050,
  'alka-shukla': 550,
  'nidhi-dwivedi': 550,
  'tarot-shourya': 1050,
  'shrikant': 550,
  'shubhra-narang': 1050,
  'kriti-joshi': 550,
  'pravaat': 250,
  'pravat-kumar-kar': 250,
  'durga-shankar': 550,
  'pandit-durga-prasanna-sahoo': 550,
  'satya-swarup': 250,
  'sathya-swarup-panda': 250,
  'dr-sribatsha-khadiratna': 250,
  'shribastha-khadiratna': 250,
  'jyoti-sharma': 250,
  'astrologer-jyoti-sharma': 250,
  'sushree-bibhuprada-b-priyadarshini': 250,
};

const CANONICAL_15_MIN_BY_NAME: Record<string, number> = {
  'pramod sharma': 1050,
  'alka shukla': 550,
  'nidhi dwivedi': 550,
  'tarot shourya': 1050,
  'shrikant krushnaa dhabadgaonkar': 550,
  'shubhra narang': 1050,
  'kriti joshi': 550,
  'pravat kumar kar': 250,
  'pandit durga prasanna sahoo': 550,
  'sathya swarup panda': 250,
  'dr. sribatsha khadiratna': 250,
  'astrologer jyoti sharma': 250,
  'jyoti sharma': 250,
  'sushree bibhuprada b. priyadarshini': 250,
};

/** Older records stored 30-min session totals in price_per_minute. */
const LEGACY_THIRTY_MIN_PPM: Record<number, number> = {
  2100: 1050,
  1100: 550,
  500: 250,
};

function slugBase(slug: string): string {
  const parts = slug.split('-');
  if (parts.length > 1 && /^[a-f0-9]{8}$/i.test(parts[parts.length - 1]!)) {
    return parts.slice(0, -1).join('-');
  }
  return slug;
}

function scaleSessionPrices(base15: number): SessionPrices {
  return { 15: base15, 30: base15 * 2, 45: base15 * 3, 60: base15 * 4 };
}

function lookupCanonical15Min(slug: string, name: string): number | undefined {
  const key = slugBase(slug);
  const bySlug = CANONICAL_15_MIN_BY_SLUG[key] ?? CANONICAL_15_MIN_BY_SLUG[slugifyAstrologerName(name)];
  if (bySlug !== undefined) return bySlug;
  return CANONICAL_15_MIN_BY_NAME[name.toLowerCase().trim()];
}

export function normalizeSessionPrices(
  raw?: Record<string, number> | null,
): SessionPrices | undefined {
  if (!raw) return undefined;
  const out: SessionPrices = {};
  for (const duration of CONSULTATION_DURATIONS) {
    const value = raw[String(duration)];
    if (value != null) out[duration] = value;
  }
  return Object.keys(out).length ? out : undefined;
}

/** Ensure sessionPrices + pricePerMinute are consistent (fixes legacy API data). */
export function resolveAstrologerPricing(astrologer: Astrologer): Astrologer {
  const fromApi = astrologer.sessionPrices;
  if (fromApi?.[15] != null) {
    return { ...astrologer, pricePerMinute: fromApi[15] / 15 };
  }

  const canonical15 = lookupCanonical15Min(astrologer.slug, astrologer.name);
  if (canonical15 != null) {
    const sessionPrices = scaleSessionPrices(canonical15);
    return { ...astrologer, sessionPrices, pricePerMinute: canonical15 / 15 };
  }

  const legacy15 = LEGACY_THIRTY_MIN_PPM[Math.round(astrologer.pricePerMinute)];
  if (legacy15 != null) {
    const sessionPrices = scaleSessionPrices(legacy15);
    return { ...astrologer, sessionPrices, pricePerMinute: legacy15 / 15 };
  }

  return astrologer;
}

export function sessionPriceForDuration(
  astrologer: Pick<Astrologer, 'sessionPrices' | 'pricePerMinute'>,
  minutes: ConsultationDuration,
): number {
  const resolved = resolveAstrologerPricing(astrologer as Astrologer);
  const fromApi = resolved.sessionPrices?.[minutes];
  if (fromApi !== undefined) return fromApi;
  return Math.round(resolved.pricePerMinute * minutes);
}

export function effectivePricePerMinute(
  astrologer: Pick<Astrologer, 'sessionPrices' | 'pricePerMinute' | 'slug' | 'name'>,
): number {
  const resolved = resolveAstrologerPricing(astrologer as Astrologer);
  return resolved.pricePerMinute;
}

export function formatSessionPriceInr(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

/** Listing cards — match detail page 15-min session price. */
export function formatListingSessionPrice(
  astrologer: Pick<Astrologer, 'sessionPrices' | 'pricePerMinute' | 'slug' | 'name'>,
): string {
  const price15 = sessionPriceForDuration(astrologer as Astrologer, 15);
  return `${formatSessionPriceInr(price15)} / 15 min`;
}
