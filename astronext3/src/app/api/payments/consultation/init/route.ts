import { NextResponse } from 'next/server';
import { getPaymentsBackendBase } from '@/lib/backendUrl';

export async function POST(request: Request) {
  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    };
    const auth = request.headers.get('authorization');
    if (auth) headers.Authorization = auth;
    const res = await fetch(`${getPaymentsBackendBase()}/api/v1/payments/consultation/init`, {
      method: 'POST',
      headers,
      body: await request.text(),
    });
    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json({ detail: 'Could not reach payment server' }, { status: 502 });
  }
}
