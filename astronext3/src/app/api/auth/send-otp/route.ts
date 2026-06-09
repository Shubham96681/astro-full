import { NextResponse } from 'next/server';
import { getBackendApiBase } from '@/lib/backendUrl';

/** Backend-driven OTP flow: frontend route proxies to FastAPI only. */
export async function POST(request: Request) {
  const bodyText = await request.text();
  const url = `${getBackendApiBase()}/api/v1/auth/send-otp`;

  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: bodyText,
    });
  } catch (err) {
    console.error('[send-otp proxy] backend unreachable:', url, err);
    return NextResponse.json(
      { detail: 'Auth service unavailable. Is the backend running on port 8000?' },
      { status: 502 },
    );
  }

  const raw = await res.text();
  let data: Record<string, unknown> = {};
  if (raw) {
    try {
      data = JSON.parse(raw) as Record<string, unknown>;
    } catch {
      data = { detail: raw.slice(0, 300) || 'Invalid response from auth service' };
    }
  }

  if (!res.ok) {
    const detail =
      typeof data.detail === 'string'
        ? data.detail
        : typeof data.message === 'string'
          ? data.message
          : 'Failed to send OTP';
    console.error('[send-otp proxy]', res.status, detail);
  }

  return NextResponse.json(data, { status: res.status });
}
