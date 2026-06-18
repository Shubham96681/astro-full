'use client';

import { useEffect, useLayoutEffect, useRef } from 'react';
import { ArrowRight, Loader2, Star } from 'lucide-react';
import BookingPhoneModal from './BookingPhoneModal';
import { useAuth } from '@/context/AuthContext';
import { useAstrologerBookSticky } from '@/context/AstrologerBookStickyContext';
import { bioToParagraphs } from '@/content/astrologerFullBios';
import {
  CONSULTATION_DURATIONS,
  DEFAULT_CONSULTATION_DURATION,
  formatConsultationBase,
  type ConsultationDuration,
} from '@/content/astrologerPricing';
import {
  formatConsultCount,
  languageCount,
  languagesList,
  type Astrologer,
} from '../content/astrologersData';
import { useConsultationBooking } from '@/hooks/useConsultationBooking';
import JgProductImage from './JgProductImage';
import AstrologerCardShareButton from './AstrologerCardShareButton';
type Props = {
  astrologer: Astrologer;
  onBack: () => void;
  onHome?: () => void;
  onChat: (astro: Astrologer) => void;
};

export default function AstrologerDetail({
  astrologer,
  onBack,
  onHome,
  onChat: _onChat,
}: Props) {
  const { user } = useAuth();
  const booking = useConsultationBooking(astrologer, user);
  const { publish: publishBookSticky } = useAstrologerBookSticky();

  let bioParagraphs = bioToParagraphs(astrologer.bioLong?.trim() || astrologer.bio?.trim() || '');
  if (!bioParagraphs.length) {
    bioParagraphs = ['Profile details will be updated soon.'];
  }

  const { resetBookingState, openBookingModal } = booking;

  useLayoutEffect(() => {
    resetBookingState();
  }, [astrologer.id, resetBookingState]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('book') !== '1') return;

    const durationParam = params.get('duration');
    const parsedDuration =
      durationParam === '15' || durationParam === '30' || durationParam === '45' || durationParam === '60'
        ? (Number(durationParam) as ConsultationDuration)
        : null;

    if (user) {
      openBookingModal('duration', parsedDuration);
      return;
    }

    if (parsedDuration) {
      openBookingModal('phone', parsedDuration);
      return;
    }

    openBookingModal('duration');
  }, [user, astrologer.id, openBookingModal]);

  useLayoutEffect(() => {
    document.body.classList.add('astro-detail-active', 'astro-detail-book-sticky-active');
    return () => {
      document.body.classList.remove('astro-detail-active', 'astro-detail-book-sticky-active');
    };
  }, [astrologer.id]);

  useEffect(() => {
    const root = document.querySelector('.page-view');
    root
      ?.querySelectorAll<HTMLElement>('.astro-detail-page [data-reveal]')
      .forEach((el) => el.classList.add('reveal-visible'));
  }, [astrologer.id]);

  const onBookRef = useRef(booking.handleBookNow);
  onBookRef.current = booking.handleBookNow;

  useLayoutEffect(() => {
    publishBookSticky({
      astrologerName: astrologer.name,
      sessionPrice: formatConsultationBase(astrologer, 15),
      duration: 15,
      booking: booking.booking,
      onBook: () => onBookRef.current(),
    });
  }, [astrologer, booking.booking, publishBookSticky]);

  useLayoutEffect(() => () => publishBookSticky(null), [publishBookSticky]);

  return (
    <div className="astro-detail-page" id="astro-detail-top">
      <div className="site-shell astro-detail-page__inner">
        <nav className="astro-detail-breadcrumb" aria-label="Breadcrumb" data-reveal="fade-up" data-reveal-immediate>
          <button type="button" className="astro-detail-breadcrumb__link" onClick={onHome ?? onBack}>
            Home
          </button>
          <span className="astro-detail-breadcrumb__sep">/</span>
          <button type="button" className="astro-detail-breadcrumb__link" onClick={onBack}>
            Astrologers
          </button>
          <span className="astro-detail-breadcrumb__sep">/</span>
          <span className="astro-detail-breadcrumb__current">{astrologer.name}</span>
        </nav>

        <section
          className="astro-detail-hero-wrap"
          data-reveal="fade-up"
          data-reveal-immediate
          data-reveal-delay="40ms"
        >
          <div className="astro-detail-hero">
            <div
              className="astro-detail-hero__copy"
              data-reveal="fade-right"
              data-reveal-immediate
              data-reveal-delay="80ms"
            >
              <p className="astro-detail-hero__badge">
                ✦ VERIFIED ASTROLOGER · {astrologer.specialty.split('&')[0].trim().toUpperCase()}
              </p>
              <h1 className="astro-detail-hero__name">{astrologer.name}</h1>
              <p className="astro-detail-hero__title">{astrologer.title}</p>
              <p className="astro-detail-hero__tagline">{astrologer.tagline}</p>
              <div className="astro-detail-hero__rating">
                <div className="astro-detail-hero__stars" aria-hidden>
                  {[1, 2, 3, 4, 5].map((i) => (
                    <Star
                      key={i}
                      size={18}
                      fill={i <= Math.round(astrologer.rating) ? '#c9a227' : 'none'}
                      stroke="#c9a227"
                      strokeWidth={1.5}
                    />
                  ))}
                </div>
                <div className="astro-detail-hero__rating-row">
                  <span className="astro-detail-hero__score">{astrologer.rating.toFixed(1)}</span>
                  <span className="astro-detail-hero__meta">
                    {astrologer.reviews.toLocaleString('en-IN')} reviews ·{' '}
                    {astrologer.consultations.toLocaleString('en-IN')} consultations
                  </span>
                </div>
              </div>
            </div>

            <div
              className="astro-detail-hero__visual"
              data-reveal="fade-left"
              data-reveal-immediate
              data-reveal-delay="140ms"
            >
              <div className="astro-detail-hero__frame">
                <AstrologerCardShareButton astrologer={astrologer} variant="frame" />
                {astrologer.online && (
                  <span className="astro-detail-hero__live">
                    <span className="astro-detail-hero__live-dot" aria-hidden />
                    LIVE NOW
                  </span>
                )}
                <JgProductImage
                  src={astrologer.portrait}
                  alt={astrologer.name}
                  className="astro-detail-hero__portrait"
                  loading="eager"
                  fetchPriority="high"
                />
              </div>
            </div>
          </div>

          <div className="astro-detail-cta-bar">
            <div className="astro-detail-cta-bar__price-block">
              <p className="astro-detail-cta-bar__price">
                {formatConsultationBase(astrologer, DEFAULT_CONSULTATION_DURATION)}
              </p>
              <p className="astro-detail-cta-bar__sub">FOR 15 MIN · EXCL. GST</p>
            </div>
            <div className="astro-detail-cta-bar__lang">
              <span className="astro-detail-cta-bar__lang-label">SPEAKS</span>
              <p className="astro-detail-cta-bar__lang-list">{languagesList(astrologer.languages)}</p>
            </div>
            <div className="astro-detail-cta-bar__book">
              <button
                type="button"
                className="astro-detail-cta-bar__btn"
                onClick={booking.handleBookNow}
                disabled={booking.booking}
              >
                {booking.booking
                  ? <Loader2 size={18} className="spin" aria-hidden />
                  : <><ArrowRight size={18} strokeWidth={2.25} aria-hidden /> BOOK CONSULTATION</>}
              </button>
              {booking.bookingError && !booking.showModal && (
                <p className="astro-detail-book-error">{booking.bookingError}</p>
              )}
            </div>
          </div>

          <BookingPhoneModal
            open={booking.showModal}
            step={booking.bookingStep}
            astrologerName={astrologer.name}
            duration={booking.duration}
            durationOptions={CONSULTATION_DURATIONS}
            defaultDuration={DEFAULT_CONSULTATION_DURATION}
            priceForDuration={booking.priceForDuration}
            basePriceForDuration={booking.basePriceForDuration}
            gstBreakdownForDuration={booking.gstBreakdownForDuration}
            phone={booking.phone}
            booking={booking.booking}
            bookingError={booking.bookingError}
            onClose={booking.closeBookingModal}
            onBackToDuration={() => {
              booking.setBookingError('');
              booking.setBookingStep('duration');
            }}
            onDurationSelect={(minutes) => {
              booking.setDuration(minutes);
              booking.setBookingError('');
            }}
            onDurationContinue={booking.handleDurationContinue}
            onPhoneChange={booking.setPhone}
            onSubmit={booking.handleGuestPay}
          />
        </section>

        <div className="astro-detail-body" data-reveal="fade-up" data-reveal-immediate>
          <section className="astro-detail-about">
            <h2 className="astro-detail-section-title">About</h2>
            <div className="astro-detail-about__text">
              {bioParagraphs.map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>
          </section>

          <aside className="astro-detail-sidebar">
            <section className="astro-detail-specialities">
              <h2 className="astro-detail-section-title">Specialities</h2>
              <ul className="astro-detail-spec-list">
                {astrologer.specialities.map((spec) => (
                  <li key={spec.title} className="astro-detail-spec-card">
                    <span className="astro-detail-spec-card__icon" aria-hidden>
                      ✦
                    </span>
                    <div>
                      <h3 className="astro-detail-spec-card__title">{spec.title}</h3>
                      <p className="astro-detail-spec-card__desc">{spec.description}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>

            <div className="astro-detail-stats">
              <div className="astro-detail-stats__item">
                <span className="astro-detail-stats__value">{astrologer.exp}+</span>
                <span className="astro-detail-stats__label">YEARS</span>
              </div>
              <div className="astro-detail-stats__item">
                <span className="astro-detail-stats__value">{formatConsultCount(astrologer.consultations)}</span>
                <span className="astro-detail-stats__label">CONSULTS</span>
              </div>
              <div className="astro-detail-stats__item">
                <span className="astro-detail-stats__value">{languageCount(astrologer.languages)}</span>
                <span className="astro-detail-stats__label">LANGUAGES</span>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
