'use client';

import { dispatchEnrolOpen } from '@/lib/astroEnrolEvents';

export default function AstrologerEnrolHeaderActions() {
  return (
    <div className="astro-enrol-header__actions">
      <span className="astro-enrol-header__pill">
        <span className="astro-enrol-header__dot" aria-hidden="true" />
        Launch offer · June only
      </span>
      <button
        type="button"
        className="astro-enrol-header__cta"
        onClick={() => dispatchEnrolOpen()}
        suppressHydrationWarning
      >
        Enrol now
      </button>
    </div>
  );
}

export function AstrologerEnrolMobileAction({ onActivate }: { onActivate?: () => void }) {
  return (
    <button
      type="button"
      className="nav-mobile-action astro-enrol-header__mobile-cta"
      onClick={() => {
        dispatchEnrolOpen();
        onActivate?.();
      }}
      suppressHydrationWarning
    >
      Enrol now — Founding Astrologer
    </button>
  );
}
