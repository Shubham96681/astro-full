import type { Metadata } from 'next';

import AstrologersPage from '@/components/AstrologersPage';
import { ASTROLOGERS_HERO_DESC } from '@/content/siteCopy';
import { buildPageMetadata } from '@/lib/seo/metadata';
import { ROUTES } from '@/routes/paths';

export const metadata: Metadata = buildPageMetadata({
  title: 'Online Astrologers — Vedic Consultation | AstroNext',
  description: ASTROLOGERS_HERO_DESC,
  path: ROUTES.astrologers,
  keywords: ['online astrologer', 'vedic astrology consultation', 'live astrologer', 'chat astrologer'],
});

export default function Page() {
  return <AstrologersPage />;
}
