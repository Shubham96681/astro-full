import {
  checkUserByPhone,
  createGuestUser,
  normalizePhone,
  resolveUserIdByPhone,
} from '@/lib/userAuth';

const ADDRESSES_PROXY = '/api/addresses';

export type UserAddress = {
  id: number;
  user_id: string;
  label: string | null;
  line1: string;
  city: string;
  state: string;
  pincode: string;
  is_default: boolean;
};

export type PhoneUserLookup = {
  found: boolean;
  user_id: string;
  name: string;
};

export { normalizePhone, resolveUserIdByPhone };

export async function lookupUserByPhone(phone: string): Promise<PhoneUserLookup> {
  const result = await checkUserByPhone(phone);
  if (!result) throw new Error('Could not look up user');
  return result;
}

export { createGuestUser };

export async function fetchAddressesByUserId(
  userId: string,
  accessToken?: string | null,
  phone10?: string | null,
): Promise<UserAddress[]> {
  const headers: HeadersInit = { Accept: 'application/json' };
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

  const params = new URLSearchParams();
  if (!accessToken) {
    params.set('user_id', userId);
    if (phone10) params.set('phone', phone10);
  }

  const qs = params.toString() ? `?${params.toString()}` : '';
  const res = await fetch(`${ADDRESSES_PROXY}${qs}`, { headers, credentials: 'same-origin' });
  if (!res.ok) throw new Error('Could not load addresses');
  const data = (await res.json()) as { addresses: UserAddress[] };
  return data.addresses ?? [];
}

export type CreateAddressPayload = {
  user_id?: string;
  line1: string;
  city: string;
  state: string;
  pincode: string;
  label?: string;
  is_default?: boolean;
};

export async function createAddress(
  payload: CreateAddressPayload,
  accessToken?: string | null,
  phone10?: string | null,
): Promise<UserAddress> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

  const body: CreateAddressPayload & { phone?: string } = { ...payload };
  if (!accessToken && payload.user_id && phone10) {
    body.phone = phone10;
  }
  if (accessToken) delete body.user_id;

  const res = await fetch(ADDRESSES_PROXY, {
    method: 'POST',
    headers,
    credentials: 'same-origin',
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error('Could not save address');
  return res.json() as Promise<UserAddress>;
}

export function formatAddressLine(addr: UserAddress): string {
  const { line1, locality } = formatAddressParts(addr);
  return locality ? `${line1}, ${locality}` : line1;
}

/** Split address for card layout — avoids label/line1 merge and duplicate city. */
export function formatAddressParts(addr: UserAddress): { line1: string; locality: string } {
  const line1 = addr.line1.trim();
  const city = addr.city.trim();
  const state = addr.state.trim();
  const pincode = addr.pincode.trim();

  const localityParts: string[] = [];
  const line1Lower = line1.toLowerCase();

  if (city && city.toLowerCase() !== line1Lower && !line1Lower.includes(city.toLowerCase())) {
    localityParts.push(city);
  }
  if (state && state.toLowerCase() !== (localityParts.at(-1) ?? '').toLowerCase()) {
    localityParts.push(state);
  }
  if (pincode) localityParts.push(pincode);

  return { line1, locality: localityParts.join(', ') };
}

/** Promo codes — up to 6 alphanumeric characters. No valid codes configured yet. */
export function validateCouponCode(code: string): { valid: boolean; message?: string } {
  const trimmed = code.trim().toUpperCase();
  if (!trimmed) return { valid: true };
  if (trimmed.length > 6) return { valid: false, message: 'Invalid code' };
  if (!/^[A-Z0-9]+$/.test(trimmed)) return { valid: false, message: 'Invalid code' };
  return { valid: false, message: 'Invalid code' };
}

export function normalizeCouponInput(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase();
}
