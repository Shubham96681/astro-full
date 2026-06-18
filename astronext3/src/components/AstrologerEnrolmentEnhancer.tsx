'use client';

import { useEffect } from 'react';

import { ENROL_OPEN_EVENT, type EnrolOpenDetail } from '@/lib/astroEnrolEvents';
import {
  fetchEnrolmentPlans,
  findEnrolmentPlan,
  formatEnrolmentInr,
  seedEnrolmentPlans,
  type EnrolmentPlan,
} from '@/lib/enrolmentPricing';
import {
  applyEnrolmentPlansToDom,
  getEnrolRoot,
  hideEnrolPricingError,
  showEnrolPricingError,
  syncEnrolPaymentSummary,
} from '@/lib/enrolmentPlansDom';
import { initEnrolmentPayment, redirectToEnrolmentPayu } from '@/lib/enrolmentPayments';
import { normalizeIndianMobile } from '@/lib/phone';

const ROOT_ID = 'astro-enrol-root';

function getEnrolOverlay() {
  return document.getElementById('overlay');
}

function getEnrolFormScope() {
  return getEnrolOverlay();
}

type Props = {
  initialPlans?: EnrolmentPlan[] | null;
};

/** Client-only behaviour for the enrolment page (modal, form, plan CTAs). */
export default function AstrologerEnrolmentEnhancer({ initialPlans = null }: Props) {
  useEffect(() => {
    const root = getEnrolRoot();
    if (!root) return;

    const overlay = getEnrolOverlay();
    if (!overlay) return;

    const overlayAnchor = document.createComment('enrol-overlay-anchor');
    const portalShell = document.createElement('div');
    portalShell.className = 'astro-enrol enrol-modal-shell';

    overlay.parentNode?.insertBefore(overlayAnchor, overlay);

    const mountPortal = () => {
      const activeOverlay = getEnrolOverlay();
      if (!activeOverlay || portalShell.parentNode) return;
      portalShell.appendChild(activeOverlay);
      document.body.appendChild(portalShell);
    };

    const unmountPortal = () => {
      const activeOverlay = getEnrolOverlay();
      if (!activeOverlay || !portalShell.parentNode) return;
      if (overlayAnchor.parentNode) {
        overlayAnchor.parentNode.insertBefore(activeOverlay, overlayAnchor);
      }
      portalShell.remove();
    };

    let lastFocus: Element | null = null;
    let paying = false;
    let savedScrollY = 0;
    let enrolmentPlans: EnrolmentPlan[] = initialPlans ?? [];

    if (initialPlans?.length) {
      seedEnrolmentPlans(initialPlans);
    }

    const loadPlans = async (force = false) => {
      try {
        const plans = await fetchEnrolmentPlans(force ? { force: true } : undefined);
        enrolmentPlans = plans;
        applyEnrolmentPlansToDom(plans, document);
        syncEnrolPaymentSummary(plans, document);
        hideEnrolPricingError();
      } catch {
        if (!enrolmentPlans.length) {
          showEnrolPricingError(() => {
            void loadPlans(true);
          });
        }
      }
    };

    if (enrolmentPlans.length) {
      applyEnrolmentPlansToDom(enrolmentPlans, document);
    } else {
      void loadPlans();
    }

    const lockBodyScroll = () => {
      savedScrollY = window.scrollY;
      document.body.style.position = 'fixed';
      document.body.style.top = `-${savedScrollY}px`;
      document.body.style.left = '0';
      document.body.style.right = '0';
      document.body.style.width = '100%';
      document.body.classList.add('site-enrol-modal-open');
      document.body.style.overflow = 'hidden';
    };

    const unlockBodyScroll = () => {
      document.body.style.position = '';
      document.body.style.top = '';
      document.body.style.left = '';
      document.body.style.right = '';
      document.body.style.width = '';
      document.body.style.overflow = '';
      document.body.classList.remove('site-enrol-modal-open');
      window.scrollTo(0, savedScrollY);
    };

    const syncRoleLabels = () => {
      const formScope = getEnrolFormScope();
      if (!formScope) return;
      formScope.querySelectorAll<HTMLLabelElement>('#roleOpts label').forEach((label) => {
        const input = label.querySelector<HTMLInputElement>('.roleopt-check');
        label.classList.toggle('on', Boolean(input?.checked));
      });
    };

    const getSelectedRoles = () =>
      Array.from(
        getEnrolFormScope()?.querySelectorAll<HTMLInputElement>('#roleOpts .roleopt-check:checked') ?? [],
      )
        .map((input) => input.value)
        .filter(Boolean);

    const openModal = (plan?: string | null) => {
      const activeRoot = document.getElementById(ROOT_ID);
      const activeOverlay = getEnrolOverlay();
      if (!activeRoot || !activeOverlay) return;

      const formStage = activeOverlay.querySelector<HTMLElement>('#formStage');
      const successStage = activeOverlay.querySelector<HTMLElement>('#successStage');
      const planSelect = activeOverlay.querySelector<HTMLSelectElement>('#fPlan');
      if (!formStage || !successStage) return;

      lastFocus = document.activeElement;
      formStage.style.display = 'block';
      successStage.classList.remove('show');
      if (plan && planSelect) {
        for (let i = 0; i < planSelect.options.length; i += 1) {
          if (planSelect.options[i].text.startsWith(plan)) {
            planSelect.selectedIndex = i;
            break;
          }
        }
      }
      mountPortal();
      activeOverlay.classList.add('open');
      activeOverlay.scrollTop = 0;
      activeOverlay.querySelector<HTMLElement>('.modal-body')?.scrollTo(0, 0);
      lockBodyScroll();
      bindCloseButton();
      syncRoleLabels();
      syncEnrolPaymentSummary(enrolmentPlans, activeOverlay);
      requestAnimationFrame(() => {
        activeOverlay.scrollTop = 0;
        activeOverlay.querySelector<HTMLElement>('.modal-body')?.scrollTo(0, 0);
      });
      window.setTimeout(() => {
        activeOverlay.querySelector<HTMLInputElement>('#fFirstName')?.focus({ preventScroll: true });
      }, 320);
    };

    const closeModal = () => {
      if (paying) return;
      getEnrolOverlay()?.classList.remove('open');
      unmountPortal();
      unlockBodyScroll();
      if (lastFocus instanceof HTMLElement) lastFocus.focus();
    };

    const onCloseActivate = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
      closeModal();
    };

    const bindCloseButton = () => {
      const btn = getEnrolOverlay()?.querySelector<HTMLButtonElement>('[data-enrol-close]');
      if (!btn || btn.dataset.enrolCloseBound === 'true') return;
      btn.dataset.enrolCloseBound = 'true';
      btn.addEventListener('click', onCloseActivate);
    };

    const markInvalid = (el: HTMLElement) => {
      el.style.borderColor = 'var(--danger)';
      el.style.boxShadow = '0 0 0 3px rgba(178,56,74,.14)';
      const clear = () => {
        el.style.borderColor = '';
        el.style.boxShadow = '';
        el.removeEventListener('input', clear);
      };
      el.addEventListener('input', clear);
    };

    const scrollToPricing = () => {
      const section = document.getElementById(ROOT_ID)?.querySelector<HTMLElement>('#pricing');
      if (!section) return;
      const navGap = 88;
      const top = section.getBoundingClientRect().top + window.scrollY - navGap;
      window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    };

    const onRootClick = (event: Event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const activeRoot = document.getElementById(ROOT_ID);
      if (!activeRoot) return;

      const pricingBtn = target.closest('[data-scroll-pricing], a[href="#pricing"]');
      if (pricingBtn && activeRoot.contains(pricingBtn)) {
        event.preventDefault();
        scrollToPricing();
        return;
      }

      const btn = target.closest('[data-enrol]');
      if (!btn || !activeRoot.contains(btn)) return;
      event.preventDefault();
      openModal(btn.getAttribute('data-plan'));
    };

    root.addEventListener('click', onRootClick);

    const syncPaymentSummary = () => {
      const formScope = getEnrolFormScope();
      if (formScope) syncEnrolPaymentSummary(enrolmentPlans, formScope);
    };

    const syncReferredByField = () => {
      const formScope = getEnrolFormScope();
      const referredBy = formScope?.querySelector<HTMLSelectElement>('#fReferredBy');
      const referrerField = formScope?.querySelector<HTMLElement>('#referrerNameField');
      if (!referredBy || !referrerField) return;
      const showReferrer = referredBy.value === 'Any user';
      referrerField.hidden = !showReferrer;
      if (!showReferrer) {
        const referrerName = formScope?.querySelector<HTMLInputElement>('#fReferrerName');
        if (referrerName) referrerName.value = '';
      }
    };

    const onRoleChange = (e: Event) => {
      const target = e.target;
      if (!(target instanceof HTMLInputElement) || !target.classList.contains('roleopt-check')) return;
      syncRoleLabels();
      const roleOpts = getEnrolFormScope()?.querySelector<HTMLElement>('#roleOpts');
      if (roleOpts && getSelectedRoles().length > 0) {
        roleOpts.style.borderColor = '';
        roleOpts.style.boxShadow = '';
      }
    };

    const onPlanChange = (e: Event) => {
      const target = e.target;
      if (!(target instanceof HTMLSelectElement) || target.id !== 'fPlan') return;
      syncPaymentSummary();
      target.style.borderColor = '';
      target.style.boxShadow = '';
    };

    const onReferredByChange = (e: Event) => {
      const target = e.target;
      if (!(target instanceof HTMLSelectElement) || target.id !== 'fReferredBy') return;
      syncReferredByField();
      target.style.borderColor = '';
      target.style.boxShadow = '';
    };

    const onDocumentClick = (e: Event) => {
      const activeOverlay = getEnrolOverlay();
      if (!activeOverlay?.classList.contains('open')) return;
      const target = e.target;
      if (!(target instanceof Element)) return;

      if (target.closest('[data-enrol-close], #closeModal')) {
        onCloseActivate(e);
        return;
      }

      if (target === activeOverlay) {
        closeModal();
      }
    };

    document.addEventListener('change', onRoleChange);
    document.addEventListener('change', onPlanChange);
    document.addEventListener('change', onReferredByChange);
    document.addEventListener('click', onDocumentClick, true);
    syncReferredByField();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && getEnrolOverlay()?.classList.contains('open')) closeModal();
    };
    document.addEventListener('keydown', onKeyDown);

    const setSubmitting = (active: boolean) => {
      paying = active;
      const submitBtn = getEnrolFormScope()
        ?.querySelector<HTMLFormElement>('#enrolForm')
        ?.querySelector<HTMLButtonElement>('button[type="submit"]');
      if (submitBtn) {
        submitBtn.disabled = active;
        submitBtn.textContent = active ? 'Redirecting to PayU…' : 'Proceed to payment';
      }
    };

    const onSubmit = async (e: Event) => {
      e.preventDefault();
      if (paying) return;

      const formScope = getEnrolFormScope();
      if (!formScope) return;

      const firstName = formScope.querySelector<HTMLInputElement>('#fFirstName');
      const lastName = formScope.querySelector<HTMLInputElement>('#fLastName');
      const phone = formScope.querySelector<HTMLInputElement>('#fPhone');
      const email = formScope.querySelector<HTMLInputElement>('#fEmail');
      const experience = formScope.querySelector<HTMLSelectElement>('#fExp');
      const city = formScope.querySelector<HTMLInputElement>('#fCity');
      const consent = formScope.querySelector<HTMLInputElement>('#fConsent');
      const planSelect = formScope.querySelector<HTMLSelectElement>('#fPlan');
      const referredBySelect = formScope.querySelector<HTMLSelectElement>('#fReferredBy');
      const referrerName = formScope.querySelector<HTMLInputElement>('#fReferrerName');
      if (!firstName || !lastName || !phone || !email) return;

      let ok = true;
      [firstName, lastName, phone, email].forEach((el) => {
        if (!el.value.trim()) {
          markInvalid(el);
          ok = false;
        }
      });
      if (email.value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value)) {
        markInvalid(email);
        ok = false;
      }
      const phoneDigits = normalizeIndianMobile(phone.value);
      if (phoneDigits.length !== 10) {
        markInvalid(phone);
        ok = false;
      }
      if (consent && !consent.checked) {
        ok = false;
        const consentLabel = consent.closest('label');
        if (consentLabel) markInvalid(consentLabel);
      }
      const selectedRoles = getSelectedRoles();
      if (selectedRoles.length === 0) {
        ok = false;
        const roleOpts = formScope.querySelector<HTMLElement>('#roleOpts');
        if (roleOpts) markInvalid(roleOpts);
      }
      if (planSelect && !planSelect.value.trim()) {
        ok = false;
        markInvalid(planSelect);
      }
      const referredBySource = referredBySelect?.value.trim() ?? '';
      if (referredBySource === 'Any user' && !referrerName?.value.trim()) {
        ok = false;
        if (referrerName) markInvalid(referrerName);
      }
      if (!ok) return;

      const plan =
        planSelect?.value ||
        planSelect?.options[planSelect.selectedIndex]?.text ||
        enrolmentPlans[0]?.select_label ||
        'Silver';
      let referred_by = referredBySource;
      if (referredBySource === 'Any user') {
        referred_by = `Any user — ${referrerName?.value.trim() ?? ''}`;
      }

      setSubmitting(true);
      try {
        const payment = await initEnrolmentPayment({
          name: `${firstName.value.trim()} ${lastName.value.trim()}`.trim(),
          phone: phoneDigits,
          email: email.value.trim(),
          role: selectedRoles.join(', '),
          experience: experience?.value.trim() ?? '',
          city: city?.value.trim() ?? '',
          plan,
          referred_by: referred_by || undefined,
        });

        const matched = findEnrolmentPlan(plan, enrolmentPlans);
        if (matched) {
          const payuAmount = payment.payu_fields.find((field) => field.name === 'amount')?.value;
          const actualTotal = payuAmount ? Number.parseFloat(payuAmount) : Number.NaN;
          if (
            !Number.isFinite(actualTotal) ||
            Math.abs(actualTotal - matched.total_amount_inr) > 0.01
          ) {
            setSubmitting(false);
            window.alert(
              `Payment could not be started: expected ₹${formatEnrolmentInr(matched.total_amount_inr)} (incl. GST) but the server returned ₹${Number.isFinite(actualTotal) ? formatEnrolmentInr(actualTotal) : 'an invalid amount'}. Refresh the page and try again.`,
            );
            return;
          }
        }

        redirectToEnrolmentPayu(payment.payu_action, payment.payu_fields);
      } catch (err) {
        setSubmitting(false);
        const msg = err instanceof Error ? err.message : 'Payment could not be started';
        window.alert(msg);
      }
    };

    const onFormSubmit = (e: Event) => {
      const target = e.target;
      if (target instanceof HTMLFormElement && target.id === 'enrolForm') {
        void onSubmit(e);
      }
    };
    document.addEventListener('submit', onFormSubmit);

    const onEnrolOpen = (event: Event) => {
      const detail = (event as CustomEvent<EnrolOpenDetail>).detail;
      openModal(detail?.plan);
    };
    window.addEventListener(ENROL_OPEN_EVENT, onEnrolOpen);

    return () => {
      root.removeEventListener('click', onRootClick);
      document.removeEventListener('submit', onFormSubmit);
      document.removeEventListener('change', onRoleChange);
      document.removeEventListener('change', onPlanChange);
      document.removeEventListener('change', onReferredByChange);
      document.removeEventListener('click', onDocumentClick, true);
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener(ENROL_OPEN_EVENT, onEnrolOpen);
      hideEnrolPricingError();
      unlockBodyScroll();
      getEnrolOverlay()?.classList.remove('open');
      unmountPortal();
      const activeOverlay = getEnrolOverlay();
      if (activeOverlay && overlayAnchor.parentNode) {
        overlayAnchor.parentNode.insertBefore(activeOverlay, overlayAnchor);
        overlayAnchor.remove();
      }
    };
  }, [initialPlans]);

  return null;
}
