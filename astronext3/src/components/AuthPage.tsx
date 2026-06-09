'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ChevronLeft } from 'lucide-react';
import { ROUTES } from '../routes/paths';
import { ZODIAC_WHEEL_SRC } from '@/lib/imageSrc';
import {
  AUTH_CARD_HINT,
  AUTH_HERO_SUBTITLE,
  AUTH_HERO_TITLE,
  AUTH_OTP_HINT,
} from '../content/siteCopy';
import { useAuth } from '@/context/AuthContext';
import { ApiError } from '@/lib/api';
import { OTP_LENGTH } from '@/lib/otpConstants';

function normalizeRedirect(raw: string | null): string | null {
  if (!raw || !raw.startsWith('/')) return null;
  if (raw.startsWith('//') || raw.startsWith('/api')) return null;
  return raw;
}

function cleanMobile(raw: string): string {
  return raw.trim().replace(/\D/g, '').slice(-10);
}

type AuthStep = 'mobile' | 'otp';

export default function AuthPage({ mode: _mode }: { mode: 'login' | 'signup' }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isLoading, sendOtp, verifyOtp, loginWithGoogle } = useAuth();
  const redirect = normalizeRedirect(searchParams.get('redirect'));

  useEffect(() => {
    if (!isLoading && user) {
      router.replace(redirect ?? ROUTES.home);
    }
  }, [user, isLoading, redirect, router]);

  const [step, setStep] = useState<AuthStep>('mobile');
  const [mobile, setMobile] = useState('');
  const [verifiedMobile, setVerifiedMobile] = useState('');
  const [otpDigits, setOtpDigits] = useState<string[]>(() => Array(OTP_LENGTH).fill(''));
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  const afterLogin = () => router.push(redirect ?? ROUTES.home);

  const resetOtpInputs = useCallback(() => {
    setOtpDigits(Array(OTP_LENGTH).fill(''));
  }, []);

  useEffect(() => {
    if (step !== 'otp') return;
    const id = window.setTimeout(() => otpRefs.current[0]?.focus(), 0);
    return () => window.clearTimeout(id);
  }, [step, verifiedMobile]);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleaned = cleanMobile(mobile);
    if (cleaned.length !== 10) {
      setError('Please enter a valid 10-digit mobile number');
      return;
    }
    setSubmitting(true);
    try {
      await sendOtp(cleaned);
      setVerifiedMobile(cleaned);
      setStep('otp');
      resetOtpInputs();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not send OTP. Try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const otp = otpDigits.join('');
    if (otp.length !== OTP_LENGTH) {
      setError(`Please enter the ${OTP_LENGTH}-digit code`);
      return;
    }
    setSubmitting(true);
    try {
      await verifyOtp(verifiedMobile, otp);
      afterLogin();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Invalid or expired code. Try again.');
      resetOtpInputs();
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (!verifiedMobile || submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      await sendOtp(verifiedMobile);
      resetOtpInputs();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not resend OTP. Try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleChangeNumber = () => {
    setStep('mobile');
    setError(null);
    setVerifiedMobile('');
    resetOtpInputs();
  };

  const updateOtpDigit = (index: number, value: string) => {
    const digit = value.replace(/\D/g, '').slice(-1);
    setOtpDigits((prev) => {
      const next = [...prev];
      next[index] = digit;
      return next;
    });
    if (digit && index < OTP_LENGTH - 1) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH);
    if (!pasted) return;
    const chars = pasted.split('');
    setOtpDigits((prev) => {
      const next = [...prev];
      chars.forEach((ch, i) => {
        next[i] = ch;
      });
      return next;
    });
    const focusIndex = Math.min(chars.length, OTP_LENGTH - 1);
    otpRefs.current[focusIndex]?.focus();
  };

  const handleGoogle = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await loginWithGoogle();
      afterLogin();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Google sign-in failed. Try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <section className="auth-hero" aria-labelledby="auth-hero-title" data-reveal="fade-up" data-reveal-immediate>
        <div className="auth-hero__intro" data-reveal="fade-up" data-reveal-immediate>
          <h1 id="auth-hero-title" className="auth-hero__title">
            {AUTH_HERO_TITLE}
          </h1>
          <p className="auth-hero__subtitle">{AUTH_HERO_SUBTITLE}</p>
        </div>

        <div className="auth-hero__grid">
          <div
            className="auth-hero__visual"
            aria-hidden="true"
            data-reveal="fade-right"
            data-reveal-immediate
            data-reveal-delay="80ms"
          >
            <img
              src={ZODIAC_WHEEL_SRC}
              alt=""
              className="auth-zodiac-wheel-img zodiac-wheel-asset"
              width={1000}
              height={1000}
              loading="eager"
              decoding="async"
            />
          </div>

          <div
            className="auth-card interactive-card"
            data-reveal="flip-in"
            data-reveal-immediate
            data-reveal-delay="140ms"
          >
            <div className="auth-card__body">
              <h2 className="auth-card__title">{step === 'mobile' ? 'Welcome' : 'Verify OTP'}</h2>
              <p className="auth-card__hint">
                {step === 'mobile' ? AUTH_CARD_HINT : AUTH_OTP_HINT(verifiedMobile)}
              </p>
              {error && (
                <p role="alert" className="auth-error">
                  {error}
                </p>
              )}

              {step === 'mobile' ? (
                <form className="auth-card__form" onSubmit={handleSendOtp} noValidate>
                  <div className="auth-field">
                    <label className="auth-field__label" htmlFor="auth-mobile">
                      Mobile Number
                    </label>
                    <div className="auth-mobile-row">
                      <span className="auth-mobile-prefix">+91</span>
                      <input
                        id="auth-mobile"
                        type="tel"
                        className="auth-field__input auth-field__input--plain"
                        value={mobile}
                        onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                        placeholder="10-digit number"
                        autoComplete="tel-national"
                        inputMode="numeric"
                      />
                    </div>
                  </div>
                  <button type="submit" className="auth-card__submit" disabled={submitting}>
                    {submitting ? 'Sending code…' : 'Send OTP on WhatsApp'}
                  </button>
                </form>
              ) : (
                <form className="auth-card__form" onSubmit={handleVerifyOtp} noValidate>
                  <div className="auth-otp-boxes" role="group" aria-label="One-time password">
                    {otpDigits.map((digit, index) => (
                      <input
                        key={index}
                        ref={(el) => {
                          otpRefs.current[index] = el;
                        }}
                        type="text"
                        inputMode="numeric"
                        autoComplete={index === 0 ? 'one-time-code' : 'off'}
                        className="auth-otp-box"
                        value={digit}
                        maxLength={1}
                        aria-label={`Digit ${index + 1} of ${OTP_LENGTH}`}
                        onChange={(e) => updateOtpDigit(index, e.target.value)}
                        onKeyDown={(e) => handleOtpKeyDown(index, e)}
                        onPaste={handleOtpPaste}
                        disabled={submitting}
                      />
                    ))}
                  </div>
                  <button type="submit" className="auth-card__submit" disabled={submitting}>
                    {submitting ? 'Verifying…' : 'Verify & sign in'}
                  </button>
                  <div className="auth-otp-actions">
                    <button
                      type="button"
                      className="auth-card__switch-link"
                      onClick={handleResendOtp}
                      disabled={submitting}
                    >
                      Resend code
                    </button>
                    <button
                      type="button"
                      className="auth-card__switch-link"
                      onClick={handleChangeNumber}
                      disabled={submitting}
                    >
                      Change number
                    </button>
                  </div>
                </form>
              )}

              {step === 'mobile' && (
                <>
                  <div className="auth-divider">
                    <span>or</span>
                  </div>

                  <button
                    type="button"
                    className="auth-google-btn"
                    onClick={handleGoogle}
                    disabled={submitting}
                  >
                    <svg className="auth-google-btn__icon" viewBox="0 0 24 24" aria-hidden>
                      <path
                        fill="#4285F4"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                      />
                    </svg>
                    {submitting ? 'Signing in…' : 'Continue with Google'}
                  </button>
                </>
              )}

              <button type="button" className="auth-back-btn" onClick={() => router.push(ROUTES.home)}>
                <ChevronLeft size={16} aria-hidden />
                Back to home
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
