'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowRight, Check, Minus, Plus, Trash2, X } from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import ScrollToTop from '@/components/ScrollToTop';
import AstrologerEnrolCallbackButton from '@/components/AstrologerEnrolCallbackButton';
import WhatsAppChatButton from '@/components/WhatsAppChatButton';
import FloatingCartBar from '@/components/FloatingCartBar';
import CheckoutPaySticky from '@/components/CheckoutPaySticky';
import AstrologerBookSticky from '@/components/AstrologerBookSticky';
import FooterSocialLinks from '@/components/FooterSocialLinks';
const FOOTER_LOGO_SRC = '/brand/astronext-full-logo-enrol.svg';
import { getNavLogoThemeFromPath } from '@/content/logoThemes';
import {
  isAstrologerDetailPath,
  isAstrologerEnrolPath,
  isAstrologersJoinMainPage,
  isHeroOverlayPath,
  pathnameToTab,
  ROUTES,
} from '@/routes/paths';
import {
  FOOTER_ABOUT,
  FOOTER_CONTACT_INTRO,
  SITE_HEADING,
  SUPPORT_EMAIL,
} from '@/content/siteCopy';
import { CartProvider, useCart } from '@/context/CartContext';
import { CheckoutStickyProvider, useCheckoutSticky } from '@/context/CheckoutStickyContext';
import { AstrologerBookStickyProvider, useAstrologerBookSticky } from '@/context/AstrologerBookStickyContext';
import { PujaBookingProvider, usePujaBooking } from '@/context/PujaBookingContext';
import { useScrollReveal } from '@/hooks/useScrollReveal';
import { formatInr } from '@/lib/formatInr';
function SiteShellInner({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const activeTab = pathnameToTab(pathname);
  const isEnrolPage = isAstrologerEnrolPath(pathname);
  const isJoinAstrologerPage = isAstrologersJoinMainPage(pathname);
  const navLogoTheme = getNavLogoThemeFromPath(pathname);
  const isHeroOverlayPage =
    isHeroOverlayPath(pathname) && !isAstrologerDetailPath(pathname) && !isEnrolPage;
  const { cartCount, cartItems, subtotal, incrementQty, decrementQty, removeFromCart } = useCart();
  const { snapshot: checkoutSticky } = useCheckoutSticky();
  const { snapshot: astrologerBookSticky } = useAstrologerBookSticky();
  const { selectedPuja, closePujaModal } = usePujaBooking();
  const [isScrolled, setIsScrolled] = useState(false);
  const [bookingForm, setBookingForm] = useState({ name: '', dob: '', gotra: '' });
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [footerEmail, setFooterEmail] = useState('');
  const [footerQuery, setFooterQuery] = useState('');
  const [footerSubmitted, setFooterSubmitted] = useState(false);
  const [footerSubmitting, setFooterSubmitting] = useState(false);
  const [footerError, setFooterError] = useState('');
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutUiReady, setCheckoutUiReady] = useState(false);

  const navHeaderClass = [
    'nav-header',
    activeTab === 'home' && 'nav-header--home',
    isHeroOverlayPage && 'nav-header--overlay',
    !isHeroOverlayPage &&
      activeTab !== 'home' &&
      activeTab !== 'login' &&
      activeTab !== 'signup' &&
      'nav-header--inner',
    isScrolled && 'scrolled',
  ]
    .filter(Boolean)
    .join(' ');

  useEffect(() => {
    setCheckoutUiReady(true);
  }, []);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 8);
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setIsScrolled(false);
    setCartOpen(false);
  }, [pathname]);

  const isAstrologerDetail = isAstrologerDetailPath(pathname);

  const showFloatingCartBar =
    cartCount > 0 &&
    !cartOpen &&
    !isAstrologerDetail &&
    activeTab !== 'cart' &&
    activeTab !== 'login' &&
    activeTab !== 'signup';

  useEffect(() => {
    document.body.classList.toggle('site-cart-bar-visible', showFloatingCartBar);
    return () => document.body.classList.remove('site-cart-bar-visible');
  }, [showFloatingCartBar]);

  useEffect(() => {
    document.body.classList.toggle('site-cart-open', cartOpen);
    return () => document.body.classList.remove('site-cart-open');
  }, [cartOpen]);

  useEffect(() => {
    if (selectedPuja) {
      setBookingForm({ name: '', dob: '', gotra: '' });
      setBookingSuccess(false);
    }
  }, [selectedPuja]);

  useScrollReveal([pathname]);

  const handleBookPujaSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingForm.name || !bookingForm.dob) {
      alert('Please provide devotee name and birth date for the holy rituals.');
      return;
    }
    setBookingSuccess(true);
  };

  const sendViaFormSubmit = async (email: string, query: string): Promise<void> => {
    const res = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(SUPPORT_EMAIL)}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        email,
        message: query,
        _subject: `AstroNext website enquiry from ${email}`,
        _replyto: email,
        _captcha: 'false',
        _template: 'table',
      }),
    });

    const data = (await res.json().catch(() => ({}))) as { success?: string | boolean; message?: string };
    const ok = data.success === 'true' || data.success === true;

    if (!ok) {
      const needsActivation = String(data.message ?? '').toLowerCase().includes('activation');
      if (needsActivation) {
        throw new Error(
          `Form delivery needs a one-time activation. Check ${SUPPORT_EMAIL} for the FormSubmit activation link, then try again.`,
        );
      }
      throw new Error(data.message || `Could not send your message. Please email us at ${SUPPORT_EMAIL}.`);
    }
  };

  const handleFooterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!footerEmail || !footerQuery || footerSubmitting) return;

    setFooterSubmitting(true);
    setFooterError('');

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ email: footerEmail, query: footerQuery }),
      });

      const data = (await res.json().catch(() => ({}))) as { detail?: string; code?: string };

      if (!res.ok) {
        if (res.status === 502) {
          await sendViaFormSubmit(footerEmail, footerQuery);
        } else {
          throw new Error(data.detail || 'Failed to send message');
        }
      }

      setFooterSubmitted(true);
      setFooterEmail('');
      setFooterQuery('');
      setTimeout(() => setFooterSubmitted(false), 4000);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to send message';
      setFooterError(message);
    } finally {
      setFooterSubmitting(false);
    }
  };

  return (
    <div className="app-container interactive-page min-h-screen font-sans antialiased">
      <ScrollToTop />
      <div className="space-sparkles" />

      <SiteHeader
        headerClassName={navHeaderClass}
        logoTheme={navLogoTheme}
        logoCompact={isScrolled && !isHeroOverlayPage && activeTab !== 'home'}
        logoPriority={activeTab === 'home' || isHeroOverlayPage}
        cartCount={cartCount}
        cartOpen={cartOpen}
        onCartClick={() => setCartOpen(true)}
      />

      <main
        className={`main-content ${
          activeTab !== 'home' &&
          activeTab !== 'login' &&
          activeTab !== 'signup' &&
          !isHeroOverlayPage
            ? 'main-content--with-nav-gap'
            : ''
        } ${isHeroOverlayPage ? 'main-content--hero-overlay' : ''} ${isEnrolPage ? 'main-content--enrol' : ''}`}
      >
        <div
          key={pathname}
          className={`page-view page-view--${activeTab}${isEnrolPage ? ' page-view--enrol' : ''}`}
        >
          {children}
        </div>
      </main>

      {!isEnrolPage ? <footer className="mega-footer">
        <div className="footer-inner">
          <div className="footer-top-row">
            <Link href={ROUTES.home} className="footer-top-logo">
              <img
                src={FOOTER_LOGO_SRC}
                alt={`Astronext.ai — ${SITE_HEADING}`}
                className="footer-top-logo__img"
                width={352}
                height={299}
                loading="lazy"
                decoding="async"
              />
            </Link>
            <nav className="footer-top-nav" aria-label="Legal policies">
              <ul className="footer-legal-inline">
                <li>
                  <Link href="/privacy">Privacy Policy</Link>
                </li>
                <li>
                  <Link href="/refund">Refund Policy</Link>
                </li>
                <li>
                  <Link href="/terms">Terms &amp; Conditions</Link>
                </li>
              </ul>
            </nav>
          </div>

          <div className="footer-grid">
            <div className="footer-col footer-col--brand">
              <h4>About Astro AI</h4>
              <p>{FOOTER_ABOUT}</p>
            </div>

            <div className="footer-col footer-col--form">
              <h4>We&apos;d be glad to connect with you.</h4>
              {footerSubmitted ? (
                <p className="footer-success-msg">Thank you! We will reach out soon.</p>
              ) : (
                <form onSubmit={handleFooterSubmit} className="footer-input-group">
                  <input
                    type="email"
                    className="footer-input"
                    placeholder="Type Email ID"
                    value={footerEmail}
                    onChange={(e) => setFooterEmail(e.target.value)}
                    disabled={footerSubmitting}
                    required
                    suppressHydrationWarning
                  />
                  <input
                    type="text"
                    className="footer-input"
                    placeholder="Type your query"
                    value={footerQuery}
                    onChange={(e) => setFooterQuery(e.target.value)}
                    disabled={footerSubmitting}
                    required
                    suppressHydrationWarning
                  />
                  {footerError ? <p className="footer-error-msg">{footerError}</p> : null}
                  <button
                    type="submit"
                    className="footer-submit-btn"
                    disabled={footerSubmitting}
                    suppressHydrationWarning
                  >
                    {footerSubmitting ? 'Sending…' : 'Submit'}
                  </button>
                </form>
              )}
            </div>

            <div id="footer-contact" className="footer-col footer-col--contact">
              <h4>Contact Us</h4>
              <p className="footer-contact-line">{FOOTER_CONTACT_INTRO}</p>
              <p className="footer-email-line">
                <span className="footer-email-label">Email ID:</span>{' '}
                <a href={`mailto:${SUPPORT_EMAIL}`} className="footer-email-value">
                  {SUPPORT_EMAIL}
                </a>
              </p>
              <FooterSocialLinks />
            </div>
          </div>

          <div className="footer-bottom">
            <p>© 2026 astronext.ai</p>
          </div>
        </div>
      </footer> : null}

      <button
        type="button"
        className={`site-cart-backdrop${cartOpen ? ' is-visible' : ''}`}
        aria-label="Close cart"
        onClick={() => setCartOpen(false)}
      />

      <aside className={`site-cart-drawer${cartOpen ? ' is-open' : ''}`} aria-hidden={!cartOpen}>
        <header className="site-cart-drawer__head">
          <div>
            <p className="site-cart-drawer__title">Shopping Cart</p>
            <p className="site-cart-drawer__count">{cartCount} items</p>
          </div>
          <button type="button" className="site-cart-drawer__close" onClick={() => setCartOpen(false)}>
            <X size={18} />
          </button>
        </header>

        <div className="site-cart-drawer__body">
          {cartItems.length === 0 ? (
            <div className="site-cart-empty">
              <p className="site-cart-empty__title">Your cart is empty</p>
              <p className="site-cart-empty__desc">Add divine products to begin your sacred checkout.</p>
            </div>
          ) : (
            cartItems.map((item) => (
              <article key={item.productId} className="site-cart-item">
                <div className="site-cart-item__thumb">
                  {item.image ? <img src={item.image} alt={item.name} loading="lazy" /> : <span aria-hidden>🛍</span>}
                </div>
                <div className="site-cart-item__meta">
                  <p className="site-cart-item__name">{item.name}</p>
                  <p className="site-cart-item__price">₹{formatInr(item.price)}</p>
                  <div className="site-cart-item__controls">
                    <button type="button" aria-label="Decrease quantity" onClick={() => decrementQty(item.productId)}>
                      <Minus size={14} />
                    </button>
                    <span>{item.qty}</span>
                    <button type="button" aria-label="Increase quantity" onClick={() => incrementQty(item.productId)}>
                      <Plus size={14} />
                    </button>
                  </div>
                </div>
                <button
                  type="button"
                  className="site-cart-item__remove"
                  aria-label={`Remove ${item.name}`}
                  onClick={() => removeFromCart(item.productId)}
                >
                  <Trash2 size={16} />
                </button>
              </article>
            ))
          )}
        </div>

        <footer className="site-cart-drawer__foot">
          <div className="site-cart-row">
            <span>Subtotal</span>
            <strong>₹{formatInr(subtotal)}</strong>
          </div>
          <div className="site-cart-row">
            <span>Tax</span>
            <strong>₹0.00</strong>
          </div>
          <div className="site-cart-delivery">Free delivery on orders above ₹500</div>
          <div className="site-cart-row site-cart-row--total">
            <span>Total</span>
            <strong>₹{formatInr(subtotal)}</strong>
          </div>
          <div className="site-cart-actions">
            <button type="button" className="site-cart-btn site-cart-btn--ghost" onClick={() => setCartOpen(false)}>
              Close
            </button>
            <button
              type="button"
              className="site-cart-btn site-cart-btn--primary"
              onClick={() => {
                setCartOpen(false);
                router.push(ROUTES.cart);
              }}
            >
              View Cart <ArrowRight size={15} />
            </button>
          </div>
        </footer>
      </aside>

      {showFloatingCartBar ? (
        <FloatingCartBar itemCount={cartCount} subtotal={subtotal} />
      ) : null}

      {checkoutUiReady && checkoutSticky ? <CheckoutPaySticky {...checkoutSticky} /> : null}

      {isJoinAstrologerPage ? (
        <AstrologerEnrolCallbackButton />
      ) : (
        <WhatsAppChatButton className="wa-chat-widget--floating" />
      )}

      {astrologerBookSticky ? <AstrologerBookSticky {...astrologerBookSticky} /> : null}

      {selectedPuja && (
        <div className="modal-overlay">
          <div className="modal-content">
            <button type="button" className="modal-close-x" onClick={closePujaModal}>
              <X size={20} />
            </button>

            {!bookingSuccess ? (
              <div>
                <h3 className="modal-title">Schedule {selectedPuja.title}</h3>
                <p style={{ fontSize: '0.9rem', color: 'rgba(37, 21, 69, 0.7)', marginBottom: '1.8rem' }}>
                  Provide devotee credentials so the Pandits can chant custom gotra sankalp mantras during live Yajna.
                </p>
                <form onSubmit={handleBookPujaSubmit}>
                  <div className="form-group">
                    <label className="form-label">Devotee Name</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. Rahul Sharma"
                      value={bookingForm.name}
                      onChange={(e) => setBookingForm({ ...bookingForm, name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Birth Date</label>
                    <input
                      type="date"
                      className="form-input"
                      value={bookingForm.dob}
                      onChange={(e) => setBookingForm({ ...bookingForm, dob: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Vedic Gotra (Optional)</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. Kashyap, Bhardwaj"
                      value={bookingForm.gotra}
                      onChange={(e) => setBookingForm({ ...bookingForm, gotra: e.target.value })}
                    />
                  </div>

                  <button type="submit" className="submit-btn" style={{ marginTop: '1rem' }}>
                    Confirm & Proceed ({selectedPuja.price})
                  </button>
                </form>
              </div>
            ) : (
              <div className="success-message">
                <div className="success-icon-box">
                  <Check size={36} />
                </div>
                <h3 className="modal-title" style={{ fontSize: '1.8rem', marginBottom: '0.8rem' }}>
                  Sankalp Confirmed!
                </h3>
                <p
                  style={{
                    fontSize: '0.95rem',
                    color: 'rgba(37, 21, 69, 0.8)',
                    marginBottom: '1.5rem',
                    lineHeight: '1.5',
                  }}
                >
                  Pranam, <strong>{bookingForm.name}</strong>. Your custom live broadcast details for{' '}
                  <strong>{selectedPuja.title}</strong> have been scheduled successfully.
                </p>
                <div
                  style={{
                    background: '#f5fbf6',
                    border: '1px dashed #25D366',
                    padding: '1rem',
                    borderRadius: '12px',
                    fontSize: '0.85rem',
                    color: '#1a7a3b',
                    fontWeight: 600,
                    marginBottom: '2rem',
                  }}
                >
                  Ritual coordinates and private webstream link sent to your registered WhatsApp channel.
                </div>
                <button type="button" className="submit-btn" onClick={closePujaModal}>
                  Blessed Be
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function SiteShell({ children }: { children: ReactNode }) {
  return (
    <CartProvider>
      <CheckoutStickyProvider>
        <AstrologerBookStickyProvider>
          <PujaBookingProvider>
            <SiteShellInner>{children}</SiteShellInner>
          </PujaBookingProvider>
        </AstrologerBookStickyProvider>
      </CheckoutStickyProvider>
    </CartProvider>
  );
}
