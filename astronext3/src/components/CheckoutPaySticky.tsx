'use client';

import { useEffect } from 'react';
import { Calendar, ShieldCheck } from 'lucide-react';
import { formatInr } from '@/lib/formatInr';

type CheckoutPayStickyProps = {
  total: number;
  delivery: number;
  submitting: boolean;
  submitError: string;
};

export default function CheckoutPaySticky({
  total,
  delivery,
  submitting,
  submitError,
}: CheckoutPayStickyProps) {
  useEffect(() => {
    const syncViewportInset = () => {
      const vv = window.visualViewport;
      if (!vv) {
        document.documentElement.style.setProperty('--checkout-sticky-inset', '0px');
        return;
      }
      const inset = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      document.documentElement.style.setProperty('--checkout-sticky-inset', `${inset}px`);
    };

    syncViewportInset();
    window.visualViewport?.addEventListener('resize', syncViewportInset);
    window.visualViewport?.addEventListener('scroll', syncViewportInset);
    window.addEventListener('resize', syncViewportInset);

    return () => {
      window.visualViewport?.removeEventListener('resize', syncViewportInset);
      window.visualViewport?.removeEventListener('scroll', syncViewportInset);
      window.removeEventListener('resize', syncViewportInset);
      document.documentElement.style.removeProperty('--checkout-sticky-inset');
    };
  }, []);

  return (
    <div className="checkout-pay-sticky" aria-hidden={false}>
      <div className="checkout-pay-sticky__inner">
        <p className="checkout-pay-sticky__delivery">
          <Calendar size={14} strokeWidth={2} aria-hidden />
          {delivery === 0
            ? 'Free delivery on orders above ₹500'
            : `Delivery charges: ₹${formatInr(delivery)}`}
        </p>
        {submitError ? (
          <p className="checkout-pay-sticky__error" role="alert">
            {submitError}
          </p>
        ) : null}
        <button
          type="submit"
          form="checkout-form"
          className="checkout-pay-sticky__btn"
          disabled={submitting}
        >
          <ShieldCheck size={18} strokeWidth={2.25} aria-hidden />
          <span>{submitting ? 'Processing…' : `Pay ₹${formatInr(total)}`}</span>
        </button>
      </div>
    </div>
  );
}
