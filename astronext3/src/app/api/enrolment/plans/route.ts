import { NextResponse } from 'next/server';
import { getBackendApiBase } from '@/lib/backendUrl';

export async function GET() {
  try {
    const res = await fetch(`${getBackendApiBase()}/api/v1/payments/enrolment/plans`, {
      headers: { Accept: 'application/json' },
      next: { revalidate: 300 },
    });
    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json({ detail: 'Could not reach enrolment server' }, { status: 502 });
  }
}
