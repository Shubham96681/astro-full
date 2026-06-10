import { NextResponse } from 'next/server';

import { astrologerParamMatches } from '@/lib/astrologerParamMatch';
import { fetchAstrologerListRows } from '@/lib/server/fetchAstrologerList';
import { resolveAstrologerFromBackend } from '@/lib/server/resolveAstrologerFromBackend';

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const listRows = await fetchAstrologerListRows();
    const fromList = listRows.find((row) => astrologerParamMatches(row, id));
    if (fromList) {
      return NextResponse.json(fromList);
    }

    const row = await resolveAstrologerFromBackend(id, { cache: 'no-store' });
    if (!row) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }
    return NextResponse.json(row);
  } catch {
    return NextResponse.json({ error: 'Failed to fetch astrologer' }, { status: 502 });
  }
}
