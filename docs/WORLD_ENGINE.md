# Living garden — World engine

One active Three.js scene in React Three Fiber contains all the profile’s plants on one explorable surface. Keep terrain, sky, lighting, camera and simulation shared. A repository never gets its own canvas, pedestal, island or separate focus scene.

## P4.1 implementation

P4.2 supersedes the fixed P4.1 budgets. The nearest ten detailed plants use the tier’s full density and remaining detailed plants use thinner clusters. Remaining plants use instanced species silhouettes or buds. Distant detail and fruit return on approach. A three-by-three window of 15-unit ground cells shares meshes and materials. Terrain uses a profile height field, painted vertex colours and tiled grain. The statically updated directional shadow map covers the local clearing. Reduced motion requests frames on demand. Normal rendering follows the graphics tier below. Time of day and weather remain future work.

## Terrain and persistent placement

- Derive terrain from profile ID and a versioned world seed. Sample a continuous height field across cell seams. Blend organic slopes, clearings, trails and optional water. Reserve path, water and steep regions before assigning trees.
- Start near a recognizable clearing. For an initial batch sort stable repository IDs, then use seeded candidates in widening rings. Check the spatial index for collisions using mature crown clearance. Place new arrivals near occupied areas and expand the perimeter only when needed.
- Persist each profile’s repository ID → slot and coordinates with the layout version. Keep existing roots pinned on refresh, rename, language change, archive and pagination reorder. Reserve unavailable slots. Never silently regenerate the map during a layout upgrade. Seeded reconstruction on another device may differ without the saved placement history.
- Position roots at the terrain height. Plant grass, moss, flowers, mushrooms and textured stones in clusters along path edges and around trunks. Keep routes and sight lines clear. Render nearby sectors at higher detail while retaining every plant’s world location.

## Species registry

These are configurable visual targets. Start with distinct representative silhouettes and expand the registry under [ROADMAP](ROADMAP.md). Use ID-seeded variation in lean, branching rhythm, crown spread and leaf clusters within each species. Keep identity stable through growth.

| Primary language | Species | Distinguishing geometry and colour |
|---|---|---|
| JavaScript | Golden Ginkgo | Upright forks, layered sprays of notched gold fans |
| TypeScript | Blue Jacaranda | Broad airy umbrella, fine compound leaves and blue-violet sprays |
| Python | Emerald Willow | Arching limbs and long cascading green fronds |
| Java | Crimson Maple | Spreading tiers and pointed red palmate leaves |
| C++ | Violet Oak | Heavy twisting limbs, deeply lobed leaves and a broad violet crown |
| HTML | Cherry Blossom | Low spreading forks and clusters of pale pink flowers |
| CSS | Lavender Tree | Slender upright stems and lavender flower spikes |
| Rust | Copperwood | Furrowed tapering trunk, angular limbs and copper leaf clusters |
| Other or unknown | Wildwood | Irregular native branching, mixed green leaf shapes and an open crown |

Use [PRODUCT](PRODUCT.md) as the single threshold and metaphor reference. Vary taper, height, branch count and order, canopy tiers and foliage density across stages. Add small interpolated changes and bounded late maturity. Keep the trunk and major limbs recognizable as a plant grows. Avoid uniform mesh scaling and primitive stacks.

Use deterministic fruit sockets. The first star adds a visible golden fruit where growth permits. For a seed, use a gold glint until it can support fruit. Higher totals unlock clustered fruit, gold edging and brief particle accents. Use capped tiers for fruit, branches, flowers and effects. Show exact counts in focus. Keep species colours distinguishable from awards.

## Navigation and life

Select by hit testing visible trees or choosing an accessible repository name. Map instance IDs to repository IDs. Frame bounds using viewport aspect ratio, terrain occlusion and sheet insets. Move the same camera from overview to crown and roots. Allow cancel, orbit, zoom, pan, return and reset. Preserve context when synchronizing.

Start with wind waves through grass and leaves, drifting petals and a small butterfly population. Expand to squirrels, rabbits, birds and butterflies with independent wander, rest, feed, perch and react states. Use bounded navigation, seeded timing, obstacle avoidance and distance-based update frequency. Wildlife and weather require no user maintenance.

Drive sunrise, day, sunset and night from local time. Blend directional sun, sky fill, natural shadows, moving clouds, mist, rain and fireflies. Weather is simulated. Animate water with small ripples where present. Coordinate foliage wind, falling leaves, germination, branching, blooms and fruit emergence with the shared clock. Keep ambient motion separate from GitHub evidence. No death for inactivity or archival. Pause hidden work, reconstruct ambient state on resume and avoid queued bursts. Provide reduced motion, opt-in environmental audio and optional supported haptics.

## Rendering experiments

Follow [art direction](DESIGN_SYSTEM.md). Share material and geometry variants. Test texture atlases with mip padding, compressed textures with compatible fallbacks, painted or procedural albedo, selective normal maps, vertex tint, roughness variation and blended terrain by slope. Use simple wind deformation with trunk anchors, stylized foliage shading and low-cost animated water. Check transparency overdraw, texture memory and shader cost on mobile.

Group instanced ground cover, leaves and repeated props by sector for frustum culling. Use distance LOD with hysteresis and keep silhouettes and selection IDs stable. Pool particles, cap shadow casters by distance, reuse static shadows where practical and dispose unused sector resources. Never allocate per-repository lights or animation loops.

