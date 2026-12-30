# ROOTED — Agent instructions

Build a premium mobile-first living personal forest, not a generic dashboard. Read `docs/MEMORY.md` before each task. Read only relevant documents: PRODUCT for requirements, DESIGN_SYSTEM for UI, ARCHITECTURE for data/code, WORLD_ENGINE for 3D, ROADMAP for scope, TESTING for verification, DEPLOYMENT for release. Consult DECISIONS before changing established choices. README describes setup.

## Working contract
- Inspect the repository and git status before changes; preserve unrelated work.
- Implement the smallest complete vertical slice. No fake functionality, silent placeholders, invented test results or credentials.
- Mobile first; desktop usable. Prioritize real interactive 3D and a reliable growth engine.
- Use strict TypeScript, reusable components, deterministic business logic, accessible controls and local-first persistence.
- No generic SaaS cards, gratuitous gradients, glassmorphism, decorative badges or emoji navigation.
- Never bundle unlicensed fonts/models or expose secrets. Do not add paid services without approval.
- Run relevant tests and production build when possible; report actual outcomes and untested areas.
- At the end of every meaningful task update MEMORY (current state, blockers, exact next action), CHANGELOG (actual changes), and DECISIONS if a material choice changed. Keep MEMORY concise; do not duplicate specifications.
- Ask before destructive changes, major scope expansion or architecture replacement.

## First task
Inspect the repository, reconcile these proposed documents with actual files, and report a short implementation plan for the Money Tree vertical slice. Do not claim existing implementation. Wait for approval before full implementation. Subsequent tasks may authorize implementation directly.
