import Link from 'next/link';
import { ROUTES } from '@/routes/paths';

type LegalPageProps = {
  title: string;
  lastUpdated: string;
  pdfUrl: string;
};

export default function LegalPage({ title, lastUpdated, pdfUrl }: LegalPageProps) {
  return (
    <article className="legal-page">
      <header className="legal-page__header">
        <Link href={ROUTES.home} className="legal-page__back">
          ← Back to home
        </Link>
        <h1 className="legal-page__title">{title}</h1>
        <p className="legal-page__updated">Last updated: {lastUpdated}</p>
        <a href={pdfUrl} className="legal-page__download" download>
          Download PDF
        </a>
      </header>
      <div className="legal-page__pdf-wrap">
        <iframe
          src={pdfUrl}
          title={title}
          className="legal-page__pdf"
        />
      </div>
    </article>
  );
}
