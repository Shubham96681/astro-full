import { NextResponse } from 'next/server';

import { getBackendApiBase } from '@/lib/backendUrl';

export async function POST(request: Request) {
  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    };
    const auth = request.headers.get('authorization');
    if (auth) headers.Authorization = auth;

    const res = await fetch(`${getBackendApiBase()}/api/v1/auth/mobile`, {
      method: 'POST',
      headers,
      body: await request.text(),
    });
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json({ detail: 'Could not reach auth server' }, { status: 502 });
  }
}