| Proposed setting | Rendering policy to measure |
|---|---|
| Low | Lower DPR, early LOD, clustered vegetation, contact shadows, minimal particles and simplified water |
| Medium | Moderate DPR and draw range, nearby directional shadows and layered vegetation |
| High | Richer ground cover, longer LOD range, higher shadow detail and atmospheric effects within measured limits |
| Auto | Start conservatively, adapt DPR and detail using sustained frame time and cooldowns, allow manual override |

Keep species, data and focus available at every quality level. Verify preset feasibility before exposing options. On WebGL failure or context loss provide accessible repository information, timestamps, links and retry. [Testing](TESTING.md) defines the measurement plan. No garden performance figures are verified.

### P4.2 graphics budgets

The garden settings button stores a local quality preference. Auto starts at Medium and reacts to sampled frame rate. Low, Medium and High cap detailed trees at 6, 14 and 32 respectively. DPR ceilings are 0.85, 1.2 and 1.65. Low uses contact shadows, Medium and High use 768 and 1536 pixel local shadow maps. No tier changes inventory or slots.

### P5.1 habitat

Seeded agents choose local flower heads or ground destinations. Independent flight, landing and rest phases drive articulated wings in the shared frame loop. Low, Medium and High cap butterflies at 3/6/10 and birds at 1/2/3. A bounded pool of leaf, petal and pollen flecks follows the local clearing. Cloud banks turn slowly above the distant ridges. Reduced motion freezes ambient time. The habitat accepts local geometry, time and a rendering budget only. No GitHub events or writes occur here.

The Canvas owns the active DPR cap so progress renders cannot reset it. Memoize the world across unchanged scene props.

### P5.2 landscape

Layout v1 retains every x/z slot. Multi-scale smooth lattice noise drives terrain height, slope, moss, flower colonies and woodland variation. Three continuous ridge bands and broadleaf stands frame the playable terrain. Standard materials reuse the same tile as bump and albedo. Soft PCF shadows run only above Low.

### P5.2 pond

The space around (4,4) is a depression in the same ground mesh. The shoreline field also excludes meadow plants. Depth tint, a transparent ripple shader and Fresnel sky tint approximate water without a reflection pass. The surface does not refract geometry. One instanced timber batch supplies the arched bridge. Two, four or six koi follow timed loops under the surface. The shared motion clock freezes for reduced motion.

### P5.2 light

Morning, Daytime, Golden hour (default) and Nighttime use separate directional, hemisphere, background and fog values. Shadow updates follow changes to the light or camera focus. Night adds one local pool light. High uses a shallow caustic pattern on the submerged ground. All tiers reuse the sky tint for the pond. Reduced motion freezes the shared ripple and koi time. There is no automatic clock or weather service.

Far repository trees use curved sprays baked from the same leaf silhouettes. Their shared CPU canvas is cached across camera moves. Low reduces the woodland and outer terrain tessellation. The near budget remains 6, 14 and 32 by tier.

### P5.2 final visual pass

- Single-draw-call procedural sky dome (`sky.ts`) renders zenith-to-horizon gradients, horizon haze, sun/moon glow and twinkling Nighttime stars behind fog-tinted vertex-shaded cumulus clouds (`life.ts`). `<Canvas>` uses ACES Filmic tone mapping with per-preset exposure (`light.ts`) and antialiasing enabled.
- Two sculpted Japanese stone lanterns (`toro`), stepping stones and bronze post finials frame the pond footbridge (`pond.ts`). Dual warm point lights illuminate the bridge at Nighttime; bounded dusk/night fireflies (`20`/`34`/`54` by tier) hover above the pond and clearing. Bridge wood uses real lighting without emissive glow. Understory rocks, mushrooms and grass clear the bridge footprint.
- Koi use `vertexColors: true` for calico/kohaku/gold markings; shore stones use procedural bump mapping and the pond surface blends a subtle shoreline foam ring. High pond-floor caustics require submerged depth above `0.06` units.
- Rolling alpine ridge bands replace steep spikes. Distant woodland combines broadleaf and soft-tiered cedar silhouettes with upward-biased normals. Meadow grass uses 4-blade fanned curved tufts per instance. Buttress roots seat deeper, Cherry Blossom petals are smaller/denser blush clusters, golden fruits are warm-gold tucked closer to branches, and Seed/Unknown buds omit `vertexColors` so instance colors render cleanly.

P7 supersedes dusk fireflies. Dawn and Day run birds and butterflies, Dusk also permits squirrels, and Night pauses flight and runs 20/34/54 independently pulsing motes. Low uses additive sprites only. Medium and High add two and three non-shadow lights within 1.48 units of selected insects.

### P7 Gardener

No GLB or rigged asset was supplied. The original character in character.ts batches colored forms per joint and uses a shared rough material. It exposes a root group and pose function for replacement. Its bridge spawn uses the planks’ height function. The rounded face has static features and animated head motion.

Gardener travel uses a bounded half-unit search with sampled sight lines. It indexes trunks and loaded rocks by cell, blocks shore and rails, and samples the arch on the deck. A selection waits for camera arrival, chooses a side approach, slows and faces the tree. Changing IDs cancels the previous route. Reduced motion leaves the companion at rest. Distant travel accelerates beyond 24 units.

At Dusk one, two or three original articulated squirrels reuse the same meshes. They sample short paths with the Gardener clearance index, excluding the bridge. Foraging, alert poses, hiding and brief sprints alternate on seeded intervals. Outside Dusk the simulation stops. Cover is approximated by sinking into grass. They do not climb trees.

P7 contact shading uses a single four-instance transparent mesh tilted to sampled terrain or deck normals. Hops shrink the contact and hidden animals skip it. Star and foam masks use ordered smoothstep bounds for portability.
