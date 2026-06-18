const SCROLL_RETRY_MS = [0, 80, 200] as const;

function scrollAllTargets() {
  window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  document.documentElement.scrollTop = 0;
  document.body.scrollTop = 0;

  document.querySelector<HTMLElement>('.page-view')?.scrollTo(0, 0);
  document.querySelector<HTMLElement>('.main-content')?.scrollTo(0, 0);
  document.querySelector<HTMLElement>('.app-container')?.scrollTo(0, 0);
}

/** Reset window and main content scroll position (client-only). */
export function scrollToPageTop() {
  if (typeof window === 'undefined') return;
  scrollAllTargets();
}

/** Reset scroll after route changes; retries briefly for late layout (sticky bars, etc.). */
export function scrollToPageTopAfterNav() {
  if (typeof window === 'undefined') return;

  scrollAllTargets();
  requestAnimationFrame(() => {
    scrollAllTargets();
    requestAnimationFrame(scrollAllTargets);
  });

  for (const ms of SCROLL_RETRY_MS) {
    window.setTimeout(scrollAllTargets, ms);
  }
}
