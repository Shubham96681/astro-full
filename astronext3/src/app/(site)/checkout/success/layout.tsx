import type { Metadata } from 'next';

import { buildPageMetadata } from '@/lib/seo/metadata';
import { ROUTES } from '@/routes/paths';

export const metadata: Metadata = buildPageMetadata({
  title: 'Order Confirmed',
  description: 'Your AstroNext order was placed successfully.',
  path: ROUTES.checkoutSuccess,
  noIndex: true,
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
