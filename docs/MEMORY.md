# ROOTED. — P9 release candidate · 2026-12-31

Continue from verified `origin/work`. P7 builds on `9dd3eee`. Use [Testing](TESTING.md) for current measurements and [Deployment](DEPLOYMENT.md) for outstanding gates. Earlier phase notes below describe prior checkpoints. All five recordings are present as of 8874fcd. The owner confirmed public distribution rights. The P8 direct client is the portable default. Only use the optional same-origin function on a supported host. Embarko access is blocked in this workspace. Verify portal requirements before uploading. No deployment or main merge.

Work continues on `work` in Chandansaha2005/Rooted. Preserve PIVOT-01 `57f393c`, P1.6 `dfbbe65`, P2 `6c2c2d9` and the P4.1 checkpoint `ae34a3c`. Keep local checkpoints and push verified milestones to that branch without rewriting history.

## Working experience

Enter a public user login to explore the shared garden. Tap a crown or use **Find a tree**, press Enter on a search or expand a repository and choose **Focus tree**. Drag to orbit, right-drag or use two fingers to pan, scroll or pinch to zoom. Close focus to return to overview. Select the profile to refresh or switch accounts. The list also works without WebGL.

- P2 supplies the public inventory, per-branch history evidence and quota-aware refresh. No privileged credentials. Incomplete discovery preserves older results. Use the separate Dexie garden database. Keep the pre-pivot financial store isolated.
- `src/engine/garden` derives seven growth stages, nine species, age, dormancy and bounded fruit. Unknown history is a closed silver bud. A confirmed zero is a seed. Cached counts retain their dated stage.
- `gardenDb.ts` saves the versioned layout with each inventory. Reserve unavailable IDs. Never use display names, seeds or array indices for identity.
- `src/three/garden` builds a single R3F world. Tapered limbs, folded leaves, bark grain, terrain and foliage are procedural. Nearby plants have detailed crowns, distant plants use shared silhouettes. Ground cover stays fixed in reusable world cells. Wind, focus and bounded sync cues respect reduced motion.
- See [testing](TESTING.md) for automated checks and live evidence. Public octocat and Chandansaha2005 both loaded in Chromium. Physical mobile performance, hosting and challenge submission remain unverified.

## P4.2 and P5.1

- Graphics settings persist Auto, Low, Medium or High per origin. The Canvas owns DPR. Preserve slots when moving between tiers. Search provides an alternative to approximate picking and the focus camera checks nearby crowns.
- Butterflies visit flowers and birds land near the trail. See `flight.ts` for independent phase clocks and `life.ts` for the bounded instanced habitat. Keep these separate from repository evidence.
- Sync reveals use the previous verified tip, first confirmed nonempty history, newly listed IDs or positive star deltas. The direct parent rule intentionally skips ambiguous lineage. Avoid replaying past events on launch.
- Recovered baseline and new screenshots are under `/workspace/P5` outside Git. See [testing](TESTING.md) for software rendering results. Real mobile GPU validation, occlusion in very dense gardens, deployment and challenge submission remain open.

## Next

**Release rehearsal.** Test a production build on a physical phone and laptop. Confirm touch focus and tier stability using the public 32-project profile, measure animation frame times and check hosting, font notices and Embarko requirements before deploying. The supplied deadline is 31 December 2026, 23:59 IST.

## P5.2 and P6 checkpoints

- P6 static candidate includes a branded card and font notices. Splitting Fiber left a 927 kB lazy chunk, so keep the original lazy bundle. Hosting remains unverified.

- P5.2 replaces repeating terrain and conifers with layered noise, shaded ridges, clustered broadleaves, flower colonies and soft PCF lighting. Existing horizontal slots are unchanged.

- P5.2 uses a generated foliage atlas, warm edge light, bark bump and wind, plus up to 38 lateral segments per detailed plant. Nine distinct blade shapes and reveal tests pass.

- P6 adds a quota-independent nine-species demo and responsive repository and focus sheets. Chromium verified zero demo API calls, no demo links and clean reload.

- P6 supports public and demo query links, clipboard, native share when available and branded PNG export. Chromium verified direct loading, invalid routes, demo isolation, copying and export. Native OS sharing remains unverified.

- P6 adds frame time and quality diagnostics only to development and diagnostic builds. Auto promotion now requires four fast intervals. Verified 67 tests and production exclusion.

- P5.2 adds an instanced timber bridge, pond basin, transparent ripples, shore stones, lily pads and bounded koi. Verified 68 tests including planting clearance for 100 profiles.

- P5.2 adds persisted light presets, High pond-floor caustics, sky tint, bridge light and banking wildlife. Captured morning, daylight, golden hour and night. The animation clock respects reduced motion.

- After the live capture showed polygon fans at distance, replaced them with cached species sprays. Verified the new 32-project fixture, type checking, 68 tests, lint and build.

- Updated the Chromium picking regression for the lower camera. The run selected both Golden Ginkgo and Cherry Blossom and verified the Orchard share URL before refresh.

## Recovery & polish checkpoints (2026-12-30/31)

