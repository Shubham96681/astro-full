import type { Metadata } from 'next';

import { buildPageMetadata } from '@/lib/seo/metadata';
import { ROUTES } from '@/routes/paths';

export const metadata: Metadata = buildPageMetadata({
  title: 'Checkout Failed',
  description: 'Payment could not be completed.',
  path: ROUTES.checkoutFailure,
  noIndex: true,
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
