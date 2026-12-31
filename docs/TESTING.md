# Verification plan

These are planned acceptance checks for the GitHub garden. Record each result as passed, failed or unverified with revision, environment and evidence. Existing prototype checks cannot establish garden readiness.

## P4.2 + P5.1 evidence · 2026-12-30

- Through 1e278c7, typecheck, 66 unit tests, standalone Oxlint across 41 files and production build passed. The lazy Three chunk still triggers a size warning.
- Chromium with SwiftShader passed garden interaction, Enter search, inventory changes, persistence, focus, context recovery and Low DPR retention through refresh to 1,000 repositories (55 calls, 479,972 triangles at 0.85 DPR). The disabled-WebGL browser flow also passed. Captures include 1, 8, 9 and 100 repository fixtures plus 32 real public repositories for Chandansaha2005.
- Nine mature species, 1280 × 800, reduced motion, single renderer samples in calls / triangles. Baseline 62 / 547,820. Low 54 / 175,117. Medium and initial Auto 75 / 406,617. High 75 / 558,314. Shadow refresh and framing affect samples. These are workload observations, not frame-rate benchmarks.
- Wildlife motion capture at 620 × 560 Low recorded 28 animation callbacks in 12.08 s under concurrent software rendering. Physical phone and laptop frame times, touch gestures, thermals and sustained Auto transitions remain unverified.

## P3 + P4.1 evidence · 2026-12-30

- TypeScript, 62 Vitest tests, standalone Oxlint (37 files, no diagnostics) and production build passed. Vite warns about the lazy Three.js chunk at 947.07 kB minified and 248.44 kB gzip.
- With the production preview on port 4173, run `python tests/garden_browser.py` and `python tests/github_browser.py`. Both use controlled public API responses. The former uses Chromium SwiftShader with reduced motion at 800×500. It passed picking, drag suppression, orbit, pan, zoom, focus, stage and star refresh, reload, slot retention, expansion to 1,000 repositories, empty inventory, WebGL context loss and retry. The latter disables WebGL and checks profile and storage recovery.
- Prior to ground-cell tuning, live Chromium checks on production preview resolved 8 repositories for octocat and 32 for Chandansaha2005, including all default-branch counts. Desktop and mobile captures used 1280×800 and 390×844 viewports. Final art checks used a controlled nine-species fixture.
- A headless software-rendered Chromium sample with motion enabled at 390×844 delivered seven animation callbacks over 12.07 seconds with DPR reduced to 0.8. This was slow, with concurrent checks on the cloud CPU. Reduced motion renders on demand. The 1,000-item test demonstrates reachability and storage, not smooth navigation. Physical GPU performance and deployed-host behavior remain unverified.
- Check dense crowns for occlusion, LOD changes when panning and touch gestures on target phones. Selection uses approximate crown and trunk bounds. No claim of pixel-perfect picking.

## P2 evidence · 2026-12-30

- `npm run typecheck`, `npm test` (46 tests), and `npm run build` passed. No lint script exists. Standalone `npx --yes oxlint@1.100.0 -f json src vite.config.ts vitest.config.ts` found zero diagnostics across 28 files. No project dependencies changed.
- Run `npm run preview -- --host 127.0.0.1 --port 4173 --strictPort` and `python tests/github_browser.py` with Playwright and Chromium installed. This passed using intercepted GitHub fixtures and real IndexedDB. Coverage includes invalid input, 404, pagination, verified one and zero, cached counts, failed page two, refresh, reload, search, profile switching, cancellation and GitHub offline. Checked horizontal fit at seven viewport sizes from 320×568 to 1440×900 including landscape.
- Live Chromium against the production preview reached GitHub over HTTPS outside the restricted sandbox. The sandbox browser rejected the certificate. Ten GETs returned 200 for `octocat` (ID 583231), one owner page and eight history requests. All eight histories resolved. Reload displayed Cached. A separate small-history check of `octocat/Hello-World` confirmed three commits including a merge. Both one-commit repositories returned last page 1 with a parentless tip. Pagination across multiple inventory pages and quota exhaustion were simulated.
- Unverified cases include deployed-host access, offline cold launch, multi-tab contention and physical devices. Upcoming world checks below remain planned.

