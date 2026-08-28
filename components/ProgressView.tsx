'use client';

import { useCallback, useMemo, useState } from 'react';
import type { ProgressResult, ProgressRow, ProgressStatus, SnurraCheck } from '@/types';
import { srcCls } from '@/lib/taxonomy';
import { SNURRA_CATEGORIES, SNURRA_CHECKS, SNURRA_PILLARS } from '@/data/snurra-checks';

export interface ProgressViewProps {
  result: ProgressResult;
}

type Bucket = 'not-done' | 'done';

/** Per-row unsaved-then-saved overlay: what this session has changed, applied on
 *  top of the server render so an edit shows before the round trip returns. */
interface Edit {
  status?: ProgressStatus;
  snurra?: string[];
}

const BY_ID = new Map(SNURRA_CHECKS.map((s) => [s.id, s]));

/** Snurra's pillars in catalog order, and the categories inside each — the
 *  cascade the mapping editor walks down. */
const PILLAR_IDS: string[] = [];
for (const s of SNURRA_CHECKS) if (!PILLAR_IDS.includes(s.pillarId)) PILLAR_IDS.push(s.pillarId);

function categoriesIn(pillarId: string): string[] {
  const out: string[] = [];
  for (const s of SNURRA_CHECKS) {
    if (s.pillarId === pillarId && !out.includes(s.categoryId)) out.push(s.categoryId);
  }
  return out;
}

function checksIn(categoryId: string): SnurraCheck[] {
  return SNURRA_CHECKS.filter((s) => s.categoryId === categoryId);
}

const pillarTitle = (id: string) => SNURRA_PILLARS[id] ?? id;
const categoryTitle = (id: string) => SNURRA_CATEGORIES[id] ?? id;

