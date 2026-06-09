import { useEffect } from 'react';

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

function getPageRoot(): HTMLElement | null {
  return document.querySelector<HTMLElement>('.page-view');
}

function initStaggerAttributes(root: ParentNode) {
  root.querySelectorAll<HTMLElement>('[data-reveal-stagger]:not([data-reveal])').forEach((el) => {
    const outerReveal = el.parentElement?.closest('[data-reveal]');
    if (outerReveal && outerReveal !== el) return;
    el.setAttribute('data-reveal', 'fade');
  });
}

/** Reveal elements already in the viewport (avoids blank page while waiting for observer). */
function revealInViewport(root: HTMLElement, observer: IntersectionObserver) {
  const viewH = window.innerHeight;
  root.querySelectorAll<HTMLElement>('[data-reveal]:not(.reveal-visible)').forEach((el) => {
    const rect = el.getBoundingClientRect();
    if (rect.top < viewH * 0.94 && rect.bottom > 0) {
      el.classList.add('reveal-visible');
      observer.unobserve(el);
    }
  });
}

function runReveal(root: HTMLElement): IntersectionObserver | null {
  // Gate animations on <html> — never mutate element className/style before hydration.
  document.documentElement.classList.add('reveal-js');
  initStaggerAttributes(root);

  const reduced = window.matchMedia(REDUCED_MOTION).matches;
  if (reduced) {
    root.querySelectorAll('[data-reveal]').forEach((el) => {
      el.classList.add('reveal-visible');
    });
    return null;
  }

  root.querySelectorAll<HTMLElement>('[data-reveal-immediate]').forEach((el) => {
    el.classList.add('reveal-visible');
  });

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target as HTMLElement;
        el.classList.add('reveal-visible');
        if (el.getAttribute('data-reveal-once') !== 'false') {
          observer.unobserve(el);
        }
      });
    },
    { threshold: 0.04, rootMargin: '0px 0px 0px 0px' },
  );

  root.querySelectorAll<HTMLElement>('[data-reveal]:not(.reveal-visible)').forEach((el) => {
    if (!el.hasAttribute('data-reveal-immediate')) {
      observer.observe(el);
    }
  });

  revealInViewport(root, observer);
  return observer;
}

/**
 * Observes [data-reveal] inside `.page-view` and toggles .reveal-visible on scroll.
 * DOM class/style mutations are deferred until after React hydration completes.
 */
export function useScrollReveal(deps: unknown[] = []) {
  useEffect(() => {
    let cancelled = false;
    let observer: IntersectionObserver | null = null;
    let idleId = 0;
    let timeoutId = 0;

    const start = () => {
      if (cancelled) return;
      const root = getPageRoot();
      if (!root) return;
      observer?.disconnect();
      observer = runReveal(root);
    };

    if (typeof requestIdleCallback !== 'undefined') {
      idleId = requestIdleCallback(start, { timeout: 300 });
    } else {
      timeoutId = window.setTimeout(start, 50);
    }

    return () => {
      cancelled = true;
      if (idleId) cancelIdleCallback(idleId);
      if (timeoutId) clearTimeout(timeoutId);
      observer?.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
