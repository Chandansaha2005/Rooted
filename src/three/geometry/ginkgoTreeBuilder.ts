import * as THREE from 'three';
import { createSeededRandom } from '../../utils/format.ts';
import { createTaperedBranchGeometry, sampleSoilHeight } from './taperedTube.ts';

export interface LeafPlacement {
  position: THREE.Vector3;
  rotation: THREE.Euler;
  scale: number;
  color: THREE.Color;
  phase: number;
}

export interface PropPlacement {
  position: THREE.Vector3;
  rotation: THREE.Euler;
  scale: THREE.Vector3;
  color: THREE.Color;
}

export interface BlossomPlacement {
  position: THREE.Vector3;
  scale: number;
  phase: number;
}

export interface GinkgoStageConfig {
  stage: number;
  trunkHeight: number;
  trunkRadiusStart: number;
  trunkRadiusEnd: number;
  rootFlare: number;
  primaryBranchCount: number;
  secondaryChance: number;
  branchSpread: number;
  leafClusterDensity: number;
  leafScaleBase: number;
  grassCount: number;
  stoneCount: number;
  fallenLeafCount: number;
  budCount: number;
  showSeed: boolean;
  showMossRing: boolean;
  cameraDistance: number;
  cameraTargetY: number;
  canopyTopY: number;
}

const STAGE_CONFIGS: readonly GinkgoStageConfig[] = [
  // Stage 1: Seed
  {
    stage: 1,
    trunkHeight: 0,
    trunkRadiusStart: 0,
    trunkRadiusEnd: 0,
    rootFlare: 0,
    primaryBranchCount: 0,
    secondaryChance: 0,
    branchSpread: 0,
    leafClusterDensity: 0,
    leafScaleBase: 0,
    grassCount: 16,
    stoneCount: 4,
    fallenLeafCount: 0,
    budCount: 0,
    showSeed: true,
    showMossRing: false,
    cameraDistance: 5.0,
    cameraTargetY: 0.35,
    canopyTopY: 0.7,
  },
  // Stage 2: Sprout
  {
    stage: 2,
    trunkHeight: 0.72,
    trunkRadiusStart: 0.055,
    trunkRadiusEnd: 0.022,
    rootFlare: 0.025,
    primaryBranchCount: 2,
    secondaryChance: 0,
    branchSpread: 0.32,
    leafClusterDensity: 3,
    leafScaleBase: 0.28,
    grassCount: 38,
    stoneCount: 5,
    fallenLeafCount: 2,
    budCount: 0,
    showSeed: false,
    showMossRing: true,
    cameraDistance: 5.2,
    cameraTargetY: 0.65,
    canopyTopY: 1.2,
  },
  // Stage 3: Sapling
  {
    stage: 3,
    trunkHeight: 1.38,
    trunkRadiusStart: 0.115,
    trunkRadiusEnd: 0.036,
    rootFlare: 0.06,
    primaryBranchCount: 4,
    secondaryChance: 0.35,
    branchSpread: 0.66,
    leafClusterDensity: 7,
    leafScaleBase: 0.31,
    grassCount: 58,
    stoneCount: 7,
    fallenLeafCount: 10,
    budCount: 0,
    showSeed: false,
    showMossRing: true,
    cameraDistance: 5.9,
    cameraTargetY: 1.0,
    canopyTopY: 2.0,
  },
  // Stage 4: Young
  {
    stage: 4,
    trunkHeight: 1.92,
    trunkRadiusStart: 0.175,
    trunkRadiusEnd: 0.052,
    rootFlare: 0.11,
    primaryBranchCount: 6,
    secondaryChance: 0.65,
    branchSpread: 0.96,
    leafClusterDensity: 10,
    leafScaleBase: 0.34,
    grassCount: 78,
    stoneCount: 9,
    fallenLeafCount: 24,
    budCount: 0,
    showSeed: false,
    showMossRing: true,
    cameraDistance: 6.7,
    cameraTargetY: 1.32,
    canopyTopY: 2.7,
  },
  // Stage 5: Mature
  {
    stage: 5,
    trunkHeight: 2.38,
    trunkRadiusStart: 0.24,
    trunkRadiusEnd: 0.068,
    rootFlare: 0.16,
    primaryBranchCount: 8,
    secondaryChance: 0.85,
    branchSpread: 1.22,
    leafClusterDensity: 13,
    leafScaleBase: 0.36,
    grassCount: 96,
    stoneCount: 11,
    fallenLeafCount: 44,
    budCount: 4,
    showSeed: false,
    showMossRing: true,
    cameraDistance: 7.6,
    cameraTargetY: 1.62,
    canopyTopY: 3.35,
  },
  // Stage 6: Flourishing
  {
    stage: 6,
    trunkHeight: 2.76,
    trunkRadiusStart: 0.295,
    trunkRadiusEnd: 0.078,
    rootFlare: 0.21,
    primaryBranchCount: 10,
    secondaryChance: 0.95,
    branchSpread: 1.48,
    leafClusterDensity: 16,
    leafScaleBase: 0.39,
    grassCount: 115,
    stoneCount: 13,
    fallenLeafCount: 68,
    budCount: 9,
    showSeed: false,
    showMossRing: true,
    cameraDistance: 8.5,
    cameraTargetY: 1.85,
    canopyTopY: 3.9,
  },
  // Stage 7: Ancient
  {
    stage: 7,
    trunkHeight: 3.12,
    trunkRadiusStart: 0.36,
    trunkRadiusEnd: 0.09,
    rootFlare: 0.27,
    primaryBranchCount: 12,
    secondaryChance: 1.0,
    branchSpread: 1.72,
    leafClusterDensity: 19,
    leafScaleBase: 0.42,
    grassCount: 135,
    stoneCount: 15,
    fallenLeafCount: 98,
    budCount: 15,
    showSeed: false,
    showMossRing: true,
    cameraDistance: 9.4,
    cameraTargetY: 2.1,
    canopyTopY: 4.45,
  },
];

