/** Indian mobile normalization — mirrors astro-backend/app/utils/phone.py */
export function normalizeIndianMobile(raw: string): string {
  const digits = (raw || '').replace(/\D/g, '');
  return digits.length > 10 ? digits.slice(-10) : digits;
}

export function normalizePhone10(raw: string | null | undefined): string | null {
  const ten = normalizeIndianMobile(raw ?? '');
  return ten.length === 10 ? ten : null;
}

/** Restrict typed phone input to digits (max 10). */
export function restrictPhoneInput(raw: string, maxLength = 10): string {
  return normalizeIndianMobile(raw).slice(0, maxLength);
}
