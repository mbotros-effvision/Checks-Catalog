// Curated mapping: each catalog check -> the Snurra check(s) that implement it.
// Hand-authored; exactly one entry per row in data/checks.ts.
//
// `catalog` entries are catalog check NAMES. Seeded base checks are read-only
// (there is no PUT on /api/checks — edits go to check_iterations), so their
// names are stable keys.
//
// `snurra` entries are Snurra check ids (the slug, e.g. "seo.title") from
// data/snurra-checks.ts. An empty array means "not implemented"; the note then
// says what is missing, or what exists in the engine but is not scored.
//
// The three catalog names that appear in two pillars each MUST be
// pillar-qualified as "Pillar :: Check name":
//   Profiling cookies off by default (Ex-US)    — Homepage, Security
//   No placeholder text on any page             — Content, Content Change Detection
//   SSL certificate not expiring within 30 days — Security, SSL & Domain Health
//
// Judgement calls made consistently throughout:
//   - A generic Snurra check that genuinely asserts the catalog check's claim
//     counts (e.g. seo.broken-links covers "the PI PDF link works"), with a note
//     saying it is generic rather than specific.
//   - Capability that exists in the ENGINE but is not a scored catalog check
//     (route discovery, the click-test scanner, screenshots) does NOT count —
//     the note records it so the distinction is visible.
//   - Snurra checks that are authored but `active: false` are mapped anyway; the
//     view derives "built, inactive" from the snapshot and still reports the
//     catalog check as not done, because an inactive check does not run or score.
//
// Invariants enforced by data/snurra-map.test.ts:
//   - exactly one entry per CHECKS row, and no entries for unknown names
//   - every catalog ref resolves to exactly one row in CHECKS
//   - every snurra id exists in SNURRA_CHECKS
import type { ProgressMapping } from '@/types';

