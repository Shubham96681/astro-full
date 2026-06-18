import type { Metadata } from 'next';

import LegalPage from '@/components/seo/LegalPage';
import {
  LEGAL_BENCHMARK_LAST_UPDATED,
  LEGAL_BENCHMARK_PDF,
  LEGAL_BENCHMARK_TITLE,
} from '@/content/legalCopy';
import { buildPageMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = buildPageMetadata({
  title: LEGAL_BENCHMARK_TITLE,
  description: 'Legal policy benchmark and recommended clauses for AstroNext.ai.',
  path: '/legal/benchmark',
});

export default function Page() {
  return (
    <LegalPage
      title={LEGAL_BENCHMARK_TITLE}
      lastUpdated={LEGAL_BENCHMARK_LAST_UPDATED}
      pdfUrl={LEGAL_BENCHMARK_PDF}
    />
  );
}
