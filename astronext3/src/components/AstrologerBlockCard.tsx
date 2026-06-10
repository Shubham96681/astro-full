'use client';

import Link from 'next/link';
import { astrologerDetailPath } from '@/routes/paths';
import { formatListingSessionPrice } from '@/content/astrologerPricing';
import type { Astrologer } from '@/content/astrologersData';
import JgProductImage from '@/components/JgProductImage';
import AstrologerCardShareButton from '@/components/AstrologerCardShareButton';

type AstrologerBlockCardProps = {
  astro: Astrologer;
};

export default function AstrologerBlockCard({ astro }: AstrologerBlockCardProps) {
  return (
    <article className="astro-profile-card">
      <AstrologerCardShareButton astrologer={astro} variant="profile" />
      <Link href={astrologerDetailPath(astro)} className="astro-profile-card__surface">
        <div className="astro-profile-card__media">
          <JgProductImage
            src={astro.portrait}
            alt={astro.name}
            className="astro-profile-card__img"
            loading="lazy"
          />
        </div>
        <div className="astro-profile-card__body">
          <h3 className="astro-profile-card__name">{astro.name}</h3>
          <span className="astro-profile-card__price">{formatListingSessionPrice(astro)}</span>
        </div>
      </Link>
    </article>
  );
}