## Data integrity

- Test username changes, unknown users, valid empty profiles, organizations outside scope, forks, archives, null language, duplicate and reordered pages, repository rename and owner transfer. A canceled or late response must not overwrite another profile.
- Exercise timeouts, 403/429 limits, retry headers, 5xx, malformed records, partial pagination, offline startup, 304 revalidation, cache expiry and failed IndexedDB writes. Preserve the last good baseline and slots. A missing page must never cause deletion or a burst of fake arrivals.
- Validate default-branch counts against small known histories with merges, multiple authors, forks and unmerged branches. Test empty history, unavailable history, missing pagination links, branch changes and force pushes. Confirm unknown never becomes zero and default-branch totals never claim personal authorship.
- Exercise incremental refresh, two identical syncs, new repositories, star gains and losses, and large deltas. Animate each supported change once. Verify Live, Cached, Incomplete and Demo labels on screen and in any export. No claims about unobserved local Git events.
- Verify public-only sharing. Test private names, coordinates, image layers, URLs, logs, caches and credentials for leakage. Verify rights and credits for every distributed asset.

## Visual and interaction checks

- For every [stage boundary](PRODUCT.md) test the value below, at and above it where valid. Compare zero, unknown and very large counts. Verify deterministic ID variation, structural growth, fruit caps and archive dormancy. At equal maturity, distinguish species by silhouette even in grayscale.
- Compare 0, 1, 10, 100 and 1,000 synthetic repositories in isolated fixtures. Check a single canvas, stable placements after reload and insertion, path clearance, mature crown overlap, terrain seams, LOD transitions and focus selection through culling.
- Inspect real screenshots at 360×800, 390×844, 430×932, 768×1024, 1440×900 and short landscape. Also cover widths 320, 375, 414 and 1024. Check camera framing, keyboard and safe areas, contrast, text overflow, touch targets, focus restoration, pan, orbit, pinch, wheel, reset and sheet gesture conflicts.
- Review saturated harmonious colour, textured bark and terrain, foliage density, contact shadows, depth and readability at noon, twilight and in rain. Verify the interface stays quiet. Inspect wind, wildlife, falling leaves, weather, water if present and reduced motion. Compare each available quality preset.
- Walk through public lookup → exploration → focus → refresh → cached recovery. Verify links, honest errors and usable alternatives on WebGL denial and context loss. Check optional share preview and cancellation.

## Measurement and release

For Low, Medium, High and Auto where available, record device, GPU, browser, viewport, DPR, tree count and camera route. Measure cold start, network requests, frame times including slow frames, draw calls, triangles, texture and memory use. Repeat focus, refresh, sector travel, hide/resume and profile changes. Check disposal, particle bounds, shadow cost, preset stability and thermal slowdown. Separate software WebGL results from physical-device measurements. No unmeasured FPS or quality claims.

Run typecheck, applicable tests and production build. Check the deployed URL on another device using [DEPLOYMENT](DEPLOYMENT.md).

## Historical baseline

The P1.6 working copy used `npm run typecheck`, `npm test`, `npm run build` and a Python Playwright check at `tests/money_browser.py` against `npm run preview -- --host 127.0.0.1 --port 4173 --strictPort`. That check disabled WebGL and covered only the previous interface. It is outside the PIVOT-01 documentation commit.

### P6 workload capture

Use the development server or a local `npm run build -- --mode diagnostics` preview. Inspect `document.querySelector('canvas').dataset.render` after two seconds for quality, FPS, mean frame milliseconds, calls, triangles, DPR and resource counts. Demand rendering reports null frame timing. Run the normal production build again before packaging. Auto requires four consecutive fast windows before promoting a tier.

## Final handover verification · 2026-12-31 (`0c83cf3`, local Chrome 159 SwiftShader)

