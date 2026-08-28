import { NextResponse } from 'next/server';
import { setProgressStatus } from '@/lib/server/db';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ id: string }> };

// Set the Snurra-progress verdict for one catalog check. Upserts, so a check
// added after the seed ran gets its row the first time somebody rules on it.
export async function PATCH(req: Request, { params }: Params) {
  const { id } = await params;
  const checkId = Number(id);
  if (!Number.isInteger(checkId) || checkId <= 0) {
    return NextResponse.json({ error: 'invalid-id' }, { status: 400 });
  }

  let body: { status?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'invalid-json' }, { status: 400 });
  }
  if (body.status !== 'done' && body.status !== 'not-done') {
    return NextResponse.json({ error: 'status must be "done" or "not-done"' }, { status: 400 });
  }

  // A check_id with no matching check violates the FK — a deleted check, not a
  // server fault.
  try {
    await setProgressStatus(checkId, body.status);
  } catch {
    return NextResponse.json({ error: 'not-found' }, { status: 404 });
  }
  return NextResponse.json({ checkId, status: body.status });
}