export function getGinkgoStageConfig(stage: number): GinkgoStageConfig {
  const idx = Math.max(0, Math.min(STAGE_CONFIGS.length - 1, Math.round(stage) - 1));
  return STAGE_CONFIGS[idx];
}

export interface BuiltGinkgoTree {
  config: GinkgoStageConfig;
  barkGeometries: THREE.BufferGeometry[];
  leaves: LeafPlacement[];
  fallenLeaves: LeafPlacement[];
  grassBlades: PropPlacement[];
  stones: PropPlacement[];
  buds: BlossomPlacement[];
  mossPatches: PropPlacement[];
  dispose: () => void;
}

const LEAF_PALETTE_YOUNG = ['#9AB573', '#B6C574', '#CEC968', '#D8BC54'];
const LEAF_PALETTE_GOLDEN = ['#E6BE52', '#DAA93E', '#F0CF6B', '#C99634', '#EAB948', '#BFA858'];
const LEAF_PALETTE_ANCIENT = ['#F1CE66', '#E5B442', '#F5DA7F', '#D2982D', '#ECBF4A', '#C88E28'];
const FALLEN_PALETTE = ['#C99738', '#B8842E', '#D8B14E', '#A7772C'];
const STONE_PALETTE = ['#CFCBC0', '#BEB9AC', '#D8D3C8', '#ACA89C'];
const GRASS_PALETTE = ['#6E8B5B', '#7F9C66', '#5A754A', '#92AC72'];
const MOSS_PALETTE = ['#7F9764', '#6E8654', '#94AA74'];

