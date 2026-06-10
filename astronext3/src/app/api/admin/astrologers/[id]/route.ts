import { NextResponse } from 'next/server';
import { getBackendApiBase } from '@/lib/backendUrl';

type RouteContext = { params: Promise<{ id: string }> };

/** Admin proxy — PATCH astrologer session prices (Option A: API source of truth). */
export async function PATCH(request: Request, { params }: RouteContext) {
  const { id } = await params;
  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    };
    const auth = request.headers.get('authorization');
    if (auth) headers.Authorization = auth;

    const res = await fetch(
      `${getBackendApiBase()}/api/v1/astrologers/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        headers,
        body: await request.text(),
      },
    );
    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json({ detail: 'Could not reach astrologer server' }, { status: 502 });
  }
}
