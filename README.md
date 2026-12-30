# ROOTED.
**Every commit grows something.**

Your code. Your forest.

ROOTED will turn a developer’s GitHub profile into one explorable 3D garden. Each repository grows in a stable location. Commits shape maturity, programming language shapes the species and stars bring golden fruit.

**Simple functionality. Complex beauty.**

## What runs today

The existing P1 prototype still opens a single Money Tree with local IndexedDB data. PIVOT-01 changes the product specification and art direction only. GitHub lookup, repository growth and the continuous garden are planned. Implementation awaits documentation approval.

## Local setup

Use Node 24 and npm 11. From the repository root, run `npm ci` and then `npm run dev`. The prototype needs no credentials or proprietary fonts. Browser storage is origin-specific.

Run `npm run typecheck`, `npm test` and `npm run build`. Use `npm run preview` for the generated `dist/`. No lint script is configured. See [Testing](docs/TESTING.md) for the scope of existing checks.

The current stack includes React 19, strict TypeScript, Vite 8, Tailwind 4, Three.js, React Three Fiber, Drei, Zustand, Dexie, Zod and Vitest.

## Project guide

Start with [AGENTS](AGENTS.md) and the [handoff](docs/MEMORY.md). Read the [product specification](docs/PRODUCT.md), [visual direction](docs/DESIGN_SYSTEM.md), [world engine](docs/WORLD_ENGINE.md), [architecture](docs/ARCHITECTURE.md) and [roadmap](docs/ROADMAP.md) as needed.

The supplied Embarko Student Challenge deadline is **31 December 2026, 23:59 IST**. See [deployment](docs/DEPLOYMENT.md) for outstanding checks.
