import type { Metadata } from 'next';

import AstrologerEnrolmentContent from '@/components/AstrologerEnrolmentContent';
import AstrologerEnrolmentEnhancer from '@/components/AstrologerEnrolmentEnhancer';
import AstrologerEnrolValueVisual from '@/components/AstrologerEnrolValueVisual';
import { renderEnrolmentBody } from '@/lib/enrolmentBody';
import { fetchEnrolmentPlansServer } from '@/lib/server/fetchEnrolmentPlans';
import { buildPageMetadata } from '@/lib/seo/metadata';
import { ROUTES } from '@/routes/paths';

export const metadata: Metadata = buildPageMetadata({
  title: 'Join AstroNext — Founding Astrologer Enrollment',
  description:
    'Become a Founding Astrologer on AstroNext. Your own branded webpage, payment gateway, custom Kundli reports, WhatsApp leads, and full operational support.',
  path: ROUTES.astrologersJoin,
  keywords: [
    'astrologer enrollment',
    'join astronext',
    'founding astrologer',
    'astrologer platform india',
    'vedic astrologer listing',
  ],
});

export default async function Page() {
  const plans = await fetchEnrolmentPlansServer();
  const html = renderEnrolmentBody(plans);

  return (
    <>
      <AstrologerEnrolmentContent html={html} />
      <AstrologerEnrolValueVisual />
      <AstrologerEnrolmentEnhancer initialPlans={plans} />
    </>
  );
}