- Recovered `work` at `02c613a` (matching `origin/work`; `main`/`testing` at `afe0f0d` is PR #2 merging `02c613a` with identical tree). Fixed pitch-black Seed/Unknown buds (`grove.ts`), missing koi vertex colors (`pond.ts`), neon orange bridge emissive (`pond.ts`), boulders spawning in the bridge entrance (`landscape.ts`), reduced-motion camera matrix snap race after `Escape` (`World.tsx`), selection ring elevation (`World.tsx`), PNG export status caption & tagline (`Share.tsx`, `App.tsx`) and cramped `h2` tracking (`connect.css`). Verified typecheck, 68 tests, production build, `github_browser.py` and `garden_browser.py` (including 1,000-repo Low DPR and WebGL context recovery).
- Added procedural sky dome shader with horizon haze, sun/moon glow and twinkling Nighttime stars plus bounded dusk/night fireflies (`sky.ts`). Enabled ACES Filmic tone mapping with calibrated exposure across Morning, Daytime, Golden hour and Nighttime (`light.ts`, `World.tsx`). Added vertex-shaded atmosphere-tinted clouds (`life.ts`), two sculpted Japanese stone lanterns (`toro`), stepping stones and bronze post finials (`pond.ts`), and dual warm lantern lights at Nighttime. Verified build, 68 tests, zero page errors, zero demo API calls, crisp koi colors and Nighttime bridge lighting in Chromium.
- Refined rolling alpine ridges, three varied broadleaf/soft-tiered cedar woodland silhouettes with upward-biased canopy normals, and 4-blade grass tufts (`landscape.ts`); seated buttress roots deeper, softened/densified Cherry Blossom petals, and refined golden fruits to warm gold tucked closer to branches (`botany.ts`, `grove.ts`); added bump-mapped pebble shore stones, subtle shoreline foam and tightened High caustic depth threshold (`pond.ts`, `landscape.ts`); added clamped description and `(all authors)` branch attribution in focus panel (`App.tsx`, `garden.css`).
- Latest verified checkpoint: `0c83cf3` (plus this docs checkpoint). All automated checks passed: `typecheck`, 68/68 unit tests, `oxlint@1.100.0` (47 files, 0 diagnostics), production build, zero font leaks, diagnostics gating (`dataset.render` 1 in diagnostics / 0 in prod), `github_browser.py`, `garden_browser.py` (including 1,000-repo Low DPR and WebGL context recovery), zero GitHub calls in demo mode, PNG export (`ROOTED-Demo.png`), responsive viewports (`1440×900`, `1280×800`, `740×360`, `390×844`, `360×800`), fixtures (`1`, `9`, `32`, `100`), and live `Chandansaha2005` lookup (`32` repos, `20` `200 OK` calls, `Live · Incomplete` -> `Cached · Incomplete` on reload). See [TESTING](TESTING.md) for measured calls/triangles and [DEPLOYMENT](DEPLOYMENT.md) for Embarko upload steps. Remaining owner actions: deploy source folder (excluding `font/`, `node_modules/`, `.git/`, `.env`) to Embarko, claim retention, test on physical phone + laptop, record 40s–3m demo video and submit with `#DeployWithEmbarko` before `2026-12-31 23:59 IST`.

- P7.1 adds persistent sound and volume, gesture unlock, pause and cleanup. Chromium mobile emulation verified the looping bird stream, continuity and mute. Tree cycle tests pass. Night and tree recordings and license evidence remain outstanding.

- P7.2 uses minute boundaries and visibility restore, persists overrides and interpolates sky, fog and sunlight in the existing canvas. Controlled boundary and legacy preference tests pass.

- P7.3 coordinates flight and night-only motes with the local environment. Bounded light pools and inactive position tests passed alongside the 74-test suite.

- P7.4 adds one original procedural child per profile with a backpack, animated breathing, head and paired joints. Safe bridge spawns and idle grounding verified. Navigation follows in the next checkpoint.

- P7.4 selection waits for the camera then routes the child toward a validated trunk approach. A retargeting regression caught a bridge corner shortcut. Finer clearance sampling passed the 76-test suite.

- Dusk adds one to three original squirrels. They stop outside Dusk and share navigation clearance. The seeded 21-second movement test passed across all tiers. 77 tests passed.

- P7.5 preserves saved slots and the central nine, adding bounded offsets for new outer sites. 78 tests pass including deterministic growth to 1000 slots, path clearance and legacy coordinates.

- P7.6 unifies controls, groups refresh with profile and stacks narrow PNG captions. Chromium passed 360, 390, 430, 768 and 1440 width checks, preference persistence, demo isolation and export.

- P7.7 adds one slope-aware contact batch for all actors and fixes reversed GLSL smoothstep edges. All 79 tests pass including deck contact position and instance bounds.

- P7 audio regression verifies one stream, delayed night switch using a mock, visibility and disposal. Empty taps no longer advance tree cues. The real night and interaction clips remain unavailable.

- P7.8 throttles distant Low actors, reuses scratch vectors and adds development-only population and guide counters. TypeScript, lint, 80 tests and production build passed.

- P7 regression • Fixed a Three.js console error on Low by attaching only allocated firefly lights. Added error assertions across all three budgets. 80 tests, Oxlint and production build passed.

- P7 handover • GitHub, garden and settings Chromium suites passed. Live profile returned 32 repositories. See TESTING for before and after samples. Four recordings, audio rights, physical-device tests and deployment remain outstanding.

- P8.1 · Based on 8874fcd with all five owner-cleared recordings. Warm 32-repository refresh fell from 34 to 2 calls. Added quota timers, checkpoints and cached-first switching. 83 tests, build, lint and Chromium connection regression passed.

- P8.2 · Optional same-origin Node function and static fallback passed 90 tests, lint and both client builds. Synthetic credential scan passed. REST retained pending GraphQL parity. No live token configured.

- P9.1 · Initial JS reduced from about 1.4 MB to 458 kB. Local build, 90 unit tests, lint, typecheck and five Chromium suites passed including offline reload and the five cleared MP3s. Deployment paused by owner.

- P9.2 · Prepared source, static and screenshot archives and docs/SUBMISSION.md. Extracted source built using workspace dependencies. Gardener reached observation and returned to idle. Deployment and submission remain paused. Confirm official platform rules before proceeding.
