'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { HeroStardust } from '@/components/HeroStardust';
import heroWoman from '@/assets/generated/hero-woman.png';
import meditationWoman from '@/assets/generated/meditation-woman.png';
import pujaItems from '@/assets/generated/puja-items.png';
import devotionWaveBg from '@/assets/devotion-wave-bg.svg';
import AppQrMockup from '@/components/AppQrMockup';
import HeroWhatsAppCta from '@/components/HeroWhatsAppCta';
import WhatsAppPhoneMockup from '@/components/WhatsAppPhoneMockup';
import ZodiacWheel from '@/components/ZodiacWheel';
import {
  FAQ_ITEMS,
  HERO_TICKER_TEXT,
  HOME_HERO_SUBTITLE,
  HOME_HERO_TITLE,
  HOME_HERO_TITLE_LINES,
  HOME_KUNDLI_CTA,
  HOME_KUNDLI_FEATURES,
  HOME_KUNDLI_LEAD,
  HOME_KUNDLI_TITLE,
  HOME_SECTION2_BODY,
  HOME_SECTION2_SUBTITLE,
  HOME_SECTION2_TITLE,
  WHY_ASTRONEXT_FEATURES,
} from '@/content/siteCopy';
import type { JgProduct } from '@/content/jgStoreProducts';
import ShopProductCard from '@/components/ShopProductCard';
import { ROUTES } from '@/routes/paths';
import { useCart } from '@/context/CartContext';
import { imageSrc } from '@/lib/imageSrc';
import TextReveal from '@/components/TextReveal';
import TestimonialsShowcase from '@/components/TestimonialsShowcase';

type HomePageProps = {
  products?: JgProduct[];
};
const HOME_PRODUCTS_PER_PAGE = 8;

