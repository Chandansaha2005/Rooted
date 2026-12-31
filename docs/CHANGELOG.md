# Changelog

## 2026-12-30 — P4.2 and P5.1
- Established mandatory verified Git checkpoints on work. Preserved `ae34a3c`.
- Added Auto, Low, Medium and High modes with persistent DPR budgets. Refined search, overlap selection, focus angles and single-tree framing.
- Refined trail blending, grain, lighting, fruit highlights and mushroom colonies. Added seeded butterfly and bird behavior, airborne foliage and moving clouds.
- Added bounded germination, growth, milestone and fruit cues for comparable observations. Added camera, flight, growth, graphics and sync regression coverage.

## 2026-12-30 — P3 + P4.1 · Interactive garden
- Preserved the recovered implementation at `78c860e` on `work`. Added seven growth stages, nine botanical species, star fruit, age, archive dormancy and explicit pending and cached history.
- Integrated persistent placement, continuous textured terrain, wind, vegetation, orbit controls, picking, focused details, refresh cues and an accessible repository fallback.
- Anchored ground cover to nine adjacent cells sharing GPU assets. Retain overlapping cells on pan, release retired instance buffers and attach fruit to stems.
- Added deterministic geometry, placement and disposal tests and Chromium coverage for interaction, refresh, large inventories and WebGL recovery.

## 2026-12-30 — P2.1 and P2.2 · GitHub connection
- Preserved the approved PIVOT-01 checkpoint `57f393c` and saved P1.6 separately at `dfbbe65`. Replaced the financial entry flow with public username lookup, a searchable repository collection, progress, cancellation, refresh and profile switching.
- Added validated public inventory, stable seeds, per-branch commit observations, quota-aware scheduling, incremental comparisons and isolated persistent snapshots. Retained the legacy database and rendering modules.
- Added an original generated ginkgo cover, a custom leaf icon, REST fixtures and Chromium checks. Verified octocat live and tested recovery after partial discovery, offline refresh and reload. See [testing](TESTING.md).

## 2026-12-30 — PIVOT-01 documentation review
- Realigned AGENTS, README and all ten project documents around a GitHub-only garden. Incorporated the art amendment, revised P2–P6, proposed data and rendering contracts, and updated verification and Embarko release plans.
- Recorded D16–D18 and marked superseded choices. Preserved prior entries and the P1.6 working copy. No garden implementation, dependency changes or deployment.

## Historical development record

The entries below describe earlier work. References to future phases and previous handoffs in those entries are historical. Follow the current ROADMAP and MEMORY.

## 2026-12-30 — P1.6 Money Tree stabilization
- Preserved timestamp precision and persisted entry order for tied transactions. Legacy v1 entries remain readable.
- Tightened INR and date handling. Serialized local writes before publishing changes and kept forms available for retry.
- Moved milestone feedback into the scene, added short-screen landscape controls, fitted the camera to the crown and plinth, and corrected soil normals.
- Added money, store and Chromium regression coverage. See MEMORY for verification and remaining limits.

## 2026-12-30 — P1.5 handover and verification
- Updated README, ROADMAP, DESIGN_SYSTEM and MEMORY to reflect the working Money Tree, setup commands, font fallback and verification gaps at `bd00472`. No application changes.
- Clean install, typecheck, 10 Vitest tests and production build passed. Reviewed five target sizes, seven stages, camera controls, ledger persistence and WebGL fallback in Chromium. No lint script.
- Reproduced same-minute milestone loss, unsaved balance changes, malformed amount acceptance, landscape controls offscreen and scene clipping. See MEMORY before P2.

## 2026-12-30 — P1 Money Tree vertical slice (implementation & automated verification)
- Added `.gitignore` excluding `font/`, `node_modules/`, `dist/`; untracked `font/Gatur-Black.*` from Git HEAD while keeping files on disk (`6ae12b9`). Noted historical commit `0a9af28` still contains `font/`.
- Scaffolded React 19, strict TypeScript, Vite 8, Tailwind v4, Three.js, React Three Fiber v9, Drei v10, Zustand, Dexie, Zod, Lucide, Vitest, `@fontsource/inter`, and `@fontsource/archivo-black`.
- Switched `GATUR Black` loading to a dev-only Vite middleware plugin (`/__local-fonts/Gatur-Black.woff2` + `.woff`, fail-closed 404) so production builds cleanly bundle OFL `Archivo Black` and `Inter` with zero proprietary font leakage.
- Implemented integer-paise INR Money growth engine (`src/engine/growth/moneyGrowth.ts`), Zod schemas (`src/types/schemas.ts`), INR parser/formatter (`src/utils/format.ts`), Dexie storage repository (`src/services/storage/rootedDb.ts`), and Zustand store (`src/store/useRootedStore.ts`).
- Built sculptural 7-stage Golden Ginkgo 3D scene (`src/three/`) with tapered curved branches/roots, cupped notched fan leaves, pre-allocated `InstancedMesh` pools, ceramic plinth, soil mound, moss/stones/grass/fallen leaves/buds, watering droplet arcs, ripple ring, milestone bursts, mood lighting, soft shadows, constrained `OrbitControls`, and WebGL fallback.
- Built mobile-first UI and desktop editorial rail (`src/App.tsx`, `src/components/ui/BottomSheet.tsx`, `src/features/money/{PlantWelcome,ActivitySheet,JourneySheet,SettingsSheet}.tsx`).
- Fixed INR formatting trailing zero (`₹0.30`, `−₹200.50`), strict TS import/override/Vite 8 `manualChunks` errors, fixed-capacity `InstancedMesh` buffers across stage transitions, and middleware 404 fail-closed handling.
- Verification: `typecheck` passed, `vitest run` 10/10 passed, `vite build` succeeded, `dist/` leak check found zero `Gatur-Black` references, dev server served `Gatur-Black.woff2` (18,604 B). Live Chrome DevTools QA blocked (`DevToolsActivePort` missing — remote debugging not enabled).

