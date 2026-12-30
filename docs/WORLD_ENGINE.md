# Living world and 3D engine

## Rendering
Real-time Three.js via React Three Fiber; one active canvas. Original procedural geometry or licensed GLB/GLTF assets. Seeded variation, curved tapered trunk, natural branches, layered foliage, species-specific silhouettes, matte materials, soft lighting. Avoid cone trees, random sphere stacks, excessive bloom and mismatched art.

## Growth
Seven stages: Seed, Sprout, Sapling, Young, Mature, Flourishing, Ancient. Distinct geometry, not just scaling. Continuous subtle development between thresholds; major milestone animation. Suggested environmental unlocks: soil/grass, small plants, butterflies, animal, flowers/birds, fruits, rare effects. Growth and temporary condition separate. No permanent death for inactivity or ordinary spending. After maximum stage, optional seasonal rewards.

## Worlds
Golden ginkgo/squirrel; indigo bonsai/fireflies; cherry blossom/rabbit; oak/deer/butterflies; autumn maple/fox. Reuse one scene system with species configuration. Start with one exceptional tree and one animal, expand only after quality gate.

## Ambient simulation
Time-based local day/night, sunrise/sunset, sunny/cloudy/rainy/windy conditions (simulated, not actual weather). Branch sway, falling leaves/petals, grass motion, clouds, fireflies and butterflies. Animal finite-state machine: idle, wander, eat, sleep, react; bounded navigation, seeded timing, touch reaction. Simulate only while active; reconstruct state on resume without claiming background execution.

## Feedback
Positive log: water/particles toward roots, pulse through trunk, new foliage. Milestone: camera reframing and transformation. Budget setback: temporary clouds/leaf loss; rest days neutral. Tap tree: gentle sway; tap animal: reaction. Orbit and zoom constrained; explicit alternatives for accessibility.

## Historical replay (stretch)
Recompute growth from timestamped activities and milestone events using deterministic seed/configuration; reconstruct recorded progress, not invented historical weather. Timeline changes must not mutate live state.

## Performance
Adaptive DPR, instancing, reusable geometry/materials, limited lights/shadow maps, bounded particles, lazy assets, resource disposal, pause hidden rendering, reduced-motion/low quality. Target 60 FPS capable devices, usable 30 FPS lower tier; measure before claiming. WebGL failure/context loss fallback preserves tracking. Avoid simultaneous live canvases in forest previews.
