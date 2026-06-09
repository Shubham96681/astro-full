'use client';

import { TESTIMONIALS } from '@/content/siteCopy';
import TestimonialCard from '@/components/TestimonialCard';

type TestimonialsShowcaseProps = {
  title: string;
  subtitle?: string;
  limit?: number;
};

export default function TestimonialsShowcase({
  title,
  subtitle = 'Trusted by thousands seeking clarity through astrology',
  limit,
}: TestimonialsShowcaseProps) {
  const items = limit != null ? TESTIMONIALS.slice(0, limit) : TESTIMONIALS;

  return (
    <div className="testimonials-showcase" data-reveal="fade-up">
      <h2 className="testimonials-showcase__title">{title}</h2>
      {subtitle ? <p className="testimonials-showcase__subtitle">{subtitle}</p> : null}
      <div
        className="testimonial-quote-grid testimonials-showcase__grid"
        data-reveal="fade-up"
        data-reveal-delay="80ms"
        data-reveal-stagger
      >
        {items.map((t, index) => (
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
    </div>
  );
}
