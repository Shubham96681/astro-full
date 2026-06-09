import type { Metadata } from 'next';

import KundaliPatraPage from '@/components/KundaliPatraPage';
import {
  KUNDALI_HERO_DESC,
  KUNDALI_HERO_SUBTITLE,
  KUNDALI_HERO_TITLE,
} from '@/content/kundaliCopy';
import { buildPageMetadata } from '@/lib/seo/metadata';
import { ROUTES } from '@/routes/paths';

export const metadata: Metadata = buildPageMetadata({
  title: `${KUNDALI_HERO_TITLE} — ${KUNDALI_HERO_SUBTITLE} | AI Kundli Report`,
  description: KUNDALI_HERO_DESC,
  path: ROUTES.kundali,
  keywords: [
    'kundli patra',
    'kundali report',
    'birth chart analysis',
    'vedic kundli online',
    'personalized kundali',
  ],
});

export default function Page() {
  return <KundaliPatraPage />;
}
