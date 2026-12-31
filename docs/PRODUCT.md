# ROOTED. — PIVOT-01 product specification

**Every commit grows something.**

Your code. Your forest.

**Simple functionality. Complex beauty.**

GitHub is the data. Nature is the language. The garden is the interface.

ROOTED is exclusively a mobile-first, interactive 3D visualization of a developer’s GitHub journey. These are product requirements. [MEMORY](MEMORY.md) records what exists today.

## Experience

1. **Connect.** Enter a public GitHub username without signing in. Show who was found. Distinguish an unknown username, a genuinely empty public collection and a failed lookup. An explicitly labeled demo may run separately.
2. **Garden.** Explore one continuous landscape per profile. Each owned public repository, including a fork or archive, has one plant. A path through the trees, clear silhouettes and camera controls guide exploration. New arrivals take free spaces beside established trees. Preserve positions across refreshes and renames.
3. **Focus.** Select a tree to glide closer in the same scene. A small sheet shows repository name, language, default-branch commits, stars, forks, stage, applicable fork/archive labels, data freshness and a GitHub link. Return to the previous overview. Provide searchable or keyboard-accessible selection for dense gardens and a usable text alternative if 3D fails.
4. **Sync.** Refresh on demand. Show progress, coverage and last successful update. Use the labels **Live**, **Cached**, **Incomplete** and **Demo** as defined in [architecture](ARCHITECTURE.md). Compare reliable observations only. Reveal new plants, animate confirmed growth and bring forth golden fruit for net star gains. Batch large changes and respect reduced motion.
5. **Share.** Prefer a previewable image of the public garden when feasible. Export only on request. Preserve attribution and data labels. Exclude private data by default, including derived imagery.

The garden is the primary navigation surface. Keep analytics grids, manual activity entry and maintenance chores outside the product. Rest has no penalty. Archived trees remain visible and dormant.

## Growth contract

Count **all commits reachable from the observed default-branch tip**, including merges and contributions by other authors. Inherited history counts for forks. This measures repository history. It cannot establish the profile owner’s personal contribution count. Show the branch and observation time. Do not sum branch totals.

| Verified commits | Preliminary stage |
|---|---|
| 0 | Seed |
| 1–9 | Sprout |
| 10–24 | Sapling |
| 25–49 | Young Tree |
| 50–99 | Mature Tree |
| 100–249 | Flourishing Tree |
| 250+ | Ancient Tree |

Use a versioned, configurable threshold table. A confirmed empty history is a seed. For unknown counts show an explicit pending state or a dated cached stage. A newly discovered mature project can have a short arrival animation that settles at its measured size. Never present its past as newly observed events.

Between thresholds vary height, trunk girth, branching and foliage. Beyond 250 use diminishing, bounded changes such as crown layering and bark detail. Keep the exact verified total in focus. Reconcile branch changes and rewritten histories transparently. See [world design](WORLD_ENGINE.md) for species and rendering.

## Central metaphor catalogue

The first slice prioritizes repository discovery, commit growth, language and stars. Other mappings are optional until their inputs can be verified. An observed count change supplies a net difference, never a full event history.

| GitHub or Git signal | Natural expression | Evidence and limits |
|---|---|---|
| Profile | Entire garden | Public user ID |
| Repository creation | Seed planting | Creation timestamp. Discovery can happen later |
| First commit | Germination | Confirmed move from zero to a positive count |
| Commit history | Tree maturity | Default-branch count as defined above |
| Push | Visible growth after sync | Tip/count changes support growth. Attribute a push only with an observed event or authorized webhook |
| Pull | Nourishment | Future opt-in local Git integration |
| Branch creation | Physical branch emergence | Public branch listing delta or creation event. Missing refs do not establish a merge |
| Branch merge | Grafting | Verified merge evidence such as a merged PR. Other cases may require local history |
| Pull request | Flower bud | Public PR metadata where accessible |
| Merged pull request | Flower bloom | Confirmed merge status. Closed alone is insufficient |
| Star | Golden fruit, highlights and effects | Public star total, bounded visual tiers |
| Fork | Seed dispersal | Public fork total or observed fork event |
| Clone | Seed carried away | Future concept. Privileged traffic aggregates have limited coverage and cannot identify an individual local clone |
| Release | Special bloom | Published release metadata |
| Tag | Milestone marker | Observed tag ref |
| Open issue | Amber bud | Public issue data excluding PRs |
| Closed issue | Blooming bud | Observed issue closure |
| Archived repository | Dormant tree | Archive flag, reversible on unarchive |
| Primary language | Species and palette | Repository metadata with Wildwood fallback |
| Contribution consistency | Ambient vitality | Future, clearly scoped dated contribution data with coverage disclosure |

Public event feeds can be incomplete. Webhooks require authorized delivery infrastructure. Private data requires authorized access. Local pulls, clones and unpushed commits cannot be inferred from public repositories. Leave unsupported effects inactive.

P7 Live time uses the viewing device clock without location access. Dawn starts at 05:00, Day at 09:00, Dusk at 16:30 and Night at 19:00. Existing explicit choices stay manual. Selecting a time stores an override, and enabling Live time immediately returns to local time.
