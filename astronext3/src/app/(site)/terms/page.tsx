import type { Metadata } from 'next';

import LegalPage from '@/components/seo/LegalPage';
import {
  TERMS_LAST_UPDATED,
  TERMS_PDF,
  TERMS_TITLE,
} from '@/content/legalCopy';
import { buildPageMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = buildPageMetadata({
  title: TERMS_TITLE,
  description: 'Terms and Conditions for using AstroNext.ai astrology, Kundli, and store services.',
  path: '/terms',
});

export default function Page() {
  return (
    <LegalPage
      title={TERMS_TITLE}
      lastUpdated={TERMS_LAST_UPDATED}
      pdfUrl={TERMS_PDF}
    />
  );
}
