import type { Metadata } from 'next';

import LegalPage from '@/components/seo/LegalPage';
import {
  REFUND_LAST_UPDATED,
  REFUND_PDF,
  REFUND_TITLE,
} from '@/content/legalCopy';
import { buildPageMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = buildPageMetadata({
  title: REFUND_TITLE,
  description: 'Refund and cancellation policy for Kundli, consultations, puja, and Divine Store orders.',
  path: '/refund',
});

export default function Page() {
  return (
    <LegalPage
      title={REFUND_TITLE}
      lastUpdated={REFUND_LAST_UPDATED}
      pdfUrl={REFUND_PDF}
    />
  );
}
