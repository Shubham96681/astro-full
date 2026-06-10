import type { PayuFormField } from '@/lib/consultationPayments';
import { redirectToPayu } from '@/lib/consultationPayments';

export type EnrolmentInitPayload = {
  name: string;
  phone: string;
  email: string;
  role: string;
  experience: string;
  city: string;
  plan: string;
  referred_by?: string;
};

export type EnrolmentInitResponse = {
  txnid: string;
  payu_action: string;
  payu_fields: PayuFormField[];
};

export type EnrolmentStatusResponse = {
  txnid: string;
  status: string;
  amount_inr: number;
  name: string;
  phone: string;
  email: string;
  role: string;
  plan: string;
  mihpayid: string | null;
  profile_form_url: string;
  invoice_url: string;
};

const API_BASE = '/api';

export async function initEnrolmentPayment(payload: EnrolmentInitPayload): Promise<EnrolmentInitResponse> {
  const res = await fetch(`${API_BASE}/payments/enrolment/init`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error((body as { detail?: string }).detail ?? 'Payment initiation failed');
  }
  return res.json();
}

export async function fetchEnrolmentStatus(txnid: string): Promise<EnrolmentStatusResponse> {
  const res = await fetch(`${API_BASE}/payments/enrolment/status/${encodeURIComponent(txnid)}`);
  if (!res.ok) throw new Error('Enrolment not found');
  return res.json();
}

export function redirectToEnrolmentPayu(action: string, fields: PayuFormField[]) {
  redirectToPayu(action, fields);
}

export function enrolmentInvoiceDownloadUrl(txnid: string): string {
  return `${API_BASE}/payments/enrolment/invoice/${encodeURIComponent(txnid)}`;
}
