'use client';

import { useCallback } from 'react';
import kundaliChart from '../assets/generated/kundali/image3_404_21208.png';
import kundaliWaves from '../assets/generated/kundali/image2_404_21208.png';
import {
  KUNDALI_BASIC_DESC,
  KUNDALI_BASIC_FEATURES,
  KUNDALI_BASIC_SUBTITLE,
  KUNDALI_BASIC_TITLE,
  KUNDALI_COSMIC_DESC,
  KUNDALI_COSMIC_SUBTITLE,
  KUNDALI_COSMIC_TITLE,
  KUNDALI_DETAIL_DESC,
  KUNDALI_DETAIL_SUBTITLE,
  KUNDALI_DETAIL_TITLE,
  KUNDALI_HERO_DESC,
  KUNDALI_HERO_SUBTITLE,
  KUNDALI_HERO_TITLE,
  KUNDALI_TICKER_TEXT,
} from '../content/kundaliCopy';
import { imageSrc, ZODIAC_WHEEL_LIGHT_SRC, ZODIAC_WHEEL_SRC } from '@/lib/imageSrc';
import TextReveal from '@/components/TextReveal';

export default function KundaliPatraPage() {
  const scrollToDetail = useCallback(() => {
    document.getElementById('kundali-detail')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const scrollToSampleChart = useCallback(() => {
    const detail = document.getElementById('kundali-detail');
    detail?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    window.setTimeout(() => {
      const chart = document.getElementById('kundali-sample-chart');
      chart?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      chart?.classList.add('kundali-detail__chart--highlight');
      window.setTimeout(() => chart?.classList.remove('kundali-detail__chart--highlight'), 2400);
    }, 450);
  }, []);

  return (
    <div className="kundali-page">
      <div className="kundali-fold">
        <section className="kundali-hero" aria-labelledby="kundali-hero-title" data-reveal="fade-up" data-reveal-immediate>
          <div className="kundali-hero__grid">
            <div className="kundali-hero__copy" data-reveal="fade-up" data-reveal-immediate>
              <h1 id="kundali-hero-title" className="kundali-hero__title">
                {KUNDALI_HERO_TITLE}
              </h1>
              <p className="kundali-hero__tagline">{KUNDALI_HERO_SUBTITLE}</p>
              <TextReveal as="p" className="kundali-hero__desc" immediate>
                {KUNDALI_HERO_DESC}
              </TextReveal>
            </div>
            <div className="kundali-hero__visual" aria-hidden="true">
              <img
                src={ZODIAC_WHEEL_SRC}
                alt=""
                className="kundali-hero__wheel zodiac-wheel-asset"
                width={1000}
                height={1000}
                loading="eager"
                decoding="async"
              />
            </div>
          </div>
        </section>

        <div className="kundali-ticker hero-ticker-bar">
          <p className="hero-ticker-text">{KUNDALI_TICKER_TEXT}</p>
        </div>
      </div>

      <section className="kundali-cosmic" aria-labelledby="kundali-cosmic-title" data-reveal="float-up">
        <div className="kundali-cosmic__inner">
          <h2 id="kundali-cosmic-title" className="kundali-cosmic__title">
            {KUNDALI_COSMIC_TITLE}
          </h2>
          <p className="kundali-cosmic__subtitle">{KUNDALI_COSMIC_SUBTITLE}</p>
          <TextReveal as="p" className="kundali-cosmic__desc">
            {KUNDALI_COSMIC_DESC}
          </TextReveal>
          <figure className="kundali-cosmic__art-wrap kundali-cosmic__art-wrap--chart">
            <img
              src={imageSrc(kundaliChart)}
              alt="Sample Kundli Patra birth chart infographic"
              className="kundali-cosmic__art kundali-cosmic__art--chart"
              width={585}
              height={460}
              loading="lazy"
              decoding="async"
            />
          </figure>
        </div>
      </section>

      <section className="kundali-basic" aria-labelledby="kundali-basic-title" data-reveal="glow-in">
        <div className="kundali-basic__grid">
          <div className="kundali-basic__wheel-wrap" aria-hidden="true">
            <img
              src={ZODIAC_WHEEL_LIGHT_SRC}
              alt=""
              className="kundali-basic__wheel zodiac-wheel-asset zodiac-wheel-asset--on-dark"
              width={1000}
              height={1000}
              loading="lazy"
              decoding="async"
            />
          </div>
          <div className="kundali-basic__content">
            <h2 id="kundali-basic-title" className="kundali-basic__title">
              {KUNDALI_BASIC_TITLE}
            </h2>
            <p className="kundali-basic__subtitle">{KUNDALI_BASIC_SUBTITLE}</p>
            <hr className="kundali-basic__rule" />
            <TextReveal as="p" className="kundali-basic__desc">
              {KUNDALI_BASIC_DESC}
            </TextReveal>
            <ul className="kundali-basic__features">
              {KUNDALI_BASIC_FEATURES.map((item, i) => (
                <li key={i} className="kundali-basic__feature">
                  <span className="kundali-basic__bullet" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
            <button type="button" className="kundali-btn kundali-btn--gold" onClick={scrollToDetail}>
              View Sample Report
            </button>
          </div>
        </div>
      </section>

      <section id="kundali-detail" className="kundali-detail" aria-labelledby="kundali-detail-title" data-reveal="flip-in">
        <img src={imageSrc(kundaliWaves)} alt="" className="kundali-detail__waves" aria-hidden="true" />
        <div className="kundali-detail__inner">
          <h2 id="kundali-detail-title" className="kundali-detail__title">
            {KUNDALI_DETAIL_TITLE}
          </h2>
          <p className="kundali-detail__subtitle">{KUNDALI_DETAIL_SUBTITLE}</p>
          <TextReveal as="p" className="kundali-detail__desc">
            {KUNDALI_DETAIL_DESC}
          </TextReveal>
          <button type="button" className="kundali-btn kundali-btn--navy" onClick={scrollToSampleChart}>
            Generate Kundli Patra
          </button>
          <div id="kundali-sample-chart" className="kundali-detail__chart-wrap">
            <img
              src={imageSrc(kundaliChart)}
              alt="Sample North Indian style Kundli chart"
              className="kundali-detail__chart"
              width={585}
              height={460}
              loading="lazy"
              decoding="async"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
