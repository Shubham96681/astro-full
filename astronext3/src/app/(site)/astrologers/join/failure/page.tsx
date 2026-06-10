'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { XCircle } from 'lucide-react';
import { ROUTES } from '@/routes/paths';

function EnrolmentFailure() {
  const searchParams = useSearchParams();
  const txnid = searchParams.get('txnid') ?? '';
  const reason = searchParams.get('reason') ?? '';

  return (
    <section className="cart-page site-shell">
      <div style={{ maxWidth: 480, margin: '4rem auto', textAlign: 'center' }}>
        <XCircle size={56} color="#dc2626" style={{ margin: '0 auto 1.25rem' }} />
        <h1 className="cart-page__title">Payment Not Completed</h1>
        <p className="cart-page__subtitle">
          Your founding astrologer payment was not completed. You can try again from the enrollment page.
        </p>
        {txnid && (
          <p className="cart-page__subtitle" style={{ fontSize: '0.8rem', color: '#888' }}>
            Ref: {txnid}
            {reason ? ` · ${reason}` : ''}
          </p>
        )}
        <Link href={ROUTES.astrologersJoin} className="cart-page__link" style={{ marginTop: '2rem', display: 'inline-block' }}>
          Try again
        </Link>
      </div>
    </section>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<section className="cart-page site-shell"><p>Loading…</p></section>}>
      <EnrolmentFailure />
    </Suspense>
  );
}
