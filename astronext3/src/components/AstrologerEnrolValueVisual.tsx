'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

import meditationWoman from '@/assets/generated/meditation-woman.png';
import ZodiacWheel from '@/components/ZodiacWheel';
import { imageSrc } from '@/lib/imageSrc';

const SLOT_ID = 'enrol-value-visual';

/** Life Map Kundli-style wheel + meditation figure for the enrolment value column. */
export default function AstrologerEnrolValueVisual() {
  const [slot, setSlot] = useState<HTMLElement | null>(null);

  useEffect(() => {
    setSlot(document.getElementById(SLOT_ID));
  }, []);

  if (!slot) return null;

  return createPortal(
    <div className="enrol-value-wheel-visual">
      <div className="enrol-value-wheel-visual__backdrop" aria-hidden="true">
        <div className="enrol-value-wheel-visual__spin">
          <ZodiacWheel className="zodiac-wheel-bg zodiac-wheel-svg zodiac-wheel--cosmic" />
        </div>
      </div>
      <div className="enrol-value-wheel-visual__figure">
        <img
          src={imageSrc(meditationWoman)}
          alt="Meditation and cosmic alignment"
          className="enrol-value-wheel-visual__woman"
          loading="lazy"
          decoding="async"
        />
      </div>
    </div>,
    slot,
  );
}
