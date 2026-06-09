export const ENROL_OPEN_EVENT = 'astro-enrol-open';

export function dispatchEnrolOpen(plan?: string | null) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(ENROL_OPEN_EVENT, { detail: { plan: plan ?? null } }));
}

export type EnrolOpenDetail = { plan: string | null };
