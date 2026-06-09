import type { Metadata } from 'next';

import LegalPage from '@/components/seo/LegalPage';
import { TERMS_LAST_UPDATED, TERMS_SECTIONS, TERMS_TITLE } from '@/content/legalCopy';
import { buildPageMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = buildPageMetadata({
  title: TERMS_TITLE,
  description: 'Terms of Service for using AstroNext.ai astrology, Kundli, and store services.',
  path: '/terms',
});

export default function Page() {
  return <LegalPage title={TERMS_TITLE} lastUpdated={TERMS_LAST_UPDATED} sections={TERMS_SECTIONS} />;
}
