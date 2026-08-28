// Pure projection of the catalog against what is implemented in Snurra.
// No DOM, no React, no database import — unit-tested.
//
// The verdicts come from the `progress_entries` table (seeded once from
// data/snurra-map.ts, toggled in the app thereafter); the Snurra side is the
// generated snapshot in data/snurra-checks.ts, used only to resolve a linked id
// to its title, category and active flag. This module joins the two and counts
// them — it never decides a status, because a human owns that now.
//
// One row per catalog check, and nothing else: Snurra checks that no catalog
// check claims are not a row here.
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

  const counts: ProgressCounts = {
    total: catalog.length,
    done,
    notDone: catalog.length - done,
    inactiveOnly,
  };

  return { rows, counts };
}
