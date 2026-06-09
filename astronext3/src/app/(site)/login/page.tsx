import type { Metadata } from 'next';
import { Suspense } from 'react';

import AuthPage from '@/components/AuthPage';
import { buildPageMetadata } from '@/lib/seo/metadata';
import { ROUTES } from '@/routes/paths';

export const metadata: Metadata = buildPageMetadata({
  title: 'Sign In',
  description: 'Sign in to AstroNext for Kundli Patra, consultations, and Divine Store orders.',
  path: ROUTES.login,
  noIndex: true,
});

export default function Page() {
  return (
    <Suspense fallback={null}>
      <AuthPage mode="login" />
    </Suspense>
  );
}
