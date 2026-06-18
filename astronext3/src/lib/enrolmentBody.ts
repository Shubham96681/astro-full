import { ASTROLOGER_ENROLMENT_BODY } from '@/content/astrologerEnrolmentBody';
import {
  enrolmentGstPercent,
  formatEnrolmentInr,
  type EnrolmentPlan,
} from '@/lib/enrolmentPricing';

const PLAN_KEYS = ['silver', 'gold', 'diamond'] as const;

/** Inject backend plan prices into ASTROLOGER_ENROLMENT_BODY placeholders (join page SSR). */
export function renderEnrolmentBody(plans: EnrolmentPlan[] | null | undefined): string {
  let html = ASTROLOGER_ENROLMENT_BODY;
  const gstPercent = plans?.length ? enrolmentGstPercent(plans) : 18;
  html = html.replaceAll('{{gst_percent}}', String(gstPercent));

  for (const key of PLAN_KEYS) {
    const plan = plans?.find((row) => row.key === key);
    html = html.replaceAll(
      `{{${key}_base}}`,
      plan ? formatEnrolmentInr(plan.base_amount_inr) : '—',
    );
    html = html.replaceAll(
      `{{${key}_total}}`,
      plan ? formatEnrolmentInr(plan.total_amount_inr) : '—',
    );
  }

  const planOptions = plans?.length
    ? [
        '<option value="">Select a plan</option>',
        ...plans.map((plan) => `<option>${plan.select_label}</option>`),
      ].join('')
    : '<option value="">Select a plan</option>';

  return html.replace('{{plan_options}}', planOptions);
}
