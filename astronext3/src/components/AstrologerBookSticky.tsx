'use client';

import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { ChevronRight, Loader2 } from 'lucide-react';
import type { AstrologerBookStickySnapshot } from '@/context/AstrologerBookStickyContext';

const MOBILE_STICKY_MQ = '(max-width: 1024px)';
const NAV_MENU_CLOSED_EVENT = 'site:nav-menu-closed';

type AstrologerBookStickyProps = AstrologerBookStickySnapshot;

function isMobileStickyViewport() {
  return window.matchMedia(MOBILE_STICKY_MQ).matches;
}

export default function AstrologerBookSticky({
  astrologerName,
  sessionPrice,
  duration,
  booking,
  onBook,
}: AstrologerBookStickyProps) {
  const stickyRef = useRef<HTMLDivElement>(null);
  const isClient = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  const clearInlinePosition = useCallback((el: HTMLDivElement) => {
    el.style.removeProperty('top');
    el.style.removeProperty('bottom');
  }, []);

  const pinSticky = useCallback(() => {
    const el = stickyRef.current;
    if (!el || document.body.classList.contains('nav-menu-open')) return;

    if (!isMobileStickyViewport()) {
      clearInlinePosition(el);
      return;
    }

    const vv = window.visualViewport;
    if (!vv) {
      clearInlinePosition(el);
      el.style.bottom = '0px';
      return;
    }

    const height = el.getBoundingClientRect().height || el.offsetHeight;
    if (height <= 0) return;

    const top = vv.offsetTop + vv.height - height;
    el.style.top = `${Math.max(0, top)}px`;
    el.style.bottom = 'auto';
  }, [clearInlinePosition]);

  const schedulePin = useCallback(() => {
    requestAnimationFrame(() => {
      pinSticky();
      requestAnimationFrame(pinSticky);
    });
  }, [pinSticky]);

  const resetAfterMenuClose = useCallback(() => {
    const el = stickyRef.current;
    if (el) clearInlinePosition(el);

    schedulePin();
    window.setTimeout(schedulePin, 50);
    window.setTimeout(schedulePin, 180);
    window.setTimeout(schedulePin, 360);
  }, [clearInlinePosition, schedulePin]);

  useEffect(() => {
    schedulePin();

    const onViewportChange = () => schedulePin();
    const onMenuClosed = () => resetAfterMenuClose();

    window.visualViewport?.addEventListener('resize', onViewportChange);
    window.visualViewport?.addEventListener('scroll', onViewportChange);
    window.addEventListener('resize', onViewportChange);
    window.addEventListener('scroll', onViewportChange, { passive: true });
    window.addEventListener(NAV_MENU_CLOSED_EVENT, onMenuClosed);

    return () => {
      window.visualViewport?.removeEventListener('resize', onViewportChange);
      window.visualViewport?.removeEventListener('scroll', onViewportChange);
      window.removeEventListener('resize', onViewportChange);
      window.removeEventListener('scroll', onViewportChange);
      window.removeEventListener(NAV_MENU_CLOSED_EVENT, onMenuClosed);

      const el = stickyRef.current;
      if (el) clearInlinePosition(el);
    };
  }, [schedulePin, resetAfterMenuClose, clearInlinePosition]);

  useEffect(() => {
    schedulePin();
  }, [astrologerName, sessionPrice, duration, booking, schedulePin]);

  if (!isClient) return null;

  return createPortal(
    <div ref={stickyRef} className="astro-detail-sticky" role="region" aria-label="Book consultation">
      <div className="astro-detail-sticky__inner">
        <button
          type="button"
          className="astro-detail-sticky__btn"
          onClick={onBook}
          disabled={booking}
          aria-label={`Book consultation with ${astrologerName}`}
        >
          <span className="astro-detail-sticky__summary">
            <span className="astro-detail-sticky__name">{astrologerName}</span>
            <span className="astro-detail-sticky__price">
              {sessionPrice} · {duration} min
            </span>
          </span>
          <span className="astro-detail-sticky__action">
            <span className="astro-detail-sticky__action-copy">
              <span className="astro-detail-sticky__action-text">
                {booking ? 'Processing…' : 'Book Now'}
              </span>
              {!booking ? (
                <span className="astro-detail-sticky__action-hint">Select duration</span>
              ) : null}
            </span>
            <span className="astro-detail-sticky__chevron" aria-hidden>
              {booking ? <Loader2 size={18} className="spin" /> : <ChevronRight size={20} strokeWidth={2.5} />}
            </span>
          </span>
        </button>
      </div>
    </div>,
    document.body,
  );
}
