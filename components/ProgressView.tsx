'use client';

import { useCallback, useMemo, useState } from 'react';
import type { ProgressResult, ProgressRow, ProgressStatus, SnurraCheck } from '@/types';
import { srcCls } from '@/lib/taxonomy';
import { SNURRA_CATEGORIES, SNURRA_PILLARS } from '@/data/snurra-checks';

export interface ProgressViewProps {
  result: ProgressResult;
}

type Bucket = 'not-done' | 'done' | 'snurra-only';

/** The editable verdict. Snurra-only rows have no catalog check to rule on, so
 *  they get a dash instead of a control. */
function DoneCell({
  row,
  onToggle,
}: {
  row: ProgressRow;
  onToggle: (checkId: number, status: ProgressStatus) => void;
}) {
  const cat = row.catalog;
  if (!cat) return <span className="cell-none">—</span>;
  return (
    <input
      className="prg-check"
      type="checkbox"
      checked={row.status === 'done'}
      aria-label={`Mark "${cat.check}" as done in Snurra`}
      onChange={(e) => onToggle(cat.id, e.target.checked ? 'done' : 'not-done')}
    />
  );
}

/** The pillar the row belongs to: the catalog pillar, or — on a snurra-only row,
 *  which has no catalog side — Snurra's own pillar, so the column is never blank. */
function PillarCell({ row }: { row: ProgressRow }) {
  if (row.catalog) return <span className="prg-pillar-cell">{row.catalog.pillar}</span>;
  const s = row.snurra[0];
  const title = s ? (SNURRA_PILLARS[s.pillarId] ?? s.pillarId) : '';
  return <span className="prg-pillar-cell is-snurra">{title}</span>;
}

function CatalogCell({ row }: { row: ProgressRow }) {
  if (!row.catalog) return <span className="cell-none">—</span>;
  return (
    <>
      <div className="cmp-catalog-item">
        <span className="cell-id">{row.catalog.id}</span>
        <span className={'src ' + srcCls(row.catalog.source)}>{row.catalog.source}</span>
        {row.catalog.custom && (
          <span className="custom-i" title="Custom check">
            ✎
          </span>
        )}
      </div>
      <span className="cn">{row.catalog.check}</span>
    </>
  );
}

/** Group a row's linked checks by their Snurra category, keeping first-appearance
 *  order. Snurra's own shape is pillar → category → check, so the cell shows that
 *  hierarchy rather than a flat list of slugs — and a row linking two checks from
 *  one category states the category once. */
function groupByCategory(checks: SnurraCheck[]): { categoryId: string; checks: SnurraCheck[] }[] {
  const groups: { categoryId: string; checks: SnurraCheck[] }[] = [];
  for (const c of checks) {
    const g = groups.find((x) => x.categoryId === c.categoryId);
    if (g) g.checks.push(c);
    else groups.push({ categoryId: c.categoryId, checks: [c] });
  }
  return groups;
}

function SnurraCell({ row }: { row: ProgressRow }) {
  if (row.snurra.length === 0) {
    return row.unresolved.length > 0 ? (
      <span className="cell-none is-warn">unresolved: {row.unresolved.join(', ')}</span>
    ) : (
      <span className="cell-none">—</span>
    );
  }
  return (
    <>
      {groupByCategory(row.snurra).map((g) => {
        const first = g.checks[0];
        return (
          <div className="prg-group" key={g.categoryId}>
            <div className="prg-crumb">
              <span className="prg-crumb-pillar">{SNURRA_PILLARS[first.pillarId] ?? first.pillarId}</span>
              <span className="prg-crumb-sep">›</span>
              <span>{SNURRA_CATEGORIES[g.categoryId] ?? g.categoryId}</span>
            </div>
            {g.checks.map((s) => (
              <div className="prg-snurra" key={s.id}>
                <span className="cn">{s.title}</span>
                <span className="cell-id">{s.id}</span>
                {!s.active && (
                  <span className="prg-flag" title="Authored in Snurra but inactive — it does not run and is not scored.">
                    built, inactive
                  </span>
                )}
              </div>
            ))}
          </div>
        );
      })}
      {row.unresolved.length > 0 && (
        <span className="cell-none is-warn">unresolved: {row.unresolved.join(', ')}</span>
      )}
    </>
  );
}

/** True for a row still on screen only because it was just toggled — it now
 *  belongs to another tab. Marked rather than yanked away mid-click. */
function hasMoved(row: ProgressRow, bucket: Bucket): boolean {
  if (bucket === 'snurra-only' || !row.catalog) return false;
  return row.status !== (bucket === 'done' ? 'done' : 'not-done');
}