function CatalogCell({ row }: { row: ProgressRow }) {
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

/** Pillar → category → check cascade for linking a Snurra check to this row.
 *  Each add/remove saves immediately; there is no separate confirm step. */
function SnurraEditor({
  linked,
  onChange,
  onClose,
}: {
  linked: string[];
  onChange: (ids: string[]) => void;
  onClose: () => void;
}) {
  const [pillarId, setPillarId] = useState(PILLAR_IDS[0] ?? '');
  const categories = useMemo(() => categoriesIn(pillarId), [pillarId]);
  const [categoryId, setCategoryId] = useState(categories[0] ?? '');
  // The pillar may have changed under a stale category — fall back to its first.
  const activeCategory = categories.includes(categoryId) ? categoryId : (categories[0] ?? '');
  const options = useMemo(
    () => checksIn(activeCategory).filter((s) => !linked.includes(s.id)),
    [activeCategory, linked],
  );
  const [checkId, setCheckId] = useState('');
  const chosen = options.some((o) => o.id === checkId) ? checkId : (options[0]?.id ?? '');

  return (
    <div className="prg-editor">
      <div className="prg-editor-row">
        <select
          aria-label="Snurra pillar"
          value={pillarId}
          onChange={(e) => {
            setPillarId(e.target.value);
            setCategoryId(categoriesIn(e.target.value)[0] ?? '');
            setCheckId('');
          }}
        >
          {PILLAR_IDS.map((p) => (
            <option key={p} value={p}>
              {pillarTitle(p)}
            </option>
          ))}
        </select>
        <select
          aria-label="Snurra category"
          value={activeCategory}
          onChange={(e) => {
            setCategoryId(e.target.value);
            setCheckId('');
          }}
        >
          {categories.map((c) => (
            <option key={c} value={c}>
              {categoryTitle(c)}
            </option>
          ))}
        </select>
      </div>
      <div className="prg-editor-row">
        <select
          aria-label="Snurra check"
          value={chosen}
          onChange={(e) => setCheckId(e.target.value)}
          disabled={options.length === 0}
        >
          {options.length === 0 ? (
            <option value="">Every check in this category is already linked</option>
          ) : (
            options.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
                {s.active ? '' : ' (inactive)'}
              </option>
            ))
          )}
        </select>
        <button
          className="btn btn-add"
          type="button"
          disabled={!chosen}
          onClick={() => chosen && onChange([...linked, chosen])}
        >
          ＋ Link
        </button>
        <button className="btn" type="button" onClick={onClose}>
          Close
        </button>
      </div>
      {linked.length > 0 && (
        <div className="prg-linked">
          {linked.map((id) => {
            const s = BY_ID.get(id);
            return (
              <span className={'prg-chip' + (s ? '' : ' is-warn')} key={id}>
                {s ? s.title : id + ' (not in the snapshot)'}
                <button
                  className="prg-chip-x"
                  type="button"
                  aria-label={`Unlink ${s ? s.title : id}`}
                  onClick={() => onChange(linked.filter((x) => x !== id))}
                >
                  ×
                </button>
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}

function SnurraCell({
  row,
  editing,
  onChangeLinks,
  onCloseEditor,
}: {
  row: ProgressRow;
  editing: boolean;
  onChangeLinks: (ids: string[]) => void;
  onCloseEditor: () => void;
}) {
  const linked = [...row.snurra.map((s) => s.id), ...row.unresolved];
  return (
    <>
      {row.snurra.length === 0 && row.unresolved.length === 0 && !editing && (
        <span className="cell-none">—</span>
      )}
      {groupByCategory(row.snurra).map((g) => {
        const first = g.checks[0];
        return (
          <div className="prg-group" key={g.categoryId}>
            <div className="prg-crumb">
              <span className="prg-crumb-pillar">{pillarTitle(first.pillarId)}</span>
              <span className="prg-crumb-sep">›</span>
              <span>{categoryTitle(g.categoryId)}</span>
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
      {editing && <SnurraEditor linked={linked} onChange={onChangeLinks} onClose={onCloseEditor} />}
    </>
  );
}

/** True for a row still on screen only because it was just toggled — it now
 *  belongs to the other tab. Marked rather than yanked away mid-click. */
function hasMoved(row: ProgressRow, bucket: Bucket): boolean {
  return row.status !== (bucket === 'done' ? 'done' : 'not-done');
}

function RowTable({
  rows,
  bucket,
  editingId,
  onSetStatus,
  onChangeLinks,
  onToggleEditor,
}: {
  rows: ProgressRow[];
  bucket: Bucket;
  editingId: number;
  onSetStatus: (checkId: number, status: ProgressStatus) => void;
  onChangeLinks: (checkId: number, ids: string[]) => void;
  onToggleEditor: (checkId: number) => void;
}) {
  if (rows.length === 0) return <div className="no-results">Nothing in this bucket.</div>;
  const moveTo: ProgressStatus = bucket === 'done' ? 'not-done' : 'done';
  return (
    <div className="tbl-scroll">
      <table className="cmp-table">
        <thead>
          <tr>
            <th style={{ width: 132 }}>Action</th>
            <th style={{ width: '12%' }}>Pillar</th>
            <th style={{ width: '28%' }}>Catalog check</th>
            <th style={{ width: '30%' }}>Snurra check</th>
            <th>Note</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr className={'data' + (hasMoved(r, bucket) ? ' is-moved' : '')} key={r.key}>
              <td>
                <div className="prg-actions">
                  <button
                    className={'btn prg-act' + (moveTo === 'done' ? ' btn-add' : '')}
                    type="button"
                    onClick={() => onSetStatus(r.catalog.id, moveTo)}
                  >
                    {moveTo === 'done' ? '✓ Mark done' : '↩ Mark not done'}
                  </button>
                  <button
                    className={'btn prg-act' + (editingId === r.catalog.id ? ' is-open' : '')}
                    type="button"
                    aria-expanded={editingId === r.catalog.id}
                    onClick={() => onToggleEditor(r.catalog.id)}
                  >
                    ✎ Map check
                  </button>
                </div>
              </td>
              <td>
                <span className="prg-pillar-cell">{r.catalog.pillar}</span>
              </td>
              <td>
                <CatalogCell row={r} />
              </td>
              <td className={r.snurra.length > 0 || editingId === r.catalog.id ? '' : 'is-empty'}>
                <SnurraCell
                  row={r}
                  editing={editingId === r.catalog.id}
                  onChangeLinks={(ids) => onChangeLinks(r.catalog.id, ids)}
                  onCloseEditor={() => onToggleEditor(r.catalog.id)}
                />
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
  const [editingId, setEditingId] = useState(0);
  // Applied on top of the server render so an edit shows before the round trip
  // returns. The server value wins on the next load.
  const [edits, setEdits] = useState<Record<number, Edit>>({});
  // Rows changed since the last tab/filter change. A row would otherwise vanish
  // from under the cursor the moment it leaves the bucket.
  const [held, setHeld] = useState<number[]>([]);

  const rows = useMemo(
    () =>
      result.rows.map((r) => {
        const edit = edits[r.catalog.id];
        if (!edit) return r;
        const snurra = edit.snurra
          ? edit.snurra.map((id) => BY_ID.get(id)).filter((s): s is SnurraCheck => !!s)
          : r.snurra;
        const unresolved = edit.snurra ? edit.snurra.filter((id) => !BY_ID.has(id)) : r.unresolved;
        return {
          ...r,
          status: edit.status ?? r.status,
          snurra,
          unresolved,
          inactiveOnly: snurra.length > 0 && !snurra.some((s) => s.active),
        };
      }),
    [result.rows, edits],
  );

  const counts = useMemo(() => {
    const done = rows.filter((r) => r.status === 'done').length;
    return { ...result.counts, done, notDone: result.counts.total - done };
  }, [rows, result.counts]);

  const patch = useCallback((checkId: number, body: Edit) => {
    setEdits((prev) => ({ ...prev, [checkId]: { ...prev[checkId], ...body } }));
    setHeld((prev) => (prev.includes(checkId) ? prev : [...prev, checkId]));
    fetch(`/api/progress/${checkId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }).catch(() => {});
  }, []);

  const onSetStatus = useCallback(
    (checkId: number, status: ProgressStatus) => patch(checkId, { status }),
    [patch],
  );
  const onChangeLinks = useCallback(
    (checkId: number, snurra: string[]) => patch(checkId, { snurra }),
    [patch],
  );
  const onToggleEditor = useCallback(
    (checkId: number) => setEditingId((prev) => (prev === checkId ? 0 : checkId)),
    [],
  );

  // Changing tab or filter is the natural point to let held rows go.
  const setBucket = useCallback((b: Bucket) => {
    setBucketState(b);
    setHeld([]);
    setEditingId(0);
  }, []);
  const setPillar = useCallback((p: string) => {
    setPillarState(p);
    setHeld([]);
    setEditingId(0);
  }, []);

  const inBucket = useMemo(() => {
    const want: ProgressStatus = bucket === 'done' ? 'done' : 'not-done';
    return rows.filter((r) => r.status === want || held.includes(r.catalog.id));
  }, [rows, bucket, held]);

  // Catalog pillars in first-appearance order, which is the authored seed order —
  // the same order the Checks Catalog lists them in.
  const pillars = useMemo(() => {
    const seen: string[] = [];
    for (const r of rows) if (!seen.includes(r.catalog.pillar)) seen.push(r.catalog.pillar);
    return seen;
  }, [rows]);

  const shown = useMemo(
    () => (pillar ? inBucket.filter((r) => r.catalog.pillar === pillar) : inBucket),
    [inBucket, pillar],
  );

  const tabs: { key: Bucket; label: string; n: number }[] = [
    { key: 'not-done', label: 'Not done', n: counts.notDone },
    { key: 'done', label: 'Done', n: counts.done },
  ];

  return (
    <>
      {/* The tab counts are the only summary: the two partition the catalog. */}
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

      <RowTable
        rows={shown}
        bucket={bucket}
        editingId={editingId}
        onSetStatus={onSetStatus}
        onChangeLinks={onChangeLinks}
        onToggleEditor={onToggleEditor}
      />
    </>
  );
}
