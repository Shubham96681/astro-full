import { NextResponse } from 'next/server';
import { getBackendApiBase } from '@/lib/backendUrl';
import { parseBackendResponse } from '@/lib/backendProxy';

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
      { detail: 'Auth service unavailable. Check BACKEND_INTERNAL_URL and that FastAPI is running.' },
      { status: 502 },
    );
  }

  const raw = await res.text();
  const { data, status } = parseBackendResponse(raw, res.status, 'Failed to send OTP');

  if (status >= 400) {
    const detail =
      typeof data.detail === 'string'
        ? data.detail
        : typeof data.message === 'string'
          ? data.message
          : 'Failed to send OTP';
    console.error('[send-otp proxy]', status, detail, 'url=', url);
  }

  return NextResponse.json(data, { status });
}