export function buildGinkgoTree(seed: number, stage: number): BuiltGinkgoTree {
  const config = getGinkgoStageConfig(stage);
  const rand = createSeededRandom(seed + stage * 131);
  const barkGeometries: THREE.BufferGeometry[] = [];
  const leaves: LeafPlacement[] = [];
  const fallenLeaves: LeafPlacement[] = [];
  const grassBlades: PropPlacement[] = [];
  const stones: PropPlacement[] = [];
  const buds: BlossomPlacement[] = [];
  const mossPatches: PropPlacement[] = [];

  const soilY = sampleSoilHeight(0);
  const palette =
    stage <= 2
      ? LEAF_PALETTE_YOUNG
      : stage <= 5
        ? LEAF_PALETTE_GOLDEN
        : LEAF_PALETTE_ANCIENT;

  const pickColor = (list: readonly string[]) => new THREE.Color(list[Math.floor(rand() * list.length)]);

  const pushLeafCluster = (center: THREE.Vector3, radius: number, count: number, scaleMult = 1) => {
    for (let i = 0; i < count; i += 1) {
      const az = rand() * Math.PI * 2;
      const el = (rand() - 0.35) * Math.PI * 0.72;
      const dist = radius * (0.3 + Math.pow(rand(), 0.65) * 0.75);
      const offset = new THREE.Vector3(
        Math.cos(az) * Math.cos(el) * dist,
        Math.sin(el) * dist * 0.68 + dist * 0.16,
        Math.sin(az) * Math.cos(el) * dist,
      );
      const pos = center.clone().add(offset);
      // Orient leaf radially outward with natural playful tilt
      const rot = new THREE.Euler(
        -0.55 + (rand() - 0.5) * 0.95,
        az + Math.PI * 0.5 + (rand() - 0.5) * 1.1,
        (rand() - 0.5) * 0.7,
        'YXZ',
      );
      leaves.push({
        position: pos,
        rotation: rot,
        scale: config.leafScaleBase * scaleMult * (0.76 + rand() * 0.54),
        color: pickColor(palette),
        phase: rand() * Math.PI * 2,
      });
    }
  };

  if (stage >= 2) {
    // 1. Sculptural curved trunk
    const leanX = (rand() - 0.5) * (0.14 + stage * 0.04);
    const leanZ = (rand() - 0.5) * (0.14 + stage * 0.04);
    const trunkBase = new THREE.Vector3(0, soilY - 0.05, 0);
    const trunkMid1 = new THREE.Vector3(leanX * 0.85, soilY + config.trunkHeight * 0.32, leanZ * 0.6);
    const trunkMid2 = new THREE.Vector3(-leanX * 0.45, soilY + config.trunkHeight * 0.68, leanZ * 1.05);
    const trunkTop = new THREE.Vector3(leanX * 0.35, soilY + config.trunkHeight, -leanZ * 0.3);

    const trunkCurve = new THREE.CatmullRomCurve3([trunkBase, trunkMid1, trunkMid2, trunkTop]);
    barkGeometries.push(
      createTaperedBranchGeometry([trunkBase, trunkMid1, trunkMid2, trunkTop], config.trunkRadiusStart, config.trunkRadiusEnd, {
        tubularSegments: stage >= 5 ? 24 : 16,
        radialSegments: stage >= 5 ? 14 : 10,
        rootFlare: config.rootFlare,
        fluteCount: 5,
        fluteAmp: stage >= 4 ? 0.14 : 0.06,
      }),
    );

    // 2. Sculpted visible surface roots hugging the mound from Sapling upwards
    if (stage >= 3) {
      const rootCount = Math.min(7, stage + 1);
      for (let r = 0; r < rootCount; r += 1) {
        const angle = (r / rootCount) * Math.PI * 2 + (rand() - 0.5) * 0.42;
        const reach = 0.28 + stage * 0.095 + rand() * 0.16;
        const p0 = new THREE.Vector3(Math.cos(angle) * config.trunkRadiusStart * 0.45, soilY + 0.12 + stage * 0.025, Math.sin(angle) * config.trunkRadiusStart * 0.45);
        const p1 = new THREE.Vector3(Math.cos(angle) * reach * 0.55, sampleSoilHeight(reach * 0.55) + 0.06, Math.sin(angle) * reach * 0.55);
        const p2 = new THREE.Vector3(Math.cos(angle) * reach, sampleSoilHeight(reach) - 0.03, Math.sin(angle) * reach);
        barkGeometries.push(
          createTaperedBranchGeometry([p0, p1, p2], config.trunkRadiusStart * 0.42, 0.015, {
            tubularSegments: 10,
            radialSegments: 7,
          }),
        );
      }
    }

    // 3. Crown tip foliage
    pushLeafCluster(trunkTop.clone().add(new THREE.Vector3(0, 0.08, 0)), 0.16 + stage * 0.055, config.leafClusterDensity + 4, 1.05);

    // 4. Primary & secondary tiered branches (golden-angle phyllotaxis for balanced silhouettes)
    const goldenAngle = 2.3999632;
    const baseAngle = rand() * Math.PI * 2;
    for (let i = 0; i < config.primaryBranchCount; i += 1) {
      const frac = config.primaryBranchCount === 1 ? 0.65 : i / Math.max(1, config.primaryBranchCount - 1);
      const t = 0.36 + frac * 0.56;
      const start = trunkCurve.getPointAt(t);
      const angle = baseAngle + i * goldenAngle + (rand() - 0.5) * 0.36;
      const length = config.branchSpread * (1.08 - frac * 0.46) * (0.85 + rand() * 0.32);
      const lift = (0.36 + frac * 0.44 + (rand() - 0.5) * 0.14) * length;

      const mid = new THREE.Vector3(
        start.x + Math.cos(angle) * length * 0.52,
        start.y + lift * 0.42 + (rand() - 0.5) * 0.1,
        start.z + Math.sin(angle) * length * 0.52,
      );
      const end = new THREE.Vector3(
        start.x + Math.cos(angle) * length,
        start.y + lift,
        start.z + Math.sin(angle) * length,
      );

      const bStartRadius = Math.max(0.018, config.trunkRadiusStart * (1 - t * 0.58) * 0.55);
      const bEndRadius = Math.max(0.01, bStartRadius * 0.3);

      barkGeometries.push(
        createTaperedBranchGeometry([start, mid, end], bStartRadius, bEndRadius, {
          tubularSegments: 10,
          radialSegments: 7,
        }),
      );

      const clusterRadius = 0.18 + stage * 0.052;
      pushLeafCluster(end, clusterRadius, config.leafClusterDensity, 1.0);

      // Luminous golden lantern buds inside Mature–Ancient crowns
      if (config.budCount > 0 && buds.length < config.budCount && i % 2 === 0) {
        buds.push({
          position: end.clone().add(new THREE.Vector3((rand() - 0.5) * 0.16, -0.06, (rand() - 0.5) * 0.16)),
          scale: 0.045 + rand() * 0.025,
          phase: rand() * Math.PI * 2,
        });
      }

      // Secondary sub-branches for natural airy ginkgo layers
      if (rand() < config.secondaryChance) {
        const subCount = stage >= 6 && i < 6 ? 2 : 1;
        for (let s = 0; s < subCount; s += 1) {
          const subOrigin = mid.clone().lerp(end, 0.25 + rand() * 0.35);
          const side = s === 0 ? (rand() > 0.5 ? 1 : -1) : -1;
          const subAngle = angle + side * (0.58 + rand() * 0.45);
          const subLen = length * (0.48 + rand() * 0.26);
          const subMid = new THREE.Vector3(
            subOrigin.x + Math.cos(subAngle) * subLen * 0.5,
            subOrigin.y + subLen * 0.24,
            subOrigin.z + Math.sin(subAngle) * subLen * 0.5,
          );
          const subEnd = new THREE.Vector3(
            subOrigin.x + Math.cos(subAngle) * subLen,
            subOrigin.y + subLen * (0.48 + rand() * 0.25),
            subOrigin.z + Math.sin(subAngle) * subLen,
          );
          barkGeometries.push(
            createTaperedBranchGeometry([subOrigin, subMid, subEnd], bStartRadius * 0.58, bEndRadius * 0.72, {
              tubularSegments: 7,
              radialSegments: 6,
            }),
          );
          pushLeafCluster(subEnd, clusterRadius * 0.85, Math.max(4, Math.floor(config.leafClusterDensity * 0.72)), 0.9);
          if (config.budCount > 0 && buds.length < config.budCount && rand() < 0.45) {
            buds.push({
              position: subEnd.clone().add(new THREE.Vector3(0, -0.04, 0)),
              scale: 0.036 + rand() * 0.02,
              phase: rand() * Math.PI * 2,
            });
          }
        }
      }
    }
  }

  // 5. Grass blade tufts clustered organically across the soil mound
  for (let i = 0; i < config.grassCount; i += 1) {
    const r = 0.22 + Math.pow(rand(), 0.72) * 1.24;
    const angle = rand() * Math.PI * 2;
    const y = sampleSoilHeight(r);
    const scaleH = 0.34 + rand() * 0.42 + Math.min(0.18, stage * 0.02);
    grassBlades.push({
      position: new THREE.Vector3(Math.cos(angle) * r, y - 0.02, Math.sin(angle) * r),
      rotation: new THREE.Euler((rand() - 0.5) * 0.16, rand() * Math.PI * 2, (rand() - 0.5) * 0.18),
      scale: new THREE.Vector3(0.8 + rand() * 0.5, scaleH, 0.85),
      color: pickColor(GRASS_PALETTE),
    });
  }

  // 6. Sculpted smooth matte stones around the base & mound edge
  for (let i = 0; i < config.stoneCount; i += 1) {
    const r = 0.42 + rand() * 0.98;
    const angle = (i / Math.max(1, config.stoneCount)) * Math.PI * 2 + (rand() - 0.5) * 0.65;
    const y = sampleSoilHeight(r);
    const s = 0.08 + rand() * 0.14;
    stones.push({
      position: new THREE.Vector3(Math.cos(angle) * r, y + s * 0.18, Math.sin(angle) * r),
      rotation: new THREE.Euler(rand() * 0.4, rand() * Math.PI * 2, rand() * 0.4),
      scale: new THREE.Vector3(s * (1.1 + rand() * 0.45), s * (0.58 + rand() * 0.24), s * (0.95 + rand() * 0.4)),
      color: pickColor(STONE_PALETTE),
    });
  }

  // 7. Soft pillow moss cushions near trunk & plinth rim
  if (config.showMossRing) {
    const mossCount = 10 + stage * 3;
    for (let i = 0; i < mossCount; i += 1) {
      const r = 0.95 + rand() * 0.48;
      const angle = rand() * Math.PI * 2;
      const y = sampleSoilHeight(r);
      const s = 0.14 + rand() * 0.18;
      mossPatches.push({
        position: new THREE.Vector3(Math.cos(angle) * r, y + 0.015, Math.sin(angle) * r),
        rotation: new THREE.Euler((rand() - 0.5) * 0.15, rand() * Math.PI * 2, (rand() - 0.5) * 0.15),
        scale: new THREE.Vector3(s * (1.1 + rand() * 0.4), s * 0.28, s * (1 + rand() * 0.35)),
        color: pickColor(MOSS_PALETTE),
      });
    }
  }

  // 8. Fallen golden ginkgo leaves resting on soil & moss
  for (let i = 0; i < config.fallenLeafCount; i += 1) {
    const r = 0.24 + Math.pow(rand(), 0.78) * 1.24;
    const angle = rand() * Math.PI * 2;
    const y = sampleSoilHeight(r);
    fallenLeaves.push({
      position: new THREE.Vector3(Math.cos(angle) * r, y + 0.018, Math.sin(angle) * r),
      rotation: new THREE.Euler(-Math.PI * 0.48 + (rand() - 0.5) * 0.2, rand() * Math.PI * 2, (rand() - 0.5) * 0.18),
      scale: 0.22 + rand() * 0.14,
      color: pickColor(FALLEN_PALETTE),
      phase: rand() * Math.PI * 2,
    });
  }

  return {
    config,
    barkGeometries,
    leaves,
    fallenLeaves,
    grassBlades,
    stones,
    buds,
    mossPatches,
    dispose: () => {
      for (const geo of barkGeometries) {
        geo.dispose();
      }
    },
  };
}
