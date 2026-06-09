'use client';

import { Star } from 'lucide-react';

export type TestimonialCardProps = {
  name: string;
  text: string;
  textHi?: string;
  rating?: number;
  index?: number;
};

export default function TestimonialCard({
  name,
  text,
  textHi,
  rating = 5,
  index = 0,
}: TestimonialCardProps) {
  return (
    <article
      className="review-card"
      style={{ '--review-index': index } as React.CSSProperties}
    >
      <div className="review-card__header">
        <span className="review-card__quote" aria-hidden>
          &ldquo;
        </span>
        <div className="review-card__stars" aria-label={`${rating} out of 5 stars`}>
          {Array.from({ length: 5 }, (_, i) => (
            <Star
              key={i}
              size={14}
              strokeWidth={0}
              fill={i < rating ? 'currentColor' : 'transparent'}
              className={i < rating ? 'review-card__star--filled' : 'review-card__star--empty'}
              aria-hidden
            />
          ))}
        </div>
      </div>

      <div className="review-card__body">
        <p className="review-card__text">{text}</p>
        {textHi ? (
          <p className="review-card__text-hi" lang="hi">
            {textHi}
          </p>
        ) : null}
      </div>

      <footer className="review-card__footer">
        <cite className="review-card__name">{name}</cite>
      </footer>
    </article>
  );
}
