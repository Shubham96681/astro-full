/** Guest user lookup/create — same API as astrologer consultation booking. */
const AUTH_PROXY = '/api/auth';

export type PhoneUserLookup = {
  found: boolean;
  user_id: string;
  name: string;
};

export function normalizePhone(raw: string): string {
  return raw.replace(/\D/g, '').slice(-10);
}

/** Check if USER exists in production MySQL by mobile (404 → not found). POST body only. */
export async function checkUserByPhone(phone: string): Promise<PhoneUserLookup | null> {
  const cleaned = normalizePhone(phone);
  const res = await fetch(`${AUTH_PROXY}/user-by-phone`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone: cleaned }),
  });
  if (res.status === 404) return { found: false, user_id: '', name: '' };
  if (!res.ok) return null;
  const data = (await res.json()) as { user_id: string; name?: string };
  return { found: true, user_id: data.user_id, name: data.name ?? '' };
}

/** Find or create USER by phone — same as consultation guest pay flow. */
export async function createGuestUser(phone: string): Promise<{ user_id: string; name?: string }> {
  const cleaned = normalizePhone(phone);
  const res = await fetch(`${AUTH_PROXY}/guest-user`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone: cleaned }),
  });
  if (!res.ok) throw new Error('Could not create user');
  return res.json() as Promise<{ user_id: string; name?: string }>;
}

export async function resolveUserIdByPhone(phone: string): Promise<string> {
  const lookup = await checkUserByPhone(phone);
  if (lookup?.found) return lookup.user_id;
  const created = await createGuestUser(phone);
  return created.user_id;
}
