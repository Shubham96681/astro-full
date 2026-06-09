import type { Metadata } from 'next';
import { Suspense } from 'react';

import AuthPage from '@/components/AuthPage';
import { buildPageMetadata } from '@/lib/seo/metadata';
import { ROUTES } from '@/routes/paths';

export const metadata: Metadata = buildPageMetadata({
  title: 'Create Account',
  description: 'Create your AstroNext account for Kundli, consultations, and spiritual services.',
  path: ROUTES.signup,
  noIndex: true,
});

export default function Page() {
  return (
    <Suspense fallback={null}>
      <AuthPage mode="signup" />
    </Suspense>
  );
}
