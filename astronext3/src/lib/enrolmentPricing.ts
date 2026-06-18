export type EnrolmentPlan = {
  key: string;
  label: string;
  base_amount_inr: number;
  gst_rate: number;
  gst_amount_inr: number;
  total_amount_inr: number;
  select_label: string;
};

let cachedPlans: EnrolmentPlan[] | null = null;

export function formatEnrolmentInr(amountInr: number): string {
  return amountInr.toLocaleString('en-IN');
}

export function seedEnrolmentPlans(plans: EnrolmentPlan[]): void {
  cachedPlans = plans;
}

export function getCachedEnrolmentPlans(): EnrolmentPlan[] | null {
  return cachedPlans;
}

export async function fetchEnrolmentPlans(options?: { force?: boolean }): Promise<EnrolmentPlan[]> {
  if (cachedPlans && !options?.force) return cachedPlans;
  const res = await fetch('/api/enrolment/plans', {
    headers: { Accept: 'application/json' },
    cache: 'no-store',
  });
  if (!res.ok) throw new Error('Could not load enrolment plans');
  const data = (await res.json()) as { plans: EnrolmentPlan[] };
  if (!data.plans?.length) throw new Error('No enrolment plans available');
  cachedPlans = data.plans;
  return cachedPlans;
}

export function findEnrolmentPlan(planText: string, plans: EnrolmentPlan[]): EnrolmentPlan | undefined {
  const lower = (planText || '').toLowerCase();
  return plans.find((plan) => lower.includes(plan.key));
}

export function enrolmentGstPercent(plans: EnrolmentPlan[]): number {
  const rate = plans[0]?.gst_rate ?? 0.18;
  return Math.round(rate * 100);
}
