import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type { TreeEffectEvent, WeatherMood } from '../../types/domain.ts';
import { buildGinkgoTree } from '../geometry/ginkgoTreeBuilder.ts';
import {
  createCeramicPlinthGeometry,
  createContactShadowTexture,
  createGinkgoLeafGeometry,
  createGrassBladeGeometry,
  createSoilMoundGeometry,
  sampleSoilHeight,
} from '../geometry/taperedTube.ts';

interface MoneyTreeSceneProps {
  seed: number;
  stage: number;
  weatherMood: WeatherMood;
  reducedMotion: boolean;
  lastEffect: TreeEffectEvent | null;
  onTreeTap: () => void;
}

const MAX_DROPS = 26;
const MAX_FALLING = 28;
const MAX_BURST = 34;

// Pre-allocated static instance pool ceilings across all 7 stages
const MAX_CANOPY_LEAVES = 640;
const MAX_FALLEN_LEAVES = 160;
const MAX_GRASS_BLADES = 200;
const MAX_STONES = 32;
const MAX_MOSS_PATCHES = 48;
const MAX_BUDS = 32;

interface DropState {
  active: boolean;
  age: number;
  life: number;
  start: THREE.Vector3;
  target: THREE.Vector3;
  arcHeight: number;
}

interface FallingLeafState {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  rot: THREE.Euler;
  spin: THREE.Vector3;
  scale: number;
  swayPhase: number;
  active: boolean;
}

interface BurstState {
  active: boolean;
  age: number;
  life: number;
  origin: THREE.Vector3;
  vel: THREE.Vector3;
  rot: THREE.Euler;
  spin: THREE.Vector3;
  scale: number;
}

const dummy = new THREE.Object3D();

