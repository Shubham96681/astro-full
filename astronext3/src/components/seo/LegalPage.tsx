import Link from 'next/link';
import { ROUTES } from '@/routes/paths';

type LegalSection = { heading: string; body: string };

type LegalPageProps = {
  title: string;
  lastUpdated: string;
  sections: readonly LegalSection[];
};

export default function LegalPage({ title, lastUpdated, sections }: LegalPageProps) {
  return (
    <article className="legal-page">
      <header className="legal-page__header">
        <Link href={ROUTES.home} className="legal-page__back">
          ← Back to home
        </Link>
        <h1 className="legal-page__title">{title}</h1>
        <p className="legal-page__updated">Last updated: {lastUpdated}</p>
      </header>
      <div className="legal-page__body">
        {sections.map((section) => (
          <section key={section.heading} className="legal-page__section">
            <h2>{section.heading}</h2>
            <p>{section.body}</p>
          </section>
        ))}
      </div>
    </article>
  );
}
