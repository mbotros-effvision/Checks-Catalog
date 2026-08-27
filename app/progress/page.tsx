import { PROGRESS_MAP } from '@/data/snurra-map';
import { SNURRA_CHECKS } from '@/data/snurra-checks';
import { buildProgress } from '@/lib/progress';
import { ensureSeeded, listChecks } from '@/lib/server/db';
import { ProgressView } from '@/components/ProgressView';

// Always request-time (never statically cached).
export const dynamic = 'force-dynamic';

export const metadata = { title: 'Snurra Progress — Pillar Feasibility' };

export default async function ProgressPage() {
  // This may be the first page hit on a fresh database.
  await ensureSeeded();
  const catalog = await listChecks();
  // Resolved against live catalog rows, so a custom check added on / shows up as
  // unmapped and not done rather than silently missing from the totals.
  const result = buildProgress(catalog, SNURRA_CHECKS, PROGRESS_MAP);

  return (
    <div className="page">
      <div className="view-head">
        <h1 className="view-title">Snurra Progress</h1>
        <p className="view-sub">
          The checks catalog against what is actually implemented in the Snurra audit engine. The Snurra side is a
          snapshot of its authored catalog (<code>npm run extract-snurra</code>); which catalog check each Snurra check
          delivers is a curated judgement in <code>data/snurra-map.ts</code>.
        </p>
      </div>
      <ProgressView result={result} />
    </div>
  );
}