- **Static checks:** `npm run typecheck` passed; `npm test` passed (`5` files, `68/68` tests); `npx --yes oxlint@1.100.0 -f json src vite.config.ts vitest.config.ts` reported `0` diagnostics across `47` files (`96` rules); `npm run build` succeeded (`three` chunk `947.11 kB` min / `248.46 kB` gzip, `World` `45.88 kB` min, `index` `248.36 kB` min, `data` `192.25 kB` min, `ginkgo.webp` `439.02 kB`). `dist/` contains zero `Gatur-Black` or `__local-fonts` strings. Diagnostics gating confirmed `dataset.render` appears once in `--mode diagnostics` and zero times in production `dist/`.
- **Browser regression:** `tests/github_browser.py` (disabled WebGL) and `tests/garden_browser.py` (SwiftShader WebGL, reduced motion, `800×500`) both passed after fixing `camera.updateMatrixWorld()` on reduced-motion camera snaps. Coverage includes adjacent tree picking, share URL (`/?garden=Orchard`), orbit/pan/zoom, Enter search, refresh, reload Cached, Low DPR at `1,000` repositories, empty inventory, WebGL context loss and Retry 3D.
- **Demo, sharing & export:** Confirmed `0` calls to `api.github.com` in Demo mode, `?demo=1` link inside Share dialog, and exported `ROOTED-Demo.png` (`1,835,457` bytes) showing the rendered Golden hour garden, `Demo · Simulated activity` label and tagline. Native OS sharing (`navigator.share`) remains **unverified** (requires a supported physical device in HTTPS).
- **Live public GitHub check:** `/?garden=Chandansaha2005` resolved live over HTTPS after quota reset (`20` HTTP `200` responses, `32` public repositories discovered, labeled `Live · Incomplete` with quota conservation warning; reload displayed `Cached · Incomplete` with all `32` plants retained).
- **Visual & responsive captures:** Inspected desktop (`1440×900`, `1280×800`), short landscape (`740×360`), mobile (`390×844`, `360×800`, both with zero horizontal overflow), focus panel, side/bottom sheets, pond/bridge close-up, all four lighting presets, Low/High quality, fixtures (`1`, `9`, `32`, `100` repos) and live `Chandansaha2005`.
- **Console observation:** Zero page errors. One upstream warning in R3F (`THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.`).
- **Diagnostics workload (`1280×800`, reduced motion / demand rendering, software SwiftShader — NOT physical FPS benchmarks):**

| Fixture | Quality | Calls | Triangles | Geometries | Textures | DPR |
|---|---|---:|---:|---:|---:|---:|
| Demo (9 repos) | Low | 64 | 266,935 | 41 | 12 | 0.85 |
| Demo (9 repos) | Medium | 82 | 622,311 | 38 | 11 | 1.0 |
| Demo (9 repos) | High | 85 | 864,724 | 38 | 13 | 1.0 |
| Orchard32 (32 repos) | Low | 79 | 237,360 | 52 | 10 | 0.85 |
| Orchard32 (32 repos) | Medium | 105 | 577,263 | 55 | 12 | 1.0 |
| Orchard32 (32 repos) | High | 90 | 1,021,464 | 39 | 13 | 1.0 |

- **Unverified / owner-side:** Physical laptop (Intel i5-1135G7 / 8 GB RAM) and physical mobile GPU frame rates, sustained Auto tier promotion/demotion under motion, touch pinch/pan ergonomics, native OS share sheet, and the deployed public Embarko HTTPS URL.

P7 diagnostics builds include canvas data-guide (idle, travel or observe) and population counters in data-render. Low limits companion updates to about 20 Hz beyond 32 world units. Run tests/environment_browser.py against preview with ROOTED_CAPTURES set to an external directory for responsive evidence.

## P7 regression · 2026-12-31

