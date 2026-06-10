'use client';

import { useCallback, useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { CONSULTATION_DURATIONS } from '@/content/astrologerPricing';
import type { Astrologer } from '@/content/astrologersData';
import { fetchAstrologersFromApi } from '@/lib/astrologersApi';
import { updateAstrologerSessionPrices } from '@/lib/api';

type DurationKey = '15' | '30' | '45' | '60';

type PriceRow = {
  id: string;
  name: string;
  prices: Record<DurationKey, string>;
};

/** Legacy OpenSearch rows stored 30-min totals in price_per_minute. */
const LEGACY_THIRTY_MIN_PPM: Record<number, number> = {
  2100: 1050,
  1100: 550,
  500: 250,
};

function astrologerToRow(astro: Astrologer): PriceRow {
  const prices: Record<DurationKey, string> = { '15': '', '30': '', '45': '', '60': '' };
  for (const d of CONSULTATION_DURATIONS) {
    const key = String(d) as DurationKey;
    const value = astro.sessionPrices?.[d];
    prices[key] = value != null ? String(value) : '';
  }
  if (!prices['15'] && astro.pricePerMinute > 0) {
    const legacy15 = LEGACY_THIRTY_MIN_PPM[Math.round(astro.pricePerMinute)];
    const base15 = legacy15 ?? Math.round(astro.pricePerMinute * 15);
    Object.assign(prices, scaleFrom15(base15));
  }
  return { id: String(astro.id), name: astro.name, prices };
}

function scaleFrom15(base15: number): Record<DurationKey, string> {
  return {
    '15': String(base15),
    '30': String(base15 * 2),
    '45': String(base15 * 3),
    '60': String(base15 * 4),
  };
}

function parseSessionPrices(row: PriceRow): Record<string, number> | null {
  const out: Record<string, number> = {};
  for (const d of CONSULTATION_DURATIONS) {
    const key = String(d) as DurationKey;
    const raw = row.prices[key].trim();
    if (!raw) return null;
    const n = Number(raw);
    if (!Number.isFinite(n) || n < 0) return null;
    out[key] = Math.round(n);
  }
  return out;
}

export default function AdminAstrologerPricing() {
  const [rows, setRows] = useState<PriceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [rowError, setRowError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchAstrologersFromApi();
      setRows(list.map(astrologerToRow));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load astrologers');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const updateCell = (id: string, duration: DurationKey, value: string) => {
    setRows((prev) =>
      prev.map((row) =>
        row.id === id
          ? { ...row, prices: { ...row.prices, [duration]: value.replace(/[^\d]/g, '') } }
          : row,
      ),
    );
    setSavedId(null);
  };

  const applyScaleFrom15 = (id: string) => {
    setRows((prev) =>
      prev.map((row) => {
        if (row.id !== id) return row;
        const base15 = Number(row.prices['15']);
        if (!base15) return row;
        return { ...row, prices: scaleFrom15(base15) };
      }),
    );
    setSavedId(null);
  };

  const saveRow = async (id: string) => {
    const row = rows.find((r) => r.id === id);
    if (!row) return;
    const session_prices = parseSessionPrices(row);
    if (!session_prices) {
      setRowError('Enter valid prices for all four durations (15, 30, 45, 60 min).');
      return;
    }
    setRowError(null);
    setSavingId(id);
    try {
      await updateAstrologerSessionPrices(id, session_prices);
      setSavedId(id);
      setTimeout(() => setSavedId((current) => (current === id ? null : current)), 2500);
    } catch (e) {
      setRowError(e instanceof Error ? e.message : 'Save failed');
    } finally {
      setSavingId(null);
    }
  };

  if (loading) {
    return <div className="dashboard-loading">Loading session prices…</div>;
  }

  if (error) {
    return (
      <div className="dashboard-error">
        {error}
        <button type="button" className="dashboard-btn dashboard-btn--ghost" onClick={() => void load()}>
          Retry
        </button>
      </div>
    );
  }

  return (
    <section className="dashboard-panel dashboard-panel--wide" id="pricing">
      <div className="dashboard-panel__head">
        <div>
          <h2 className="dashboard-panel__title">Session pricing</h2>
          <p className="dashboard-panel__sub">
            Updates go to OpenSearch via{' '}
            <code className="dashboard-code">PATCH /api/v1/astrologers/&#123;id&#125;</code> — shown on
            astrologer detail pages and at checkout.
          </p>
        </div>
      </div>

      {rowError ? <p className="dashboard-inline-error">{rowError}</p> : null}

      <div className="dashboard-table-wrap">
        <table className="dashboard-table dashboard-table--pricing">
          <thead>
            <tr>
              <th>Astrologer</th>
              <th>15 min</th>
              <th>30 min</th>
              <th>45 min</th>
              <th>60 min</th>
              <th aria-label="Actions" />
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td className="dashboard-table__name">{row.name}</td>
                {(['15', '30', '45', '60'] as const).map((d) => (
                  <td key={d}>
                    <div className="dashboard-price-input">
                      <span>₹</span>
                      <input
                        type="text"
                        inputMode="numeric"
                        className="dashboard-price-input__field"
                        value={row.prices[d]}
                        onChange={(e) => updateCell(row.id, d, e.target.value)}
                        aria-label={`${row.name} ${d} min price`}
                      />
                    </div>
                  </td>
                ))}
                <td className="dashboard-table__actions">
                  <button
                    type="button"
                    className="dashboard-btn dashboard-btn--outline dashboard-btn--sm"
                    onClick={() => applyScaleFrom15(row.id)}
                    title="Set 30/45/60 from 15 min (×2, ×3, ×4)"
                  >
                    Scale
                  </button>
                  <button
                    type="button"
                    className="dashboard-btn dashboard-btn--primary dashboard-btn--sm"
                    onClick={() => void saveRow(row.id)}
                    disabled={savingId === row.id}
                  >
                    {savingId === row.id ? (
                      <Loader2 size={14} className="spin" aria-hidden />
                    ) : savedId === row.id ? (
                      'Saved'
                    ) : (
                      'Save'
                    )}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