export default function HomePage({ products = [] }: HomePageProps) {
  const router = useRouter();
  const { cartItems, handleAddToCart, incrementQty, decrementQty } = useCart();
  const [activeFaq, setActiveFaq] = useState<number | null>(null);
  const [productsPage, setProductsPage] = useState(1);
  const totalProductPages = Math.max(1, Math.ceil(products.length / HOME_PRODUCTS_PER_PAGE));
  const safeProductsPage = Math.min(productsPage, totalProductPages);
  const paginatedProducts = useMemo(() => {
    const start = (safeProductsPage - 1) * HOME_PRODUCTS_PER_PAGE;
    return products.slice(start, start + HOME_PRODUCTS_PER_PAGE);
  }, [products, safeProductsPage]);

  return (
    <div className="page-section">
      <div className="hero-fold">
        <section className="hero-section">
          <HeroStardust />
          <div className="hero-left" data-reveal="fade-up" data-reveal-immediate>
            <h1 className="hero-title">
              {HOME_HERO_TITLE_LINES.map((line) => (
                <span key={line} className="hero-title-line">
                  {line}
                </span>
              ))}
            </h1>
            <p className="hero-subtitle">{HOME_HERO_SUBTITLE}</p>
            <div className="hero-cta-row">
              <HeroWhatsAppCta />
            </div>
          </div>
          <div className="hero-right" data-reveal="fade-up" data-reveal-immediate data-reveal-delay="120ms">
            <div className="hero-visual-stack">
              <div className="hero-wheel-layer" aria-hidden="true">
                <div className="hero-zodiac-spin">
                  <ZodiacWheel className="zodiac-wheel-bg zodiac-wheel-svg" />
                </div>
              </div>
              <div className="hero-woman-layer">
                <div className="hero-woman-cutout">
                  <img
                    src={imageSrc(heroWoman)}
                    className="hero-woman-fg hero-woman-fg--generated"
                    alt="Spiritual Indian Woman in Namaste Pose"
                    decoding="async"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className="hero-ticker-bar">
          <p className="hero-ticker-text">{HERO_TICKER_TEXT}</p>
        </div>
      </div>

      <section className="devotion-section" data-reveal="fade-up">
        <h2 className="devotion-title">{HOME_SECTION2_TITLE}</h2>
        <p className="devotion-subtitle">{HOME_SECTION2_SUBTITLE}</p>
        <div className="devotion-divider" aria-hidden="true" />
        <TextReveal as="p" className="devotion-body">
          {HOME_SECTION2_BODY}
        </TextReveal>
        <div className="devotion-phone-stage">
          <div className="devotion-phone-wrap">
            <div className="devotion-phone-backdrop" aria-hidden="true">
              <img className="devotion-wave-mesh" src={imageSrc(devotionWaveBg)} alt="" />
              <div className="devotion-wave-glow" aria-hidden="true" />
            </div>
            <WhatsAppPhoneMockup />
            <HeroWhatsAppCta className="devotion-whatsapp-cta" />
          </div>
        </div>
      </section>

      <section className="cosmic-section" data-reveal="fade">
        <div className="cosmic-section__stars" aria-hidden="true" />
        <div className="cosmic-section__smoke" aria-hidden="true" />
        <div className="cosmic-inner">
          <div className="cosmic-visual" data-reveal="fade-right" data-reveal-delay="80ms">
            <div className="cosmic-visual__backdrop" aria-hidden="true">
              <div className="cosmic-visual__sky" />
              <div className="cosmic-visual__smoke" />
              <div className="cosmic-zodiac-spin">
                <ZodiacWheel className="zodiac-wheel-bg zodiac-wheel-svg zodiac-wheel--cosmic" />
              </div>
            </div>
            <div className="cosmic-figure-layer">
              <img
                src={imageSrc(meditationWoman)}
                alt="Meditation and cosmic alignment"
                className="cosmic-woman section-photo"
                loading="lazy"
                decoding="async"
              />
            </div>
          </div>
          <div className="cosmic-content" data-reveal="fade-left" data-reveal-delay="160ms">
            <h2 className="cosmic-headline">{HOME_KUNDLI_TITLE}</h2>
            <div className="cosmic-divider" aria-hidden="true" />
            <TextReveal as="p" className="cosmic-lead">
              {HOME_KUNDLI_LEAD}
            </TextReveal>
            <ul className="cosmic-features">
              {HOME_KUNDLI_FEATURES.map((feature) => (
                <li key={feature}>
                  <span className="cosmic-check" aria-hidden="true"> </span>
                  {feature}
                </li>
              ))}
            </ul>
            <button
              type="button"
              className="cosmic-cta-btn"
              onClick={() => router.push(ROUTES.kundali)}
              suppressHydrationWarning
            >
              {HOME_KUNDLI_CTA}
            </button>
          </div>
        </div>
      </section>

      <section className="puja-promo-section" data-reveal="fade-up">
        <h2 className="puja-promo-title">Embrace Divine Grace</h2>
        <p className="puja-promo-subtitle">Book Your Home Puja Today</p>
        <div className="puja-promo-divider" aria-hidden="true" />
        <TextReveal as="p" className="puja-promo-body">
          Bring sacred rituals to your doorstep with our customized puja services. Led by experienced priests, each
          ceremony is rooted in ancient traditions and thoughtfully tailored to your spiritual needs.
        </TextReveal>
        <button
          type="button"
          className="puja-promo-btn puja-promo-btn--inactive"
          aria-disabled="true"
          tabIndex={-1}
          suppressHydrationWarning
        >
          Book Your Puja
        </button>
        <div className="puja-promo-visual">
          <img
            src={imageSrc(pujaItems)}
            alt="Traditional puja kalash with offerings"
            className="puja-promo-image"
            loading="lazy"
            decoding="async"
          />
        </div>
      </section>

      <section className="testimonials-section testimonials-section--showcase">
        <TestimonialsShowcase title="Customer Reviews" />
      </section>

      <section className="products-section" data-reveal="fade-up">
        <div className="product-section-header">
          <h2 className="section-heading section-heading--center">Our Divine Products</h2>
          <p className="section-subline section-subline--center">Explore our exclusive range of Divine Products</p>
          <div style={{ maxWidth: '750px', margin: '0 auto' }}>
            <TextReveal as="p" className="section-body section-body--center">
              Discover our curated Divine Products — sacred items and meaningful gifts designed to inspire peace,
              positivity, and spiritual connection. Elevate your space and soul with tradition.
            </TextReveal>
          </div>
        </div>

        <h3 className="title-shop title-shop--center" data-reveal="fade-up">
          Shop
        </h3>
        <div className="shop-cards-grid products-slider-grid--pdf" data-reveal="fade-up" data-reveal-stagger>
          {products.length === 0 ? (
            <p className="section-body section-body--center">Products are loading from our store. Please check back shortly.</p>
          ) : (
            paginatedProducts.map((prod, index) => (
              <ShopProductCard
                key={prod.id}
                name={prod.name}
                category={prod.category}
                price={prod.price}
                image={prod.image}
                themeIndex={index}
                cartQty={cartItems.find((item) => item.productId === prod.id)?.qty ?? 0}
                onAddToCart={() =>
                  handleAddToCart({
                    productId: prod.id,
                    name: prod.name,
                    price: prod.price,
                    image: prod.image,
                  })
                }
                onIncrement={() => incrementQty(prod.id)}
                onDecrement={() => decrementQty(prod.id)}
              />
            ))
          )}
        </div>
        {products.length > HOME_PRODUCTS_PER_PAGE ? (
          <nav className="home-products-pagination" aria-label="Home products pagination">
            <button
              type="button"
              className="home-products-pagination__btn"
              onClick={() => setProductsPage((p) => Math.max(1, p - 1))}
              disabled={safeProductsPage === 1}
              suppressHydrationWarning
            >
              Previous
            </button>
            <span className="home-products-pagination__status">
              Page {safeProductsPage} of {totalProductPages}
            </span>
            <button
              type="button"
              className="home-products-pagination__btn"
              onClick={() => setProductsPage((p) => Math.min(totalProductPages, p + 1))}
              disabled={safeProductsPage === totalProductPages}
              suppressHydrationWarning
            >
              Next
            </button>
          </nav>
        ) : null}
      </section>

      <section className="why-app-section" data-reveal="fade">
        <h2 className="why-app-title" data-reveal="fade-up">
          Why Astronext.ai
        </h2>
        <div className="why-app-inner">
          <div className="why-app-visual">
            <AppQrMockup />
          </div>
          <div className="why-app-content" data-reveal="fade-left" data-reveal-delay="120ms">
            <ul className="why-feature-list">
              {WHY_ASTRONEXT_FEATURES.map((item, i) => (
                <li key={i} className="why-feature-item">
                  <span className="why-feature-text">{item}</span>
                  <span className="why-feature-chevron" aria-hidden="true">
                    &gt;
                  </span>
                </li>
              ))}
            </ul>
            <div className="why-contact-strip">
              <p className="why-contact-label">Contact us for any service</p>
              <div className="why-contact-row">
                <input
                  type="email"
                  className="why-contact-input"
                  placeholder="Your Email"
                  aria-label="Your email"
                  suppressHydrationWarning
                />
                <button
                  type="button"
                  className="why-contact-btn"
                  onClick={() => document.querySelector('.mega-footer')?.scrollIntoView({ behavior: 'smooth' })}
                  suppressHydrationWarning
                >
                  Contact Now
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="faq-section faq-section--pdf" data-reveal="fade-up">
        <h2 className="section-heading faq-main-title">Frequently Asked Questions</h2>
        <div className="faq-list-wrapper">
          {FAQ_ITEMS.map((item, idx) => (
            <div className="faq-item-card" key={idx}>
              <div
                className="faq-item-header"
                role="button"
                tabIndex={0}
                suppressHydrationWarning
                onClick={() => setActiveFaq(activeFaq === idx ? null : idx)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setActiveFaq(activeFaq === idx ? null : idx);
                  }
                }}
              >
                <span>{item.q}</span>
                <span className={`faq-toggle-icon ${activeFaq === idx ? 'active' : ''}`} aria-hidden>
                  ▶
                </span>
              </div>
              <div className={`faq-item-content-wrap ${activeFaq === idx ? 'is-open' : ''}`}>
                <div className="faq-item-content">
                  <div className="faq-item-content-inner">{item.a}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
