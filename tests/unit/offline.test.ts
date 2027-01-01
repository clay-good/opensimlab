/**
 * Acceptance tests for platform/offline-pwa and platform/privacy's
 * no-outbound-traffic guarantee.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { brotliCompressSync, constants } from 'node:zlib';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { BUDGETS, largestCockpitDocument, manifestAssetPaths } from '../../scripts/check-budgets';
import { precacheVersion } from '../../scripts/prerender';
import { isCrawler } from '@platform/offline/register';
import {
  excludedFromFirstVisit, FIRST_VISIT_PRECACHE_EXCLUSIONS,
} from '@platform/offline/precache';
import { AnesthesiaEngine } from '@anesthesia/engine';
import { ROUTINE_INDUCTION } from '@anesthesia/scenarios/routine-induction';
import { ROUTES } from '@routes/routes';
import { PUBLIC_CATALOG_ARTIFACTS } from '@platform/catalog/public-artifacts';

/** The encoding the host serves, at the quality a static host encodes once with. */
const brotliBytes = (bytes: Buffer): number => brotliCompressSync(bytes, {
  params: {
    [constants.BROTLI_PARAM_QUALITY]: 11,
    [constants.BROTLI_PARAM_SIZE_HINT]: bytes.length,
  },
}).length;

const root = fileURLToPath(new URL('../..', import.meta.url));
const serviceWorker = readFileSync(join(root, 'public/sw.js'), 'utf8');
const manifest = JSON.parse(readFileSync(join(root, 'public/manifest.webmanifest'), 'utf8')) as {
  name: string; short_name: string; start_url: string; display: string;
  theme_color: string; background_color: string; icons: { src: string; sizes: string; purpose: string }[];
};

describe('Requirement: Cache-First Service Worker With Explicit Updates', () => {
  it('serves cache-first from a versioned cache', () => {
    expect(serviceWorker).toContain('caches.open(CACHE_NAME)');
    expect(serviceWorker).toContain('cache.match(path)');
    // The cache name carries a version, so a new build gets a new cache.
    expect(serviceWorker).toMatch(/const CACHE_NAME = `opensimlab-\$\{CACHE_VERSION\}`/);
  });

  it('Scenario: An update never interrupts a running session', () => {
    // No unconditional skipWaiting: the learner accepts the update explicitly.
    expect(serviceWorker).not.toMatch(/self\.skipWaiting\(\);?\s*\n\s*\}\)\(\)\);?\s*\n\}\);?\s*\n\s*self\.addEventListener\('activate'/);
    const installBlock = serviceWorker.slice(
      serviceWorker.indexOf("addEventListener('install'"),
      serviceWorker.indexOf("addEventListener('activate'"),
    );
    expect(installBlock, 'install calls skipWaiting, which would interrupt a session')
      .not.toContain('skipWaiting()');
    // It is called only in response to an explicit message from the page.
    expect(serviceWorker).toContain("event.data.type === 'skip-waiting'");
  });

  it('Scenario: Version activation is atomic', () => {
    const installBlock = serviceWorker.slice(
      serviceWorker.indexOf("addEventListener('install'"),
      serviceWorker.indexOf("addEventListener('activate'"),
    );
    // The new cache is fully populated during install, before it can activate.
    expect(installBlock).toContain('cache.addAll');
    // Activation retires only unpinned releases; a failed new install can remove
    // its own newly created cache, never the active snapshot.
    const activateBlock = serviceWorker.slice(serviceWorker.indexOf("addEventListener('activate'"));
    expect(activateBlock).toContain('caches.delete');
    expect(installBlock).toContain('if (!existed) await caches.delete(CACHE_NAME)');
    expect(installBlock).toContain('integrity: INTEGRITY[url]');
  });

  it('Scenario: A broken service worker can be escaped', async () => {
    const source = readFileSync(join(root, 'src/platform/offline/register.ts'), 'utf8');
    expect(source).toContain('MAX_FAILURES');
    expect(source).toContain('unregister()');
    // And it shows a diagnostic the learner can report.
    expect(source).toContain('Please report');
  });

  it('never fetches a foreign origin', () => {
    expect(serviceWorker).toContain('url.origin !== self.location.origin');
  });
});

