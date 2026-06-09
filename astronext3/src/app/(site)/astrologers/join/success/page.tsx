'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { CheckCircle2, Download, ExternalLink } from 'lucide-react';
import {
  enrolmentInvoiceDownloadUrl,
  fetchEnrolmentStatus,
  type EnrolmentStatusResponse,
} from '@/lib/enrolmentPayments';
import { ROUTES } from '@/routes/paths';

function EnrolmentSuccess() {
  const searchParams = useSearchParams();
  const txnid = searchParams.get('txnid') ?? '';
  const [enrolment, setEnrolment] = useState<EnrolmentStatusResponse | null>(null);

  useEffect(() => {
    if (!txnid) return;
    fetchEnrolmentStatus(txnid).then(setEnrolment).catch(() => null);
  }, [txnid]);

  const profileUrl = enrolment?.profile_form_url?.trim();

  return (
    <section className="cart-page site-shell">
      <div style={{ maxWidth: 560, margin: '4rem auto', textAlign: 'center' }}>
        <CheckCircle2 size={56} color="#16a34a" style={{ margin: '0 auto 1.25rem' }} />
        <h1 className="cart-page__title">Payment Successful!</h1>
        {enrolment ? (
          <>
            <p>
              Welcome, <strong>{enrolment.name}</strong>. Your founding astrologer seat is confirmed.
            </p>
            <p className="cart-page__subtitle">
              Plan: <strong>{enrolment.plan}</strong> · Amount paid:{' '}
              <strong>₹{enrolment.amount_inr.toLocaleString('en-IN')}</strong>
            </p>
          </>
        ) : (
          <p>Your payment was successful. Your founding seat is confirmed.</p>
        )}

        {txnid && (
          <p className="cart-page__subtitle" style={{ fontSize: '0.8rem', color: '#888' }}>
            Ref: {txnid}
          </p>
        )}

        {txnid && (
          <a
            href={enrolmentInvoiceDownloadUrl(txnid)}
            className="cart-page__link"
            style={{
              marginTop: '1.5rem',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.75rem 1.25rem',
              border: '1px solid #ddd',
              borderRadius: '8px',
            }}
            download
          >
            <Download size={18} />
            Download invoice
          </a>
        )}

        <div
          style={{
            marginTop: '2rem',
            padding: '1.25rem',
            borderRadius: '12px',
            background: '#f8f4ff',
            textAlign: 'left',
          }}
        >
          <h2 style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>Complete your profile</h2>
          <p className="cart-page__subtitle" style={{ marginBottom: '1rem' }}>
            One last step — fill in your professional details so we can set up your AstroNext brand page.
            A copy of your invoice has also been sent to your WhatsApp number.
          </p>
          {profileUrl ? (
            <a
              href={profileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="cart-page__link"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600 }}
            >
              <ExternalLink size={18} />
              Open profile form
            </a>
          ) : (
            <p className="cart-page__subtitle" style={{ fontSize: '0.85rem' }}>
              Our team will share the profile form link on WhatsApp shortly.
            </p>
          )}
        </div>

        <Link href={ROUTES.astrologersJoin} className="cart-page__link" style={{ marginTop: '2rem', display: 'inline-block' }}>
          Back to enrolment page
        </Link>
      </div>
    </section>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<section className="cart-page site-shell"><p>Loading…</p></section>}>
      <EnrolmentSuccess />
    </Suspense>
  );
}
