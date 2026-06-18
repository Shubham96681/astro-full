import {
  enrolmentGstPercent,
  formatEnrolmentInr,
  findEnrolmentPlan,
  type EnrolmentPlan,
} from '@/lib/enrolmentPricing';

const ROOT_ID = 'astro-enrol-root';
const ERROR_ID = 'enrol-pricing-error';

export function getEnrolRoot(): HTMLElement | null {
  return document.getElementById(ROOT_ID);
}

export function hideEnrolPricingError(): void {
  document.getElementById(ERROR_ID)?.remove();
}

export function showEnrolPricingError(onRetry: () => void): void {
  const root = getEnrolRoot();
  if (!root) return;

  hideEnrolPricingError();
  const pricing = root.querySelector<HTMLElement>('#pricing .wrap');
  if (!pricing) return;

  const banner = document.createElement('div');
  banner.id = ERROR_ID;
  banner.className = 'enrol-pricing-error';
  banner.setAttribute('role', 'alert');
  banner.innerHTML = `
    <p class="enrol-pricing-error__text">We could not load current plan pricing. Checkout still uses live server rates, but displayed prices may be outdated.</p>
    <button type="button" class="enrol-pricing-error__retry">Retry</button>
  `;
  banner.querySelector('.enrol-pricing-error__retry')?.addEventListener('click', onRetry);
  pricing.prepend(banner);
}

export function applyEnrolmentPlansToDom(
  plans: EnrolmentPlan[],
  scope: ParentNode = document,
): void {
  const root = getEnrolRoot();
  if (!root || !plans.length) return;

  hideEnrolPricingError();

  for (const plan of plans) {
    const btn = root.querySelector<HTMLButtonElement>(`button[data-plan="${plan.label}"]`);
    const card = btn?.closest('.pcard');
    const nowEl = card?.querySelector<HTMLElement>('.now');
    const gstEl = card?.querySelector<HTMLElement>('.gst-note');
    if (nowEl) nowEl.textContent = `₹${formatEnrolmentInr(plan.base_amount_inr)}`;
    if (gstEl) {
      gstEl.textContent = `+ ${enrolmentGstPercent(plans)}% GST · ₹${formatEnrolmentInr(plan.total_amount_inr)} payable`;
    }
  }

  const pricingNote = root.querySelector<HTMLElement>('#pricing .sec-head p');
  if (pricingNote) {
    pricingNote.textContent = `One transparent annual plan. No per-minute games. Prices below are exclusive of ${enrolmentGstPercent(plans)}% GST, added at checkout.`;
  }

  const planSelect =
    scope.querySelector<HTMLSelectElement>('#fPlan') ?? root.querySelector<HTMLSelectElement>('#fPlan');
  if (planSelect) {
    const selected = planSelect.value;
    planSelect.innerHTML = '<option value="">Select a plan</option>';
    for (const plan of plans) {
      const option = document.createElement('option');
      option.value = plan.select_label;
      option.textContent = plan.select_label;
      planSelect.appendChild(option);
    }
    if (selected) planSelect.value = selected;
  }

  const gstSummaryLabel = scope
    .querySelectorAll<HTMLElement>('.enrol-payment-summary__row')[1]
    ?.querySelector('span');
  if (gstSummaryLabel) {
    gstSummaryLabel.textContent = `GST (${enrolmentGstPercent(plans)}%)`;
  }
}

export function syncEnrolPaymentSummary(
  plans: EnrolmentPlan[],
  scope: ParentNode = document,
): void {
  const planSelect = scope.querySelector<HTMLSelectElement>('#fPlan');
  const summary = scope.querySelector<HTMLElement>('#enrolPaymentSummary');
  const baseEl = scope.querySelector<HTMLElement>('#enrolSummaryBase');
  const gstEl = scope.querySelector<HTMLElement>('#enrolSummaryGst');
  const totalEl = scope.querySelector<HTMLElement>('#enrolSummaryTotal');
  if (!planSelect || !summary || !baseEl || !gstEl || !totalEl) return;

  const planText = planSelect.value || planSelect.options[planSelect.selectedIndex]?.text || '';
  if (!planText.trim()) {
    summary.hidden = true;
    return;
  }

  const matched = findEnrolmentPlan(planText, plans);
  if (!matched) {
    summary.hidden = true;
    return;
  }

  baseEl.textContent = `₹${formatEnrolmentInr(matched.base_amount_inr)}`;
  gstEl.textContent = `₹${formatEnrolmentInr(matched.gst_amount_inr)}`;
  totalEl.textContent = `₹${formatEnrolmentInr(matched.total_amount_inr)}`;
  summary.hidden = false;
}
