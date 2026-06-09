import { NextResponse } from 'next/server';
import { getBackendApiBase } from '@/lib/backendUrl';

export async function POST(request: Request) {
  try {
    const bodyText = await request.text();
    const res = await fetch(`${getBackendApiBase()}/api/v1/auth/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: bodyText,
    });
    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, { status: res.status });
  } catch (err) {
    console.error('[verify-otp proxy]', err);
    return NextResponse.json({ detail: 'Verification failed' }, { status: 502 });
  }
}
