# ROOTED. — Architecture

P2 implements the public REST client, normalization, synchronization, persistence and connection UI. P3 and P4.1 implement the metaphor engine and the first shared world. P4.2 adds quality budgets and P5.1 adds a local habitat driven by the shared scene clock. Sharing remains planned.

## Inventory and transition

| Existing code | Reusable infrastructure | Superseded responsibility |
|---|---|---|
| `src/main.tsx`, `App.tsx`, `components/ui/BottomSheet.tsx`, styles | React shell, responsive layout, focus and sheet patterns, typography | Balance hero, ledger rail and manual onboarding |
| `three/components/TreeViewport.tsx`, `MoneyTreeScene.tsx` | One R3F canvas, error boundary, controls, camera interpolation, light rig, capped particles and disposal | Fixed single subject, base, financial mood and effects |
| `three/geometry/ginkgoTreeBuilder.ts`, `taperedTube.ts`, `utils/format.ts` | Seeded random variation, tapered curves, roots, leaves, instancing and stage configuration | Single species assumption, currency formatting and local transaction IDs |
| `store/useRootedStore.ts`, `services/storage/rootedDb.ts`, `types/` | Zustand actions, validated Dexie snapshots, serialization and failure handling | First active tree lookup, all-table reset and money-only types |
| `engine/growth/moneyGrowth.ts`, `features/money/` | Pure derivation and boundary-test patterns | INR arithmetic, transaction replay, categories, entry and correction forms |
| Vite, TypeScript, Vitest, Chromium checks | Reuse build, font isolation, test and browser patterns | Existing assertions cover only the earlier product |

The P2 entry point isolates the financial prototype. Its complete prior shell remains at `dfbbe65`. Isolate garden storage from legacy `rooted_local_db`. Never translate local entries into GitHub activity, clear existing records or export them. Prefer existing dependencies.

## Ten responsibilities

1. **GitHub client** handles public REST requests, cancellation, pagination, response headers and transport errors. Keep credentials behind a separate future server boundary.
2. **Normalization and sync** validate with Zod, identify repositories by immutable ID, distinguish missing data from zero and compare compatible observations.
3. **Metaphor engine** maps evidence to plant descriptors and bounded transition cues using [PRODUCT](PRODUCT.md). Version its rules. No GitHub requests or scene mutations here.
4. **Species and growth** derive a deterministic seed from repository ID, choose the configured species and build geometry from measured maturity. Keep seed independent of mutable names, stars and counts.
5. **Terrain and placement** own stable slots per profile, shared paths, elevations and spatial indexing. Persist layout independently of API order.
6. **Living simulation** advances bounded wildlife, lighting, weather and foliage on a shared clock. Keep frame updates outside React state.
7. **Camera and picking** map hits and accessible selections to repository IDs within one world. Preserve overview framing and respect reduced motion.
8. **Persistence and cache** store validated observations, layout, freshness, schema versions and preferences in IndexedDB. Expose durable changes after successful writes.
9. **Interface** uses Zustand selectors for profile, sync status, selection and preferences. Derive labels and visuals from the same snapshot. Keep browser history and camera selection aligned.
10. **Sharing and delivery** build an explicit public-only projection for optional image export. Review host, asset licenses and cache policy before release.

## Public data contract

- Resolve `GET /users/{username}` to a stable profile ID and canonical login. Start with user-owned public repositories from `GET /users/{login}/repos?type=owner&per_page=100`. Follow GitHub’s same-origin next links to exhaustion. Verify public visibility and owner ID, include forks and archives, and deduplicate by repository ID. Disclose coverage. Organization memberships, contributions to other owners’ projects and private repositories are outside this collection.
- Normalize profile ID, repository ID, name, full name, safe GitHub URL, primary language (nullable), default branch, stars, forks, fork and archive flags, creation, update and push times. Store per-field observation time, source and completeness. Enrich with branches, issues, PRs, tags and releases only within budget. Do not mistake an issue total containing PRs for a pure issue count.
- Store commit coverage separately with branch, observed head SHA, count or unknown, observation time and status. Count all commits reachable from that tip, including merged and inherited history, across authors. No author, date or path filters. Keep a verified empty history distinct from missing access, errors and unloaded history.
- **P2 count strategy.** Request `/repositories/{id}/commits?sha={defaultBranch}&per_page=1`. Take the returned SHA and count from the same response. Reuse a verified count on a matching branch and tip. Otherwise validate the last link against the origin, path, branch and page size. Its page number gives the total. A parentless commit supports one with either last page 1 or no pagination. Only GitHub’s explicit empty repository 409 supports zero. An ambiguous result stays null or retains a dated same-branch count with `stale: true`. Counts depend on GitHub’s pagination and reflect different instants across projects.
- **Refresh budget.** Revalidate public profile and inventory pages using the browser HTTP cache on manual refresh. Send no credentials. Check up to 40 histories serially, reserving the final two reported requests for discovery. New, newly pushed and branch-changed repositories get priority, then the oldest attempt. P8 also uses an unchanged push timestamp for bounded reuse of verified counts. Honor GitHub limits and Retry-After, time out after 15 seconds, retry ordinary 5xx once and let the user retry connectivity failures. Large profiles can retain cached or unknown counts across several syncs.

### P2 handoff to the engine

`src/services/github/model.ts` exports the validated snapshot. Its source is public GitHub REST. Profile and repository fields share the inventory observation time. History has its own check time. Use `profile.id` and repository `id` to address future slots. The 32-bit seed is deterministic variation and can collide. Use nullable language, branch and measured history, plus stars and archive/fork flags. Future branch and PR requests can use repository ID and full name. P2 collects neither PR nor branch totals.

