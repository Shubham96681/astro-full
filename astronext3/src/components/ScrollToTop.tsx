'use client';

import { useEffect, useLayoutEffect } from 'react';
import { usePathname } from 'next/navigation';

import { scrollToPageTopAfterNav } from '@/lib/scrollToPageTop';

/** Scroll to top on route change. */
export default function ScrollToTop() {
  const pathname = usePathname();

  useEffect(() => {
    if ('scrollRestoration' in history) {
      history.scrollRestoration = 'manual';
    }
    const blockRestoredScroll = () => scrollToPageTopAfterNav();
    window.addEventListener('popstate', blockRestoredScroll);
    return () => window.removeEventListener('popstate', blockRestoredScroll);
  }, []);

  useLayoutEffect(() => {
    scrollToPageTopAfterNav();
  }, [pathname]);

  return null;
}
