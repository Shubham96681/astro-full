import { NextResponse } from 'next/server';

import { getBackendApiBase } from '@/lib/backendUrl';

/** Proxy to astro-backend — creates/fetches user in MySQL. */
export async function POST(request: Request) {
  const bodyText = await request.text();

  try {
    const res = await fetch(`${getBackendApiBase()}/api/v1/auth/guest-user`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: bodyText,
    });
    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json({ detail: 'User service unavailable' }, { status: 502 });
  }
}
