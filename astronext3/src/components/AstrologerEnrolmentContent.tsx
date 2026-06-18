type Props = {
  html: string;
};

/** Server-rendered enrolment markup — keeps HTML out of the client hydration tree. */
export default function AstrologerEnrolmentContent({ html }: Props) {
  return (
    <div
      id="astro-enrol-root"
      className="astro-enrol"
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