`gardenDb.ts` writes a validated snapshot and active profile ID together in `rooted_public_gardens` v1. It saves discovered inventory before enrichment and again after checks. A complete inventory can contain stale or unknown histories. A failed page leaves a previous complete inventory intact. First-time partial inventories are labeled. Compare complete lists by ID to expose newly listed IDs and net star changes. The first sync produces no deltas. One abort controller per sync guards UI updates and writes. Browser storage is local to the origin. P9 adds an offline shell after entering a garden. Cross-tab writes remain uncoordinated.

## P3 and P4.1 data flow

The storage layer extends the public snapshot with a separate versioned layout. On first save of an older P2 record, allocate its prior IDs before newcomers. Save the inventory, layout and active ID in one transaction. New IDs append to seeded square rings and existing slots remain reserved. Layout history belongs to the browser origin.

Pure descriptors feed a lazy-loaded R3F scene. Pick against crown and trunk bounds or select the same ID from the searchable list. Rebuild detail around the camera target after eight world units. On new inventory comparisons, cue only confirmed new listings or net star gains with up to 48 points. A changed history reconciles geometry without claiming a push.

## Snapshot and change rules

| User-facing state | Meaning |
|---|---|
| Live | Successfully fetched or revalidated at the displayed time. No continuous feed implied |
| Cached | Last successful observation displayed with its timestamp |
| Incomplete | Missing pages, fields or counts, or a failed refresh. Show coverage and mark retained values as cached |
| Demo | Explicitly selected example data in a separate namespace, labeled on screen and on exports |

Stage pages under a sync ID scoped to profile and visibility. Ignore late results after a switch or newer refresh. Preserve the last complete inventory through failures. An incomplete refresh may display verified partial observations with labels. It must never prune slots, zero counts, move the complete comparison baseline or infer deletion. A missing repository even on a full list may have been renamed, transferred or made private. Retain the slot, suppress unavailable details from public views and recheck access.

Commit a validated inventory and placement changes atomically. Track enrichment success independently by repository and field. Compare only same-scope successful observations. On first load render the baseline without inventing prior events. Unchanged observations produce no effects. Compare like branches and verified ancestry for growth claims. On a branch switch, history rewrite or uncertain lineage, reconcile the measured stage without claiming a push or replaying unseen events. Deduplicate transient effects by observation pair and repository ID. Never infer individual stars, clones or pulls from net totals.

## Security and feasibility

Public username lookup is the P2 path. Validate browser CORS, pagination headers, unauthenticated quotas and deployed-host behavior early. If blocked, show the precise condition and labeled cached or demo alternatives. Never embed privileged tokens in Vite variables, bundles, logs, IndexedDB or URLs.

Defer authentication unless a secure server, callback hosting, permissions and review time are verified. A future GitHub App or OAuth service should enforce least privilege, server-side token storage, session isolation, revocation and verified webhook delivery. Partition private data by authenticated user and access scope. Purge inaccessible private caches on revocation or sign-out. Exclude private metadata, derived visuals and layouts from public sharing absent explicit authorization. The first exporter is public-only.

P5.1 recognizes a verified growth transition only when the previous nonempty tip is a direct parent of the new tip with a larger count, or a confirmed empty branch gains history. Unknown history, branch switches and deeper unverified ancestry reconcile silently. New listings and net star gains use the complete-list comparison. A transient reveal isolates at most four nearby trees for 1.45 seconds before rebatching. Milestones get a larger growth transition. No persisted event log is replayed on startup.

The in-memory arboretum uses negative presentation IDs. It bypasses the client and persistent store. Never submit demo records to the sync service or represent them as measured GitHub history.

P7 uses two streaming media channels with Web Audio gain, shared within one garden. A gesture unlocks audio. Visibility pauses both channels, garden exit releases them. Local `rooted.audio` stores enablement and volume. A 900 ms gate advances a three-slot cue sequence on selection and focused viewport gestures only. Missing recordings remain silent.

## P8 client reliability

The serial queue skips verified evidence under one hour old only with matching branch and non-null unchanged push time. Automatic continuation reuses a complete inventory for 15 minutes. Explicit Refresh requests metadata again. Checkpoint every ten histories and on interruption. Reopen cached profiles first, then revalidate stale inventories. Abort signals own the online listener and retry timer. Primary limits follow reset, secondary limits honor Retry-After or back off from one to sixteen minutes. The last two observed requests are reserved for discovery.

## P8 optional same-origin GitHub function

GET /api/github accepts login, optional page and optional repository id with page. It builds fixed GitHub REST paths, rejects redirects, checks the public owner page for the default branch and returns schema-filtered fields, tip and parent SHAs and reconstructed pagination only. No raw errors, user URLs, caller authorization, arbitrary branches or private fields pass through. Use only a dedicated public-only credential. As with all public caches, visibility changes can take a cache interval to propagate.

The Vercel CDN policy permits 30-minute profiles, 15-minute inventories and five-minute missing usernames with 60 seconds of stale-while-revalidate. A bounded 512-entry warm worker additionally stores history for one hour keyed by branch, ID and push time. It coalesces in-flight requests, conditionally revalidates with upstream ETags, and caps concurrency at four, requests at 120 per address and 600 total per minute per worker. Memory, quota state and counters are ephemeral. Edge rules should enforce deployment-wide limits. History skips CDN caching because an ID alone cannot invalidate on push. No third-party persistent database or cross-origin backend has been configured.
