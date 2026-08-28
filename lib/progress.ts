// Pure projection of the catalog against what is implemented in Snurra.
// No DOM, no React, no database import — unit-tested.
//
// The verdicts come from the `progress_entries` table (seeded once from
// data/snurra-map.ts, toggled in the app thereafter); the Snurra side is the
// generated snapshot in data/snurra-checks.ts. This module only joins the two
// and counts them — it never decides a status, because a human owns that now.
import type {
  CheckRow,
  ProgressCounts,
  ProgressEntry,
  ProgressResult,
  ProgressRow,
  SnurraCheck,
} from '@/types';

export function buildProgress(
  catalog: CheckRow[],
  snurra: SnurraCheck[],
  entries: ProgressEntry[],
): ProgressResult {
  const bySnurraId = new Map(snurra.map((s) => [s.id, s]));
  const byCheckId = new Map(entries.map((e) => [e.checkId, e]));
  // Snurra ids linked by ANY entry — the complement is the snurra-only set.
  const linked = new Set<string>();
  for (const e of entries) for (const id of e.snurra) linked.add(id);

  const rows: ProgressRow[] = [];
  let done = 0;
  let inactiveOnly = 0;

  for (const row of catalog) {
    const entry = byCheckId.get(row.id);
    const resolved: SnurraCheck[] = [];
    const unresolved: string[] = [];
    for (const id of entry?.snurra ?? []) {
      const hit = bySnurraId.get(id);
      if (hit) resolved.push(hit);
      else unresolved.push(id);
    }
    // A check with no row at all was added after the seed ran: not done, nothing
    // linked, until somebody rules on it.
    const status = entry?.status ?? 'not-done';
    const isInactiveOnly = resolved.length > 0 && !resolved.some((s) => s.active);
    if (status === 'done') done++;
    if (isInactiveOnly) inactiveOnly++;
    rows.push({
      key: 'catalog-' + row.id,
      catalog: row,
      snurra: resolved,
      status,
      inactiveOnly: isInactiveOnly,
      unresolved,
      note: entry?.note ?? '',
    });
  }

  // The reverse partition: active Snurra checks nothing links to. Counted over
  // Snurra checks, NOT catalog checks — it sits outside done/not-done and must
  // never be added to them.
  const snurraOnly = snurra.filter((s) => s.active && !linked.has(s.id));
  for (const s of snurraOnly) {
    rows.push({
      key: 'snurra-' + s.id,
      catalog: null,
      snurra: [s],
      status: 'done',
      inactiveOnly: false,
      unresolved: [],
      note: '',
    });
  }

  const counts: ProgressCounts = {
    total: catalog.length,
    done,
    notDone: catalog.length - done,
    snurraOnly: snurraOnly.length,
    inactiveOnly,
  };

  return { rows, counts };
}
