import { NextResponse } from 'next/server';

import { getPaymentsBackendBase } from '@/lib/backendUrl';

type RouteContext = { params: Promise<{ txnid: string }> };

export async function POST(_request: Request, context: RouteContext) {
  try {
    const { txnid } = await context.params;
    const res = await fetch(
      `${getPaymentsBackendBase()}/api/v1/payments/orders/${encodeURIComponent(txnid)}/sync-shopify`,
      { method: 'POST', headers: { Accept: 'application/json' } },
    );
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json({ detail: 'Could not reach payment server' }, { status: 502 });
  }
}