- TypeScript, 80 Vitest tests, standalone Oxlint (96 rules) and production build passed. The 947 kB minified Three.js chunk still triggers the size warning.
- With production preview on port 4173 run `python tests/github_browser.py`, `python tests/garden_browser.py` and `python tests/environment_browser.py` with Chromium and Playwright. All passed, including disabled WebGL, offline persistence, selection, share links, context recovery, 1,000 repositories, demo isolation, settings at 360/390/430/768/1440 and PNG export. Set ROOTED_CAPTURES to save UI screenshots.
- Separate Chromium checks resolved 32 public repositories for Chandansaha2005 (34 HTTP 200 responses), saw the Gardener travel to Sunroom, observe and resume idle on Escape, and confirmed birdsong playback, loop flag, daytime continuity and mute. The night transition and cue sequence use tests with mocks. A full loop seam, physical speakers, Safari, native share and device frame rates are unverified.
- For comparison build in diagnostics mode and read canvas data-render after settling on the default nine-tree demo at Dusk, 1280 × 800, Chromium SwiftShader, reduced motion. These are frame workload samples. The moving Low focus run sampled 0.9 fps under software rendering with concurrent tests. Do not extrapolate that sample to device performance.

| Quality | Calls before → P7 | Triangles before → P7 |
|---|---:|---:|
| Low | 64 → 77 | 239,532 → 249,396 |
| Medium and Auto | 82 → 100 | 622,311 → 635,337 |
| High | 85 → 108 | 864,724 → 880,912 |

Baseline was 9dd3eee. Auto resolved to Medium. The comparison preceded the empty-light guard which leaves population counts unchanged. After that fix Low Dawn at 390 × 844 rendered 1, 32 and 100 fixture repositories in 38, 77 and 78 calls respectively without the console error. The 100-repository profile correctly indicated pending history.

## P8 REST request audit

Captured fetch calls with deterministic public-user fixtures, one default-branch root per repository, 100 records/page, no quota headers. Baseline 8874fcd fetched the same history again on every refresh. The 40-request ceiling applied per run, independent of prior runs.

| Repositories | Baseline first / refresh | P8 first / second / third manual pass |
|---|---|---|
| 1 | 3 / 3 | 3 / 2 / 2 |
| 9 | 11 / 11 | 11 / 2 / 2 |
| 32 | 34 / 34 | 34 / 2 / 2 |
| 100 | 42 / 42 | 42 / 42 / 22 |
| 1,000 | 51 / 51 | 51 / 51 / 51 |

Manual passes include discovery. Automatic continuation reuses the recent inventory. Large profiles still pay per unverified branch. Never confuse a capped pass with complete history coverage. Mock quota headers for throttling tests.

The P8 gateway fixture covers stripped fields, conditional 304, negative and inventory expiry, changed push time, worker throttling, denied queries, public visibility, missing and invalid credentials and two independent lookups. A cold single-repository garden cost three upstream calls and a second independent warm lookup cost zero. With direct mode both cold sessions cost three. Both builds were scanned for a synthetic secret and the server variable name. No real credential, Vercel CDN or live GraphQL quota was used.

## P9 local production checks

Run tests/recovery_browser.py for a synthetic 429 and profile cancellation. Run tests/release_browser.py for media playback, time controls and offline demo. Set ROOTED_URL to a verified deployment origin ending in / for browser checks, and ROOTED_CAPTURES to an existing directory for captures. The synthetic GitHub cases intercept direct requests. Use the server fixtures for gateway mode.

The local build loaded 32 public repositories for Chandansaha2005 with 34 HTTP 200 responses, refreshed with two, then reopened all 32 offline in Chromium. The timed mock completed only the missing count after Retry-After. All five recordings played in a Chromium demo session. Mobile Safari, OS integration, full audio loop boundaries and hosted behavior remain unverified.

The P9 diagnostic run reached travel, observation and idle after Escape for Sunroom. The UI suite passed at 360, 390, 430, 768 and 1440 CSS pixels including PNG export. The garden suite passed through 1,000 repositories and context recovery. The extracted source archive built using the existing installed dependencies. Source, static and review archives passed ZIP integrity checks. No Embarko smoke tests have run.