describe('Requirement: Installable Progressive Web App', () => {
  it('supplies a manifest with a name, icons, theme colour and display mode', () => {
    expect(manifest.name).toBe('Open Sim Lab');
    expect(manifest.short_name.length).toBeLessThanOrEqual(12);
    expect(manifest.display).toBe('standalone');
    expect(manifest.theme_color).toMatch(/^#[0-9A-F]{6}$/i);
    expect(manifest.background_color).toMatch(/^#[0-9A-F]{6}$/i);
    // An icon set covering Android, iOS, Windows, macOS and ChromeOS install flows.
    const sizes = manifest.icons.map((icon) => icon.sizes);
    expect(sizes).toContain('192x192');
    expect(sizes).toContain('512x512');
    expect(manifest.icons.some((icon) => icon.purpose === 'maskable')).toBe(true);
  });

  it('Scenario: Installed app launches offline into the cockpit', () => {
    expect(manifest.start_url).toBe('/anesthesia');
  });

  it('uses only colours from the token module', () => {
    expect(manifest.theme_color).toBe('#06080B');
    expect(manifest.background_color).toBe('#0B0F14');
  });
});

describe('Requirement: Full Offline Operation After First Load', () => {
  it('Scenario: No runtime network dependency exists', () => {
    // A complete session runs with every network primitive removed. If the engine
    // reached the network anywhere, this would throw rather than complete.
    const forbidden = ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'sendBeacon'];
    const globalObject = globalThis as unknown as Record<string, unknown>;
    const saved: Record<string, unknown> = {};
    for (const name of forbidden) {
      saved[name] = globalObject[name];
      globalObject[name] = () => { throw new Error(`The engine attempted a network call via ${name}`); };
    }
    try {
      const engine = new AnesthesiaEngine({
        scenario: ROUTINE_INDUCTION, seed: 1, practiceRegion: 'GB',
      });
      engine.apply({ tick: 0, type: 'bolus', payload: { drugId: 'propofol', amount: 130, unit: 'mg' } });
      engine.apply({ tick: 0, type: 'ventilator', payload: { delivering: true, mode: 'volume-control' } });
      let last = engine.step();
      for (let i = 0; i < 3000; i += 1) last = engine.step();
      expect(last.state.meanArterialMmHg).toBeGreaterThan(0);
      expect(last.concentrations.length).toBeGreaterThan(0);
    } finally {
      for (const name of forbidden) globalObject[name] = saved[name];
    }
  });

  it('Scenario: Every scenario is playable offline on first load', async () => {
    // The scenario is bundled source, not a fetched document.
    const module = await import('@anesthesia/scenarios/routine-induction');
    expect(module.ROUTINE_INDUCTION.metadata.id).toBe('routine-induction');
    const source = readFileSync(join(root, 'src/modules/anesthesia/scenarios/routine-induction.ts'), 'utf8');
    expect(source).not.toContain('fetch(');
    expect(source).not.toContain('import(');
  });

  it('bundles every citation, so a learner can check a source with no signal', async () => {
    const { MODELS } = await import('@anesthesia/pharmacology/registry');
    for (const model of MODELS) {
      // The full citation, the locator, and a plain-language summary all render
      // from the bundle rather than being fetched.
      expect(model.citation.authors.length).toBeGreaterThan(3);
      expect(model.citation.journal.length).toBeGreaterThan(3);
      expect(model.citation.locator.length).toBeGreaterThan(10);
      expect(model.citation.summary.length).toBeGreaterThan(40);
    }
  });
});

describe('Requirement: Bounded Download Budget', () => {
  it('includes every specialty when selecting the largest scenario document', () => {
    const assets = [
      { path: 'anesthesia/scenario/routine-induction/index.html', rawBytes: 1000, brotliBytes: 100 },
      { path: 'endocrine-metabolic/scenario/dka-resolution-transition/index.html', rawBytes: 2000, brotliBytes: 200 },
      { path: 'endocrine-metabolic/index.html', rawBytes: 3000, brotliBytes: 300 },
    ];
    expect(largestCockpitDocument(assets)).toBe(assets[1]);
    expect(largestCockpitDocument([])).toBeUndefined();
  });

  it('declares the budgets the specification states', () => {
    expect(BUDGETS.interactive).toBe(1.625 * 1024 * 1024);
    expect(BUDGETS.fullBundle).toBe(8 * 1024 * 1024);
    // The landing route is budgeted separately and far more tightly.
    expect(BUDGETS.landing).toBe(150 * 1024);
    expect(BUDGETS.landing).toBeLessThan(BUDGETS.interactive);
  });

  it('follows static cockpit imports without charging unrelated lazy routes', () => {
    const buildManifest = {
      'index.html': {
        file: 'assets/index.js',
        imports: ['_shared.js'],
        dynamicImports: ['src/routes/DocumentRoute.tsx'],
        css: ['assets/index.css'],
      },
      '_shared.js': { file: 'assets/shared.js' },
      'src/routes/AnesthesiaRoute.tsx': {
        file: 'assets/cockpit.js',
        imports: ['_shared.js'],
        css: ['assets/cockpit.css'],
      },
      'src/routes/DocumentRoute.tsx': { file: 'assets/documents.js' },
    };

    expect([...manifestAssetPaths(
      buildManifest,
      ['index.html', 'src/routes/AnesthesiaRoute.tsx'],
    )].sort()).toEqual([
      'assets/cockpit.css',
      'assets/cockpit.js',
      'assets/index.css',
      'assets/index.js',
      'assets/shared.js',
    ]);
  });
});

describe('Requirement: Local Storage Is Small, Inspectable, And Erasable', () => {
  it('stores only preferences, the acknowledgement, and transcripts', async () => {
    const { LOCAL_DATA_ITEMS } = await import('@platform/offline/local-data');
    for (const item of LOCAL_DATA_ITEMS) {
      expect(['preference', 'acknowledgement', 'transcript', 'recommendation', 'history', 'notes', 'diagnostic'])
        .toContain(item.kind);
      expect(item.purpose.length).toBeGreaterThan(15);
    }
    // Every key the application writes is declared here, so the data panel can
    // list them by name, purpose and size.
    expect(LOCAL_DATA_ITEMS.length).toBeGreaterThan(3);
  });

  it('declares every key the source can write, so nothing is stored that the panel cannot show', async () => {
    const { LOCAL_DATA_ITEMS } = await import('@platform/offline/local-data');
    const source = execFileSync('git', ['ls-files', 'src'], { encoding: 'utf8' }).split('\n')
      .filter((path) => /\.tsx?$/.test(path) && path !== 'src/platform/offline/local-data.ts')
      .map((path) => readFileSync(join(process.cwd(), path), 'utf8')).join('\n');
    // These two name an exported file's format. They are never storage keys.
    const formats = ['opensimlab.transcript', 'opensimlab.event-log'];
    const literal = [...source.matchAll(/'(opensimlab\.[a-z-]+)'/g)].map((match) => match[1]!)
      .filter((key) => !formats.includes(key));
    const preferences = [...source.matchAll(/= useLocalPreference(?:<[^>]*>)?\(\s*(?:'([a-z-]+)'|([A-Z_]+))/g)]
      .map(([, name, constant]) => name
        ?? new RegExp(`const ${constant} = '([a-z-]+)'`).exec(source)?.[1] ?? `unresolved ${constant}`)
      .map((name) => `opensimlab.${name}`);
    expect(preferences.length).toBeGreaterThan(4);
    const declared = LOCAL_DATA_ITEMS.map((item) => item.key);
    expect([...new Set([...literal, ...preferences])].filter((key) => !declared.includes(key))).toEqual([]);
  });
});

describe('Scenario: The service worker is not registered for a crawler', () => {
  it('detects the common crawlers', () => {
    expect(isCrawler('Googlebot/2.1')).toBe(true);
    expect(isCrawler('Chrome/120')).toBe(false);
  });
});

describe('Requirement: Everything The Offline Claim Names Is Actually Precached', () => {
  // The front page says it "works offline once it has loaded, including every
  // scenario". An earlier manifest was built by scanning the shell's own script
  // tags, which by design do not include the lazily imported route chunks or the
  // solver worker — so the landing page worked offline and starting a simulation
  // did not. Runtime caching covered it only for a learner who had already
  // opened the simulator, which is the learner who did not need it.
  const sw = readFileSync(join(process.cwd(), 'dist/sw.js'), 'utf8');
  const precache = JSON.parse(/const PRECACHE = (\[[^\]]*\])/.exec(sw)?.[1] ?? '[]') as string[];

  it('stamps the exact bytes of every offline response with SHA-256 integrity', () => {
    const integrity = JSON.parse(/const INTEGRITY = (\{[^;]+\});/.exec(sw)?.[1] ?? '{}') as Record<string, string>;
    expect(Object.keys(integrity)).toEqual(precache);
    const entries: { url: string; bytes: Buffer }[] = [];
    for (const url of precache) {
      const path = url === '/' || url === '/index.html' ? 'index.html'
        : ROUTES.some((route) => route.path === url) ? `${url.slice(1)}/index.html` : url.slice(1);
      const bytes = readFileSync(join(root, 'dist', path));
      entries.push({ url, bytes });
      const expected = `sha256-${createHash('sha256').update(bytes).digest('base64')}`;
      expect(integrity[url], url).toBe(expected);
    }
    expect(/const CACHE_VERSION = '([^']+)'/.exec(sw)?.[1]).toBe(precacheVersion([
      ...entries, { url: '/sw.js', bytes: Buffer.from(serviceWorker) },
    ]));
  });

  it('Scenario: the solver worker is precached', () => {
    expect(precache.some((url) => url.includes('solver.worker'))).toBe(true);
  });

  it('Scenario: every built asset is precached but the named non-lesson ones', () => {
    const built = [
      ...readdirSync(join(process.cwd(), 'dist/assets')).map((file) => `/assets/${file}`),
      ...readdirSync(join(process.cwd(), 'dist/fonts')).map((file) => `/fonts/${file}`),
    ];
    for (const asset of built.filter((path) => !excludedFromFirstVisit(path))) {
      expect(precache, `${asset} is not precached`).toContain(asset);
    }
  });

  /**
   * The exception list is pinned, not merely filtered. The promise the precache
   * encodes is that every scenario works offline after a first visit, and the
   * only way that promise stays true is if each thing left out has to be argued
   * for in a diff. A new entry fails here until it is named with its reason.
   */
  it('Scenario: the first visit skips exactly the assets it is allowed to skip', () => {
    expect(FIRST_VISIT_PRECACHE_EXCLUSIONS.map((exclusion) => exclusion.chunk))
      .toEqual(['return-index.generated', 'FacilitatorGuideRoute', 'SandboxRoute', 'fluid.worker']);
    for (const exclusion of FIRST_VISIT_PRECACHE_EXCLUSIONS) {
      expect(exclusion.reason.length).toBeGreaterThan(80);
    }
    const built = readdirSync(join(process.cwd(), 'dist/assets')).map((file) => `/assets/${file}`);
    const skipped = built.filter((path) => excludedFromFirstVisit(path));
    // Each named chunk is built, and is left out of the first visit.
    expect(skipped).toHaveLength(FIRST_VISIT_PRECACHE_EXCLUSIONS.length);
    for (const asset of skipped) expect(precache).not.toContain(asset);
  });

  it('precaches every public machine-readable catalog artifact', () => {
    for (const artifact of PUBLIC_CATALOG_ARTIFACTS) expect(precache).toContain(artifact);
  });

  it('changes the cache version when bytes at a stable font URL change', () => {
    const before = precacheVersion([{ url: '/fonts/example.woff2', bytes: Buffer.from('first') }]);
    const after = precacheVersion([{ url: '/fonts/example.woff2', bytes: Buffer.from('second') }]);
    expect(after).not.toBe(before);
    expect(sw).not.toContain('__CACHE_VERSION__');
  });

  it('Scenario: every scenario briefing is precached', () => {
    const briefings = ROUTES
      .filter((route) => route.path.startsWith('/anesthesia/scenario/'))
      .map((route) => route.path);
    expect(briefings.length).toBeGreaterThanOrEqual(3);
    for (const path of briefings) expect(precache, `${path} is not precached`).toContain(path);
  });

  it('Scenario: the precache stays inside the offline bundle budget', () => {
    // Precaching everything is only reasonable while everything is small. What
    // decides whether a first offline install is bearable on a slow connection
    // is the number of bytes that cross the wire, so the binding budget is the
    // compressed one; every host this deploys to serves these assets encoded.
    //
    // Back to 2.00 MiB from the 2.25 the seventh oncology lesson forced, because the
    // reason it grew has been removed rather than accommodated. Every lesson's authored
    // prose used to ship TWICE here — once in solver.worker, which runs the simulation,
    // and once in the session bundle, because debrief/replay.ts constructed an
    // AnesthesiaEngine on the main thread to compute counterfactuals and the engine
    // imports every lesson model. The engine now exists in exactly one place: the
    // debrief and the instructor review page ask the worker to re-run an action list
    // over the `history-replay` message and measure what comes back. That took this
    // graph from 2.001 to 1.648 MiB, a 361.6 KB compressed saving, and the second
    // engine copy — 374.6 KB gz on its own — is gone from the build entirely.
    //
    // So a lesson now costs roughly its own size rather than double, and the 0.35 MiB
    // of headroom under this ceiling is worth about thirty-five of them rather than
    // the six it would have been. The next thing to measure if this binds again is the
    // one remaining engine copy, not another raise.
    //
    // It bound again, at 2.0030 MiB, and the engine copy turned out to be the wrong
    // place to look: the engine ships exactly once, in solver.worker, and the test
    // below pins that. What had quietly grown instead was a second copy of every
    // lesson's PROSE. Each demonstration module stored its beat narrations as string
    // literals that were verbatim copies of the corresponding tutor prompts, so the
    // cockpit bundle carried the same paragraphs twice. gzip does not rescue this:
    // measured, the demo copy costs its full 208 KB compressed even when concatenated
    // next to the tutor sources, because the two are far outside the 32 KB window.
    //
    // Fifty-two demonstration modules now ask the tutor for the narration instead of
    // storing it, which took AnesthesiaRoute from 599.5 to 541.9 KB gz and this graph
    // to 1.9467 MiB. Roughly 1.1 KB gz per converted lesson.
    //
    // Those fifty-two are the ones where every beat's stored narration was byte-identical
    // to a `${suggestion} ${because}` pair the tutor actually produces, checked by
    // equality rather than by a prefix. About thirty modules still hold a partial
    // duplicate — some of their beats match and some do not — worth an estimated 30 KB.
    // A blind conversion there would silently change what a learner is shown, so they
    // want doing one beat at a time against that lesson's own demonstration test. That
    // is where to look next, before any raise.
    //
    // 2026-09-03: that estimate is now spent, and the lever with it. Four more
    // batches converted 38 modules and 89 beats, each selected by matching a stored
    // narration byte-for-byte against a real prompt(id, urgent, suggestion, because)
    // argument pair and verified by that lesson's own demonstration and replay tests.
    // The scan now reports ZERO exact pairs across zero modules. A looser scan — does
    // the stored beat appear verbatim anywhere in its module's tutor source, which
    // would catch template-literal prompts and partial matches — also reports zero.
    // 253,669 bytes of narration remain stored across all demonstration modules and
    // none of it is a copy of anything: it is the `finished` beats and the bespoke
    // per-beat prose that was never a duplicate.
    //
    // Two further checks came back empty. The completion-evidence prose, which is the
    // largest text in the repository, is not in any precached asset — the catalog
    // build reads it and the browser never does. And no lesson sentence appears in
    // more than one precached chunk; the strings ship exactly once each.
    //
    // The last real saving was the opening beat: 195 modules each carried the same
    // 96-byte `Preparing the fictional patient…` literal, and hoisting it to
    // PREPARING_NARRATION in demo/demonstration.ts recovered 429 bytes gz. Small,
    // because the bundler was already deduping identical literals better than the
    // 32 KB-window argument above predicts — which is itself worth knowing before
    // anyone spends a day on a similar hoist.
    //
    // So the honest position for whoever reads this next: every mechanical lever we
    // know of in the demonstration prose is exhausted, and the graph sits within a few
    // kilobytes of the ceiling. The remaining choices are product ones — raise the
    // ceiling deliberately and say why here, or narrow what the offline claim promises
    // so that less has to be precached. Neither should happen quietly.
    //
    // Two corrections to the paragraph above, both learned by trying it. The first:
    // "the next lesson does not fit" was wrong. Extracting the 151 hand-copied tutor
    // panels and 84 watching notices in ActionCockpit.tsx into one component each
    // recovered 1,072 bytes gz, and the hemorrhagic-shock lesson then cost 2,114 bytes
    // gz marginal — against 3,683 for the same four files gzipped on their own. A
    // lesson's real cost in this bundle is well under half what measuring it in
    // isolation suggests, because it lands in a stream that already contains twenty-one
    // lessons written in the same voice. Measure the marginal cost before concluding
    // anything does not fit. The second: the JSX-extraction lever is small — 235 copies
    // bought 1 KB — so it is not worth repeating for the sake of bytes alone.
    //
    // Undifferentiated shock then fit too, at 1,610 bytes gz marginal, leaving 613.
    // Two lessons landed inside a headroom that had been written off as too small for
    // one, which is the whole argument for measuring rather than estimating. 613 bytes
    // looked like the end of it, and the paragraph here said the only choice left was
    // a product one: raise the ceiling, or narrow the offline claim.
    //
    // Neither was needed, because the measurement was wrong. Every line above says the
    // budget exists to count "the number of bytes that cross the wire" and then counted
    // gzip. The bytes that cross the wire are Brotli. Checked against the deployed site
    // rather than assumed:
    //
    //   curl -sI -H 'Accept-Encoding: br, gzip' https://opensimlab.com/ → content-encoding: br
    //   the same for /assets/index-*.js
    //
    // Cloudflare negotiates `br`, so does every other static host this build is
    // portable to, and every browser that speaks HTTPS has advertised it since 2016.
    // Measured over exactly the files below, the same graph is 2.0000 MiB gzip and
    // 1.5884 MiB Brotli. The ceiling was binding on 421 KB that no learner ever
    // downloaded.
    //
    // So the promise is unchanged — a first visit downloads under 2 MiB and then owns
    // every scenario offline — and the ceiling now measures it. Headroom is about
    // 420 KB, which at the 1.6–2.1 KB marginal cost the entries above measured is
    // room for roughly two hundred more lessons: the whole remaining catalog,
    // including the two emergency-medicine labs that still need engine cases and the
    // thirty-nine anesthesia labs that have not started.
    //
    // For whoever reads this next: this is not a licence to stop measuring. It moved
    // the constraint out of the way of the content, it did not remove it. The stored
    // ceiling below still fires on a data dump, and the marginal cost of a lesson is
    // still worth checking before assuming the next one is free.
    //
    // The first lesson measured against the corrected ceiling is PEA arrest, at 1,373
    // bytes Brotli marginal — 1,666,972 total, 430,180 left. Cheaper than the gzip
    // figures above, and not only because the encoding changed: this lesson adds no
    // engine code and no lesson-specific tray, because the scripted-arrest mechanics
    // were already there. It is the floor for what a lesson can cost, not the average.
    //
    // Persistent VF, its sibling on the same tray, then cost 1,316 bytes — 1,668,288
    // total, 428,864 left — and finished emergency medicine at twenty-five of
    // twenty-five. Two lessons for 2,689 bytes between them. The thirty-nine anesthesia
    // labs are what this headroom now exists for; if one of them needs engine code, the
    // marginal cost will be higher than either of these and worth remeasuring rather
    // than extrapolating from here.
    //
    // December 12, 2026: raised from 2.000 to 2.125 MiB (2,048 to 2,176 KB) by the
    // maintainer. Two hundred and fifty-six lessons and the knowledge layer had brought
    // the precache to 2,044.7 KB, about 3 KB short of the next piece of work: a
    // state-transition table for each of the 154 lessons the shared engine runs, about
    // 18 KB. The other way to make room was domain packs, which would have ended the
    // promise that one visit owns every module offline. The maintainer declined that
    // and chose to raise the ceiling instead. The 128 KB added covers those tables, the
    // blind-draw briefing and the facilitator pause points the open specs still need.
    // It is a raise, not a removal: the ceiling still fires, and anything that needs
    // more than this should be measured and argued for here again.
    const files = precache
      .filter((url) => url.startsWith('/assets/') || url.startsWith('/fonts/'))
      .map((url) => readFileSync(join(process.cwd(), 'dist', url)));
    const transferred = files.reduce((sum, body) => sum + brotliBytes(body), 0);
    // The ceiling lives in scripts/check-budgets.ts so `npm run budget` reports
    // it alongside the others; this test is still what enforces it.
    expect(transferred, `${(transferred / 1024 / 1024).toFixed(2)} MiB transferred (Brotli)`)
      .toBeLessThan(BUDGETS.precache);
    // A second, deliberately loose ceiling on the stored bytes. Compression
    // ratios hide a blob that inflates on disk, and Cache Storage holds the
    // decoded response, so an accidental data dump must still trip something.
    const stored = precache
      .filter((url) => url.startsWith('/assets/') || url.startsWith('/fonts/'))
      .reduce((sum, url) => sum + statSync(join(process.cwd(), 'dist', url)).size, 0);
    expect(stored, `${(stored / 1024 / 1024).toFixed(2)} MiB stored`)
      .toBeLessThan(16 * 1024 * 1024);
  });

  it('Scenario: the engine is precached once, not twice', () => {
    // The budget above is the symptom; this is the cause it was tripping on. Any
    // main-thread module that constructs an AnesthesiaEngine drags every lesson
    // model into a second bundle, and both bundles are precached, so every
    // lesson's authored prose is downloaded twice for offline use. That is what
    // the debrief used to do, and what pushed this graph past 2.00 MiB.
    //
    // The check is on the built output rather than on imports, because an
    // engine-free import that a bundler still resolves to the engine would pass a
    // source-level check and fail the learner on a slow connection. The marker is
    // a string literal that exists only in engine.ts, so it survives minification
    // and appears once per copy of the engine that ships.
    const marker = 'A supraglottic airway is in place. Removal or intubation through it is not modeled.';
    const carrying = precache
      .filter((url) => url.startsWith('/assets/'))
      .filter((url) => readFileSync(join(process.cwd(), 'dist', url), 'utf8').includes(marker));
    expect(carrying, `the engine ships in ${carrying.length} precached assets`).toHaveLength(1);
    expect(carrying[0]).toContain('solver.worker');
  });
});

