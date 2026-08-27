import { describe, expect, it } from 'vitest';
import type { CheckRow, ProgressMapping, SnurraCheck } from '@/types';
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

describe('buildProgress', () => {
  it('marks a check done when a mapped Snurra check is active', () => {
    const title = cat('Performance & SEO', 'Unique title tag present on every page');
    const logo = cat('Homepage', 'Logo links back to homepage');
    const map: ProgressMapping[] = [
      { catalog: 'Unique title tag present on every page', snurra: ['seo.title'] },
      { catalog: 'Logo links back to homepage', snurra: [] },
    ];

    const r = buildProgress([title, logo], [snu('seo.title')], map);

    expect(r.counts.done).toBe(1);
    expect(r.counts.notDone).toBe(1);
    expect(r.rows.find((x) => x.catalog?.id === title.id)?.status).toBe('done');
    expect(r.rows.find((x) => x.catalog?.id === logo.id)?.status).toBe('not-done');
  });

  // The rule that keeps the headline honest: code that exists but is switched
  // off is not delivered, because it neither runs nor scores.
  it('counts a mapped-but-inactive check as not done, flagged inactiveOnly', () => {
    const stmt = cat('Accessibility', 'Accessibility statement & key policy presence');
    const r = buildProgress(
      [stmt],
      [snu('a11y.statement', false)],
      [{ catalog: 'Accessibility statement & key policy presence', snurra: ['a11y.statement'] }],
    );

    expect(r.counts.done).toBe(0);
    expect(r.counts.inactiveOnly).toBe(1);
    const row = r.rows[0];
    expect(row.status).toBe('not-done');
    expect(row.inactiveOnly).toBe(true);
  });

  it('mixes active and inactive: one active check is enough', () => {
    const contrast = cat('Accessibility', 'Colour contrast meets 4.5:1 ratio');
    const r = buildProgress(
      [contrast],
      [snu('a11y.contrast', false), snu('a11y.axe.color-contrast')],
      [{ catalog: 'Colour contrast meets 4.5:1 ratio', snurra: ['a11y.contrast', 'a11y.axe.color-contrast'] }],
    );

    expect(r.counts.done).toBe(1);
    expect(r.counts.inactiveOnly).toBe(0);
    expect(r.rows[0].inactiveOnly).toBe(false);
  });

  it('disambiguates a duplicated catalog name via the pillar qualifier', () => {
    const homepage = cat('Homepage', 'Profiling cookies off by default (Ex-US)');
    const security = cat('Security', 'Profiling cookies off by default (Ex-US)');
    const r = buildProgress(
      [homepage, security],
      [snu('security.cookie-flags')],
      [
        { catalog: 'Homepage :: Profiling cookies off by default (Ex-US)', snurra: ['security.cookie-flags'] },
        { catalog: 'Security :: Profiling cookies off by default (Ex-US)', snurra: [] },
      ],
    );

    expect(r.rows.find((x) => x.catalog?.id === homepage.id)?.status).toBe('done');
    expect(r.rows.find((x) => x.catalog?.id === security.id)?.status).toBe('not-done');
  });

  // A custom check added on / has no mapping entry. It must land in not-done and
  // be visible as an authoring hole rather than silently vanishing.
  it('treats an unmapped catalog row as not done and counts it', () => {
    const custom = cat('Homepage', 'A check somebody added in the app');
    const r = buildProgress([custom], [], []);

    expect(r.counts.unmapped).toBe(1);
    expect(r.counts.notDone).toBe(1);
    expect(r.rows[0].status).toBe('not-done');
    expect(r.rows[0].unmapped).toBe(true);
  });

  // A mapped-but-empty entry is a ruling ("not implemented"); an absent entry is
  // not. The tab distinguishes them, so buildProgress has to.
  it('separates a deliberate "not implemented" ruling from an absent entry', () => {
    const ruled = cat('Homepage', 'Logo links back to homepage');
    const r = buildProgress([ruled], [], [{ catalog: 'Logo links back to homepage', snurra: [] }]);

    expect(r.counts.unmapped).toBe(0);
    expect(r.rows[0].unmapped).toBe(false);
    expect(r.rows[0].status).toBe('not-done');
  });

  it('surfaces a Snurra id that no longer exists in the snapshot', () => {
    const row = cat('Technical SEO & Redirects', 'Soft-404 detection');
    const r = buildProgress(
      [row],
      [snu('seo.soft-404')],
      [{ catalog: 'Soft-404 detection', snurra: ['seo.soft-404', 'seo.renamed-away'] }],
    );

    expect(r.rows[0].unresolved).toEqual(['seo.renamed-away']);
    expect(r.rows[0].status).toBe('done'); // the surviving id still delivers it
  });

  it('lists active Snurra checks no catalog check claims, outside the partition', () => {
    const row = cat('Technical SEO & Redirects', 'Charset meta present');
    const r = buildProgress(
      [row],
      [snu('seo.charset'), snu('seo.twitter-card'), snu('seo.retired', false)],
      [{ catalog: 'Charset meta present', snurra: ['seo.charset'] }],
    );

    expect(r.counts.snurraOnly).toBe(1); // twitter-card; the inactive one is not listed
    expect(r.rows.filter((x) => x.catalog === null).map((x) => x.snurra[0].id)).toEqual(['seo.twitter-card']);
    // and it does not disturb the catalog-side totals
    expect(r.counts.done + r.counts.notDone).toBe(r.counts.total);
  });

  it('partitions the catalog exactly, and breaks down per pillar', () => {
    const rows = [
      cat('Homepage', 'One'),
      cat('Homepage', 'Two'),
      cat('Security', 'Three'),
    ];
    const r = buildProgress(
      rows,
      [snu('seo.title')],
      [
        { catalog: 'One', snurra: ['seo.title'] },
        { catalog: 'Two', snurra: [] },
        { catalog: 'Three', snurra: ['seo.title'] },
      ],
    );

    expect(r.counts.total).toBe(3);
    expect(r.counts.done + r.counts.notDone).toBe(r.counts.total);
    expect(r.byPillar).toEqual([
      { pillar: 'Homepage', total: 2, done: 1 },
      { pillar: 'Security', total: 1, done: 1 },
    ]);
    expect(r.byPillar.reduce((n, p) => n + p.done, 0)).toBe(r.counts.done);
  });
});
