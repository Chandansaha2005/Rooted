# ROOTED.
**Every commit grows something.**

Your code. Your forest.

ROOTED turns a developer’s GitHub profile into one explorable 3D garden. Each repository grows in a stable location. Commits shape maturity, programming language shapes the species and stars bring golden fruit.

**Simple functionality. Complex beauty.**

## What runs today

Enter a public GitHub username such as `octocat` and choose **Find repositories**. Tap a tree to focus it, or use **Find a tree** to search. Drag to orbit, right-drag or use two fingers to pan, scroll or pinch to zoom. The profile menu opens the searchable list and account switcher. WebGL failures leave that list available.

The last public snapshot and layout for each profile stay in this browser’s IndexedDB. GitHub quotas may require multiple refreshes. An unknown count shows a closed silver bud. Only confirmed empty repositories get a seed.

Open **Garden settings** in the bottom dock for Auto, Low, Medium or High graphics, sound, volume and Live time. Choose Dawn, Day, Dusk or Night to hold that time until you turn Live time back on. Squirrels visit at Dusk and fireflies take over at Night. Focus a repository and watch the Gardener approach after the camera settles.

All five owner-cleared MP3s are bundled. Birds play through Dusk and crickets at Night. Select a tree to hear a cue. A gesture may be required for sound. After opening a garden online and allowing the offline worker to finish, the last saved garden can reopen without a network connection. Audio may require connectivity.

Public lookup works without a visitor login. The default static build shares the network’s public GitHub quota. A compatible server can use the [optional read-only backend](docs/DEPLOYMENT.md). Keep credentials out of the frontend.

Enter in search focuses the exact or first matching name. Birds and butterflies move independently. System reduced motion pauses ambient animation and camera flights.

## Local setup

Use Node 24 and npm 11. From the repository root, run `npm ci` and then `npm run dev`. Public lookup needs no credentials or proprietary fonts. Browser storage is origin-specific.

Run `npm run typecheck`, `npm test` and `npm run build`. Use `npm run preview` for the generated `dist/`. No lint script is configured. See [Testing](docs/TESTING.md) for the scope of existing checks.

The current stack includes React 19, strict TypeScript, Vite 8, Tailwind 4, Three.js, React Three Fiber, Drei, Zustand, Dexie, Zod and Vitest.

## Project guide

Start with [AGENTS](AGENTS.md) and the [handoff](docs/MEMORY.md). Read the [product specification](docs/PRODUCT.md), [visual direction](docs/DESIGN_SYSTEM.md), [world engine](docs/WORLD_ENGINE.md), [architecture](docs/ARCHITECTURE.md) and [roadmap](docs/ROADMAP.md) as needed.

The supplied Embarko Student Challenge deadline is **31 December 2026, 23:59 IST**. See [deployment](docs/DEPLOYMENT.md) for outstanding checks.

## Release candidate

Deployment is paused. See the [release guide](docs/DEPLOYMENT.md), [browser checks](docs/TESTING.md) and [competition draft](docs/SUBMISSION.md). A public URL has yet to be verified.
