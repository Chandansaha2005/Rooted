# ROOTED. — Art direction and interface

PIVOT-01’s art amendment governs the environment. Aim for the richness of a stylized 3D game and the clarity of a minimal mobile interface.

## Connection screen

Use the original AI-generated ginkgo illustration in `src/assets/ginkgo.webp` as decorative cover art. It represents no specific account or measured growth. The custom leaf mark, quiet green controls, Archivo Black and Inter frame one username field. The searchable collection exposes each project’s history status alongside the 3D world. Keep this list available as a keyboard-accessible selection surface.

## Environmental art

| Reference | Principle to study | Application in ROOTED |
|---|---|---|
| Valorant | Saturated colour grouping, stylized geometry, painted surfaces and strong light | Separate sunlit edges from cool shadow planes on bark, paths and stone |
| Genshin Impact | Rich vegetation, natural vistas and atmospheric perspective | Layer foreground grass, distinct midground trees and distant softened ridges |
| Kena: Bridge of Spirits | Organic forest detail and expressive wildlife | Cluster moss, mushrooms and flowers around roots and give animals readable resting and feeding gestures |
| Not Boring | Typography, minimal interaction design and motion | Editorial type, restrained controls, responsive feedback and fluid camera easing |

Use original compositions and models. References grant no asset rights. Record the source, author, license, attribution and modification and redistribution permissions of external textures, models, audio and fonts before use. Exclude anything with unclear rights.

Design one connected landscape with changes in elevation, natural trails, pockets of dense undergrowth and deliberate clearings. Optional streams or ponds can guide the eye. Keep tree silhouettes legible against varied backgrounds. Let golden fruit catch the light without overwhelming a species’ colour. Check the same view in daylight, rain, mist and twilight.

Use cinematic directional lighting, sky fill, natural contact shadows and atmospheric depth. Blend textured soil, worn paths, grass and rock by slope and moisture. Combine procedural or hand-painted-style albedo, selective normal detail, roughness variation and vertex colour. Show bark grain along branches and vein or edge variation on leaves. Add wind-driven foliage, drifting particles and animated water where present. Avoid uniform flat surfaces, simple sphere-and-cylinder crowns and excessive bloom.

## Interface

- Reserve the existing ivory `#F5F3E9`, ink `#26352B`, forest `#426044`, sage `#A8BC83` and sand `#DDBB83` tokens for quiet interface elements. The landscape has its own rich palette.
- Use oversized editorial headings and compact, tabular metadata. Prefer GATUR Black only where licensed. Use bundled Archivo Black for display and Inter for supporting text, both SIL OFL 1.1. Preserve dev-only font isolation and [D12](DECISIONS.md).
- Give Connect one primary action. Keep refresh, overview and selection discoverable in the garden. Show focus details on a contrast-safe bottom sheet or narrow desktop side panel. Keep the selected crown and trunk visible while the sheet moves.
- Preserve negative space around text. Avoid dashboard grids, stacked cards, glassmorphism, decorative badges and gratuitous UI gradients. Supply text alongside colour for status and stage.
- Support tap to focus, drag to explore, pinch or wheel to zoom, keyboard selection, explicit reset and predictable Back/Escape. A drag must not select a tree. Sheet scrolling must not move the camera.
- Target 44px touch controls, visible focus, safe-area insets, dynamic viewport height and keyboard-safe forms. In short landscape keep controls reachable beside the world. Reduced motion replaces camera flights and bursts with immediate state changes.

Review actual screenshots and interactions using [TESTING](TESTING.md). Species, material budgets and simulation belong in [WORLD_ENGINE](WORLD_ENGINE.md).

P4.2 evaluates up to 16 camera directions against nearby crowns per focus. Direct hits outrank grazing canopy edges. Enter in repository search focuses the exact match or the first result. Search remains available for fully obscured roots.

P4.2 uses a broken ochre trail edge, changing meadow greens across the slope, deeper bark grain, warm directional highlights, and small mushroom colonies beside mossy stones. All geometry and surface patterns are generated locally.

Single-repository overview follows the persisted root and measured crown dimensions, including a lone survivor in a previously larger garden.

P5.2 uses curved instanced leaves with a procedural nine-cell mask atlas. Rounded edges, veining and five-petal cherry blossoms carry surface detail. A small warm grazing-light contribution suggests transmission. Species-specific curl and bounded lateral forks vary silhouettes without replacing commit stages.

The repository index is an ivory side sheet on desktop and a safe-area bottom sheet on phones. It pairs species labels with language, uses a pinned search field and reveals metadata on demand. The arboretum has no GitHub links and always identifies simulated activity.

Final polish (2026-12-31): the focus panel displays clamped repository descriptions and explicitly notes `(all authors)` alongside the default branch. Exported PNG captions include the active freshness/coverage state (`Live`, `Cached`, `Incomplete` or `Demo · Simulated activity`) plus the `Every commit grows something.` tagline. Display `h2` tracking uses `-0.015em` for crisp `Archivo Black` legibility inside repository sheets. All four lighting presets pair ACES Filmic tone mapping with a gradient sky dome; Golden hour is the default showcase preset and Nighttime pairs starlight, warm stone lanterns and fireflies for high readability.

P7 groups search, settings, reframe and sharing in one cream dock. Garden settings use two compact four-column icon selectors, native checkboxes styled as switches, and a volume range. The mobile sheet respects safe areas. Export captions stack below 580 physical pixels.
