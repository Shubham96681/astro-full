import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import AstrologersPage from '@/components/AstrologersPage';
import { fetchAstrologerListSlugs, fetchAstrologerMeta } from '@/lib/server/astrologerMeta';
import { buildPageMetadata } from '@/lib/seo/metadata';
import { astrologerDetailPath, isReservedTopLevelSegment, ROUTES } from '@/routes/paths';

type PageProps = {
  params: Promise<{ astrologerId: string }>;
};

export async function generateStaticParams() {
  const slugs = await fetchAstrologerListSlugs();
  return slugs.map((astrologerId) => ({ astrologerId }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { astrologerId } = await params;
  const astro = await fetchAstrologerMeta(astrologerId);
  if (!astro) {
    return buildPageMetadata({
      title: 'Astrologer Not Found',
      description: 'This astrologer profile could not be found on AstroNext.',
      path: ROUTES.astrologers,
      noIndex: true,
    });
  }

  const path = astrologerDetailPath(astro);
  const description =
    astro.tagline ||
    `Book a Vedic astrology consultation with ${astro.name} on AstroNext.ai.`;

  return buildPageMetadata({
    title: `${astro.name} — Online Astrologer`,
    description,
    path,
    openGraphType: 'profile',
  });
}

export default async function Page({ params }: PageProps) {
  const { astrologerId } = await params;
  if (isReservedTopLevelSegment(astrologerId)) {
    notFound();
  }
  return <AstrologersPage />;
}
