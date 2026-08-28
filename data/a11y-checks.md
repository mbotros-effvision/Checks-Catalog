# Accessibility (a11y) Checks — Consolidated

All 14 accessibility checks across the catalog ([checks.ts](checks.ts)), including WCAG/axe-driven
checks that live under non-Accessibility pillars. 12 are MVP; 11 run natively via axe-core in the
Spectera Site Audit; 2 are manual (keyboard quick check, screen-reader audit).

| # | Check | Pillar | MVP | Bucket | Effort | How | WCAG / note |
|---|-------|--------|-----|--------|--------|-----|-------------|
| 1 | Colour contrast meets 4.5:1 ratio | Accessibility | MVP | spectera | Live | Site Audit — axe-core a11y (native) | 1.4.3 |
| 2 | All interactive elements keyboard accessible | Accessibility | MVP | spectera | Live | axe-core structural keyboard rules (tabindex, focus, names); full Tab-order walk optional (+4h) | 2.1.1 |
| 3 | Skip navigation link present | Accessibility | MVP | spectera | Live | Site Audit — axe-core a11y (native) | 2.4.1 |
| 4 | Modals trap focus and close with Escape key | Accessibility | Post-MVP | human | N/A | Manual review | 2.1.2 / 2.4.3 |
| 5 | Axe scan shows zero critical violations | Accessibility | MVP | spectera | Live | Site Audit — axe-core a11y (native) | aggregate |
| 6 | All product images have descriptive alt text | Accessibility | MVP | spectera | Live | Site Audit — axe-core a11y (native) | 1.1.1 |
| 7 | Automated WCAG scan on key pages ⭐hero | Accessibility | MVP | spectera | Live | Site Audit — axe-core a11y (native) | aggregate |
| 8 | Keyboard-nav quick check | Accessibility | Post-MVP | human | N/A | Manual keyboard test | 2.1.1 |
| 9 | Accessibility statement & key policy presence | Accessibility | MVP | build | Low | Footer link crawl presence rule (DIY ≈2h) | EN 301 549 |
| 10 | HTML lang present + valid (BCP-47) | Accessibility | MVP | spectera | Live | Site Audit — lang check (native) | 3.1.1 |
| 11 | Tap targets at least 44px tall for all CTAs | Responsive | MVP | spectera | Live | axe-core target-size rule, WCAG 2.2 AA (native) | 2.5.8 |
| 12 | Touch-target sizing & tap accuracy | Mobile | MVP | spectera | Low | axe target-size (native) + mobile-viewport context (DIY ≈3h) | 2.5.8 (dup lens of #11) |
| 13 | Heading outline / hierarchy & multiple-H1 | Technical SEO & Redirects | MVP | spectera | Live | Site Audit — heading structure (native) | 1.3.1 / 2.4.6 |
| 14 | Full accessibility + screen-reader audit | Deep-dive Workstreams | Post-MVP | human | N/A | Assistive-tech manual audit | manual AT |

## Summary

- **By pillar:** Accessibility 10 · Responsive 1 · Mobile 1 · Technical SEO & Redirects 1 · Deep-dive Workstreams 1
- **By MVP:** MVP 12 · Post-MVP 2
- **By bucket:** spectera 10 · human 3 · build 1
- **Automation:** 11 native (axe-core / heading / lang) · 3 manual

## Ruled out (matched "accessible" but not a11y)

- XML sitemap accessible ([checks.ts:587](checks.ts)) — file reachability
- PI and SmPC documents accessible on mobile ([checks.ts:807](checks.ts)) — mobile document access
- HCP medical information form accessible and complete ([checks.ts:1071](checks.ts)) — form completeness/function
