import { astrologerParamMatches } from '@/lib/astrologerParamMatch';
import { getBackendApiBase } from '@/lib/backendUrl';

import { fetchAstrologerListRows, type AstrologerListRow } from './fetchAstrologerList';

export type AstrologerRow = AstrologerListRow;

function findInList(rows: AstrologerListRow[], param: string): AstrologerRow | null {
  return rows.find((row) => astrologerParamMatches(row, param)) ?? null;
}

/** List search first (reliable), then direct GET by id/slug. */
export async function resolveAstrologerFromBackend(
  param: string,
  init?: RequestInit,
): Promise<AstrologerRow | null> {
  const listRows = await fetchAstrologerListRows();
  const fromList = findInList(listRows, param);
  if (fromList) return fromList;

  const base = getBackendApiBase();
  const headersInit = { Accept: 'application/json', ...(init?.headers as Record<string, string> | undefined) };

  try {
    const direct = await fetch(`${base}/api/v1/astrologers/${encodeURIComponent(param)}`, {
      ...init,
      headers: headersInit,
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });
    if (direct.ok) {
      return (await direct.json()) as AstrologerRow;
    }
  } catch {
    // already tried list
  }

  return null;
}
