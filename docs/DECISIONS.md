# Decision log

PIVOT-01 governs current work. D16–D18 describe the approved product and art direction. The migration is approved. Earlier entries below are retained as historical context wherever superseded.

| ID | Status | Decision | Reason |
|---|---|---|---|
| D01 | Superseded by D16 | ROOTED, personal living forest | One emotional interaction loop across goals |
| D02 | Accepted | Mobile first, desktop usable | Primary intended experience |
| D03 | Accepted | Real interactive 3D | Core visual differentiation |
| D04 | Adopted in P1, see D14 | React/Vite/R3F stack | Reusable browser scene and UI |
| D05 | Adapted by D18 | Local-first IndexedDB, no mandatory login | Deadline, privacy and simplicity |
| D06 | Historical P1 only, see D18 | Permanent earned growth separate from current progress | Avoid punishing necessary spending/rest |
| D07 | Completed in P1, superseded by D16 | One polished Money Tree vertical slice first | Reduce visual and engineering risk |
| D08 | Superseded by D12 | GATUR Black; licensed fallback | Exact font license/file unverified |
| D09 | Superseded by D18 | GitHub public activity + manual fallback | Coverage and API constraints |
| D10 | Confirmed by D16 | One active WebGL canvas | Mobile performance |
| D11 | Retained by D18 | Isolated demo mode | Honest, reproducible demonstration |
| D12 | Accepted (local dev); release-gated | Local `GATUR Black` via dev-only Vite middleware (`Gatur-Black.woff2` + `.woff`), bundled OFL `Archivo Black` + `Inter` in prod | Keeps proprietary font out of Git HEAD and `dist/` until license confirmed |
| D13 | Accepted | Pre-allocated fixed-capacity `InstancedMesh` pools in 3D scene | Avoids R3F buffer truncation and shader stutter across 7 growth stages |
| D14 | Accepted | Vite 8 + React 19 + R3F v9 + Drei v10 + Tailwind v4 + Dexie + Zod + Vitest | Clean zero-vulnerability install and fast builds |
| D15 | Historical P1.6 only, see D18 | Persist entry sequence and await local writes before updating the visible ledger | Protect earned stages and avoid showing unsaved balances |
| D16 | Approved direction | GitHub-only continuous garden | One profile, one landscape, one plant per repository |
| D17 | Approved art amendment | Vibrant stylized game environment and quiet UI | Supersedes the earlier environmental art brief |
| D18 | Approved data direction | Public lookup first, evidence-based growth | Honest coverage, stable identity and safe access |
| D19 | Implemented in P2 | Public REST inventory followed by budgeted single-item history queries | Preserve discovery and bound request cost |

Append date, context, alternatives, rationale and consequences for material changes. Mark superseded decisions rather than silently rewriting history. Proposed technical decisions require validation against repository and host.

## 2026-12-30 — D16 · PIVOT-01 product

The former multi-category tracker and its roadmap are retired. Manual logs and disconnected per-repository scenes would fragment the experience. One profile now owns a continuous explorable landscape in one canvas. Stable GitHub repository IDs anchor plants. Keep P1 code and records intact during the documentation review. P2 now begins with GitHub data.

## 2026-12-30 — D17 · Art amendment

The muted pastel, smooth clay diorama and isolated studio plinth are superseded. The amendment takes precedence over earlier visual wording in PIVOT-01. Build toward a saturated, original stylized game world with textured terrain, distinctive botanical geometry, cinematic lighting, atmosphere, weather and autonomous wildlife. Not Boring informs type, interaction and motion only. D12’s font rights gate remains. Evaluate quality options through measurement.

## 2026-12-30 — D18 · Evidence and scope

Public username discovery replaces optional synchronization and manual fallback. Use repository history for maturity, primary language for species and stars for golden fruit. A missing observation cannot prove loss. A garden can stay alive through rest and archival. Keep snapshots, partial results and demo data distinguishable. Client-side privileged tokens are excluded. Authentication and private access require secure infrastructure. The exact REST count strategy, growth thresholds and rendering budgets remain proposals to validate.

## 2026-12-30 — D19 · Public inventory and count strategy

A separate tip lookup for every project would use much of the anonymous quota before obtaining counts. A single default-branch commits response supplies both a head and pagination metadata. Use its validated last page at one item per page. The live check confirmed the merge and single-root cases. Ambiguity leaves history pending. This approach cannot freeze every branch at one instant. Store independent observation times and revalidate on manual refresh. Preserve each complete inventory through failed refreshes in a separate Dexie database.

## Historical notes — original wording retained