function RowTable({
  rows,
  bucket,
  onToggle,
}: {
  rows: ProgressRow[];
  bucket: Bucket;
  onToggle: (checkId: number, status: ProgressStatus) => void;
}) {
  if (rows.length === 0) return <div className="no-results">Nothing in this bucket.</div>;
  return (
    <div className="tbl-scroll">
      <table className="cmp-table">
        <thead>
          <tr>
            <th style={{ width: 62 }}>Done</th>
            <th style={{ width: '13%' }}>Pillar</th>
            <th style={{ width: '30%' }}>Catalog check</th>
            <th style={{ width: '30%' }}>Snurra check</th>
            <th>Note</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr className={'data' + (hasMoved(r, bucket) ? ' is-moved' : '')} key={r.key}>
              <td>
                <DoneCell row={r} onToggle={onToggle} />
              </td>
              <td>
                <PillarCell row={r} />
              </td>
              <td className={r.catalog ? '' : 'is-empty'}>
                <CatalogCell row={r} />
              </td>
              <td className={r.snurra.length > 0 ? '' : 'is-empty'}>
                <SnurraCell row={r} />
              </td>
              <td>
                {hasMoved(r, bucket) && (
                  <span className="prg-flag is-moved" title="Saved. It now belongs to the other tab.">
                    moved to {r.status === 'done' ? 'Done' : 'Not done'}
                  </span>
                )}
                <div className="pl">{r.note}</div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ProgressView({ result }: ProgressViewProps) {
  const [bucket, setBucketState] = useState<Bucket>('not-done');
  const [pillar, setPillarState] = useState('');
  // Toggles applied since the page was rendered, so a tick shows immediately
  // without waiting for a round trip. The server value wins on the next load.
  const [edits, setEdits] = useState<Record<number, ProgressStatus>>({});
  // Rows toggled since the last tab/filter change. A ticked row would otherwise
  // vanish from under the cursor the moment it leaves the bucket, and the next
  // row would jump up into its place.
  const [held, setHeld] = useState<number[]>([]);

  const rows = useMemo(
    () =>
      result.rows.map((r) => {
        const edited = r.catalog ? edits[r.catalog.id] : undefined;
        return edited && edited !== r.status ? { ...r, status: edited } : r;
      }),
    [result.rows, edits],
  );

  const counts = useMemo(() => {
    const done = rows.filter((r) => r.catalog !== null && r.status === 'done').length;
    return { ...result.counts, done, notDone: result.counts.total - done };
  }, [rows, result.counts]);

  const onToggle = useCallback((checkId: number, status: ProgressStatus) => {
    setEdits((prev) => ({ ...prev, [checkId]: status }));
    setHeld((prev) => (prev.includes(checkId) ? prev : [...prev, checkId]));
    fetch(`/api/progress/${checkId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    }).catch(() => {});
  }, []);

  // Changing tab or filter is the natural point to let held rows go.
  const setBucket = useCallback((b: Bucket) => {
    setBucketState(b);
    setHeld([]);
  }, []);
  const setPillar = useCallback((p: string) => {
    setPillarState(p);
    setHeld([]);
  }, []);

  const inBucket = useMemo(() => {
    if (bucket === 'snurra-only') return rows.filter((r) => r.catalog === null);
    const want: ProgressStatus = bucket === 'done' ? 'done' : 'not-done';
    return rows.filter(
      (r) => r.catalog !== null && (r.status === want || held.includes(r.catalog.id)),
    );
  }, [rows, bucket, held]);

  // Catalog pillars in first-appearance order, which is the authored seed order —
  // the same order the Checks Catalog lists them in.
  const pillars = useMemo(() => {
    const seen: string[] = [];
    for (const r of rows) if (r.catalog && !seen.includes(r.catalog.pillar)) seen.push(r.catalog.pillar);
    return seen;
  }, [rows]);

  // Snurra-only rows have no catalog pillar, so picking one filters them all out.
  const shown = useMemo(
    () => (pillar ? inBucket.filter((r) => r.catalog?.pillar === pillar) : inBucket),
    [inBucket, pillar],
  );

  const tabs: { key: Bucket; label: string; n: number }[] = [
    { key: 'not-done', label: 'Not done', n: counts.notDone },
    { key: 'done', label: 'Done', n: counts.done },
    { key: 'snurra-only', label: 'Only in Snurra', n: counts.snurraOnly },
  ];

  return (
    <>
      {/* The tab counts are the only summary: Done + Not done partition the
          catalog exactly, while "Only in Snurra" counts Snurra checks and so
          does not join that sum. */}
      <div className="cmp-tabs">
        {tabs.map((t) => (
          <button
            key={t.key}
            className={'cmp-tab' + (bucket === t.key ? ' is-active' : '')}
            type="button"
            onClick={() => setBucket(t.key)}
          >
            {t.label} <span className="n">{t.n}</span>
          </button>
        ))}
      </div>

      <div className="prg-toolbar">
        <div className="fgroup">
          <label htmlFor="prg-pillar">Pillar</label>
          <select id="prg-pillar" value={pillar} onChange={(e) => setPillar(e.target.value)}>
            <option value="">All pillars</option>
            {pillars.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>
        {pillar && (
          <button className="btn" type="button" onClick={() => setPillar('')}>
            Clear
          </button>
        )}
        <span className="count-chip">
          <b>{shown.length}</b> of {inBucket.length}
        </span>
      </div>

      <RowTable rows={shown} bucket={bucket} onToggle={onToggle} />
    </>
  );
}
