'use client';

import { useMemo, useState } from 'react';
import type { ProgressResult, ProgressRow } from '@/types';
import { srcCls } from '@/lib/taxonomy';
import { SNURRA_CATEGORIES } from '@/data/snurra-checks';

export interface ProgressViewProps {
  result: ProgressResult;
}

type Bucket = 'not-done' | 'done' | 'snurra-only';

function pct(done: number, total: number): number {
  return total === 0 ? 0 : Math.round((done / total) * 100);
}

function Bar({ done, total }: { done: number; total: number }) {
  return (
    <div className="prg-bar" role="img" aria-label={`${done} of ${total} implemented`}>
      <span className="prg-bar-fill" style={{ width: pct(done, total) + '%' }} />
    </div>
  );
}

function CatalogCell({ row }: { row: ProgressRow }) {
  if (!row.catalog) return <span className="cell-none">—</span>;
  return (
    <>
      <div className="cmp-catalog-item">
        <span className="cell-id">{row.catalog.id}</span>
        <span className="cell-pillar">{row.catalog.pillar}</span>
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
      {row.snurra.map((s) => (
        <div className="prg-snurra" key={s.id}>
          <span className="cell-id">{s.id}</span>
          <span className="cn">{s.title}</span>
          {!s.active && (
            <span className="prg-flag" title="Authored in Snurra but inactive — it does not run and is not scored.">
              built, inactive
            </span>
          )}
          {!row.catalog && <span className="cell-pillar">{SNURRA_CATEGORIES[s.categoryId] ?? s.categoryId}</span>}
        </div>
      ))}
      {row.unresolved.length > 0 && (
        <span className="cell-none is-warn">unresolved: {row.unresolved.join(', ')}</span>
      )}
    </>
  );
}

function RowTable({ rows }: { rows: ProgressRow[] }) {
  if (rows.length === 0) return <div className="no-results">Nothing in this bucket.</div>;
  return (
    <div className="tbl-scroll">
      <table className="cmp-table">
        <thead>
          <tr>
            <th style={{ width: '38%' }}>Catalog check</th>
            <th style={{ width: '38%' }}>Snurra check</th>
            <th>Note</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr className="data" key={r.key}>
              <td className={r.catalog ? '' : 'is-empty'}>
                <CatalogCell row={r} />
              </td>
              <td className={r.snurra.length > 0 ? '' : 'is-empty'}>
                <SnurraCell row={r} />
              </td>
              <td>
                {r.unmapped && (
                  <span className="prg-flag is-unmapped" title="No entry in data/snurra-map.ts — added in the app after the map was authored.">
                    unmapped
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
  const [bucket, setBucket] = useState<Bucket>('not-done');
  const { counts, byPillar, rows } = result;

  const shown = useMemo(() => {
    if (bucket === 'snurra-only') return rows.filter((r) => r.catalog === null);
    return rows.filter((r) => r.catalog !== null && r.status === (bucket === 'done' ? 'done' : 'not-done'));
  }, [rows, bucket]);

  const tabs: { key: Bucket; label: string; n: number }[] = [
    { key: 'not-done', label: 'Not done', n: counts.notDone },
    { key: 'done', label: 'Done', n: counts.done },
    { key: 'snurra-only', label: 'Only in Snurra', n: counts.snurraOnly },
  ];

  return (
    <>
      <div className="prg-headline">
        <div className="prg-headline-n">
          <b>{counts.done}</b>
          <span>/ {counts.total}</span>
        </div>
        <div className="prg-headline-body">
          <Bar done={counts.done} total={counts.total} />
          <p>
            <b>{pct(counts.done, counts.total)}%</b> of the catalog is implemented and running in Snurra. A check counts
            as done only when a Snurra check that covers it is <b>active</b> — authored-but-switched-off code does not
            run and is not scored.
          </p>
        </div>
      </div>

      {/* Done + Not done partition the catalog exactly. "Only in Snurra" counts
          Snurra checks, not catalog checks, so it does not join that sum. */}
      <div className="cmp-summary">
        <div className="cmp-stats">
          <div className="cmp-stat is-done">
            <b className="n">{counts.done}</b>
            <span className="l">Done</span>
          </div>
          <div className="cmp-stat is-gap">
            <b className="n">{counts.notDone}</b>
            <span className="l">Not done</span>
          </div>
          <div className="cmp-stat is-near">
            <b className="n">{counts.inactiveOnly}</b>
            <span className="l">Built, inactive</span>
          </div>
          <div className="cmp-stat is-total">
            <b className="n">{counts.snurraOnly}</b>
            <span className="l">Only in Snurra</span>
          </div>
        </div>
        {counts.unmapped > 0 && (
          <div className="cmp-stat is-warn">
            <b className="n">{counts.unmapped}</b>
            <span className="l">Unmapped</span>
          </div>
        )}
      </div>

      <p className="cmp-bridge">
        Every catalog check is either done or not done — the two add to <b>{counts.total}</b>. The{' '}
        <b>{counts.inactiveOnly}</b> built-but-inactive rows sit inside <i>Not done</i>. <i>Only in Snurra</i> counts{' '}
        <b>{counts.snurraOnly}</b> active Snurra checks that no catalog check claims, so it is measured against Snurra&apos;s
        catalog, not this one, and does not join that sum.
        {counts.unmapped > 0 && (
          <>
            {' '}
            <b>{counts.unmapped}</b> live catalog checks have no entry in the mapping file — checks added in the app
            after it was authored. They count as not done until someone rules on them.
          </>
        )}
      </p>

      <div className="prg-pillars">
        {byPillar.map((p) => (
          <div className="prg-pillar" key={p.pillar}>
            <div className="prg-pillar-head">
              <span className="prg-pillar-name">{p.pillar}</span>
              <span className="prg-pillar-n">
                {p.done}/{p.total}
              </span>
            </div>
            <Bar done={p.done} total={p.total} />
          </div>
        ))}
      </div>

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

      <RowTable rows={shown} />
    </>
  );
}
