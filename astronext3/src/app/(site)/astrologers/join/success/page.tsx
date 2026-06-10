'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { CheckCircle2, ClipboardList, Download, ExternalLink, MessageCircle, Sparkles } from 'lucide-react';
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
    <section className="cart-page cart-page--enrol-success site-shell">
      <div className="enrol-success">
        <div className="enrol-success__hero">
          <div className="enrol-success__icon" aria-hidden="true">
            <CheckCircle2 size={52} strokeWidth={1.75} />
          </div>
          <p className="enrol-success__eyebrow">Payment confirmed</p>
          <h1 className="enrol-success__title">Payment Successful!</h1>
          {enrolment ? (
            <>
              <p className="enrol-success__lead">
                Welcome, <strong>{enrolment.name}</strong>. Your founding astrologer seat is confirmed.
              </p>
              <p className="enrol-success__meta">
                <span>
                  Plan: <strong>{enrolment.plan}</strong>
                </span>
                <span className="enrol-success__meta-dot" aria-hidden="true">
                  ·
                </span>
                <span>
                  Paid: <strong>₹{enrolment.amount_inr.toLocaleString('en-IN')}</strong>
                </span>
              </p>
            </>
          ) : (
            <p className="enrol-success__lead">Your payment was successful. Your founding seat is confirmed.</p>
          )}

          {txnid && <p className="enrol-success__ref">Ref: {txnid}</p>}

          {txnid && (
            <a href={enrolmentInvoiceDownloadUrl(txnid)} className="enrol-success__invoice-btn" download>
              <Download size={18} aria-hidden="true" />
              Download invoice
            </a>
          )}
        </div>

        <div className="enrol-success-card">
          <div className="enrol-success-card__glow" aria-hidden="true" />
          <div className="enrol-success-card__head">
            <span className="enrol-success-card__badge">
              <Sparkles size={14} aria-hidden="true" />
              Final step
            </span>
            <div className="enrol-success-card__icon" aria-hidden="true">
              <ClipboardList size={26} strokeWidth={1.6} />
            </div>
          </div>

          <h2 className="enrol-success-card__title">Complete your astrologer registration</h2>
          <p className="enrol-success-card__text">
            One last step — fill in the AstroNext.ai Astrologer Registration Form so our team can verify your
            profile and contact you for onboarding.
          </p>

          <ul className="enrol-success-card__list">
            <li>Share your experience, specialisations &amp; city</li>
            <li>Our team reviews and reaches out within 24 hours</li>
            <li>
              <MessageCircle size={15} aria-hidden="true" />
              Invoice copy sent to your WhatsApp
            </li>
          </ul>

          {profileUrl ? (
            <a
              href={profileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="enrol-success-card__cta"
            >
              <ExternalLink size={18} aria-hidden="true" />
              Open Astrologer Registration Form
            </a>
          ) : (
            <p className="enrol-success-card__pending">
              Our team will share the profile form link on WhatsApp shortly.
            </p>
          )}
        </div>

        <Link href={ROUTES.astrologersJoin} className="enrol-success__back">
          Back to enrollment page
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
