'use client';

import { useCallback, useState } from 'react';
import type { BookingModalStep } from '@/components/BookingPhoneModal';
import {
  checkUserByPhone,
  createGuestUser,
  initConsultationPayment,
  redirectToPayu,
} from '@/lib/consultationPayments';
import { normalizeIndianMobile } from '@/lib/phone';
import {
  consultationBaseForDuration,
  consultationGstInr,
  consultationTotalInr,
  DEFAULT_CONSULTATION_DURATION,
  effectivePricePerMinute,
  formatConsultationBase,
  formatConsultationTotal,
  formatSessionPriceInr,
  type ConsultationDuration,
} from '@/content/astrologerPricing';
import type { Astrologer } from '@/content/astrologersData';

type AuthUser = {
  id: string | number;
  name: string;
  email: string;
  mobile?: string;
};

export function useConsultationBooking(astrologer: Astrologer, user: AuthUser | null) {
  const [showModal, setShowModal] = useState(false);
  const [bookingStep, setBookingStep] = useState<BookingModalStep>('duration');
  const [phone, setPhone] = useState('');
  const [duration, setDuration] = useState<ConsultationDuration | null>(null);
  const [booking, setBooking] = useState(false);
  const [bookingError, setBookingError] = useState('');

  const pricePerMinute = effectivePricePerMinute(astrologer);
  const priceForDuration = useCallback(
    (minutes: ConsultationDuration) => formatConsultationTotal(astrologer, minutes),
    [astrologer],
  );

  const basePriceForDuration = useCallback(
    (minutes: ConsultationDuration) => formatConsultationBase(astrologer, minutes),
    [astrologer],
  );

  const gstBreakdownForDuration = useCallback(
    (minutes: ConsultationDuration) => {
      const base = consultationBaseForDuration(astrologer, minutes);
      const gst = consultationGstInr(base);
      const total = consultationTotalInr(base);
      return {
        base: formatSessionPriceInr(base),
        gst: formatSessionPriceInr(gst),
        total: formatSessionPriceInr(total),
      };
    },
    [astrologer],
  );

  const openBookingModal = useCallback(
    (step: BookingModalStep = 'duration', initialDuration: ConsultationDuration | null = null) => {
      setBookingError('');
      setBookingStep(step);
      setDuration(initialDuration ?? (step === 'duration' ? DEFAULT_CONSULTATION_DURATION : null));
      setShowModal(true);
    },
    [],
  );

  const closeBookingModal = useCallback(() => {
    if (booking) return;
    setShowModal(false);
    setBookingStep('duration');
    setDuration(null);
    setBookingError('');
  }, [booking]);

  const resetBookingState = useCallback(() => {
    setDuration(null);
    setShowModal(false);
    setBookingStep('duration');
    setBookingError('');
  }, []);

  const initiatePayment = useCallback(
    async (
      userId: string,
      userPhone: string,
      userName: string,
      userEmail: string,
      minutes: ConsultationDuration,
    ) => {
      const result = await initConsultationPayment({
        astrologer_id: String(astrologer.id),
        astrologer_name: astrologer.name,
        astrologer_slug: astrologer.slug,
        price_per_minute: pricePerMinute,
        duration_minutes: minutes,
        user_id: userId,
        phone: userPhone,
        email: userEmail,
        customer_name: userName,
      });
      redirectToPayu(result.payu_action, result.payu_fields);
    },
    [astrologer, pricePerMinute],
  );

  const proceedAfterDuration = useCallback(
    async (minutes: ConsultationDuration) => {
      if (user) {
        setBooking(true);
        try {
          await initiatePayment(
            String(user.id),
            user.mobile ?? '',
            user.name,
            user.email,
            minutes,
          );
        } catch (e) {
          setBookingError(e instanceof Error ? e.message : 'Something went wrong');
          setBooking(false);
        }
        return;
      }
      setBookingStep('phone');
    },
    [initiatePayment, user],
  );

  const handleBookNow = useCallback(() => {
    openBookingModal('duration');
  }, [openBookingModal]);

  const handleDurationContinue = useCallback(() => {
    const minutes = duration ?? DEFAULT_CONSULTATION_DURATION;
    setDuration(minutes);
    setBookingError('');
    void proceedAfterDuration(minutes);
  }, [duration, proceedAfterDuration]);

  const handleGuestPay = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setBookingError('');
      const minutes = duration ?? DEFAULT_CONSULTATION_DURATION;
      const cleaned = normalizeIndianMobile(phone);
      if (cleaned.length !== 10) {
        setBookingError('Enter a valid 10-digit mobile number');
        return;
      }
      setBooking(true);
      try {
        const check = await checkUserByPhone(cleaned);
        let userId: string;
        let userName = '';
        if (check?.found) {
          userId = check.user_id;
          userName = check.name;
        } else {
          const guest = await createGuestUser(cleaned);
          userId = guest.user_id;
        }
        await initiatePayment(userId, cleaned, userName, '', minutes);
      } catch (e) {
        setBookingError(e instanceof Error ? e.message : 'Something went wrong');
        setBooking(false);
      }
    },
    [duration, initiatePayment, phone],
  );

  return {
    showModal,
    bookingStep,
    phone,
    duration,
    booking,
    bookingError,
    priceForDuration,
    basePriceForDuration,
    gstBreakdownForDuration,
    setPhone,
    setBookingStep,
    setDuration,
    setBookingError,
    openBookingModal,
    closeBookingModal,
    resetBookingState,
    handleBookNow,
    handleDurationContinue,
    handleGuestPay,
  };
}
