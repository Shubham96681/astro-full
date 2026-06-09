import { redirect } from 'next/navigation';

import { fetchAstrologerMeta } from '@/lib/server/astrologerMeta';
import { astrologerDetailPath, ROUTES } from '@/routes/paths';

type PageProps = {
  params: Promise<{ astrologerId: string }>;
};

/** Legacy URL — permanent redirect to canonical `/{slug}` profile */
export default async function Page({ params }: PageProps) {
  const { astrologerId } = await params;
  const astro = await fetchAstrologerMeta(astrologerId);
  if (astro) {
    redirect(astrologerDetailPath(astro));
  }
  redirect(ROUTES.astrologers);
}
