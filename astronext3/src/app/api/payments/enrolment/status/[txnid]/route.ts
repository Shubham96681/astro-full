import { NextResponse } from 'next/server';
import { getPaymentsBackendBase } from '@/lib/backendUrl';

type Params = { params: Promise<{ txnid: string }> };

export async function GET(_request: Request, { params }: Params) {
  const { txnid } = await params;
  try {
    const res = await fetch(
      `${getPaymentsBackendBase()}/api/v1/payments/enrolment/status/${encodeURIComponent(txnid)}`,
      { headers: { Accept: 'application/json' } },
    );
    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json({ detail: 'Could not reach payment server' }, { status: 502 });
  }
}