export function MoneyTreeScene({
  seed,
  stage,
  weatherMood,
  reducedMotion,
  lastEffect,
  onTreeTap,
}: MoneyTreeSceneProps) {
  const { camera, size } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const treeGroupRef = useRef<THREE.Group | null>(null);
  const leafInstRef = useRef<THREE.InstancedMesh | null>(null);
  const fallenInstRef = useRef<THREE.InstancedMesh | null>(null);
  const grassInstRef = useRef<THREE.InstancedMesh | null>(null);
  const stoneInstRef = useRef<THREE.InstancedMesh | null>(null);
  const mossInstRef = useRef<THREE.InstancedMesh | null>(null);
  const budInstRef = useRef<THREE.InstancedMesh | null>(null);
  const dropInstRef = useRef<THREE.InstancedMesh | null>(null);
  const fallingInstRef = useRef<THREE.InstancedMesh | null>(null);
  const burstInstRef = useRef<THREE.InstancedMesh | null>(null);
  const rippleRef = useRef<THREE.Mesh | null>(null);
  const keyLightRef = useRef<THREE.DirectionalLight | null>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight | null>(null);

  // Reusable shared geometries & materials
  const shared = useMemo(() => {
    const plinthGeo = createCeramicPlinthGeometry();
    const soilGeo = createSoilMoundGeometry();
    const leafGeo = createGinkgoLeafGeometry();
    const grassGeo = createGrassBladeGeometry();
    const stoneGeo = new THREE.DodecahedronGeometry(1, 1);
    const mossGeo = new THREE.SphereGeometry(1, 12, 8);
    const budGeo = new THREE.SphereGeometry(1, 12, 10);
    const dropGeo = new THREE.SphereGeometry(0.055, 8, 8);
    const rippleGeo = new THREE.RingGeometry(0.28, 0.36, 40);
    rippleGeo.rotateX(-Math.PI / 2);
    const shadowGeo = new THREE.PlaneGeometry(5.6, 5.6);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowTex = createContactShadowTexture();

    const plinthMat = new THREE.MeshStandardMaterial({
      color: '#EAE3D2',
      roughness: 0.78,
      metalness: 0.02,
    });
    const soilMat = new THREE.MeshStandardMaterial({
      color: '#6C5A47',
      roughness: 0.96,
      metalness: 0,
    });
    const barkMat = new THREE.MeshStandardMaterial({
      color: '#6B5847',
      roughness: 0.9,
      metalness: 0.02,
    });
    const leafMat = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      roughness: 0.62,
      metalness: 0.04,
      side: THREE.DoubleSide,
    });
    const fallenMat = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      roughness: 0.78,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });
    const grassMat = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      roughness: 0.85,
      metalness: 0,
      side: THREE.DoubleSide,
    });
    const stoneMat = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      roughness: 0.88,
      metalness: 0.02,
    });
    const mossMat = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      roughness: 0.94,
      metalness: 0,
    });
    const budMat = new THREE.MeshStandardMaterial({
      color: '#FCE7A2',
      emissive: '#E6AE3E',
      emissiveIntensity: 0.52,
      roughness: 0.4,
      metalness: 0.08,
    });
    const dropMat = new THREE.MeshStandardMaterial({
      color: '#9FD0CE',
      emissive: '#6BAEA9',
      emissiveIntensity: 0.18,
      roughness: 0.22,
      metalness: 0.05,
    });
    const fallingMat = new THREE.MeshStandardMaterial({
      color: '#E5B442',
      roughness: 0.68,
      metalness: 0.04,
      side: THREE.DoubleSide,
    });
    const burstMat = new THREE.MeshStandardMaterial({
      color: '#F3D26B',
      emissive: '#C99438',
      emissiveIntensity: 0.25,
      roughness: 0.52,
      metalness: 0.08,
      side: THREE.DoubleSide,
    });
    const seedMat = new THREE.MeshStandardMaterial({
      color: '#C79647',
      roughness: 0.52,
      metalness: 0.08,
    });
    const rippleMat = new THREE.MeshBasicMaterial({
      color: '#88BCB8',
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });

    return {
      plinthGeo,
      soilGeo,
      leafGeo,
      grassGeo,
      stoneGeo,
      mossGeo,
      budGeo,
      dropGeo,
      rippleGeo,
      shadowGeo,
      shadowTex,
      plinthMat,
      soilMat,
      barkMat,
      leafMat,
      fallenMat,
      grassMat,
      stoneMat,
      mossMat,
      budMat,
      dropMat,
      fallingMat,
      burstMat,
      seedMat,
      rippleMat,
    };
  }, []);

  useEffect(() => {
    return () => {
      shared.plinthGeo.dispose();
      shared.soilGeo.dispose();
      shared.leafGeo.dispose();
      shared.grassGeo.dispose();
      shared.stoneGeo.dispose();
      shared.mossGeo.dispose();
      shared.budGeo.dispose();
      shared.dropGeo.dispose();
      shared.rippleGeo.dispose();
      shared.shadowGeo.dispose();
      shared.shadowTex?.dispose();
      shared.plinthMat.dispose();
      shared.soilMat.dispose();
      shared.barkMat.dispose();
      shared.leafMat.dispose();
      shared.fallenMat.dispose();
      shared.grassMat.dispose();
      shared.stoneMat.dispose();
      shared.mossMat.dispose();
      shared.budMat.dispose();
      shared.dropMat.dispose();
      shared.fallingMat.dispose();
      shared.burstMat.dispose();
      shared.seedMat.dispose();
      shared.rippleMat.dispose();
    };
  }, [shared]);

  // Procedural stage geometry
  const built = useMemo(() => buildGinkgoTree(seed, stage), [seed, stage]);

  useEffect(() => {
    return () => built.dispose();
  }, [built]);

  // Populate static instanced meshes when stage/seed changes
  useEffect(() => {
    const syncColoredInstances = (
      mesh: THREE.InstancedMesh | null,
      items: readonly { position: THREE.Vector3; rotation: THREE.Euler; scale: number | THREE.Vector3; color: THREE.Color }[],
      capacity: number,
    ) => {
      if (!mesh) return;
      const count = Math.min(items.length, capacity);
      for (let i = 0; i < count; i += 1) {
        const item = items[i];
        dummy.position.copy(item.position);
        dummy.rotation.copy(item.rotation);
        if (typeof item.scale === 'number') {
          dummy.scale.setScalar(item.scale);
        } else {
          dummy.scale.copy(item.scale);
        }
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        mesh.setColorAt(i, item.color);
      }
      mesh.count = count;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      if (count > 0) mesh.computeBoundingSphere();
    };

    syncColoredInstances(leafInstRef.current, built.leaves, MAX_CANOPY_LEAVES);
    syncColoredInstances(fallenInstRef.current, built.fallenLeaves, MAX_FALLEN_LEAVES);
    syncColoredInstances(grassInstRef.current, built.grassBlades, MAX_GRASS_BLADES);
    syncColoredInstances(stoneInstRef.current, built.stones, MAX_STONES);
    syncColoredInstances(mossInstRef.current, built.mossPatches, MAX_MOSS_PATCHES);

    if (budInstRef.current) {
      const count = Math.min(built.buds.length, MAX_BUDS);
      for (let i = 0; i < count; i += 1) {
        const bud = built.buds[i];
        dummy.position.copy(bud.position);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(bud.scale);
        dummy.updateMatrix();
        budInstRef.current.setMatrixAt(i, dummy.matrix);
      }
      budInstRef.current.count = count;
      budInstRef.current.instanceMatrix.needsUpdate = true;
      if (count > 0) budInstRef.current.computeBoundingSphere();
    }
  }, [built]);

  // Mutable animation state (never triggers React re-renders)
  const anim = useRef({
    time: 0,
    wobbleVel: 0,
    wobbleAngle: 0,
    growthPop: 1,
    growthPopVel: 0,
    rippleAge: 99,
    cameraGoalActive: false,
    cameraGoalPos: new THREE.Vector3(4.2, 2.5, 5.2),
    cameraGoalTarget: new THREE.Vector3(0, 0.9, 0),
    lastEffectId: 0,
    lastStage: stage,
    keyColorGoal: new THREE.Color('#FFF8EA'),
    hemiSkyGoal: new THREE.Color('#EDF2EC'),
  });

  const dropsRef = useRef<DropState[]>(
    Array.from({ length: MAX_DROPS }, () => ({
      active: false,
      age: 0,
      life: 0.9,
      start: new THREE.Vector3(),
      target: new THREE.Vector3(),
      arcHeight: 1.4,
    })),
  );

  const fallingRef = useRef<FallingLeafState[]>(
    Array.from({ length: MAX_FALLING }, (_, i) => ({
      pos: new THREE.Vector3(
        Math.cos(i * 1.7) * 0.9,
        1.2 + (i % 6) * 0.45,
        Math.sin(i * 1.7) * 0.9,
      ),
      vel: new THREE.Vector3(0, -0.35, 0),
      rot: new THREE.Euler(i * 0.4, i * 0.9, 0),
      spin: new THREE.Vector3(1.1, 1.4, 0.8),
      scale: 0.22 + (i % 4) * 0.04,
      swayPhase: i * 0.85,
      active: false,
    })),
  );

  const burstRef = useRef<BurstState[]>(
    Array.from({ length: MAX_BURST }, () => ({
      active: false,
      age: 0,
      life: 1.4,
      origin: new THREE.Vector3(),
      vel: new THREE.Vector3(),
      rot: new THREE.Euler(),
      spin: new THREE.Vector3(),
      scale: 0.25,
    })),
  );

  // Fit the plinth and the full orbit of the seeded crown. A leaf extends
  // up to about 0.8 local units from its stem. Reserve a margin for sway.
  const elevation = stage === 1 ? 0.45 : 0.28;
  const targetY = built.config.cameraTargetY;
  const aspect = size.width / Math.max(1, size.height);
  const halfFov = THREE.MathUtils.degToRad(camera instanceof THREE.PerspectiveCamera ? camera.fov / 2 : 18);
  const distance = useMemo(() => {
    const horizontal = Math.atan(Math.tan(halfFov) * Math.max(aspect, 0.25) * 0.9);
    const projectedRadius = Math.hypot(Math.cos(elevation), 1 / Math.tan(horizontal));
    let fit = Math.max(built.config.cameraDistance * 1.12, 1.75 * projectedRadius);
    for (const { position, scale } of built.leaves) {
      const radius = Math.hypot(position.x, position.z) + scale * 0.8;
      const height = position.y + scale * 0.8 - targetY;
      fit = Math.max(fit, radius * projectedRadius + height * Math.sin(elevation));
    }
    return fit;
  }, [aspect, built, elevation, halfFov, targetY]);

  useEffect(() => {
    const azimuth = camera.position.lengthSq() > 0.01
      ? Math.atan2(camera.position.x, camera.position.z)
      : 0.62;
    anim.current.cameraGoalTarget.set(0, targetY, 0);
    anim.current.cameraGoalPos.set(
      Math.sin(azimuth) * Math.cos(elevation) * distance,
      targetY + Math.sin(elevation) * distance,
      Math.cos(azimuth) * Math.cos(elevation) * distance,
    );

    if (reducedMotion) {
      camera.position.copy(anim.current.cameraGoalPos);
      if (controlsRef.current) {
        controlsRef.current.target.copy(anim.current.cameraGoalTarget);
        controlsRef.current.update();
      }
      anim.current.cameraGoalActive = false;
    } else {
      anim.current.cameraGoalActive = true;
    }

    if (stage !== anim.current.lastStage) {
      anim.current.lastStage = stage;
      if (!reducedMotion) {
        anim.current.growthPop = 0.72;
        anim.current.growthPopVel = 0;
        anim.current.wobbleVel += 2.2;
      }
    }
  }, [distance, targetY, elevation, camera, reducedMotion, stage]);

  // Trigger ambient light goal by mood
  useEffect(() => {
    if (weatherMood === 'cloudy') {
      anim.current.keyColorGoal.set('#E9EFEA');
      anim.current.hemiSkyGoal.set('#D5DFDB');
    } else if (weatherMood === 'calm') {
      anim.current.keyColorGoal.set('#F9F1DF');
      anim.current.hemiSkyGoal.set('#E4ECE4');
    } else {
      anim.current.keyColorGoal.set('#FFF7E6');
      anim.current.hemiSkyGoal.set('#EFF4EE');
    }
  }, [weatherMood]);

  // Spawn visual effects when store emits events
  useEffect(() => {
    if (!lastEffect || lastEffect.id === anim.current.lastEffectId) return;
    anim.current.lastEffectId = lastEffect.id;

    if (lastEffect.type === 'reset-camera') {
      anim.current.cameraGoalTarget.set(0, targetY, 0);
      anim.current.cameraGoalPos.set(
        Math.sin(0.55) * Math.cos(elevation) * distance,
        targetY + Math.sin(elevation) * distance,
        Math.cos(0.55) * Math.cos(elevation) * distance,
      );
      anim.current.cameraGoalActive = !reducedMotion;
      if (reducedMotion) {
        camera.position.copy(anim.current.cameraGoalPos);
        if (controlsRef.current) {
          controlsRef.current.target.copy(anim.current.cameraGoalTarget);
          controlsRef.current.update();
        }
      }
      return;
    }

    if (reducedMotion) return;

    if (lastEffect.type === 'tap') {
      anim.current.wobbleVel += 3.1;
      // Rustle a couple of golden leaves on tap
      let spawned = 0;
      for (const f of fallingRef.current) {
        if (!f.active && spawned < 5 && stage >= 2) {
          const ang = Math.random() * Math.PI * 2;
          const r = 0.25 + Math.random() * Math.max(0.3, built.config.branchSpread * 0.72);
          f.active = true;
          f.pos.set(Math.cos(ang) * r, built.config.canopyTopY * (0.58 + Math.random() * 0.34), Math.sin(ang) * r);
          f.vel.set((Math.random() - 0.5) * 0.28, -0.3 - Math.random() * 0.18, (Math.random() - 0.5) * 0.28);
          f.scale = 0.2 + Math.random() * 0.08;
          spawned += 1;
        }
      }
      return;
    }

    if (lastEffect.type === 'income') {
      anim.current.wobbleVel += 1.65;
      anim.current.growthPop = Math.min(1, anim.current.growthPop * 0.96 + 0.001);
      anim.current.rippleAge = 0;

      // Arc gentle dew droplets onto the soil mound
      for (let i = 0; i < MAX_DROPS; i += 1) {
        const drop = dropsRef.current[i];
        const ang = (i / MAX_DROPS) * Math.PI * 2 + Math.random() * 0.4;
        const spreadR = 0.3 + Math.random() * 0.75;
        drop.active = true;
        drop.age = -Math.random() * 0.28;
        drop.life = 0.65 + Math.random() * 0.35;
        drop.start.set(Math.cos(ang) * 0.95, 2.2 + Math.random() * 1.1, Math.sin(ang) * 0.95);
        drop.target.set(Math.cos(ang) * spreadR, sampleSoilHeight(spreadR) + 0.02, Math.sin(ang) * spreadR);
        drop.arcHeight = 0.55 + Math.random() * 0.45;
      }
      return;
    }

    if (lastEffect.type === 'expense') {
      anim.current.wobbleVel -= 2.1;
      // Gentle autumn leaf drift — never harsh or destructive
      let spawned = 0;
      const targetCount = stage >= 2 ? 9 : 0;
      for (const f of fallingRef.current) {
        if (!f.active && spawned < targetCount) {
          const ang = Math.random() * Math.PI * 2;
          const r = 0.25 + Math.random() * Math.max(0.35, built.config.branchSpread * 0.8);
          f.active = true;
          f.pos.set(Math.cos(ang) * r, built.config.canopyTopY * (0.55 + Math.random() * 0.35), Math.sin(ang) * r);
          f.vel.set(0.28 + Math.random() * 0.22, -0.38 - Math.random() * 0.2, (Math.random() - 0.5) * 0.2);
          f.scale = 0.22 + Math.random() * 0.1;
          spawned += 1;
        }
      }
      return;
    }

    if (lastEffect.type === 'milestone') {
      anim.current.wobbleVel += 2.6;
      anim.current.rippleAge = 0;
      const originY = Math.max(0.85, built.config.canopyTopY * 0.72);
      for (let i = 0; i < MAX_BURST; i += 1) {
        const b = burstRef.current[i];
        const ang = (i / MAX_BURST) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
        const speed = 1.15 + Math.random() * 1.45;
        b.active = true;
        b.age = -Math.random() * 0.18;
        b.life = 1.25 + Math.random() * 0.7;
        b.origin.set(0, originY, 0);
        b.vel.set(Math.cos(ang) * speed, 0.7 + Math.random() * 1.3, Math.sin(ang) * speed);
        b.rot.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
        b.spin.set((Math.random() - 0.5) * 5, (Math.random() - 0.5) * 5, (Math.random() - 0.5) * 4);
        b.scale = 0.18 + Math.random() * 0.14;
      }
    }
  }, [built.config.branchSpread, distance, elevation, targetY, built.config.canopyTopY, camera, lastEffect, reducedMotion, stage]);

  // Frame loop — zero React state updates
  useFrame((_state, rawDelta) => {
    if (typeof document !== 'undefined' && document.hidden) return;
    const dt = Math.min(rawDelta, 0.05);
    const a = anim.current;
    a.time += dt;

    // 1. Softly interpolate studio lighting mood
    if (keyLightRef.current) {
      keyLightRef.current.color.lerp(a.keyColorGoal, dt * 1.8);
    }
    if (hemiLightRef.current) {
      hemiLightRef.current.color.lerp(a.hemiSkyGoal, dt * 1.8);
    }

    // 2. Smooth camera reframing (cancelled immediately if user drags)
    if (a.cameraGoalActive && controlsRef.current) {
      const alpha = 1 - Math.exp(-3.4 * dt);
      camera.position.lerp(a.cameraGoalPos, alpha);
      controlsRef.current.target.lerp(a.cameraGoalTarget, alpha);
      controlsRef.current.update();
      if (
        camera.position.distanceToSquared(a.cameraGoalPos) < 0.0008 &&
        controlsRef.current.target.distanceToSquared(a.cameraGoalTarget) < 0.0008
      ) {
        a.cameraGoalActive = false;
      }
    }

    // 3. Springy trunk wobble + gentle wind sway + growth pop
    if (treeGroupRef.current) {
      const springK = 34;
      const damp = 5.4;
      a.wobbleVel += (-springK * a.wobbleAngle - damp * a.wobbleVel) * dt;
      a.wobbleAngle += a.wobbleVel * dt;

      const windAmp = reducedMotion ? 0 : weatherMood === 'cloudy' ? 0.024 : 0.011;
      const windFreq = weatherMood === 'cloudy' ? 1.65 : 0.92;
      const swayZ = windAmp * Math.sin(a.time * windFreq) + a.wobbleAngle * 0.05;
      const swayX = windAmp * 0.5 * Math.cos(a.time * (windFreq * 0.7)) + a.wobbleAngle * 0.02;

      a.growthPopVel += ((1 - a.growthPop) * 48 - a.growthPopVel * 7.2) * dt;
      a.growthPop += a.growthPopVel * dt;
      const s = reducedMotion ? 1 : Math.max(0.6, a.growthPop);

      treeGroupRef.current.rotation.set(swayX, 0, swayZ);
      treeGroupRef.current.scale.set(s, s, s);
    }

    // 4. Water/dew ripple ring on soil mound
    if (rippleRef.current) {
      if (a.rippleAge < 1.25) {
        a.rippleAge += dt;
        const p = Math.min(1, a.rippleAge / 1.25);
        const s = 0.7 + p * 3.2;
        rippleRef.current.scale.set(s, 1, s);
        shared.rippleMat.opacity = (1 - p) * (1 - p) * 0.55;
        rippleRef.current.visible = true;
      } else {
        rippleRef.current.visible = false;
      }
    }

    // 5. Dew droplets animation
    if (dropInstRef.current) {
      let activeCount = 0;
      for (let i = 0; i < MAX_DROPS; i += 1) {
        const drop = dropsRef.current[i];
        if (!drop.active) continue;
        drop.age += dt;
        if (drop.age < 0) continue;
        if (drop.age >= drop.life) {
          drop.active = false;
          continue;
        }
        const t = drop.age / drop.life;
        const x = THREE.MathUtils.lerp(drop.start.x, drop.target.x, t);
        const z = THREE.MathUtils.lerp(drop.start.z, drop.target.z, t);
        const y = THREE.MathUtils.lerp(drop.start.y, drop.target.y, t) + Math.sin(t * Math.PI) * drop.arcHeight;
        const s = Math.sin(t * Math.PI) * 1.15;
        dummy.position.set(x, y, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(s, s * 1.25, s);
        dummy.updateMatrix();
        dropInstRef.current.setMatrixAt(activeCount, dummy.matrix);
        activeCount += 1;
      }
      dropInstRef.current.count = activeCount;
      dropInstRef.current.instanceMatrix.needsUpdate = true;
    }

    // 6. Ambient + triggered falling golden ginkgo leaves
    if (fallingInstRef.current) {
      if (!reducedMotion && stage >= 3 && Math.random() < dt * (weatherMood === 'cloudy' ? 1.15 : 0.45)) {
        const idleLeaf = fallingRef.current.find((item) => !item.active);
        if (idleLeaf) {
          const ang = Math.random() * Math.PI * 2;
          const r = 0.25 + Math.random() * Math.max(0.35, built.config.branchSpread * 0.78);
          idleLeaf.active = true;
          idleLeaf.pos.set(Math.cos(ang) * r, built.config.canopyTopY * (0.62 + Math.random() * 0.3), Math.sin(ang) * r);
          idleLeaf.vel.set((Math.random() - 0.5) * 0.14, -0.26 - Math.random() * 0.14, (Math.random() - 0.5) * 0.14);
          idleLeaf.scale = 0.19 + Math.random() * 0.08;
        }
      }

      let activeCount = 0;
      for (const f of fallingRef.current) {
        if (!f.active) continue;
        f.pos.addScaledVector(f.vel, dt);
        f.pos.x += Math.sin(a.time * 2.1 + f.swayPhase) * dt * 0.22;
        f.pos.z += Math.cos(a.time * 1.7 + f.swayPhase) * dt * 0.18;
        f.rot.x += f.spin.x * dt;
        f.rot.y += f.spin.y * dt;
        f.rot.z += f.spin.z * dt;
        if (f.pos.y < -0.5) {
          f.active = false;
          continue;
        }
        dummy.position.copy(f.pos);
        dummy.rotation.copy(f.rot);
        dummy.scale.setScalar(f.scale);
        dummy.updateMatrix();
        fallingInstRef.current.setMatrixAt(activeCount, dummy.matrix);
        activeCount += 1;
      }
      fallingInstRef.current.count = activeCount;
      fallingInstRef.current.instanceMatrix.needsUpdate = true;
    }

    // 7. Milestone golden petal burst
    if (burstInstRef.current) {
      let activeCount = 0;
      for (const b of burstRef.current) {
        if (!b.active) continue;
        b.age += dt;
        if (b.age < 0) continue;
        if (b.age >= b.life) {
          b.active = false;
          continue;
        }
        const t = b.age / b.life;
        b.origin.addScaledVector(b.vel, dt);
        b.vel.multiplyScalar(Math.exp(-1.8 * dt));
        b.vel.y -= 1.35 * dt;
        b.rot.x += b.spin.x * dt;
        b.rot.y += b.spin.y * dt;
        b.rot.z += b.spin.z * dt;
        const s = b.scale * Math.sin(Math.min(1, t * 1.15) * Math.PI);
        dummy.position.copy(b.origin);
        dummy.rotation.copy(b.rot);
        dummy.scale.setScalar(Math.max(0.001, s));
        dummy.updateMatrix();
        burstInstRef.current.setMatrixAt(activeCount, dummy.matrix);
        activeCount += 1;
      }
      burstInstRef.current.count = activeCount;
      burstInstRef.current.instanceMatrix.needsUpdate = true;
    }

    // 8. Soft luminous pulse on Mature–Ancient golden lantern buds
    if (budInstRef.current && built.buds.length > 0 && !reducedMotion) {
      shared.budMat.emissiveIntensity = 0.45 + 0.16 * Math.sin(a.time * 1.8);
    }
  });

  const soilCenterY = sampleSoilHeight(0);

  return (
    <>
      <color attach="background" args={['#F5F3E9']} />
      <fog attach="fog" args={['#F5F3E9', 14, 28]} />

      {/* Studio clay lighting rig */}
      <hemisphereLight ref={hemiLightRef} args={['#EFF4EE', '#C8BDA4', 0.92]} />
      <directionalLight
        ref={keyLightRef}
        position={[5.5, 8.5, 6.2]}
        intensity={1.65}
        color="#FFF7E6"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-3.6}
        shadow-camera-right={3.6}
        shadow-camera-top={5.2}
        shadow-camera-bottom={-1.5}
        shadow-camera-near={1}
        shadow-camera-far={22}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
        shadow-radius={4}
      />
      <directionalLight position={[-5.2, 4.0, -4.5]} intensity={0.48} color="#DCE6DC" />
      <directionalLight position={[0, -3.5, 2.5]} intensity={0.22} color="#E6D9BE" />

      {/* Sculptural diorama plinth */}
      <group
        onClick={(e) => {
          e.stopPropagation();
          onTreeTap();
        }}
        onPointerOver={() => {
          if (typeof document !== 'undefined') document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          if (typeof document !== 'undefined') document.body.style.cursor = 'auto';
        }}
      >
        <mesh
          geometry={shared.plinthGeo}
          material={shared.plinthMat}
          receiveShadow
          castShadow
        />
        <mesh
          geometry={shared.soilGeo}
          material={shared.soilMat}
          receiveShadow
        />

        {/* Soft studio floor contact shadow under plinth */}
        {shared.shadowTex && (
          <mesh position={[0, -0.585, 0]} geometry={shared.shadowGeo}>
            <meshBasicMaterial
              map={shared.shadowTex}
              transparent
              opacity={0.78}
              depthWrite={false}
            />
          </mesh>
        )}

        {/* Watering / milestone ripple ring */}
        <mesh
          ref={rippleRef}
          position={[0, soilCenterY + 0.035, 0]}
          geometry={shared.rippleGeo}
          material={shared.rippleMat}
          visible={false}
        />

        {/* Ground details */}
        <instancedMesh
          ref={stoneInstRef}
          args={[shared.stoneGeo, shared.stoneMat, MAX_STONES]}
          castShadow
          receiveShadow
          frustumCulled={false}
          visible={built.stones.length > 0}
        />
        <instancedMesh
          ref={mossInstRef}
          args={[shared.mossGeo, shared.mossMat, MAX_MOSS_PATCHES]}
          receiveShadow
          frustumCulled={false}
          visible={built.mossPatches.length > 0}
        />
        <instancedMesh
          ref={grassInstRef}
          args={[shared.grassGeo, shared.grassMat, MAX_GRASS_BLADES]}
          receiveShadow
          frustumCulled={false}
          visible={built.grassBlades.length > 0}
        />
        <instancedMesh
          ref={fallenInstRef}
          args={[shared.leafGeo, shared.fallenMat, MAX_FALLEN_LEAVES]}
          receiveShadow
          frustumCulled={false}
          visible={built.fallenLeaves.length > 0}
        />

        {/* Stage 1 sculpted golden ginkgo seed resting on warm soil */}
        {built.config.showSeed && (
          <group position={[0, soilCenterY + 0.08, 0]}>
            <mesh castShadow receiveShadow material={shared.seedMat} scale={[1, 1.32, 0.85]}>
              <sphereGeometry args={[0.16, 20, 16]} />
            </mesh>
            {/* Subtle emerging crest tip */}
            <mesh position={[0, 0.19, 0]} rotation={[0.12, 0, -0.18]} castShadow>
              <coneGeometry args={[0.045, 0.16, 12]} />
              <meshStandardMaterial color="#8AA362" roughness={0.68} />
            </mesh>
            <mesh position={[0.06, 0.25, 0.02]} rotation={[-0.4, 0.6, -0.6]} geometry={shared.leafGeo} scale={0.18}>
              <meshStandardMaterial color="#B6C574" roughness={0.62} side={THREE.DoubleSide} />
            </mesh>
          </group>
        )}

        {/* Living tree assembly (trunk, branches, canopy leaves, buds) */}
        <group ref={treeGroupRef}>
          {built.barkGeometries.map((geo, idx) => (
            <mesh
              key={`bark_${stage}_${idx}`}
              geometry={geo}
              material={shared.barkMat}
              castShadow
              receiveShadow
            />
          ))}
          <instancedMesh
            ref={leafInstRef}
            args={[shared.leafGeo, shared.leafMat, MAX_CANOPY_LEAVES]}
            castShadow
            receiveShadow
            frustumCulled={false}
            visible={built.leaves.length > 0}
          />
          <instancedMesh
            ref={budInstRef}
            args={[shared.budGeo, shared.budMat, MAX_BUDS]}
            frustumCulled={false}
            visible={built.buds.length > 0}
          />
        </group>

        {/* Transient effect particle pools */}
        <instancedMesh
          ref={dropInstRef}
          args={[shared.dropGeo, shared.dropMat, MAX_DROPS]}
          frustumCulled={false}
        />
        <instancedMesh
          ref={fallingInstRef}
          args={[shared.leafGeo, shared.fallingMat, MAX_FALLING]}
          frustumCulled={false}
        />
        <instancedMesh
          ref={burstInstRef}
          args={[shared.leafGeo, shared.burstMat, MAX_BURST]}
          frustumCulled={false}
        />
      </group>

      <OrbitControls
        ref={controlsRef}
        makeDefault
        enablePan={false}
        enableDamping
        dampingFactor={0.07}
        minDistance={2.8}
        maxDistance={Math.max(13.5, distance * 1.4)}
        minPolarAngle={0.28}
        maxPolarAngle={Math.PI * 0.49}
        target={[0, built.config.cameraTargetY, 0]}
        onStart={() => {
          anim.current.cameraGoalActive = false;
        }}
      />
    </>
  );
}
