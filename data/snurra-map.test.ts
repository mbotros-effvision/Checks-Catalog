// Guards the hand-maintained progress map against both catalogs. A typo on
// either side would otherwise move a delivered check into "not done" (or claim
// one that does not exist) with no runtime error — a wrong headline number and
// nothing to notice it by.
import { describe, expect, it } from 'vitest';
import { CHECKS } from './checks';
import { SNURRA_CHECKS, SNURRA_CATEGORIES, SNURRA_PILLARS } from './snurra-checks';
import { PROGRESS_MAP } from './snurra-map';
import { REF_QUALIFIER } from '@/lib/comparison';

describe('SNURRA_CHECKS', () => {
  it('is a complete snapshot with unique ids', () => {
    expect(SNURRA_CHECKS.length).toBeGreaterThan(0);
    expect(new Set(SNURRA_CHECKS.map((s) => s.id)).size).toBe(SNURRA_CHECKS.length);
    for (const s of SNURRA_CHECKS) {
      expect(s.title, s.id).toBeTruthy();
      expect(SNURRA_PILLARS[s.pillarId], `${s.id} -> pillar ${s.pillarId}`).toBeTruthy();
      expect(SNURRA_CATEGORIES[s.categoryId], `${s.id} -> category ${s.categoryId}`).toBeTruthy();
    }
  });
});

describe('PROGRESS_MAP', () => {
  it('has exactly one entry per catalog check and no strays', () => {
    expect(PROGRESS_MAP).toHaveLength(CHECKS.length);

    const seen = new Set<string>();
    for (const entry of PROGRESS_MAP) {
      expect(seen.has(entry.catalog), `duplicate entry for "${entry.catalog}"`).toBe(false);
      seen.add(entry.catalog);
    }

    // Every catalog row must be claimed, by bare name or by qualified name.
    for (const c of CHECKS) {
      const claimed = seen.has(c.check) || seen.has(c.pillar + REF_QUALIFIER + c.check);
      expect(claimed, `no mapping entry for "${c.pillar} :: ${c.check}"`).toBe(true);
    }
  });

  // The one that actually catches typos: a ref matching zero rows is a
  // misspelling, and one matching two rows is an ambiguous name that needs the
  // "Pillar :: Check name" qualifier.
  it('resolves every catalog ref to exactly one catalog check', () => {
    for (const entry of PROGRESS_MAP) {
      const hits = entry.catalog.includes(REF_QUALIFIER)
        ? CHECKS.filter((c) => c.pillar + REF_QUALIFIER + c.check === entry.catalog)
        : CHECKS.filter((c) => c.check === entry.catalog);
      expect(hits.length, `"${entry.catalog}" matched ${hits.length} catalog checks`).toBe(1);
    }
  });

  it('only qualifies refs that actually need it', () => {
    const byName = new Map<string, number>();
    for (const c of CHECKS) byName.set(c.check, (byName.get(c.check) ?? 0) + 1);
    for (const entry of PROGRESS_MAP) {
      if (!entry.catalog.includes(REF_QUALIFIER)) continue;
      const bare = entry.catalog.slice(entry.catalog.indexOf(REF_QUALIFIER) + REF_QUALIFIER.length);
      expect((byName.get(bare) ?? 0) > 1, `"${entry.catalog}" is qualified but "${bare}" is unique`).toBe(true);
    }
  });

  it('references only Snurra check ids that exist in the snapshot', () => {
    const ids = new Set(SNURRA_CHECKS.map((s) => s.id));
    for (const entry of PROGRESS_MAP) {
      expect(new Set(entry.snurra).size, `duplicate id in "${entry.catalog}"`).toBe(entry.snurra.length);
      for (const id of entry.snurra) {
        expect(ids.has(id), `"${id}" (${entry.catalog}) is not a Snurra check`).toBe(true);
      }
    }
  });

  // "Not implemented" is a claim about the engine, so it has to be justified
  // somewhere — either by an obvious name or by a note. Entries that map to an
  // INACTIVE check also need one, since "built but switched off" is the least
  // obvious verdict on the tab.
  it('explains every mapping that is not a plain hit', () => {
    const byId = new Map(SNURRA_CHECKS.map((s) => [s.id, s]));
    for (const entry of PROGRESS_MAP) {
      if (entry.snurra.length === 0) continue;
      const anyActive = entry.snurra.some((id) => byId.get(id)?.active);
      if (!anyActive) expect(entry.note, `"${entry.catalog}" maps only to inactive checks`).toBeTruthy();
    }
  });
});
