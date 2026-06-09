import { getBackendApiBase } from '@/lib/backendUrl';
import { userIdFromPayload, verifyAccessToken } from '@/lib/server/jwtAuth';

export function normalizePhone10(raw: string | null): string | null {
  if (!raw) return null;
  const ten = raw.replace(/\D/g, '').slice(-10);
  return ten.length === 10 ? ten : null;
}

/** Guest checkout: verify user_id matches phone via backend MySQL lookup. */
export async function verifyGuestUserId(userId: string, phone10: string): Promise<boolean> {
  try {
    const res = await fetch(`${getBackendApiBase()}/api/v1/auth/user-by-phone`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ phone: phone10 }),
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { user_id?: string };
    return String(data.user_id) === userId;
  } catch {
    return false;
  }
}

/**
 * Resolve authenticated user id from Bearer JWT, or guest user_id + phone (backend-verified).
 */
export async function resolveAddressUserId(request: Request): Promise<string | null> {
  const payload = await verifyAccessToken(request.headers.get('authorization'));
  if (payload) {
    return userIdFromPayload(payload);
  }

  const { searchParams } = new URL(request.url);
  const userId = searchParams.get('user_id')?.trim();
  const phone10 = normalizePhone10(searchParams.get('phone'));

  if (!userId || !phone10) return null;

  const ok = await verifyGuestUserId(userId, phone10);
  return ok ? userId : null;
}
