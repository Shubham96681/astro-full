import { NextResponse } from 'next/server';
import { getBackendApiBase } from '@/lib/backendUrl';

export async function GET(request: Request) {
  try {
    const headers: Record<string, string> = { Accept: 'application/json' };
    const auth = request.headers.get('authorization');
    if (auth) headers.Authorization = auth;
    const res = await fetch(`${getBackendApiBase()}/api/v1/astrologer/dashboard`, {
      headers,
    });
    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json({ detail: 'Could not reach astrologer server' }, { status: 502 });
  }
}
