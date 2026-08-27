// Pure resolution of the catalog against what is implemented in Snurra.
// No DOM, no React, no database import — unit-tested.
//
// The curated judgment lives in data/snurra-map.ts and the Snurra side is the
// generated snapshot in data/snurra-checks.ts; this module only resolves the one
// against the other and against whatever catalog rows are live right now. Same
// shape as lib/comparison.ts, and it reuses that module's ref vocabulary rather
// than growing a second one.
import type {
  CatalogRef,
  CheckRow,
  ProgressCounts,
  ProgressMapping,
  ProgressPillarStat,
  ProgressResult,
  ProgressRow,
  SnurraCheck,
} from '@/types';
import { qualifiedRef } from '@/lib/comparison';

/** Index rows under both their bare name and their pillar-qualified name, so a
 *  ref can disambiguate the catalog names that appear in two pillars. */
function indexCatalog(catalog: CheckRow[]): Map<CatalogRef, CheckRow[]> {
  const index = new Map<CatalogRef, CheckRow[]>();
  const add = (key: CatalogRef, row: CheckRow) => {
    const arr = index.get(key);
    if (arr) arr.push(row);
    else index.set(key, [row]);
  };
  for (const row of catalog) {
    add(row.check, row);
    add(qualifiedRef(row.pillar, row.check), row);
  }
  return index;
}

/** Catalog pillars in the order they first appear, which is the authored order
 *  the seed preserves — so the breakdown reads in the same order as the table. */
function pillarOrder(catalog: CheckRow[]): string[] {
  const seen: string[] = [];
  for (const row of catalog) if (!seen.includes(row.pillar)) seen.push(row.pillar);
  return seen;
}

export function buildProgress(
  catalog: CheckRow[],
  snurra: SnurraCheck[],
  map: ProgressMapping[],
): ProgressResult {
  const index = indexCatalog(catalog);
  const bySnurraId = new Map(snurra.map((s) => [s.id, s]));

  // Keyed by catalog row id, so a mapping entry whose ref is ambiguous or stale
  // cannot quietly claim the wrong row.
  const claimed = new Map<number, { snurra: SnurraCheck[]; unresolved: string[]; note: string }>();
  // Snurra ids referenced by ANY mapping — the complement is the snurra-only set.
  const referenced = new Set<string>();

  for (const entry of map) {
    const hits = index.get(entry.catalog) ?? [];
    const resolved: SnurraCheck[] = [];
    const unresolved: string[] = [];
    for (const id of entry.snurra) {
      referenced.add(id);
      const hit = bySnurraId.get(id);
      if (hit) resolved.push(hit);
      else unresolved.push(id);
    }
    for (const row of hits) {
      claimed.set(row.id, { snurra: resolved, unresolved, note: entry.note ?? '' });
    }
  }

  const rows: ProgressRow[] = [];
  let done = 0;
  let unmapped = 0;
  let inactiveOnly = 0;

  for (const row of catalog) {
    const claim = claimed.get(row.id);
    if (!claim) unmapped++;
    const mapped = claim?.snurra ?? [];
    // Delivered means running: an inactive check is not run and not scored, so
    // it does not count, however finished the code behind it is.
    const isDone = mapped.some((s) => s.active);
    const isInactiveOnly = !isDone && mapped.length > 0;
    if (isDone) done++;
    if (isInactiveOnly) inactiveOnly++;
    rows.push({
      key: 'catalog-' + row.id,
      catalog: row,
      snurra: mapped,
      status: isDone ? 'done' : 'not-done',
      inactiveOnly: isInactiveOnly,
      unmapped: !claim,
      unresolved: claim?.unresolved ?? [],
      note: claim?.note ?? '',
    });
  }

  // The reverse partition: active Snurra checks no catalog check claims. Counted
  // over Snurra checks, NOT catalog checks — it sits outside done/not-done and
  // must never be added to them.
  const snurraOnly = snurra.filter((s) => s.active && !referenced.has(s.id));
  for (const s of snurraOnly) {
    rows.push({
      key: 'snurra-' + s.id,
      catalog: null,
      snurra: [s],
      status: 'done',
      inactiveOnly: false,
      unmapped: false,
      unresolved: [],
      note: '',
    });
  }

  const byPillar: ProgressPillarStat[] = pillarOrder(catalog).map((pillar) => {
    const inPillar = rows.filter((r) => r.catalog?.pillar === pillar);
    return {
      pillar,
      total: inPillar.length,
      done: inPillar.filter((r) => r.status === 'done').length,
    };
  });

  const counts: ProgressCounts = {
    total: catalog.length,
    done,
    notDone: catalog.length - done,
    snurraOnly: snurraOnly.length,
    unmapped,
    inactiveOnly,
  };

  return { rows, byPillar, counts };
}
