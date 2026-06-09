import { NextResponse } from 'next/server';
import { getBackendApiBase } from '@/lib/backendUrl';

export async function POST(request: Request) {
  try {
    const res = await fetch(`${getBackendApiBase()}/api/v1/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: await request.text(),
    });
    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json({ detail: 'Could not reach auth server' }, { status: 502 });
  }
}
