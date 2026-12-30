# Changelog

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
