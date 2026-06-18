import { NextResponse } from 'next/server';
import { getPaymentsBackendBase } from '@/lib/backendUrl';

export async function POST(request: Request) {
  try {
    const res = await fetch(`${getPaymentsBackendBase()}/api/v1/payments/enrolment/init`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: await request.text(),
    });
    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json({ detail: 'Could not reach payment server' }, { status: 502 });
  }
}
