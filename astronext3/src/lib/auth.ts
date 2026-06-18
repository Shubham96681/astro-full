import { ApiError } from '@/lib/api';
import { clearAuthCookies, setAuthCookies } from '@/lib/authCookies';
import { isTokenExpired } from '@/lib/jwt';
import { normalizeIndianMobile } from '@/lib/phone';

const AUTH_PROXY = '/api/auth';
const AUTH_FETCH_TIMEOUT_MS = 5_000;

async function authFetch(input: string, init?: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), AUTH_FETCH_TIMEOUT_MS);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new ApiError('Auth server timed out', 504);
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }
}

export const TOKEN_KEY = 'astronext_token';
export const USER_KEY = 'astronext_user';

export type UserRole = 'customer' | 'astrologer' | 'admin' | 'ops';

export type AuthUser = {
  id: string | number;
  email: string;
  name: string;
  role: UserRole;
  has_mobile?: boolean;
  mobile?: string;
};

type AuthResponse = {
  access_token: string;
  token_type: string;
  user: Record<string, unknown>;
};

export function clearSession() {
  if (typeof window !== 'undefined') {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }
  clearAuthCookies();
}

export function getStoredAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function persistNewSession(res: AuthResponse, fallbackName?: string): AuthUser {
  const u = res.user as Record<string, unknown>;
  const mobileRaw = u.mobile as string | undefined;
  const mobile =
    mobileRaw && normalizeIndianMobile(String(mobileRaw)).length === 10
      ? normalizeIndianMobile(String(mobileRaw))
      : undefined;
  const user: AuthUser = {
    id: (u.UserId as string) ?? (u.id as string) ?? '',
    email: (u.email as string) ?? '',
    name: (u.Name as string) ?? fallbackName ?? '',
    role: 'customer',
    has_mobile: u.has_mobile === true || Boolean(mobile),
    mobile,
  };
  if (typeof window !== 'undefined') {
    localStorage.setItem(TOKEN_KEY, res.access_token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }
  const thirtyDays = 30 * 24 * 60 * 60;
  setAuthCookies(res.access_token, '', thirtyDays);
  return user;
}

export async function saveMobileRequest(mobile: string, accessToken: string): Promise<{ has_mobile: boolean }> {
  const res = await authFetch(`${AUTH_PROXY}/mobile`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ phone: mobile }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new ApiError((body as { detail?: string }).detail ?? 'Could not save mobile number', res.status);
  }
  return res.json() as Promise<{ has_mobile: boolean }>;
}

export async function fetchMeRequest(accessToken: string): Promise<AuthUser> {
  const res = await fetch('/api/auth/me', {
    headers: { Authorization: `Bearer ${accessToken}`, Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new ApiError('Not authenticated', res.status);
  }
  const data = (await res.json()) as AuthUser & { id: string | number };
  return {
    id: data.id,
    email: data.email ?? '',
    name: data.name ?? 'User',
    role: (data.role as UserRole) ?? 'customer',
    has_mobile: data.has_mobile,
    mobile: data.mobile,
  };
}

export async function logoutRequest(accessToken: string): Promise<void> {
  await fetch(`${AUTH_PROXY}/logout`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}` },
  }).catch(() => undefined);
}

export async function sendOtpRequest(mobile: string): Promise<void> {
  const res = await fetch(`${AUTH_PROXY}/send-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify({ mobile }),
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { detail?: string };
    throw new ApiError(body.detail ?? 'Failed to send OTP', res.status);
  }
}

export async function verifyOtpRequest(mobile: string, otp: string): Promise<AuthResponse> {
  const res = await fetch(`${AUTH_PROXY}/verify-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify({ mobile, otp }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new ApiError((body as { detail?: string }).detail ?? 'Invalid OTP', res.status);
  }
  return res.json() as Promise<AuthResponse>;
}

export async function googleAuthRequest(idToken: string): Promise<AuthResponse> {
  const res = await fetch(`${AUTH_PROXY}/google`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id_token: idToken }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new ApiError((body as { detail?: string }).detail ?? 'Google login failed', res.status);
  }
  return res.json() as Promise<AuthResponse>;
}

/** Returns a valid access JWT from storage, or null if missing/expired. */
export async function getValidAccessToken(): Promise<string | null> {
  const access = getStoredAccessToken();
  if (!access) return null;
  if (isTokenExpired(access)) {
    clearSession();
    return null;
  }
  return access;
}
