import { NextResponse } from 'next/server';
import { updateProgressEntry } from '@/lib/server/db';
import { SNURRA_CHECKS } from '@/data/snurra-checks';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ id: string }> };

const SNURRA_IDS = new Set(SNURRA_CHECKS.map((s) => s.id));

// Update the Snurra-progress entry for one catalog check: its verdict, the
// Snurra checks linked to it, or both. Upserts, so a check added after the seed
// ran gets its row the first time somebody rules on it.
export async function PATCH(req: Request, { params }: Params) {
  const { id } = await params;
  const checkId = Number(id);
  if (!Number.isInteger(checkId) || checkId <= 0) {
    return NextResponse.json({ error: 'invalid-id' }, { status: 400 });
  }

  let body: { status?: unknown; snurra?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'invalid-json' }, { status: 400 });
  }

  const patch: { status?: 'done' | 'not-done'; snurra?: string[] } = {};

  if (body.status !== undefined) {
    if (body.status !== 'done' && body.status !== 'not-done') {
      return NextResponse.json({ error: 'status must be "done" or "not-done"' }, { status: 400 });
    }
    patch.status = body.status;
  }

  if (body.snurra !== undefined) {
    if (!Array.isArray(body.snurra) || body.snurra.some((s) => typeof s !== 'string')) {
      return NextResponse.json({ error: 'snurra must be an array of check ids' }, { status: 400 });
    }
    // Reject ids that are not in the snapshot: a typo would otherwise be stored
    // and only surface later as an "unresolved" row.
    const unknown = (body.snurra as string[]).filter((s) => !SNURRA_IDS.has(s));
    if (unknown.length > 0) {
      return NextResponse.json({ error: 'unknown Snurra check ids: ' + unknown.join(', ') }, { status: 400 });
    }
    patch.snurra = [...new Set(body.snurra as string[])];
  }

  if (patch.status === undefined && patch.snurra === undefined) {
    return NextResponse.json({ error: 'nothing to update' }, { status: 400 });
  }

  // A check_id with no matching check violates the FK — a deleted check, not a
  // server fault.
  try {
    await updateProgressEntry(checkId, patch);
  } catch {
    return NextResponse.json({ error: 'not-found' }, { status: 404 });
  }
  return NextResponse.json({ checkId, ...patch });
}
