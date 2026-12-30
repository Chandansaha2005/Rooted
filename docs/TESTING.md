# Verification plan

These are planned acceptance checks for the GitHub garden. Record each result as passed, failed or unverified with revision, environment and evidence. Existing prototype checks cannot establish garden readiness.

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
