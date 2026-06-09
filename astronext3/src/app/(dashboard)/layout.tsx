import type { Metadata } from 'next';

import { buildPageMetadata } from '@/lib/seo/metadata';
import { ROUTES } from '@/routes/paths';

export const metadata: Metadata = buildPageMetadata({
  title: 'Dashboard',
  description: 'AstroNext account dashboard.',
  path: ROUTES.dashboard,
  noIndex: true,
});

export default function DashboardRootLayout({ children }: { children: React.ReactNode }) {
  return children;
}
