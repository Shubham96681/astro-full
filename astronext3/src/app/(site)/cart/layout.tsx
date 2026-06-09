import type { Metadata } from 'next';

import { buildPageMetadata } from '@/lib/seo/metadata';
import { ROUTES } from '@/routes/paths';

export const metadata: Metadata = buildPageMetadata({
  title: 'Shopping Cart',
  description: 'Review items in your AstroNext Divine Store cart.',
  path: ROUTES.cart,
  noIndex: true,
});

export default function CartLayout({ children }: { children: React.ReactNode }) {
  return children;
}
