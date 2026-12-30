# Technical architecture (proposed)

React + strict TypeScript + Vite; Tailwind; Three.js/R3F/Drei; Motion; Zustand; Dexie/IndexedDB; Zod for validation; Vitest/Playwright. PWA optional. Confirm package compatibility and host constraints first.

## Boundaries
`src/app`, `components/ui`, `features/{onboarding,forest,trees,activities,money,developer,study,health,history,settings}`, `engine/{growth,milestones,environment,simulation}`, `three/{scenes,trees,animals,materials,lighting,weather,particles,interactions}`, `services/{storage,github,audio}`, `store`, `types`, `utils`, `styles`, `assets`, `tests`.

Pure growth engine consumes validated records and configuration; renderer consumes derived state, never owns business logic. Storage repository isolates persistence. GitHub service isolates external calls. UI dispatches actions and subscribes to derived state. Avoid per-frame React updates.

## Entities
- Tree: id, name, category, species, theme, createdAt, goal, unit, thresholds, seed, openingBalanceMinor (money), archived.
- Activity: id, treeId, kind, value, unit, description, timestamp, source, externalId?, category?. Money amounts are integer minor units, nonnegative input with direction determined by kind.
- GrowthState: currentProgress, highestEarnedMilestone, stage, nextThreshold, fraction, consistency, unlockedAssets.
- MilestoneEvent: id, treeId, threshold, timestamp, supporting activity reference where applicable.
- EnvironmentState: timeOfDay, weather, wind, transient effect, ambient configuration.
- Settings: schemaVersion, sound, reducedMotion, graphicsQuality, currency, timezone policy.

## Rules
Money balance = opening + income − expenses; preserve negative values. Study sums minutes; developer counts distinct local calendar days across manual/imported activity; health/custom use configured unit and aggregation. Validate ordered thresholds and consistent units. Stage 1 is baseline; for categories with seven positive milestones, map first milestone to stage 1 achievement and subsequent milestones to stages 2–7 (document UI semantics). Clamp only visual fractions, not balances. Record earned milestones separately from current progress; ordinary negative activity does not revoke them. Corrections/deletions replay valid activity and remove unsupported milestone awards; document this distinction. Handle equal timestamps deterministically by ID. Use explicit local-day/timezone policy for streaks and test DST/date boundaries.

## Persistence/security
Versioned IndexedDB, validated import/export, graceful storage errors, no mandatory account. Local data may be cleared by browser; disclose this. No claim of encryption. Never expose API secrets. No analytics by default. Demo dataset isolated. GitHub public API adapter must disclose coverage; authenticated integration requires secure backend and explicit approval. Do not invent deployment compatibility.
