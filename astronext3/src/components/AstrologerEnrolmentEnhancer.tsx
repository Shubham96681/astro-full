'use client';

import { useEffect } from 'react';

import { ENROL_OPEN_EVENT, type EnrolOpenDetail } from '@/lib/astroEnrolEvents';
import { initEnrolmentPayment, redirectToEnrolmentPayu } from '@/lib/enrolmentPayments';

const ROOT_ID = 'astro-enrol-root';

/** Client-only behaviour for the enrolment page (modal, form, plan CTAs). */
export default function AstrologerEnrolmentEnhancer() {
  useEffect(() => {
    const root = document.getElementById(ROOT_ID);
    if (!root) return;

    const overlay = root.querySelector<HTMLElement>('#overlay');
    const closeBtn = root.querySelector<HTMLButtonElement>('#closeModal');
    const form = root.querySelector<HTMLFormElement>('#enrolForm');
    const formStage = root.querySelector<HTMLElement>('#formStage');
    const successStage = root.querySelector<HTMLElement>('#successStage');
    const planSelect = root.querySelector<HTMLSelectElement>('#fPlan');
    const roleOpts = root.querySelector<HTMLElement>('#roleOpts');
    const submitBtn = form?.querySelector<HTMLButtonElement>('button[type="submit"]');

    if (!overlay || !closeBtn || !form || !formStage || !successStage) return;

    let lastFocus: Element | null = null;
    let selectedRole = 'Astrologer';
    let paying = false;

    const openModal = (plan?: string | null) => {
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
      overlay.classList.add('open');
      document.body.style.overflow = 'hidden';
      window.setTimeout(() => {
        root.querySelector<HTMLInputElement>('#fName')?.focus();
      }, 320);
    };

    const closeModal = () => {
      if (paying) return;
      overlay.classList.remove('open');
      document.body.style.overflow = '';
      if (lastFocus instanceof HTMLElement) lastFocus.focus();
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

    const enrolButtons = root.querySelectorAll<HTMLElement>('[data-enrol]');
    const onEnrolClick = (event: Event) => {
      const btn = event.currentTarget as HTMLElement;
      openModal(btn.getAttribute('data-plan'));
    };

    enrolButtons.forEach((btn) => btn.addEventListener('click', onEnrolClick));
    closeBtn.addEventListener('click', closeModal);
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeModal();
    });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && overlay.classList.contains('open')) closeModal();
    };
    document.addEventListener('keydown', onKeyDown);

    const roleLabels = roleOpts?.querySelectorAll('label') ?? [];
    const onRoleClick = (event: Event) => {
      const label = event.currentTarget as HTMLLabelElement;
      roleLabels.forEach((node) => node.classList.remove('on'));
      label.classList.add('on');
      selectedRole = label.getAttribute('data-role') ?? 'Astrologer';
    };
    roleLabels.forEach((label) => label.addEventListener('click', onRoleClick));

    const setSubmitting = (active: boolean) => {
      paying = active;
      if (submitBtn) {
        submitBtn.disabled = active;
        submitBtn.textContent = active ? 'Redirecting to PayU…' : 'Proceed to payment';
      }
    };

    const onSubmit = async (e: Event) => {
      e.preventDefault();
      if (paying) return;

      const name = root.querySelector<HTMLInputElement>('#fName');
      const phone = root.querySelector<HTMLInputElement>('#fPhone');
      const email = root.querySelector<HTMLInputElement>('#fEmail');
      const experience = root.querySelector<HTMLSelectElement>('#fExp');
      const city = root.querySelector<HTMLInputElement>('#fCity');
      const consent = root.querySelector<HTMLInputElement>('#fConsent');
      if (!name || !phone || !email) return;

      let ok = true;
      [name, phone, email].forEach((el) => {
        if (!el.value.trim()) {
          markInvalid(el);
          ok = false;
        }
      });
      if (email.value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value)) {
        markInvalid(email);
        ok = false;
      }
      const phoneDigits = phone.value.replace(/\D/g, '').slice(-10);
      if (phoneDigits.length !== 10) {
        markInvalid(phone);
        ok = false;
      }
      if (consent && !consent.checked) {
        ok = false;
        const consentLabel = consent.closest('label');
        if (consentLabel) markInvalid(consentLabel);
      }
      if (!ok) return;

      const plan = planSelect?.value || planSelect?.options[planSelect.selectedIndex]?.text || 'Silver — ₹3,999/yr';

      setSubmitting(true);
      try {
        const payment = await initEnrolmentPayment({
          name: name.value.trim(),
          phone: phoneDigits,
          email: email.value.trim(),
          role: selectedRole,
          experience: experience?.value.trim() ?? '',
          city: city?.value.trim() ?? '',
          plan,
        });
        redirectToEnrolmentPayu(payment.payu_action, payment.payu_fields);
      } catch (err) {
        setSubmitting(false);
        const msg = err instanceof Error ? err.message : 'Payment could not be started';
        window.alert(msg);
      }
    };

    form.addEventListener('submit', onSubmit);

    const onEnrolOpen = (event: Event) => {
      const detail = (event as CustomEvent<EnrolOpenDetail>).detail;
      openModal(detail?.plan);
    };
    window.addEventListener(ENROL_OPEN_EVENT, onEnrolOpen);

    return () => {
      enrolButtons.forEach((btn) => btn.removeEventListener('click', onEnrolClick));
      closeBtn.removeEventListener('click', closeModal);
      document.removeEventListener('keydown', onKeyDown);
      roleLabels.forEach((label) => label.removeEventListener('click', onRoleClick));
      form.removeEventListener('submit', onSubmit);
      window.removeEventListener(ENROL_OPEN_EVENT, onEnrolOpen);
      document.body.style.overflow = '';
    };
  }, []);

  return null;
}
