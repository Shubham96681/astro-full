import { NextResponse } from 'next/server';

import { getBackendApiBase } from '@/lib/backendUrl';

type RouteContext = { params: Promise<{ txnid: string }> };

/** Proxy PayU HTML redirect — phone is embedded server-side, not in JSON API responses. */
export async function GET(_request: Request, context: RouteContext) {
  const { txnid } = await context.params;
  try {
    const res = await fetch(
      `${getBackendApiBase()}/api/v1/payments/payu/redirect/${encodeURIComponent(txnid)}`,
      { headers: { Accept: 'text/html' } },
    );
    const html = await res.text();
    return new NextResponse(html, {
      status: res.status,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  } catch {
    return new NextResponse('Could not reach payment server', { status: 502 });
  }
}
