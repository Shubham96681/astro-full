import { NextResponse } from 'next/server';
import { getPaymentsBackendBase } from '@/lib/backendUrl';

export async function GET(_request: Request, { params }: { params: Promise<{ txnid: string }> }) {
  const { txnid } = await params;
  try {
    const res = await fetch(
      `${getPaymentsBackendBase()}/api/v1/payments/consultation/status/${encodeURIComponent(txnid)}`,
      { headers: { Accept: 'application/json' } },
    );
    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json({ detail: 'Could not reach payment server' }, { status: 502 });
  }
}
