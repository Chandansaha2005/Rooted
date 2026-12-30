# Development memory — current handoff
Updated: 2026-12-30 (P0 repository inspection & font configuration).

## Current state
- Product concept and name ROOTED selected; mobile-first, desktop usable; Not Boring-inspired tactile minimal UI, real interactive 3D trees, local-first MVP.
- Repo inspected: no git repo initialized, no `node_modules`, no app source/tests/build yet. Contains `AGENTS.md`, `README.md`, bare `package.json` (`"type": "commonjs"`, no deps), `docs/` (10 specs), and `font/` (4 `Gatur-Black` files).
- Toolchain verified locally: Node `v24.13.0`, npm `11.6.2`, Git `2.48.1.windows.1`, Python `3.12.3`.
- Font configured in `src/styles/fonts.css`: `@font-face` for `"GATUR Black"` (`Gatur-Black.woff2` 18.6 KB primary, `Gatur-Black.woff` 26.0 KB fallback; `.ttf`/`.eot` left unreferenced in `font/`). CSS variables `--font-display` and `--font-ui` (`Inter`) defined.
- Planning docs updated (`DESIGN_SYSTEM.md`, `DECISIONS.md` D12, `CHANGELOG.md`). Full P1 implementation NOT started (awaiting plan review).

## Active phase
P0 — repository inspection, font config, and Money Tree vertical slice plan (ready for review).

## Next action
User reviews the P1 Money Tree vertical slice plan and confirms: (1) GATUR Black Webfont license status (or open fallback `Archivo Black` for public deploy), (2) whether to initialize git, (3) approval to scaffold Vite/React/TS/R3F and begin P1.

## Blockers / unknowns
- **Font license gate (release blocker):** `font/` contains no license/EULA file; embedded metadata shows `Copyright missing` and no license URL. Gatur (Tatiana Yunina / Mira) is listed commercially on MyFonts requiring a Webfont license. Confirm license before public Embarko deployment.
- **No app scaffold / git:** `package.json` is bare (`commonjs`, no deps/scripts); repository is not initialized with git.
- **Inter font asset:** Not yet installed/bundled locally (plan `@fontsource/inter` in P1).
- **Embarko deployment:** Rules overview confirmed (solo student 13+, `*.embarko.app`, 40s–3m demo, `#DeployWithEmbarko`, claim/retain live URL); exact deployment prompt/static-SPA handling must be verified hands-on in P6.
- **Unverified runtime areas:** Mobile WebGL performance, GitHub public activity coverage, competition official deadline/rules text.

## Last verification
- Repo directory listing, `git status` (not a git repo), runtime version checks (`node`, `npm`, `git`, `python`).
- Binary inspection of `font/Gatur-Black.*` headers and OpenType `name` + `OS/2` tables.
- No tests or production build exist yet.

## Update protocol
After each meaningful task replace stale state with actual completed work, changed files, test/build outcomes, current blockers and exact next action. Keep this file short; move durable decisions to DECISIONS and chronological history to CHANGELOG.
