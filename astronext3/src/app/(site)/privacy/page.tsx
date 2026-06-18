import type { Metadata } from 'next';

import LegalPage from '@/components/seo/LegalPage';
import {
  PRIVACY_LAST_UPDATED,
  PRIVACY_PDF,
  PRIVACY_TITLE,
} from '@/content/legalCopy';
import { buildPageMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = buildPageMetadata({
  title: PRIVACY_TITLE,
  description: 'How AstroNext.ai collects, uses, and protects your personal information.',
  path: '/privacy',
});

export default function Page() {
  return (
    <LegalPage
      title={PRIVACY_TITLE}
      lastUpdated={PRIVACY_LAST_UPDATED}
      pdfUrl={PRIVACY_PDF}
    />
  );
}
