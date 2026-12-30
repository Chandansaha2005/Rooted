# Development memory — current handoff
Updated: 2026-12-30 (P1 Money Tree vertical slice built & unit-tested; visual browser QA pending Chrome remote debugging).

## Current state
- **Git initialized & cleaned:** `.gitignore` ignores `font/`, `node_modules/`, `dist/`. Proprietary `font/Gatur-Black.*` untracked from HEAD onwards (`6ae12b9`, files preserved on disk). Note: `font/Gatur-Black.*` still exists in earlier history commit `0a9af28` / `origin/main`.
- **Stack scaffolded:** React 19, strict TypeScript (`tsc -b`), Vite 8, Tailwind v4, Three.js, React Three Fiber v9, Drei v10, Zustand, Dexie/IndexedDB, Zod, Lucide, Vitest, `@fontsource/inter` (OFL), `@fontsource/archivo-black` (OFL). Zero npm audit vulnerabilities.
- **Typography isolation verified:** Dev-only Vite middleware injects `@font-face` for `GATUR Black` (`/__local-fonts/Gatur-Black.woff2` + `.woff`, fail-closed 404 for other paths). Production `dist/` contains **zero** `Gatur-Black` files or references and bundles open-source `Archivo Black` + `Inter`.
- **Growth engine (`src/engine/growth/moneyGrowth.ts`):** Pure deterministic integer-paise INR engine with negative balance preservation, exact threshold equality, 7 stage names, permanent earned milestones through ordinary spending, replay/revocation on edit/delete corrections, and equal-timestamp `id` tie-breaking. **10/10 Vitest unit tests pass.**
- **Local storage (`src/services/storage/rootedDb.ts`):** Versioned Dexie/IndexedDB with Zod validation on read/write and surfaced error/corruption warnings.
- **Interactive 3D Golden Ginkgo (`src/three/`):** Sculptural ceramic plinth, soil mound, curved tapered trunk/branches with buttress flares & roots (`CatmullRomCurve3`), cupped notched Ginkgo biloba fan leaves (`InstancedMesh` fixed max-capacity pools), grass, stones, moss cushions, fallen leaves, glowing buds (stages 5–7), 7 distinct geometric stages, dew droplet watering arcs, ripple ring, milestone petal bursts, gentle wind/tap wobble, mood tinting, soft PCF shadows, constrained `OrbitControls`, WebGL ErrorBoundary + context-loss fallback, reduced-motion & hidden-tab support.
- **UI (`src/App.tsx`, `src/features/money/`):** Mobile-first (`100dvh`, safe-area, bottom sheets, 44px+ touch targets) and asymmetric desktop editorial rail; Welcome/Plant flow, Income/Expense sheet, Journey edit/delete ledger, Settings sheet with reset confirmation and local-storage disclosure.
- **Dev server running:** `http://127.0.0.1:5173/`.

## Active phase
P1 — Money Tree vertical slice (implementation complete; live browser visual QA blocked until Chrome remote debugging is enabled).

## Next action
Enable Chrome remote debugging (`chrome://inspect/#remote-debugging`) or open `http://127.0.0.1:5173/` directly to complete live visual QA (typography, 3D framing, stage transitions, reload persistence, 390×844 & 320×640 mobile layout). Fix any visual/UX findings, then proceed to P2 (Universal Forest / multi-tree management & remaining categories).

## Blockers / unknowns
- **Visual browser QA pending:** Browser subagent could not connect to Chrome (`DevToolsActivePort` missing). No live screenshots or mobile viewport visual audit claimed yet.
- **Font license gate:** `GATUR Black` Webfont license unverified; excluded from Git HEAD and `dist/`. Note prior commit `0a9af28` / `origin/main` still contains `font/Gatur-Black.*` — review repo privacy/history before public release.
- **Embarko deployment:** Live host deployment & rules confirmation still pending for P6.
- **Unverified at runtime:** Real mobile device WebGL FPS, touch pinch/orbit feel, and IndexedDB persistence across reload in browser.

## Last verification
- `npm run typecheck`: passed (after fixing import path, `override` modifiers, and Vite 8 function `manualChunks`).
- `npm test`: **10/10 passed** (`moneyGrowth.test.ts`).
- `npm run build` + `dist/` leak check: succeeded; zero `Gatur-Black` / `__local-fonts` references in `dist/`.
- Dev server check: `/` served injected `@font-face`, `Gatur-Black.woff2` served `200 font/woff2` (18,604 B), `Gatur-Black.woff` served `200 font/woff`.
- Re-verification run (`task-140`) triggered after fixed `InstancedMesh` buffer pool & fail-closed middleware fixes.

## Update protocol
After each meaningful task replace stale state with actual completed work, changed files, test/build outcomes, current blockers and exact next action. Keep this file short; move durable decisions to DECISIONS and chronological history to CHANGELOG.
