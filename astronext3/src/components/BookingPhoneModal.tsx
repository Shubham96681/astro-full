'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  Check,
  Clock,
  Loader2,
  Phone,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import type { ConsultationDuration } from '@/content/astrologerPricing';
import { restrictPhoneInput } from '@/lib/phone';

export type BookingModalStep = 'duration' | 'phone';

const DURATION_HINTS: Partial<Record<ConsultationDuration, string>> = {
  15: 'Quick guidance',
  30: 'Most popular',
  45: 'In-depth reading',
  60: 'Extended session',
};

const POPULAR_DURATION: ConsultationDuration = 30;

type BookingPhoneModalProps = {
  open: boolean;
  step: BookingModalStep;
  astrologerName?: string;
  duration: ConsultationDuration | null;
  durationOptions: readonly ConsultationDuration[];
  defaultDuration: ConsultationDuration;
  priceForDuration: (minutes: ConsultationDuration) => string;
  basePriceForDuration?: (minutes: ConsultationDuration) => string;
  gstBreakdownForDuration?: (minutes: ConsultationDuration) => {
    base: string;
    gst: string;
    total: string;
  };
  phone: string;
  booking: boolean;
  bookingError: string;
  onClose: () => void;
  onBackToDuration: () => void;
  onDurationSelect: (minutes: ConsultationDuration) => void;
  onDurationContinue: () => void;
  onPhoneChange: (value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
};

export default function BookingPhoneModal({
  open,
  step,
  astrologerName,
  duration,
  durationOptions,
  defaultDuration,
  priceForDuration,
  basePriceForDuration,
  gstBreakdownForDuration,
  phone,
  booking,
  bookingError,
  onClose,
  onBackToDuration,
  onDurationSelect,
  onDurationContinue,
  onPhoneChange,
  onSubmit,
}: BookingPhoneModalProps) {
  const phoneInputRef = useRef<HTMLInputElement>(null);
  const isClient = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  useEffect(() => {
    if (!open) return;

    document.body.classList.add('booking-modal-open');

    const scrollY = window.scrollY;
    document.body.style.position = 'fixed';
    document.body.style.top = `-${scrollY}px`;
    document.body.style.left = '0';
    document.body.style.right = '0';
    document.body.style.width = '100%';

    const syncViewport = () => {
      const vv = window.visualViewport;
      if (!vv) {
        document.documentElement.style.removeProperty('--booking-modal-vv-top');
        document.documentElement.style.removeProperty('--booking-modal-vv-left');
        document.documentElement.style.removeProperty('--booking-modal-vv-width');
        document.documentElement.style.removeProperty('--booking-modal-vv-height');
        return;
      }
      document.documentElement.style.setProperty('--booking-modal-vv-top', `${vv.offsetTop}px`);
      document.documentElement.style.setProperty('--booking-modal-vv-left', `${vv.offsetLeft}px`);
      document.documentElement.style.setProperty('--booking-modal-vv-width', `${vv.width}px`);
      document.documentElement.style.setProperty('--booking-modal-vv-height', `${vv.height}px`);
    };

    syncViewport();
    window.visualViewport?.addEventListener('resize', syncViewport);
    window.visualViewport?.addEventListener('scroll', syncViewport);
    window.addEventListener('resize', syncViewport);

    const focusTimer = window.setTimeout(() => {
      if (step === 'phone') {
        phoneInputRef.current?.focus({ preventScroll: true });
      }
    }, 320);

    return () => {
      window.clearTimeout(focusTimer);
      window.visualViewport?.removeEventListener('resize', syncViewport);
      window.visualViewport?.removeEventListener('scroll', syncViewport);
      window.removeEventListener('resize', syncViewport);
      document.documentElement.style.removeProperty('--booking-modal-vv-top');
      document.documentElement.style.removeProperty('--booking-modal-vv-left');
      document.documentElement.style.removeProperty('--booking-modal-vv-width');
      document.documentElement.style.removeProperty('--booking-modal-vv-height');
      document.body.style.position = '';
      document.body.style.top = '';
      document.body.style.left = '';
      document.body.style.right = '';
      document.body.style.width = '';
      window.scrollTo({ top: scrollY, behavior: 'auto' });
      document.body.classList.remove('booking-modal-open');
    };
  }, [open, step]);

  if (!isClient || !open) return null;

  const stepIndex = step === 'duration' ? 1 : 2;
  const effectiveDuration = duration ?? defaultDuration;
  const usingDefaultDuration = step === 'duration' && duration === null;
  const gstBreakdown = gstBreakdownForDuration?.(effectiveDuration);

  return createPortal(
    <div
      className="booking-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
      onClick={() => !booking && onClose()}
    >
      <div
        className={`booking-modal booking-modal--${step}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="booking-modal__glow" aria-hidden="true" />
        <div className="booking-modal__header-band" aria-hidden="true">
          <span className="booking-modal__spark booking-modal__spark--1" />
          <span className="booking-modal__spark booking-modal__spark--2" />
        </div>

        <button
          type="button"
          className="booking-modal__close"
          onClick={onClose}
          aria-label="Close"
          disabled={booking}
        >
          <X size={18} />
        </button>

        <div className="booking-modal__steps" aria-label={`Step ${stepIndex} of 2`}>
          <div className="booking-modal__steps-track">
            <span
              className={`booking-modal__step-dot${stepIndex >= 1 ? ' is-done' : ''}${step === 'duration' ? ' is-current' : ''}`}
            />
            <span className={`booking-modal__step-line${stepIndex >= 2 ? ' is-done' : ''}`} />
            <span
              className={`booking-modal__step-dot${stepIndex >= 2 ? ' is-current' : ''}${step === 'phone' ? ' is-current' : ''}`}
            />
          </div>
          <p className="booking-modal__steps-label">
            Step {stepIndex} of 2 · {step === 'duration' ? 'Select duration' : 'Your details'}
          </p>
        </div>

        {step === 'duration' ? (
          <div className="booking-modal__duration-layout">
            <div className="booking-modal__hero">
              <div className="booking-modal__icon booking-modal__icon--clock">
                <Clock size={26} strokeWidth={2} />
              </div>
              <p className="booking-modal__eyebrow">
                <Sparkles size={14} aria-hidden="true" />
                Book your consultation
              </p>
              <h3 id="booking-modal-title" className="booking-modal__title">
                How long would you like to speak{astrologerName ? ` with ${astrologerName.split(' ')[0]}?` : '?'}
              </h3>
              <p className="booking-modal__sub">
                Session fees (excl. GST) — {defaultDuration} min is selected by default, or pick another slot.
              </p>
            </div>

            <div className="booking-modal__body">
              <div className="booking-modal__duration-grid" role="listbox" aria-label="Session duration">
                {durationOptions.map((minutes, index) => {
                  const active = duration === minutes;
                  const isPopular = minutes === POPULAR_DURATION;
                  return (
                    <button
                      key={minutes}
                      type="button"
                      role="option"
                      aria-selected={active}
                      className={`booking-modal__duration-opt${active ? ' is-active' : ''}${isPopular ? ' is-popular' : ''}`}
                      style={{ animationDelay: `${index * 55}ms` }}
                      onClick={() => onDurationSelect(minutes)}
                    >
                      {isPopular ? (
                        <span className="booking-modal__duration-badge">Popular</span>
                      ) : null}
                      <span className="booking-modal__duration-check" aria-hidden="true">
                        {active ? <Check size={14} strokeWidth={3} /> : null}
                      </span>
                      <span className="booking-modal__duration-mins">{minutes} min</span>
                      <span className="booking-modal__duration-price">
                        {basePriceForDuration?.(minutes) ?? priceForDuration(minutes)}
                      </span>
                      {DURATION_HINTS[minutes] ? (
                        <span className="booking-modal__duration-hint">{DURATION_HINTS[minutes]}</span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="booking-modal__footer">
              <div className="booking-modal__summary is-visible">
                <span className="booking-modal__summary-label">Select duration</span>
                <span className="booking-modal__summary-value">
                  {effectiveDuration} min · {priceForDuration(effectiveDuration)} incl. GST
                  {usingDefaultDuration ? ' (default)' : ''}
                </span>
              </div>

              {bookingError ? <p className="booking-modal__error">{bookingError}</p> : null}

              <button
                type="button"
                className="booking-modal__cta"
                disabled={booking}
                onClick={onDurationContinue}
              >
                {booking ? (
                  <Loader2 size={18} className="spin" />
                ) : (
                  <>
                    Book Now
                    <ArrowRight size={18} strokeWidth={2.25} aria-hidden="true" />
                  </>
                )}
              </button>
            </div>
          </div>
        ) : (
          <>
            <button type="button" className="booking-modal__back" onClick={onBackToDuration} disabled={booking}>
              ← Change duration
            </button>

            <div className="booking-modal__hero">
              <div className="booking-modal__icon booking-modal__icon--phone">
                <Phone size={26} strokeWidth={2} />
              </div>
              <p className="booking-modal__eyebrow">
                <ShieldCheck size={14} aria-hidden="true" />
                Secure checkout
              </p>
              <h3 id="booking-modal-title" className="booking-modal__title">
                Enter your mobile number
              </h3>
              <p className="booking-modal__sub">
                We&apos;ll link your booking to WhatsApp. No OTP required.
              </p>
            </div>

            <div className="booking-modal__session-card">
              <div className="booking-modal__session-card-row">
                <span className="booking-modal__session-card-label">Session</span>
                <span className="booking-modal__session-card-value">{effectiveDuration} minutes</span>
              </div>
              {gstBreakdown ? (
                <>
                  <div className="booking-modal__session-card-row">
                    <span className="booking-modal__session-card-label">Session fee</span>
                    <span className="booking-modal__session-card-value">{gstBreakdown.base}</span>
                  </div>
                  <div className="booking-modal__session-card-row">
                    <span className="booking-modal__session-card-label">GST (18%)</span>
                    <span className="booking-modal__session-card-value">{gstBreakdown.gst}</span>
                  </div>
                </>
              ) : null}
              <div className="booking-modal__session-card-row booking-modal__session-card-row--total">
                <span className="booking-modal__session-card-label">Payable today</span>
                <span className="booking-modal__session-card-total">
                  {gstBreakdown?.total ?? priceForDuration(effectiveDuration)}
                </span>
              </div>
            </div>

            <form onSubmit={onSubmit} noValidate className="booking-modal__form">
              <label className="booking-modal__field-label" htmlFor="booking-phone-input">
                WhatsApp / mobile number
              </label>
              <div className="booking-modal__input-row">
                <span className="booking-modal__prefix">+91</span>
                <input
                  ref={phoneInputRef}
                  id="booking-phone-input"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  className="booking-modal__input"
                  placeholder="10-digit mobile"
                  value={phone}
                  onChange={(e) => onPhoneChange(restrictPhoneInput(e.target.value))}
                  autoComplete="tel-national"
                />
              </div>
              {bookingError ? <p className="booking-modal__error">{bookingError}</p> : null}
              <button type="submit" className="booking-modal__cta booking-modal__cta--pay" disabled={booking}>
                {booking ? (
                  <Loader2 size={18} className="spin" />
                ) : (
                  <>
                    Pay Now
                    <ArrowRight size={18} strokeWidth={2.25} aria-hidden="true" />
                  </>
                )}
              </button>
              <p className="booking-modal__trust">
                <ShieldCheck size={14} aria-hidden="true" />
                Encrypted payment via PayU · Invoice on WhatsApp
              </p>
            </form>
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}