## 2026-12-30 — D12: Local GATUR Black font configuration and license gate
- **Context:** User added `font/` containing `Gatur-Black.woff2` (18,604 B), `Gatur-Black.woff` (26,032 B), `Gatur-Black.ttf` (59,572 B), and `Gatur-Black.eot` (59,776 B). Headers verified (`wOF2`, `wOFF`, SFNT, EOT). Binary `name` table reports Family `Gatur Black`, PostScript `Gatur-Black`, `OS/2 weightClass 900`, `Version 1.000 | web-otf`, Designer `Tatiana Yunina`, `Copyright missing`, `fsType 0x0`, and no License/LicenseURL entries. No license file exists in `font/`.
- **Decision:** Configure `src/styles/fonts.css` with `@font-face` for `"GATUR Black"` (weight `900`, `font-display: swap`) prioritizing `font/Gatur-Black.woff2` with `font/Gatur-Black.woff` as single fallback, and leaving `.ttf`/`.eot` unreferenced. Define `--font-display` (fallback `Archivo Black`, `Arial Black`, `system-ui`, `sans-serif`) and `--font-ui` (`Inter`, system sans fallback). Do not move/delete `font/` and do not download or substitute GATUR Black.
- **Alternatives:** (a) Immediately replace with `Archivo Black` (rejected: user requested local GATUR Black configuration); (b) reference `.ttf`/`.eot` as well (rejected: unnecessary bloat and legacy format); (c) deploy publicly without license verification (rejected: violates `AGENTS.md` and commercial font terms).
- **Rationale & Consequences:** Preserves user-supplied display font for local development with optimal payload (WOFF2). `fsType 0x0` does not constitute a legal webfont license; MyFonts lists Gatur (publisher Mira) as commercial requiring a Webfont license for `@font-face` embedding. **Public deployment is gated** on user confirming a valid Webfont license for `Gatur-Black` (or switching to `Archivo Black` OFL before build/release). `Inter` remains to be bundled locally in P1.

## 2026-12-30 — D12 update: Dev-only font isolation & `.gitignore`
- **Context:** User directed keeping `GATUR Black` for local dev only, excluding proprietary font files from Git and public deployment, and bundling `Archivo Black` (OFL) + `Inter` (OFL) as deployment fonts.
- **Change:** Added `.gitignore` ignoring `font/`, ran `git rm -r --cached font` (preserving local files on disk; prior commit `0a9af28` still contains them in history). Replaced static CSS font URL with a `serve`-only Vite middleware plugin (`/__local-fonts/*`, fail-closed 404 for unexpected paths) injecting `@font-face` into dev HTML only. Bundled `@fontsource/archivo-black` and `@fontsource/inter` cleanly into `dist/`. Added `font-synthesis-weight: none` on `.font-display` so weight-400 `Archivo Black` renders without faux-bolding.
- **Verification:** `dist/` leak check confirmed zero `Gatur-Black` files or `__local-fonts` strings in production output.

## 2026-12-30 — D15: Money replay and local writes
The minute picker produced ties that UUID ordering could replay in reverse. Keep the original timestamp precision and store an optional sequence on new entries. Sort by timestamp, sequence and ID in both the ledger and growth engine. Retain ID ordering for older tied records because their original order is unknown. No Dexie index or migration is needed.

Serialize writes within the current store and publish the resulting state only after persistence succeeds. This avoids rolling back unrelated changes and lets users retry failed saves. Independent tabs are still separate writers.

## P6 · Public sharing

Share only a validated public login or the explicit demo flag. Generate links from a fresh URL without inheriting query data. Redraw synchronously for export so normal rendering does not require preserved drawing buffers. Authenticated inventories would require a separate public projection before sharing.

## P7 placement

Keep v1 persisted coordinates, identity, ordering and the inner nine planting sites. For new outer slots, sample seeded offsets up to 2.8 units and reject candidates near paths, water, nearby roots or unfilled neighbor centers. This allows append-only expansion and a safe center fallback. No data migration.

## P8 · Retain REST evidence

GraphQL user.repositories with owner affiliation, public visibility, defaultBranchRef and Commit.history.totalCount could batch many branches per page. Its token requirement, nested query costs, null targets and history semantics require live parity checks against REST for roots, merges, forks, archives and empties. No authenticated session was available. Keep the tested REST last-page method until verified. Restrict server credentials to read-only public repositories.

## P9 · Offline and entry cost

Defer Three.js and Fiber until the World import. Register a versioned same-origin worker after garden entry. Cache shell files only and use the network first for navigation. IndexedDB remains responsible for snapshots. Keep audio outside the worker to preserve range requests. Serve sw.js with revalidation. Ensure the installation finishes before testing offline reload.
