# Decision log

| ID | Status | Decision | Reason |
|---|---|---|---|
| D01 | Accepted concept | ROOTED, personal living forest | One emotional interaction loop across goals |
| D02 | Accepted | Mobile first, desktop usable | Primary intended experience |
| D03 | Accepted | Real interactive 3D | Core visual differentiation |
| D04 | Proposed | React/Vite/R3F stack | Reusable browser scene and UI |
| D05 | Proposed | Local-first IndexedDB, no mandatory login | Deadline, privacy and simplicity |
| D06 | Proposed | Permanent earned growth separate from current progress | Avoid punishing necessary spending/rest |
| D07 | Proposed | One polished Money Tree vertical slice first | Reduce visual and engineering risk |
| D08 | Superseded by D12 | GATUR Black; licensed fallback | Exact font license/file unverified |
| D09 | Proposed | GitHub public activity + manual fallback | Coverage and API constraints |
| D10 | Proposed | One active WebGL canvas | Mobile performance |
| D11 | Proposed | Isolated demo mode | Honest, reproducible demonstration |
| D12 | Accepted (local dev); release-gated | Local `GATUR Black` via `@font-face` (`Gatur-Black.woff2` + `.woff`), `Inter` for UI | User supplied font files; commercial web license not yet verified |

Append date, context, alternatives, rationale and consequences for material changes. Mark superseded decisions rather than silently rewriting history. Proposed technical decisions require validation against repository and host.

## 2026-12-30 — D12: Local GATUR Black font configuration and license gate
- **Context:** User added `font/` containing `Gatur-Black.woff2` (18,604 B), `Gatur-Black.woff` (26,032 B), `Gatur-Black.ttf` (59,572 B), and `Gatur-Black.eot` (59,776 B). Headers verified (`wOF2`, `wOFF`, SFNT, EOT). Binary `name` table reports Family `Gatur Black`, PostScript `Gatur-Black`, `OS/2 weightClass 900`, `Version 1.000 | web-otf`, Designer `Tatiana Yunina`, `Copyright missing`, `fsType 0x0`, and no License/LicenseURL entries. No license file exists in `font/`.
- **Decision:** Configure `src/styles/fonts.css` with `@font-face` for `"GATUR Black"` (weight `900`, `font-display: swap`) prioritizing `font/Gatur-Black.woff2` with `font/Gatur-Black.woff` as single fallback, and leaving `.ttf`/`.eot` unreferenced. Define `--font-display` (fallback `Archivo Black`, `Arial Black`, `system-ui`, `sans-serif`) and `--font-ui` (`Inter`, system sans fallback). Do not move/delete `font/` and do not download or substitute GATUR Black.
- **Alternatives:** (a) Immediately replace with `Archivo Black` (rejected: user requested local GATUR Black configuration); (b) reference `.ttf`/`.eot` as well (rejected: unnecessary bloat and legacy format); (c) deploy publicly without license verification (rejected: violates `AGENTS.md` and commercial font terms).
- **Rationale & Consequences:** Preserves user-supplied display font for local development with optimal payload (WOFF2). `fsType 0x0` does not constitute a legal webfont license; MyFonts lists Gatur (publisher Mira) as commercial requiring a Webfont license for `@font-face` embedding. **Public deployment is gated** on user confirming a valid Webfont license for `Gatur-Black` (or switching to `Archivo Black` OFL before build/release). `Inter` remains to be bundled locally in P1.