export const PROGRESS_MAP: ProgressMapping[] = [
  // ---- Homepage ----
  { catalog: 'Hero headline renders correctly', snurra: [],
    note: 'Manual visual review. Snurra takes a screenshot per route but no check asserts hero copy renders.' },
  { catalog: 'Hero CTA buttons functional', snurra: [],
    note: 'The engine has a click-test scanner (audit/scanners/clickTest.ts) but no catalog check consumes it, so nothing is scored.' },
  { catalog: 'Hero image loads within 3 seconds', snurra: ['perf.lcp'],
    note: 'LCP is exactly this measurement — the hero image is almost always the LCP element. Budget is 2.5s, not 3s.' },
  { catalog: 'Logo links back to homepage', snurra: [] },
  { catalog: 'Products section shows correct product list', snurra: [] },
  { catalog: 'REMS callout present on product cards', snurra: [],
    note: 'Regulatory content checks are the AI sweep’s territory (src/ai/), which has no catalog entries yet.' },
  { catalog: 'Footer shows current copyright year', snurra: [] },
  { catalog: 'Cookie banner appears on first visit', snurra: [],
    note: 'security.gdpr (ImmuniWeb quick-scan) touches consent generally, but nothing asserts a banner appears on a first visit.' },
  { catalog: 'Cookie preferences remembered across sessions', snurra: [] },
  { catalog: 'US cookie banner uses CCPA language not GDPR', snurra: [] },
  { catalog: 'GDPR banner has granular category controls', snurra: [] },
  { catalog: 'EMA regional news shown not FDA approvals', snurra: [] },
  { catalog: 'Homepage :: Profiling cookies off by default (Ex-US)', snurra: [] },

  // ---- Navigation ----
  { catalog: 'All nav items render correctly for locale', snurra: [] },
  { catalog: 'HCP nav item present and routes correctly', snurra: [] },
  { catalog: 'Country selector defaults to correct region', snurra: [] },
  { catalog: 'US-only content absent from Ex-US navigation', snurra: [] },
  { catalog: 'No broken internal links (404 errors)', snurra: ['seo.broken-links'] },
  { catalog: 'Back and forward browser navigation works', snurra: [] },
  { catalog: 'Switching region routes to correct content', snurra: [] },

  // ---- Content ----
  // Regulatory content is the largest single block of catalog checks and the
  // largest gap: none of it is scored today.
  { catalog: 'PI link present on every product page (US)', snurra: [],
    note: 'A PI-link AI prompt exists (src/ai/prompts/pi-link) but no catalog check is registered for it, so it is not scored.' },
  { catalog: 'Black Box warning visible on applicable products', snurra: [] },
  { catalog: 'REMS programme info and enrollment link present', snurra: [] },
  { catalog: 'Drug indication statement is clinically accurate', snurra: [] },
  { catalog: 'AE reporting number on every product page (US)', snurra: [] },
  { catalog: 'ISI fully visible — not hidden behind see more', snurra: [] },
  { catalog: 'Content :: No placeholder text on any page', snurra: [] },
  { catalog: 'References and footnotes correctly numbered', snurra: [] },
  { catalog: 'Privacy policy references correct regional law', snurra: [] },
  { catalog: 'No GDPR or EU language on US pages', snurra: [] },
  { catalog: 'SmPC and PIL used not PI on Ex-US pages', snurra: [] },
  { catalog: 'EMA website linked not FDA on Ex-US pages', snurra: [] },
  { catalog: 'No US regulatory references on Ex-US pages', snurra: [] },
  { catalog: 'Regional AE reporting reference present (Ex-US)', snurra: [] },
  { catalog: 'DPO contact details in privacy policy (Ex-US)', snurra: [] },
  { catalog: 'Data subject rights covered in privacy policy', snurra: [] },
  { catalog: 'Copyright year current in footer', snurra: [] },

  // ---- Performance & SEO ----
  { catalog: 'LCP loads within 2.5 seconds', snurra: ['perf.lcp'] },
  { catalog: 'INP interaction response under 200ms', snurra: ['perf.inp'] },
  { catalog: 'CLS layout shift score below 0.1', snurra: ['perf.cls'] },
  { catalog: 'Zero JavaScript errors on page load', snurra: [],
    note: 'Console errors are not collected. Same gap as “JavaScript console errors on key pages”.' },
  { catalog: 'Unique title tag present on every page', snurra: ['seo.title', 'seo.title-duplicates'] },
  { catalog: 'Meta description present and correct length', snurra: ['seo.meta-description', 'seo.meta-description-duplicates'] },
  { catalog: 'robots.txt does not block important pages', snurra: ['seo.robots-txt', 'seo.robots-rules'] },
  { catalog: 'XML sitemap accessible', snurra: ['seo.sitemap', 'seo.sitemap-validity'] },
  { catalog: 'Canonical tags point to correct regional URL', snurra: ['seo.canonical-regional', 'seo.canonical', 'seo.canonical-target-health'] },
  { catalog: 'hreflang tags correct for all served locales', snurra: ['seo.hreflang', 'seo.hreflang-x-default'] },

  // ---- Accessibility ----
  // Snurra expanded the single axe scan into ~99 per-rule checks; the old
  // aggregates (a11y.axe, a11y.wcag-scan, a11y.contrast, a11y.skip-nav,
  // a11y.focus-order) are retired and inactive. Mapping to the aggregates would
  // read as "built, inactive" and understate real coverage, so the per-rule
  // checks that carry the claim are named instead.
  { catalog: 'Colour contrast meets 4.5:1 ratio', snurra: ['a11y.axe.color-contrast'],
    note: 'The a11y.contrast aggregate is retired; the axe rule is what runs.' },
  { catalog: 'All interactive elements keyboard accessible', snurra: ['a11y.focus-visible', 'a11y.axe.aria-hidden-focus', 'a11y.axe.nested-interactive', 'a11y.axe.scrollable-region-focusable'],
    note: 'Automated keyboard reachability only. The a11y.focus-order aggregate is retired.' },
  { catalog: 'Skip navigation link present', snurra: ['a11y.axe.bypass'],
    note: 'The a11y.skip-nav and a11y.axe.skip-link entries are inactive; axe’s bypass rule is the one that runs.' },
  { catalog: 'Modals trap focus and close with Escape key', snurra: [] },
  { catalog: 'Axe scan shows zero critical violations', snurra: ['a11y.axe.color-contrast', 'a11y.axe.button-name', 'a11y.axe.link-name', 'a11y.axe.image-alt', 'a11y.axe.aria-required-attr'],
    note: 'Snurra runs axe on every route and scores it as ~99 per-rule checks rather than one aggregate; the five listed are representative. The a11y.axe aggregate is retired.' },
  { catalog: 'All product images have descriptive alt text', snurra: ['a11y.img-alt', 'a11y.axe.image-alt'] },
  { catalog: 'Automated WCAG scan on key pages', snurra: ['a11y.axe.color-contrast', 'a11y.axe.link-name', 'a11y.axe.label', 'a11y.axe.html-has-lang'],
    note: 'Same axe surface as the row above — the catalog carries both framings. Scope is Level A + AA; AAA and best-practice rules are seeded inactive.' },
  { catalog: 'Keyboard-nav quick check', snurra: [],
    note: 'A by-hand walkthrough. The automated part is claimed once, under “All interactive elements keyboard accessible”.' },
  { catalog: 'Accessibility statement & key policy presence', snurra: ['a11y.statement'],
    note: 'Authored but inactive — it does not run or score, so it is not delivered.' },
  { catalog: 'HTML lang present + valid (BCP-47)', snurra: ['a11y.html-lang', 'a11y.axe.html-has-lang', 'a11y.axe.html-lang-valid'] },

  // ---- Responsive ----
  { catalog: 'No layout overflow at 1440px desktop', snurra: [],
    note: 'The layout-stress collector exercises narrow viewports (reflow), not 1440px desktop overflow.' },
  { catalog: 'Navigation adapts correctly at 768px tablet', snurra: [] },
  { catalog: 'Homepage fully usable at 375px mobile', snurra: ['a11y.reflow'],
    note: 'a11y.reflow asserts content stacks into one column with no sideways scrolling at narrow widths.' },
  { catalog: 'Tap targets at least 44px tall for all CTAs', snurra: ['a11y.axe.target-size'] },
  { catalog: 'PI and SmPC documents accessible on mobile', snurra: [] },
  { catalog: 'Cookie consent banner usable on mobile', snurra: [] },

  // ---- Security ----
  { catalog: 'HTTPS valid with no browser security warnings', snurra: ['availability.ssl-validity'] },
  { catalog: 'HTTP automatically redirects to HTTPS', snurra: [],
    note: 'No HTTPS-redirect check exists. seo.redirect-chains reports chains, but does not assert the http → https hop.' },
  { catalog: 'SSL certificate covers all regional subpaths', snurra: [],
    note: 'availability.ssl-validity validates the certificate on the audited origin; nothing asserts SAN coverage across regional hosts.' },
  { catalog: 'No mixed content warnings in browser', snurra: [] },
  { catalog: 'No tracking cookies set before user consent', snurra: [],
    note: 'security.cookie-flags inspects Secure/HttpOnly/SameSite on cookies that are set; it does not test consent ordering.' },
  { catalog: 'CCPA Do Not Sell opt-out available (US)', snurra: [] },
  { catalog: 'No personal data in URL after form submission', snurra: [] },
  { catalog: 'Security response headers present on server', snurra: ['security.response-headers', 'security.header-correctness'] },
  { catalog: 'Security :: Profiling cookies off by default (Ex-US)', snurra: [] },
  { catalog: 'Each cookie category independently toggleable', snurra: [] },
  { catalog: 'Withdrawing consent as easy as giving it', snurra: [] },
  { catalog: 'Privacy policy link in footer of every Ex-US page', snurra: [] },
  { catalog: 'SSL validity + security headers', snurra: ['availability.ssl-validity', 'security.response-headers', 'security.header-correctness'] },
  { catalog: 'Security :: SSL certificate not expiring within 30 days', snurra: ['availability.ssl-expiry'] },
  { catalog: 'No analytics firing before GDPR consent', snurra: [],
    note: 'Consent ordering is claimed once, under “Cookie consent / pre-consent tracking check”.' },
  { catalog: 'Cookie consent / pre-consent tracking check', snurra: ['security.gdpr'],
    note: 'ImmuniWeb’s GDPR quick-scan covers pre-consent tracking as part of its test set — a vendor verdict, not a per-cookie assertion.' },

  // ---- Forms & CTAs ----
  { catalog: 'Contact form submits and shows confirmation', snurra: [] },
  { catalog: 'Required field validation fires on empty submission', snurra: [] },
  { catalog: 'HCP medical information form accessible and complete', snurra: [] },
  { catalog: 'Phone number uses correct regional format', snurra: [] },
  { catalog: 'AE reporting mechanism present on all product pages', snurra: [] },
  // The four document/external-link rows below are all delivered by the same
  // generic link verification — it fetches every link and flags the failures,
  // which is exactly the claim each row makes.
  { catalog: 'PI PDF downloads correctly (US)', snurra: ['seo.broken-links'],
    note: 'Generic, not PI-specific: the link scan fetches document links and flags any that fail.' },
  { catalog: 'REMS enrollment external link works (US)', snurra: ['seo.broken-links'],
    note: 'Generic external-link verification; nothing asserts the destination is the REMS site.' },
  { catalog: 'SmPC and PIL download links work (Ex-US)', snurra: ['seo.broken-links'],
    note: 'Generic document-link verification.' },
  { catalog: 'EMA external link opens correctly (Ex-US)', snurra: ['seo.broken-links'],
    note: 'Generic external-link verification; nothing asserts the destination is the EMA site.' },
  { catalog: 'External links open in new tab with security attribute', snurra: [],
    note: 'No rel="noopener" / target check exists.' },

  // ---- Geo Detection ----
  { catalog: 'US IP automatically serves US version', snurra: [],
    note: 'Snurra audits from one location; there is no multi-region request path.' },
  { catalog: 'UK IP automatically serves UK version', snurra: [] },
  { catalog: 'EU IP serves correct regional version', snurra: [] },
  { catalog: 'Visitor can override geo-detection manually', snurra: [] },
  { catalog: 'Geo-override preference persisted during session', snurra: [] },
  { catalog: 'No US regulatory content visible on Ex-US pages', snurra: [] },
  { catalog: 'No Ex-US content visible on US pages', snurra: [] },
  { catalog: 'Geo-redirect uses 302 temporary not 301 permanent', snurra: [],
    note: 'seo.redirect-chains reports the chain but does not assert the status code used for regional routing.' },
  { catalog: 'No infinite redirect loop on direct regional URL', snurra: ['seo.redirect-chains'],
    note: 'The redirect-chain check is what catches loops and over-long hops.' },

  // ---- GDPR Compliance ----
  { catalog: 'Age gate or under-16 restriction in forms', snurra: [] },
  { catalog: 'Right to erasure contact method present', snurra: [] },
  { catalog: 'Data access request method present', snurra: [] },
  { catalog: 'Data retention periods specified in policy', snurra: [] },
  { catalog: 'Third-party data processors listed or described', snurra: [] },
  { catalog: 'Withdrawing consent as easy as giving it (UX)', snurra: [] },
  { catalog: 'CMP loads before any tracking scripts fire', snurra: [] },
  { catalog: 'Analytics fires only after user gives consent', snurra: [] },
  { catalog: 'TCF consent string correctly set after acceptance', snurra: [] },
  { catalog: 'Consent event fired in DataLayer after acceptance', snurra: [] },

  // ---- IA & Structure ----
  { catalog: 'Full-site crawl & URL inventory', snurra: [],
    note: 'Route discovery is a platform capability (website_routes, populated via Spectra), not a scored catalog check.' },
  { catalog: 'Navigation structure map', snurra: [] },
  { catalog: 'Template / page-type pattern detection', snurra: [] },
  { catalog: 'Internal link graph / cross-linking', snurra: [],
    note: 'The linkInventory collector builds the link graph, but the three checks reading it only judge breakage, redirects and anchor text.' },
  { catalog: 'Acquired-domain / subdomain discovery', snurra: [] },
  { catalog: 'Brand / visual consistency across sub-brands', snurra: [] },
  { catalog: 'Click-test of button-shaped / JS-nav elements', snurra: [],
    note: 'The click-test scanner exists in the engine but no catalog check consumes it, so nothing is scored.' },
  { catalog: 'Document & resource link inventory', snurra: [],
    note: 'linkInventory classifies document links, but no check reports the inventory itself.' },

  // ---- Technical SEO & Redirects ----
  // The strongest pillar: SEO is where Snurra's catalog is deepest.
  { catalog: 'Broken links & 404 scan', snurra: ['seo.broken-links'] },
  { catalog: 'Redirect chains + legacy/sunset domain surface', snurra: ['seo.redirect-chains'] },
  { catalog: 'Indexation (robots, sitemap, canonicals)', snurra: ['seo.robots-meta', 'seo.robots-txt', 'seo.sitemap', 'seo.canonical', 'seo.x-robots-tag', 'seo.canonical-integrity'] },
  { catalog: 'Faceted-filter URL & index behaviour', snurra: [] },
  { catalog: 'Metadata completeness (title/desc/H1/alt)', snurra: ['seo.metadata-completeness'] },
  { catalog: 'Structured data / schema presence', snurra: ['seo.schema-presence'] },
  { catalog: 'Social / Open Graph share-card preview', snurra: ['seo.share-preview', 'seo.open-graph'] },
  { catalog: 'Visibility snapshot (rankings overview)', snurra: [],
    note: 'Rank tracking needs a search-visibility vendor; no integration exists.' },
  { catalog: 'Soft-404 detection', snurra: ['seo.soft-404'] },
  { catalog: 'Low-quality anchor text', snurra: ['seo.anchor-text'] },
  { catalog: 'Charset meta present', snurra: ['seo.charset'] },
  { catalog: 'Canonical self-referential check', snurra: ['seo.canonical'] },
  { catalog: 'Heading outline / hierarchy & multiple-H1', snurra: ['seo.h1', 'seo.heading-outline'] },
  { catalog: 'Structured-data JSON validity', snurra: ['seo.structured-data', 'seo.schema-required-fields', 'seo.rich-result-readiness'] },
  { catalog: 'Open Graph / Twitter-card tags present', snurra: ['seo.open-graph', 'seo.twitter-card'] },

  // ---- Platform & Tech / Code Health ----
  { catalog: 'CMS + framework / stack detection', snurra: [],
    note: 'The cmsHealth integration identifies the platform, but only as a precondition for the cms.* checks — the detection itself is not scored.' },
  { catalog: 'Component-library / design-system maturity', snurra: [] },
  { catalog: 'Third-party scripts / martech footprint', snurra: ['perf.third-party-impact', 'perf.asset-third-party-scripts', 'perf.gtm-impact', 'perf.ga4-impact'],
    note: 'Eight named-vendor checks (GTM, GA4, Hotjar, HubSpot, Meta Pixel, SFMC, CookieYes) plus the aggregate; four are listed here.' },
  { catalog: 'Delivery infra: CDN, HTTP/2-3, caching/compression', snurra: ['perf.cdn-detection', 'perf.http-version', 'perf.cache-headers', 'perf.compression'] },
  { catalog: 'Client vs server render check', snurra: [] },
  { catalog: 'JavaScript console errors on key pages', snurra: [],
    note: 'No console-error collector — page errors are not captured during the run.' },

  // ---- Performance ----
  { catalog: 'Core Web Vitals — lab (LCP/INP/CLS)', snurra: ['perf.lcp', 'perf.inp', 'perf.cls', 'perf.fcp', 'perf.ttfb'],
    note: 'Scored per strategy: every run carries a mobile and a desktop score that differ only through CWV.' },
  { catalog: 'Core Web Vitals — real-world field (CrUX)', snurra: ['perf.inp'],
    note: 'Only INP reads CrUX field data today; the rest are lab measurements from PageSpeed.' },
  { catalog: 'Page weight + render-blocking resources', snurra: ['perf.page-weight', 'perf.request-count', 'perf.largest-asset', 'perf.asset-js', 'perf.asset-css'],
    note: 'Weight and request budgets are covered; render-blocking specifically is not called out.' },
  { catalog: 'Image optimisation + next-gen formats & lazy-load', snurra: ['perf.image-optimization', 'perf.lazy-loading', 'perf.responsive-images', 'perf.oversized-images'] },

  // ---- Mobile ----
  { catalog: 'Mobile Core Web Vitals', snurra: ['perf.lcp', 'perf.inp', 'perf.cls'],
    note: 'The mobile strategy is scored on every run, alongside desktop.' },
  { catalog: 'Mobile menu / nav component behaviour', snurra: [] },
  { catalog: 'Touch-target sizing & tap accuracy', snurra: ['a11y.axe.target-size'] },
  { catalog: 'Mobile layout & usability pass on key journeys', snurra: [] },
  { catalog: 'Viewport meta valid (zoom not disabled)', snurra: ['seo.viewport', 'a11y.axe.meta-viewport'] },

  // ---- Manual UX QA ----
  // Every row here is a human sitting in front of the site. None is automatable
  // as specified, and none is implemented.
  { catalog: '5-second / first-impression test on key landing page', snurra: [] },
  { catalog: 'Nav + key journey click-through (desktop)', snurra: [] },
  { catalog: 'CTA presence & clarity on key pages', snurra: [] },
  { catalog: 'Contact / RFP form submission test', snurra: [] },
  { catalog: 'Responsive / cross-browser spot check', snurra: [] },
  { catalog: 'Surface freshness eyeball (stale dates, dead clients)', snurra: [] },

  // ---- SSL & Domain Health ----
  { catalog: 'Domain not expiring within 60 days', snurra: ['availability.domain-expiry'],
    note: 'Snurra’s threshold is its own runway window, not specifically 60 days.' },
  { catalog: 'SSL certificate valid with no browser warnings', snurra: ['availability.ssl-validity'] },
  { catalog: 'SSL & Domain Health :: SSL certificate not expiring within 30 days', snurra: ['availability.ssl-expiry'] },
  { catalog: 'HTTP redirects to HTTPS correctly on all paths', snurra: [],
    note: 'Same gap as the Security-pillar row: no HTTPS-redirect check exists.' },
  { catalog: 'DNS resolving correctly — no unexpected changes', snurra: ['availability.dns-resolution'],
    note: 'Resolution is checked each run; change detection against a previous run is not.' },
  { catalog: 'CDN serving assets correctly — not falling to origin', snurra: ['perf.cdn-detection'] },
  { catalog: 'Uptime history tracked — 7 and 30 day percentage', snurra: ['availability.uptime-sla', 'availability.uptime-sla-7d'] },

  // ---- Third-Party Script Health ----
  { catalog: 'All third-party scripts loading — no 404s', snurra: [],
    note: 'networkCapture records third-party requests, but the checks reading it judge bytes and counts, not failures.' },
  { catalog: 'No unexpected new scripts appeared since last scan', snurra: [],
    note: 'Nothing compares a run against the previous one — no baseline/diff capability exists.' },
  { catalog: 'No third-party script loading slower than 3 seconds', snurra: [],
    note: 'Third-party impact is measured in bytes and request counts, not per-script load time.' },
  { catalog: 'CMP on a current supported version', snurra: [] },
  { catalog: 'No known malicious scripts detected', snurra: [] },
  { catalog: 'Consent platform (OneTrust Cookiebot etc.) loading correctly', snurra: [],
    note: 'perf.cookieyes-impact detects one CMP to weigh its overhead; it does not assert the CMP is functioning.' },

  // ---- Analytics & Tag Integrity ----
  { catalog: 'GA4 tag present and firing correctly post-consent', snurra: [],
    note: 'perf.ga4-impact sees GA4 requests to measure overhead; it does not assert correct firing or consent ordering.' },
  { catalog: 'No duplicate pageview events being fired', snurra: [] },
  { catalog: 'GTM container is published — not stuck in draft', snurra: [] },
  { catalog: 'Key conversion events configured and firing', snurra: [] },
  { catalog: 'Data going to correct GA4 property not staging', snurra: [] },
  { catalog: 'No analytics data collected before GDPR consent (Ex-US)', snurra: [] },

  // ---- Content Change Detection ----
  // A whole pillar blocked on the same missing capability: run-over-run diffing.
  { catalog: 'Key page content matches last approved baseline', snurra: [],
    note: 'No baseline or run-over-run diff exists. Every check judges a single run in isolation.' },
  { catalog: 'No new pages published unexpectedly', snurra: [] },
  { catalog: 'No pages deleted or returning 404 unexpectedly', snurra: [],
    note: 'seo.broken-links catches links that fail now, but not pages that disappeared since the last run.' },
  { catalog: 'Hero and product images unchanged', snurra: [] },
  { catalog: 'Content Change Detection :: No placeholder text on any page', snurra: [] },
  { catalog: 'Copyright year current across all pages', snurra: [] },

  // ---- Regulatory Intelligence ----
  // External-feed monitoring; nothing in the engine watches regulator sources.
  { catalog: 'FDA label updates for portfolio drugs', snurra: [] },
  { catalog: 'New FDA safety communications for portfolio drugs', snurra: [] },
  { catalog: 'REMS programme changes for US portfolio drugs', snurra: [] },
  { catalog: 'EMA SmPC updates for Ex-US portfolio drugs', snurra: [] },
  { catalog: 'New enforcement actions or cease and desist letters', snurra: [] },

  // ---- Audit Trail & Evidence ----
  { catalog: 'Timestamped scan history stored for every site', snurra: [],
    note: 'Run history and frozen scores exist in the platform (site_audit_runs), but this is not expressed as a check.' },
  { catalog: 'Every issue logged with detection and resolution date', snurra: [] },
  { catalog: 'Downloadable compliance certificate per site per period', snurra: [] },
  { catalog: 'Portal access log — who viewed what and when', snurra: [] },
  { catalog: 'Content change log — what changed between scans', snurra: [] },

  // ---- Competitive Benchmark ----
  { catalog: 'Speed + mobile vs peer competitors', snurra: [],
    note: 'Snurra audits one site per run; there is no peer-comparison dimension.' },
  { catalog: 'LLM / AI-search visibility spot-check', snurra: [] },

  // ---- Deep-dive Workstreams ----
  // Consulting engagements, not software. None is implemented and none is meant
  // to be — they still count against the flat 217 denominator.
  { catalog: 'Taxonomy workshop (capabilities × areas × audiences)', snurra: [] },
  { catalog: 'CMS content model / schema deep-dive', snurra: [] },
  { catalog: 'Full page-level content inventory + ownership', snurra: [] },
  { catalog: 'Case-study confidentiality / approval review', snurra: [] },
  { catalog: 'Traffic + conversion baseline', snurra: [] },
  { catalog: 'Repo / deployment / CI-CD + rollback review', snurra: [] },
  { catalog: 'Stakeholder / governance interviews', snurra: [] },
  { catalog: 'Strategic SEO (backlinks, full rankings)', snurra: [] },
  { catalog: 'Full accessibility + screen-reader audit', snurra: [] },
  { catalog: 'Design asset readiness review (Figma, ownership)', snurra: [] },

  // ---- Availability & Monitoring ----
  { catalog: 'Homepage uptime check (1-min interval)', snurra: ['availability.homepage-uptime', 'availability.response-time'],
    note: 'The polling interval belongs to the monitoring vendor; Snurra reads the result once per run.' },
  { catalog: 'API / backend endpoint health', snurra: ['availability.endpoint-health'],
    note: 'Authored but inactive — it does not run or score, so it is not delivered.' },
  { catalog: 'Response-time SLA breach alert', snurra: ['availability.response-time'],
    note: 'The check evaluates the SLA; alerting on it is a dashboard concern, not part of the run.' },
  { catalog: 'Error-rate spike detection', snurra: [] },

  // ---- UX & Behaviour ----
  { catalog: 'Broken interactive components detection', snurra: [],
    note: 'The click-test scanner exists but no catalog check consumes it.' },
  { catalog: 'Dead-end journey detection on key flows', snurra: [] },
  { catalog: 'Unexpected blocking overlay / modal detection', snurra: [] },

  // ---- Observability ----
  { catalog: 'Network request latency distribution', snurra: [],
    note: 'networkCapture records timings, but no check judges the latency distribution.' },
  { catalog: 'Frontend error logging integration check', snurra: [] },
  { catalog: 'JavaScript bundle / chunk load failure detection', snurra: [] },

  // ---- Content Quality ----
  { catalog: 'Content readability score', snurra: [] },
  { catalog: 'Duplicate content similarity across pages', snurra: [],
    note: 'Duplicate titles and meta descriptions are checked; body-copy similarity is not.' },
  { catalog: 'Thin-content detection', snurra: [] },
  { catalog: 'Outdated date / stale reference detection', snurra: [] },

  // ---- Visual Stability ----
  // Blocked on the same missing baseline/diff capability as Content Change
  // Detection. Screenshots are captured and stored, but never compared.
  { catalog: 'DOM structure shift detection', snurra: [] },
  { catalog: 'Critical element presence baseline check', snurra: [] },
  { catalog: 'Primary CTA text or target changed since baseline', snurra: [] },
  { catalog: 'Unexpected banner / modal introduced on key pages', snurra: [] },
];
