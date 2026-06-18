import { NextResponse } from 'next/server';
import { getPaymentsBackendBase } from '@/lib/backendUrl';

type Params = { params: Promise<{ txnid: string }> };

export async function GET(_request: Request, { params }: Params) {
  const { txnid } = await params;
  try {
    const res = await fetch(
      `${getPaymentsBackendBase()}/api/v1/payments/enrolment/invoice/${encodeURIComponent(txnid)}`,
    );
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      return NextResponse.json(data, { status: res.status });
    }
    const blob = await res.blob();
    return new NextResponse(blob, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="astronext-invoice-${txnid}.pdf"`,
      },
    });
  } catch {
    return NextResponse.json({ detail: 'Could not reach payment server' }, { status: 502 });
  }
}
