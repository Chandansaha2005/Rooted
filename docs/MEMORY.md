# ROOTED. — P2.1 and P2.2 handoff · 2026-12-30

PIVOT-01 was approved at `57f393c`. Checkpoint `dfbbe65` preserves the stabilized P1.6 prototype separately. Keep its R3F scene, ginkgo geometry, camera, animation pools, controls, fonts and persistence code available for reuse. The garden entry point no longer mounts the financial UI or opens its database.

## Running slice

- Enter a public **user** login. The app loads an owned public repository inventory before checking histories. Search, expand a row, follow GitHub links, refresh, cancel or switch accounts. Reopening the app restores the last local snapshot. The ginkgo illustration is decorative. There is no rendered garden yet.
- Read [architecture](ARCHITECTURE.md) and `src/services/github/model.ts` before connecting the world. Key placement by profile and repository IDs. Use the stable seed for variation. Treat null history as unknown and a stale observation as dated. The inventory completeness flag is separate from history coverage.
- `useGarden` coordinates the public REST client and the separate Dexie database `rooted_public_gardens`. A failed page cannot replace a complete list. Manual refresh compares inventories, prioritizes new or changed projects and rotates through pending history checks. There is no login token, polling or private scope.
- Typecheck, Oxlint, 46 Vitest tests, production build and fixture Chromium checks passed. A live production-preview lookup of octocat resolved eight public repositories and eight counts. See [testing](TESTING.md) for evidence and limits.

## Next

**P3.1** — Implement a pure, versioned repository-to-plant descriptor using the [growth table](PRODUCT.md) and [species plan](WORLD_ENGINE.md). Cover unknown, stale, empty, renamed, archived and forked projects, all seven stage boundaries, bounded fruit and deterministic variation. Start with Golden Ginkgo, Emerald Willow and Wildwood. Keep scene construction separate.

The supplied deadline is 31 December 2026, 23:59 IST. Public rate limits can leave histories pending. Device performance, deployed-host access, Embarko rules and release remain unverified. Keep GATUR out of distribution pending licensing and review historical font exposure before repository publication.
