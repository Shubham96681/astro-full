'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { canonicalAstrologerSlug } from '@/lib/astrologerSlug';
import { astrologerDetailPath, ROUTES } from '@/routes/paths';
import { Send, X } from 'lucide-react';
import astrologersHeroHands from '@/assets/generated/astrologers-hero-hands.png';
import { imageSrc } from '@/lib/imageSrc';
import type { Astrologer } from '../content/astrologersData';
import { useAstrologers } from '@/hooks/useAstrologers';
import { fetchAstrologerByParam } from '@/lib/astrologersApi';
import { astrologerParamMatches } from '@/lib/astrologerParamMatch';
import { scrollToPageTopAfterNav } from '@/lib/scrollToPageTop';
import { HeroStardust } from './HeroStardust';
import { ASTROLOGERS_HERO_DESC, HERO_TICKER_TEXT, TESTIMONIALS } from '../content/siteCopy';
import AstrologerBlockCard from './AstrologerBlockCard';
import AstrologerDetail from './AstrologerDetail';
import TextReveal from '@/components/TextReveal';
import TestimonialCard from '@/components/TestimonialCard';

type ChatMessage = { sender: 'user' | 'bot'; text: string };

export default function AstrologersPage() {
  const ASTROLOGERS_PER_PAGE = 6;
  const router = useRouter();
  const { astrologers, loading: listLoading } = useAstrologers();
  const { astrologerId: astrologerIdParam } = useParams<{ astrologerId?: string }>();
  const [selected, setSelected] = useState<Astrologer | undefined>(undefined);
  const [astrologersPage, setAstrologersPage] = useState(1);
  const [activeChat, setActiveChat] = useState<Astrologer | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const totalAstrologerPages = Math.max(1, Math.ceil(astrologers.length / ASTROLOGERS_PER_PAGE));
  const safeAstrologerPage = Math.min(astrologersPage, totalAstrologerPages);
  const paginatedAstrologers = astrologers.slice(
    (safeAstrologerPage - 1) * ASTROLOGERS_PER_PAGE,
    safeAstrologerPage * ASTROLOGERS_PER_PAGE,
  );

  useEffect(() => {
    let cancelled = false;

    if (!astrologerIdParam) {
      setSelected(undefined);
      return;
    }

    const fromList = astrologers.find((a) =>
      astrologerParamMatches({ id: String(a.id), slug: a.slug, name: a.name }, astrologerIdParam),
    );
    if (fromList) {
      setSelected(fromList);
    }

    // Only hit single-astrologer API after the list has finished loading.
    if (!fromList && !listLoading) {
      fetchAstrologerByParam(astrologerIdParam).then((a) => {
        if (cancelled) return;
        if (a) {
          setSelected(a);
        } else {
          router.replace(ROUTES.astrologers);
        }
      });
    }

    return () => { cancelled = true; };
  }, [astrologerIdParam, astrologers, listLoading, router]);

  useLayoutEffect(() => {
    if (!astrologerIdParam) return;
    scrollToPageTopAfterNav();
  }, [astrologerIdParam]);

  useEffect(() => {
    if (!astrologerIdParam || !selected) return;
    const canonical = canonicalAstrologerSlug(selected.slug, selected.name);
    if (astrologerIdParam !== canonical) {
      router.replace(astrologerDetailPath(selected));
    }
  }, [astrologerIdParam, selected, router]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  useEffect(() => {
    setAstrologersPage(1);
  }, [astrologers.length]);

  const goToAstrologer = (astro: Astrologer) => {
    router.push(astrologerDetailPath(astro), { scroll: false });
  };
  const goToListing = () => router.push(ROUTES.astrologers);

  const startChat = (astro: Astrologer) => {
    setActiveChat(astro);
    setMessages([
      {
        sender: 'bot',
        text: `Pranam! I am ${astro.name}. Share your name, date of birth, time of birth, and your question.`,
      },
    ]);
  };

  const sendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || !activeChat) return;

    const userText = chatInput;
    setMessages((prev) => [...prev, { sender: 'user', text: userText }]);
    setChatInput('');
    setIsTyping(true);

    setTimeout(() => {
      let reply = '';
      const name = activeChat.name;

      if (name.includes('Vidyabhushan')) {
        reply =
          'Your Ascendant lord is strong today. Financial clarity is likely within 14 days. Navgrah Shanti Puja is recommended.';
      } else if (name.includes('Priya')) {
        reply =
          'The Wheel of Fortune appears upright. A positive shift in relationships is approaching—trust your intuition.';
      } else if (name.includes('Govind')) {
        reply =
          'Jupiter aligns with your career house. A Yellow Sapphire remedy and an auspicious Muhurat will help.';
      } else {
        reply =
          'Your chart shows harmony with this year’s vibration. Align daily routine with Vastu for best results.';
      }

      setMessages((prev) => [...prev, { sender: 'bot', text: reply }]);
      setIsTyping(false);
    }, 1400);
  };

  if (activeChat) {
    return (
      <div className="astrologers-page astrologers-page--chat">
        <section className="astrologers-main astrologers-main--chat-only">
          <div className="astrologers-chat-panel">
            <div className="astrologers-chat-panel__header">
              <div className="astrologers-chat-panel__profile">
                <img src={activeChat.avatar} alt="" />
                <div>
                  <h4>{activeChat.name}</h4>
                  <p>{activeChat.specialty}</p>
                </div>
              </div>
              <button
                type="button"
                className="astrologers-chat-panel__close"
                onClick={() => setActiveChat(null)}
                aria-label="Close chat"
              >
                <X size={18} />
              </button>
            </div>
            <div className="astrologers-chat-panel__messages">
              {messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`astrologers-chat-bubble astrologers-chat-bubble--${msg.sender}`}
                >
                  {msg.text}
                </div>
              ))}
              {isTyping && (
                <div className="astrologers-chat-bubble astrologers-chat-bubble--bot astrologers-chat-bubble--typing">
                  <span />
                  <span />
                  <span />
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
            <form className="astrologers-chat-panel__form" onSubmit={sendMessage}>
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Type your DOB, birth time, and question..."
                className="astrologers-chat-panel__input"
              />
              <button type="submit" className="astrologers-chat-panel__send" aria-label="Send">
                <Send size={18} />
              </button>
            </form>
          </div>
        </section>
      </div>
    );
  }

  if (selected) {
    return (
      <div className="astrologers-page astrologers-page--detail">
        <AstrologerDetail
          key={selected.id}
          astrologer={selected}
          allAstrologers={astrologers}
          onBack={goToListing}
          onHome={() => router.push(ROUTES.home)}
          onSelect={goToAstrologer}
          onChat={(astro) => {
            router.push(ROUTES.astrologers);
            startChat(astro);
          }}
        />
      </div>
    );
  }

  if (astrologerIdParam && !selected) {
    return (
      <div className="astrologers-page astrologers-page--detail">
        <section className="astrologers-main astrologers-main--detail-loading">
          <div className="astro-detail-skeleton" aria-hidden="true">
            <div className="astro-detail-skeleton__breadcrumb shimmer" />
            <div className="astro-detail-skeleton__hero">
              <div className="astro-detail-skeleton__copy">
                <div className="shimmer astro-detail-skeleton__line astro-detail-skeleton__line--sm" />
                <div className="shimmer astro-detail-skeleton__line astro-detail-skeleton__line--lg" />
                <div className="shimmer astro-detail-skeleton__line astro-detail-skeleton__line--md" />
                <div className="shimmer astro-detail-skeleton__line astro-detail-skeleton__line--md" />
              </div>
              <div className="shimmer astro-detail-skeleton__portrait" />
            </div>
            <div className="astro-detail-skeleton__body">
              <div className="astro-detail-skeleton__about">
                <div className="shimmer astro-detail-skeleton__line astro-detail-skeleton__line--title" />
                <div className="shimmer astro-detail-skeleton__line astro-detail-skeleton__line--full" />
                <div className="shimmer astro-detail-skeleton__line astro-detail-skeleton__line--full" />
                <div className="shimmer astro-detail-skeleton__line astro-detail-skeleton__line--half" />
              </div>
              <div className="astro-detail-skeleton__side">
                <div className="shimmer astro-detail-skeleton__card" />
                <div className="shimmer astro-detail-skeleton__card" />
                <div className="shimmer astro-detail-skeleton__card" />
              </div>
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="astrologers-page">
      <section className="astrologers-hero">
        <HeroStardust />
        <div className="astrologers-hero__grid">
          <div className="astrologers-hero__copy" data-reveal="fade-up" data-reveal-immediate>
            <h1 className="astrologers-hero__title">
              When the Stars Speak,
              <br />
              We Help You Listen
            </h1>
            <TextReveal as="p" className="astrologers-hero__desc" immediate>
              {ASTROLOGERS_HERO_DESC}
            </TextReveal>
          </div>
          <div className="astrologers-hero__visual" data-reveal="fade-left" data-reveal-immediate data-reveal-delay="100ms">
            <img
              src={imageSrc(astrologersHeroHands)}
              alt="Astrologer reviewing birth charts and writing notes"
              className="astrologers-hero__img"
            />
          </div>
        </div>
      </section>

      <div className="hero-ticker-bar astrologers-ticker">
        <p className="hero-ticker-text">{HERO_TICKER_TEXT}</p>
      </div>

      <section className="astrologers-intro" data-reveal="fade-up">
        <h2 className="astrologers-intro__title">Connect with India&apos;s Best Astrologers</h2>
        <p className="astrologers-intro__tagline">Experts You Can Trust. Insights You Can Act On</p>
        <div className="astrologers-intro__divider" aria-hidden="true" />
        <TextReveal as="p" className="astrologers-intro__text">
          Discover guidance from some of the most trusted and highly experienced astrologers, each specializing in
          powerful systems like Vedic Astrology, KP Astrology, Numerology, Tarot, Vastu, and more.
        </TextReveal>
        <TextReveal as="p" className="astrologers-intro__text">
          Our experts combine deep spiritual insight with scientific accuracy to help you find clarity, make informed
          decisions, and align with your true path. Whether you&apos;re seeking predictions, remedies, or life
          guidance—you&apos;re in the right hands.
        </TextReveal>
        <div className="astrologers-partner-cta" data-reveal="fade-up" data-reveal-delay="80ms">
          <p className="astrologers-partner-cta__text">
            Are you an astrologer, numerologist, or tarot reader? Build your own brand on AstroNext.
          </p>
          <Link href={ROUTES.astrologersJoin} className="astrologers-partner-cta__link">
            Join as a Founding Astrologer
          </Link>
        </div>
      </section>

      <section className="astrologers-main">
        <h2 className="astrologers-blocks-heading" data-reveal="fade-up">
          Choose your guide
        </h2>
        <div className="astrologer-blocks-grid" data-reveal="fade-up" data-reveal-stagger>
          {listLoading
            ? Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="astro-profile-card--skeleton" aria-hidden="true" />
              ))
            : paginatedAstrologers.map((astro) => (
                <AstrologerBlockCard key={astro.id} astro={astro} />
              ))}
        </div>
        {!listLoading && totalAstrologerPages > 1 && (
          <div className="astrologers-pagination" aria-label="Astrologer pagination">
            <button
              type="button"
              className="astrologers-pagination__btn"
              onClick={() => setAstrologersPage((p) => Math.max(1, p - 1))}
              disabled={safeAstrologerPage === 1}
            >
              Previous
            </button>
            <span className="astrologers-pagination__status">
              Page {safeAstrologerPage} of {totalAstrologerPages}
            </span>
            <button
              type="button"
              className="astrologers-pagination__btn"
              onClick={() => setAstrologersPage((p) => Math.min(totalAstrologerPages, p + 1))}
              disabled={safeAstrologerPage === totalAstrologerPages}
            >
              Next
            </button>
          </div>
        )}
      </section>

      <section className="astrologers-testimonials" data-reveal="fade-up">
        <h2 className="astrologers-testimonials__title">What Our Clients Say</h2>
        <p className="astrologers-testimonials__subtitle">
          Trusted by thousands seeking clarity through our verified astrologers
        </p>
        <div className="testimonial-quote-grid astrologers-testimonials__grid" data-reveal="fade-up" data-reveal-delay="80ms" data-reveal-stagger>
          {TESTIMONIALS.map((t, index) => (
            <TestimonialCard
              key={t.name}
              index={index}
              name={t.name}
              text={t.text}
              textHi={t.textHi}
              rating={t.rating}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
