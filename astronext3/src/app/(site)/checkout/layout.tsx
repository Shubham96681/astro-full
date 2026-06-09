import type { Metadata } from 'next';

import { buildPageMetadata } from '@/lib/seo/metadata';
import { ROUTES } from '@/routes/paths';

export const metadata: Metadata = buildPageMetadata({
  title: 'Checkout',
  description: 'Secure checkout for AstroNext Divine Store orders.',
  path: ROUTES.checkout,
  noIndex: true,
});

export default function CheckoutLayout({ children }: { children: React.ReactNode }) {
  return children;
}