## 2026-12-30 — P0 inspection & local font configuration
- Inspected repository layout, runtime versions (Node `v24.13.0`, npm `11.6.2`, Git `2.48.1.windows.1`, Python `3.12.3`), and `font/Gatur-Black.*` binary headers/metadata (`Gatur Black`, weight 900, designer Tatiana Yunina, `Copyright missing`, no license file).
- Confirmed via `git status` that repository is not yet a git repository and `package.json` has no dependencies/scripts (`"type": "commonjs"`).
- Added `src/styles/fonts.css` configuring `@font-face` for `"GATUR Black"` (`Gatur-Black.woff2` primary, `Gatur-Black.woff` fallback) and `--font-display` / `--font-ui` (`Inter`) variables. Did not modify or remove original files in `font/`.
- Updated `docs/DESIGN_SYSTEM.md`, `docs/DECISIONS.md` (superseded D08 with D12), `docs/MEMORY.md`, and `docs/CHANGELOG.md`.
- Verification: font binary headers and TTF metadata verified via Node; no app tests or build exist yet. Known blocker: commercial Webfont license for `Gatur-Black` must be verified before public deployment.

## 2026-12-30 — Planning baseline
- Created initial agent instructions and product, design, architecture, world engine, roadmap, memory, decision, testing and deployment documentation.
- No application implementation or verification performed.

## Entry template
Date / phase — actual change summary; changed files; verification results; known limitations. Do not log planned features as shipped.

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

## 2026-12-30 — Handover recovery and bug fixes
- Fixed pitch-black Seed and Unknown buds by removing `vertexColors: true` from uncolored bud geometry (`grove.ts`).
- Enabled `vertexColors: true` on koi fish and removed artificial orange bridge emissive glow (`pond.ts`).
- Excluded the bridge footprint from understory rocks, mushrooms and tall grass (`landscape.ts`).
- Called `camera.updateMatrixWorld()` after reduced-motion camera snaps (`World.tsx`) so immediate clicks after `Escape` raycast against the overview camera; lifted selection marker slightly.
- Included freshness/status labels and tagline in exported PNG captions (`Share.tsx`, `App.tsx`) and loosened `h2` letter-spacing (`connect.css`).
- Verified typecheck, 68 unit tests, production build, `tests/github_browser.py` and `tests/garden_browser.py`.

## 2026-12-30 — Sky dome, filmic tone mapping, stone lanterns and fireflies
- Added procedural sky dome (`sky.ts`) with gradient, horizon haze, sun/moon disc and Nighttime twinkling stars, plus bounded dusk/night fireflies.
- Switched `<Canvas>` to ACES Filmic tone mapping with calibrated exposure and palettes for Morning, Daytime, Golden hour and Nighttime (`light.ts`, `World.tsx`).
- Shaded clouds from active atmosphere color (`life.ts`) and added sculpted Japanese stone lanterns (`toro`), stepping stones and warm dual lantern lighting at the pond bridge (`pond.ts`, `World.tsx`).
- Verified typecheck, 68 unit tests, production build and Chromium screenshots across all four presets, pond close-up, export PNG and 32-repo fixture.

## 2026-12-31 — Rolling terrain, woodland, grass tufts, foliage and release verification
- Replaced sharp distant ridge peaks with smooth rolling alpine silhouettes and varied three woodland variants with upward-biased canopy normals (`landscape.ts`).
- Upgraded meadow grass to 4-blade fanned curved tufts without extra draw calls and tightened High caustic depth threshold (`landscape.ts`).
- Seated buttress roots deeper, softened and densified Cherry Blossom petals, and refined golden fruits to warm gold tucked closer to branches (`botany.ts`, `grove.ts`).
- Added bump-mapped river-pebble shore stones and subtle shoreline foam (`pond.ts`), plus clamped repo description and `(all authors)` branch attribution in focus panel (`App.tsx`, `garden.css`).
- Verified `typecheck`, 68/68 unit tests, `oxlint@1.100.0` (47 files, 0 diagnostics), production build, font-leak audit, diagnostics gating, `github_browser.py`, `garden_browser.py`, live `Chandansaha2005` lookup (32 repos, 20 HTTP 200 calls), diagnostics workload metrics and responsive captures. Updated `TESTING.md`, `DEPLOYMENT.md`, `WORLD_ENGINE.md`, `DESIGN_SYSTEM.md`, `ROADMAP.md` and `MEMORY.md`.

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
