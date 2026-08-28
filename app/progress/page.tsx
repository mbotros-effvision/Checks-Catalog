import { SNURRA_CHECKS } from '@/data/snurra-checks';
import { buildProgress } from '@/lib/progress';
import { ensureProgressSeeded, ensureSeeded, listChecks, listProgressEntries } from '@/lib/server/db';
import { ProgressView } from '@/components/ProgressView';

// Always request-time (never statically cached).
export const dynamic = 'force-dynamic';

export const metadata = { title: 'Snurra Progress — Pillar Feasibility' };

export default async function ProgressPage() {
  // This may be the first page hit on a fresh database. The checks must exist
  // before the progress rows that reference them, so these are sequential.
  await ensureSeeded();
  await ensureProgressSeeded();
  const [catalog, entries] = await Promise.all([listChecks(), listProgressEntries()]);
  const result = buildProgress(catalog, SNURRA_CHECKS, entries);

  return (
    <div className="page">
      <div className="view-head">
        <h1 className="view-title">Snurra Progress</h1>
        <p className="view-sub">
          The checks catalog against what is implemented in the Snurra audit engine. Tick a check to mark it done — the
          verdicts live in the database and are yours to edit. The Snurra side is a snapshot of its authored catalog (
          <code>npm run extract-snurra</code>).
        </p>
      </div>
      <ProgressView result={result} />
    </div>
  );
}
