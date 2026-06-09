import { ASTROLOGER_ENROLMENT_BODY } from '@/content/astrologerEnrolmentBody';

/** Server-rendered enrolment markup — keeps HTML out of the client hydration tree. */
export default function AstrologerEnrolmentContent() {
  return (
    <div
      id="astro-enrol-root"
      className="astro-enrol"
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: ASTROLOGER_ENROLMENT_BODY }}
    />
  );
}