describe('Requirement: An Explicit Update Is Actually Offered', () => {
  // The worker is cache-first with explicit update acceptance, so a new version
  // never interrupts a running session. That is only defensible if something
  // asks. The event was dispatched and nothing listened, so a returning learner
  // stayed on the build they first cached — and would report defects that were
  // already fixed, which for a project collecting tester reports is the worst
  // possible failure.
  const register = readFileSync(join(process.cwd(), 'src/platform/offline/register.ts'), 'utf8');
  const notice = readFileSync(join(process.cwd(), 'src/platform/offline/UpdateNotice.tsx'), 'utf8');
  const app = readFileSync(join(process.cwd(), 'src/routes/App.tsx'), 'utf8');

  it('Scenario: something listens for the update and offers it', () => {
    expect(register).toContain('UPDATE_READY_EVENT');
    expect(notice).toContain('addEventListener(UPDATE_READY_EVENT');
    expect(notice).toContain('acceptUpdate');
    expect(app).toContain('<UpdateNotice />');
  });

  it('Scenario: a version that installed before this page loaded is still offered', () => {
    // No `updatefound` fires for a worker that is already waiting, so the
    // registration is checked directly as well.
    expect(register).toMatch(/registration\.waiting && navigator\.serviceWorker\.controller/);
  });

  it('Scenario: the offer never takes the decision away', () => {
    // No automatic reload and no skipWaiting outside the learner's click.
    // The decline control is still there; its words now live in the catalog.
    expect(notice).toContain("onClick={update.dismiss}>{t('update.later')}");
    expect(readFileSync('src/platform/i18n/messages.ts', 'utf8')).toContain("'update.later': { class: 'interface', text: 'Not now' }");
    expect(register).not.toMatch(/skipWaiting\(\)/);
  });
});
