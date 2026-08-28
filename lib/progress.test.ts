import { describe, expect, it } from 'vitest';
import type { CheckRow, ProgressEntry, SnurraCheck } from '@/types';
import { buildProgress } from './progress';

let nextId = 1;
function cat(pillar: string, check: string): CheckRow {
  return {
    id: nextId++, pillarId: 1, pillar, check, plainEnglish: '', bucket: 'human', effort: 'N/A',
    how: '', source: 'Snurra QA', hero: false, phase: 'A', dupOf: '', mvp: 'Post-MVP',
    priority: '', roadmap: '', custom: false, active: true, justification: '',
  };
}

function snu(id: string, active = true): SnurraCheck {
  return {
    id, pillarId: 'seo', categoryId: 'seo.metadata', title: id, shortDesc: '',
    scope: 'page', severity: 'major', weight: 1, active,
  };
}

function entry(checkId: number, status: 'done' | 'not-done', snurra: string[] = []): ProgressEntry {
  return { checkId, status, snurra, note: '' };
}

describe('buildProgress', () => {
  it('takes the status straight from the stored entry', () => {
    const title = cat('Performance & SEO', 'Unique title tag present on every page');
    const logo = cat('Homepage', 'Logo links back to homepage');
    const r = buildProgress(
      [title, logo],
      [snu('seo.title')],
      [entry(title.id, 'done', ['seo.title']), entry(logo.id, 'not-done')],
    );

    expect(r.counts.done).toBe(1);
    expect(r.counts.notDone).toBe(1);
    expect(r.rows.find((x) => x.catalog?.id === title.id)?.status).toBe('done');
    expect(r.rows.find((x) => x.catalog?.id === logo.id)?.status).toBe('not-done');
  });

  // The database is the source of truth: a human may rule a check done even
  // though every Snurra check linked to it is switched off, and the projection
  // must not quietly overturn that.
  it('does not recompute status from the linked checks', () => {
    const stmt = cat('Accessibility', 'Accessibility statement & key policy presence');
    const r = buildProgress(
      [stmt],
      [snu('a11y.statement', false)],
      [entry(stmt.id, 'done', ['a11y.statement'])],
    );

    expect(r.counts.done).toBe(1);
    expect(r.rows[0].status).toBe('done');
    // …but the fact that nothing runs is still surfaced.
    expect(r.rows[0].inactiveOnly).toBe(true);
    expect(r.counts.inactiveOnly).toBe(1);
  });

  it('clears inactiveOnly as soon as one linked check is active', () => {
    const contrast = cat('Accessibility', 'Colour contrast meets 4.5:1 ratio');
    const r = buildProgress(
      [contrast],
      [snu('a11y.contrast', false), snu('a11y.axe.color-contrast')],
      [entry(contrast.id, 'done', ['a11y.contrast', 'a11y.axe.color-contrast'])],
    );

    expect(r.rows[0].inactiveOnly).toBe(false);
    expect(r.counts.inactiveOnly).toBe(0);
  });

  // A check added after the seed ran has no row of its own yet.
  it('treats a check with no entry as not done with nothing linked', () => {
    const custom = cat('Homepage', 'A check somebody added in the app');
    const r = buildProgress([custom], [], []);

    expect(r.counts.notDone).toBe(1);
    expect(r.rows[0].status).toBe('not-done');
    expect(r.rows[0].snurra).toEqual([]);
    expect(r.rows[0].note).toBe('');
  });

  it('surfaces a linked Snurra id that no longer exists in the snapshot', () => {
    const row = cat('Technical SEO & Redirects', 'Soft-404 detection');
    const r = buildProgress(
      [row],
      [snu('seo.soft-404')],
      [entry(row.id, 'done', ['seo.soft-404', 'seo.renamed-away'])],
    );

    expect(r.rows[0].unresolved).toEqual(['seo.renamed-away']);
    expect(r.rows[0].snurra.map((s) => s.id)).toEqual(['seo.soft-404']);
  });

  it('lists active Snurra checks nothing links to, outside the partition', () => {
    const row = cat('Technical SEO & Redirects', 'Charset meta present');
    const r = buildProgress(
      [row],
      [snu('seo.charset'), snu('seo.twitter-card'), snu('seo.retired', false)],
      [entry(row.id, 'done', ['seo.charset'])],
    );

    expect(r.counts.snurraOnly).toBe(1); // twitter-card; the inactive one is not listed
    expect(r.rows.filter((x) => x.catalog === null).map((x) => x.snurra[0].id)).toEqual(['seo.twitter-card']);
    // and it does not disturb the catalog-side totals
    expect(r.counts.done + r.counts.notDone).toBe(r.counts.total);
  });

  it('partitions the catalog exactly', () => {
    const rows = [cat('Homepage', 'One'), cat('Homepage', 'Two'), cat('Security', 'Three')];
    const r = buildProgress(
      rows,
      [snu('seo.title')],
      [
        entry(rows[0].id, 'done', ['seo.title']),
        entry(rows[1].id, 'not-done'),
        entry(rows[2].id, 'done', ['seo.title']),
      ],
    );

    expect(r.counts.total).toBe(3);
    expect(r.counts.done).toBe(2);
    expect(r.counts.done + r.counts.notDone).toBe(r.counts.total);
    expect(r.rows.filter((x) => x.catalog !== null)).toHaveLength(rows.length);
  });

  it('ignores an entry whose check is not in the catalog', () => {
    const row = cat('Homepage', 'Only real row');
    const r = buildProgress([row], [snu('seo.title')], [entry(row.id, 'done', ['seo.title']), entry(9999, 'done')]);

    expect(r.counts.total).toBe(1);
    expect(r.counts.done).toBe(1);
  });
});
