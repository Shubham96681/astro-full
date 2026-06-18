import { getBackendApiBase } from '@/lib/backendUrl';
import type { EnrolmentPlan } from '@/lib/enrolmentPricing';

export async function fetchEnrolmentPlansServer(): Promise<EnrolmentPlan[] | null> {
  try {
    const res = await fetch(`${getBackendApiBase()}/api/v1/payments/enrolment/plans`, {
      headers: { Accept: 'application/json' },
      next: { revalidate: 300 },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { plans?: EnrolmentPlan[] };
    return data.plans?.length ? data.plans : null;
  } catch {
    return null;
  }
}
