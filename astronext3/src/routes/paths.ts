/** URL paths — used with Next.js App Router */

import { canonicalAstrologerSlug } from '@/lib/astrologerSlug';

export const ROUTES = {
  home: '/',
  kundali: '/kundali',
  astrologers: '/astrologers',
  astrologersJoin: '/astrologers/join',
  astrologersJoinSuccess: '/astrologers/join/success',
  astrologersJoinFailure: '/astrologers/join/failure',
  divineStore: '/divine-store',
  cart: '/cart',
  checkout: '/checkout',
  checkoutSuccess: '/checkout/success',
  checkoutFailure: '/checkout/failure',
  estore: '/estore',
  login: '/login',
  signup: '/signup',
  dashboard: '/dashboard',
  dashboardAdmin: '/dashboard/admin',
  dashboardAstrologer: '/dashboard/astrologer',
} as const;

export type AppRoutePath = (typeof ROUTES)[keyof typeof ROUTES];

/** Legacy tab ids — still used for logo theme & layout flags */
export type AppTab =
  | 'home'
  | 'kundali'
  | 'estore'
  | 'jgstore'
  | 'cart'
  | 'astrologers'
  | 'enrol'
  | 'login'
  | 'signup'
  | 'dashboard';

function normalizePath(pathname: string): string {
  return pathname.replace(/\/+$/, '') || '/';
}

export function divineStoreProductPath(productId: number): string {
  return `${ROUTES.divineStore}/product/${productId}`;
}

/** Paths that must not be handled by `/[astrologerId]` */
export const RESERVED_TOP_LEVEL_SEGMENTS = new Set([
  'api',
  'astrologers',
  'kundali',
  'divine-store',
  'estore',
  'puja',
  'cart',
  'checkout',
  'login',
  'signup',
  'dashboard',
  'privacy',
  'terms',
  'refund',
  'legal',
  'favicon.ico',
  'robots.txt',
  'sitemap.xml',
  'opengraph-image',
  '_next',
]);

export function isReservedTopLevelSegment(segment: string): boolean {
  return RESERVED_TOP_LEVEL_SEGMENTS.has(segment);
}

/** Canonical shareable profile URL — `/shrikant-53bba0d1` */
export function astrologerDetailPath(
  astrologerOrId: { slug: string; name?: string } | number,
): string {
  if (typeof astrologerOrId === 'number') {
    return `${ROUTES.astrologers}/${astrologerOrId}`;
  }
  return `/${canonicalAstrologerSlug(astrologerOrId.slug, astrologerOrId.name)}`;
}

export function parseRouteId(param: string | undefined): number | null {
  if (!param) return null;
  const n = Number(param);
  if (!Number.isInteger(n) || n <= 0) return null;
  return n;
}

export function parseAstrologerParam(_param: string | undefined) {
  return undefined;
}

export function isDivineStoreProductPath(pathname: string): boolean {
  return /^\/divine-store\/product\/\d+$/.test(normalizePath(pathname));
}

export function isAstrologerEnrolPath(pathname: string): boolean {
  const path = normalizePath(pathname);
  return path === ROUTES.astrologersJoin || path.startsWith(`${ROUTES.astrologersJoin}/`);
}

/** Main join landing only — not success/failure sub-routes */
export function isAstrologersJoinMainPage(pathname: string): boolean {
  return normalizePath(pathname) === ROUTES.astrologersJoin;
}

/** @deprecated Use isAstrologerEnrolPath */
export function isAstrologersJoinPath(pathname: string): boolean {
  return isAstrologerEnrolPath(pathname);
}

export function isAstrologerDetailPath(pathname: string): boolean {
  const path = normalizePath(pathname);
  const match = /^\/([^/]+)$/.exec(path);
  if (!match) return false;
  return !isReservedTopLevelSegment(match[1]);
}

export function pathnameToTab(pathname: string): AppTab {
  const path = normalizePath(pathname);

  if (path === ROUTES.kundali || path.startsWith(`${ROUTES.kundali}/`)) {
    return 'kundali';
  }
  if (isAstrologerEnrolPath(path)) {
    return 'enrol';
  }
  if (path === ROUTES.astrologers || isAstrologerDetailPath(path)) {
    return 'astrologers';
  }
  if (path === ROUTES.divineStore || isDivineStoreProductPath(path)) {
    return 'jgstore';
  }
  if (path === ROUTES.estore) return 'estore';
  if (
    path === ROUTES.cart ||
    path === ROUTES.checkout ||
    path === ROUTES.checkoutSuccess ||
    path === ROUTES.checkoutFailure
  ) {
    return 'cart';
  }
  if (path === ROUTES.login) return 'login';
  if (path === ROUTES.signup) return 'signup';
  if (path === ROUTES.dashboard || path.startsWith(`${ROUTES.dashboard}/`)) return 'dashboard';
  return 'home';
}

/** Listing pages with transparent/overlay nav over hero */
export function isHeroOverlayPath(pathname: string): boolean {
  const path = normalizePath(pathname);
  return (
    path === ROUTES.kundali ||
    path === ROUTES.astrologers ||
    path === ROUTES.divineStore ||
    isDivineStoreProductPath(pathname)
  );
}

/** Detail sub-routes — sticky header + hamburger (not hero overlay) */
export function isDetailSubRoute(pathname: string): boolean {
  return isDivineStoreProductPath(pathname) || isAstrologerDetailPath(pathname);
}

export function tabToPath(tab: AppTab): AppRoutePath {
  switch (tab) {
    case 'kundali':
      return ROUTES.kundali;
    case 'astrologers':
      return ROUTES.astrologers;
    case 'enrol':
      return ROUTES.astrologersJoin;
    case 'jgstore':
      return ROUTES.divineStore;
    case 'estore':
      return ROUTES.estore;
    case 'cart':
      return ROUTES.cart;
    case 'login':
      return ROUTES.login;
    case 'signup':
      return ROUTES.signup;
    default:
      return ROUTES.home;
  }
}
