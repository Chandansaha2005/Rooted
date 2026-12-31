import { contacts } from './contacts.ts';
import { squirrels } from './squirrels.ts';
import { companion,paths } from './navigation.ts';
import { gardener } from './character.ts';
import { wildlife, lighting, type Atmosphere } from '../../engine/garden/light.ts';
import { fireflies, skyDome } from './sky.ts';
import { pond } from './pond.ts';
import { reveal } from './reveal.ts';
import { habitat } from './life.ts';
import { adaptiveTier, tiers, type Quality, type Tier } from "../../engine/garden/quality.ts";
import { memo, useState, useLayoutEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { InventoryChanges } from '../../services/github/sync.ts';
import type { GardenSnapshot } from '../../services/storage/gardenDb.ts';
import { describe } from '../../engine/garden/plant.ts';
import { elevation, extendLayout } from '../../engine/garden/layout.ts';
import { dimensions, type Planted } from './botany.ts';
import { cellSize, groundAssets, landscape, retirePatch, understory } from './landscape.ts';
import { clearView, grove, pick } from './grove.ts';
import { disposeGroup, v } from './mesh.ts';

interface Props {
  gesture:()=>void;
  atmosphere:Atmosphere;
  quality: Quality;
  garden: GardenSnapshot;
  cached: boolean;
  changes?: InventoryChanges;
  selected?: number;
  reset: number;
  select: (id: number) => void;
  failed: () => void;
}

function plantsFor(garden: GardenSnapshot, cached: boolean) {
  const { repositories, profile } = garden;
  const layout = extendLayout(
    profile.id,
    repositories.map((r) => r.id),
    garden.layout,
  );
  const slots = new Map(layout.slots.map((s) => [s.id, s]));
  return repositories.map((repo) => {
    const { x, z } = slots.get(repo.id)!;
    const root = v(x, elevation(x, z, profile.id), z);
    return dimensions(describe(repo, garden.observedAt, cached), root);
  });
}

function Scene({ gesture, atmosphere, quality, garden, cached, changes, selected, reset, select, failed, auto, setAuto }:
  Props & { auto:Tier; setAuto:(tier:Tier)=>void }) {
  const sky=lighting[atmosphere];
  const budget = tiers[quality === 'Auto' ? auto : quality];
  const { scene, gl, size, invalidate } = useThree();
  const camera = useThree((state) => state.camera) as T.PerspectiveCamera;
  const plants = useMemo(() => plantsFor(garden, cached), [garden, cached]);
  const profile = garden.profile.id;
  const edge = useMemo(() => plants.reduce((r, p) => Math.max(r, p.root.length() + 5), 14), [plants]);
  const climate = useMemo(() => ({ value: 0 }), []);
  const control = useRef<OrbitControls | null>(null);
  const flight = useRef({ active: false, position: v(), target: v(), x: 0, y: 0 });
  const ready = useRef(false);
  const reduced = useMemo(() => matchMedia('(prefers-reduced-motion: reduce)'), []);
  const detail = useRef<{ center: T.Vector3; trees: T.Group } | null>(null);
  const assets = useMemo(() => groundAssets(climate), [climate]);
  useLayoutEffect(() => () => assets.dispose(), [assets]);
  const cells = useRef(new Map<string, T.Group>());
  const perf = useRef({ elapsed: 0, frames: 0, streak:0 });
  const burst = useRef<T.Points<T.BufferGeometry, T.PointsMaterial> | null>(null);
  const burstStart = useRef(0);
  const elapsedActors=useRef(0);
  const child=useMemo(()=>gardener(profile),[profile]);
  const shadows=useMemo(()=>contacts(profile),[profile]);
  useLayoutEffect(()=>{scene.add(shadows.mesh);return shadows.dispose;},[scene,shadows]);
  const nav=useMemo(()=>paths(profile),[profile]);
  const guide=useMemo(()=>companion(child,nav),[child,nav]);
  const colony=useMemo(()=>squirrels(nav,budget),[nav,budget]);
  useLayoutEffect(()=>{
    scene.add(colony.group);
    return ()=>disposeGroup(colony.group);
  },[colony,scene]);
  useLayoutEffect(()=>{
    scene.add(child.group);
    return ()=>disposeGroup(child.group);
  },[child,scene]);
  const pool=useMemo(()=>pond(profile,budget,climate),[profile,budget,climate]);
  useLayoutEffect(()=>{
    scene.add(pool.group);
    return ()=>disposeGroup(pool.group);
  },[pool,scene]);
  const dome=useMemo(()=>skyDome(Math.max(150,edge*4.5),climate),[edge,climate]);
  useLayoutEffect(()=>{
    scene.add(dome.mesh);
    return ()=>{dome.mesh.removeFromParent();dome.mesh.geometry.dispose();dome.mesh.material.dispose();};
  },[dome,scene]);
  const motes=useMemo(()=>fireflies(profile,budget,climate),[profile,budget,climate]);
  useLayoutEffect(()=>{
    scene.add(motes.points);
    return ()=>{motes.points.removeFromParent();motes.points.geometry.dispose();motes.points.material.map?.dispose();motes.points.material.dispose();};
  },[motes,scene]);
  const life = useMemo(() => habitat(profile,budget), [profile,budget]);
  useLayoutEffect(() => {
    scene.add(life.group);
    return () => disposeGroup(life.group);
  },[scene,life]);
  const light = useRef<T.DirectionalLight>(null);
  useLayoutEffect(()=>{
    const capture=(event:Event)=>{
      if(gl.getContext().isContextLost()) return;
      gl.render(scene,camera);
      event.preventDefault();
    };
    gl.domElement.addEventListener('rooted-capture',capture);
    return ()=>gl.domElement.removeEventListener('rooted-capture',capture);
  },[gl,scene,camera]);
  const fill=useRef<T.HemisphereLight>(null);
  const initial=useRef(sky).current;
  const lightBlend=useRef({left:0,previous:atmosphere});
  const color=useMemo(()=>new T.Color(),[]);
  const direction=useMemo(()=>v(),[]);
  useLayoutEffect(()=>{
    const blend=lightBlend.current;
    blend.left=blend.previous!==atmosphere && !reduced.matches?1.6:0;
    blend.previous=atmosphere;
    invalidate();
  },[atmosphere,reduced,invalidate]);

  // Blend from current values so rapid overrides never jump back to an old preset.
  function lightStep(dt:number){
    const blend=lightBlend.current;
    if(blend.left<0)return;
    const f=blend.left>0?Math.min(1,dt/blend.left):1;
    const sun=light.current!,hemi=fill.current!;
    sun.position.lerp(direction.fromArray(sky.position).add(sun.target.position),f);
    sun.color.lerp(color.set(sky.sun),f);
    sun.intensity+=(sky.power-sun.intensity)*f;
    hemi.color.lerp(color.set(sky.fill),f);
    hemi.groundColor.lerp(color.set(sky.bounce),f);
    hemi.intensity+=(sky.ambient-hemi.intensity)*f;
    scene.fog?.color.lerp(color.set(sky.fog),f);
    if(scene.background instanceof T.Color)scene.background.lerp(color.set(sky.sky),f);
    gl.toneMappingExposure+=(sky.exposure-gl.toneMappingExposure)*f;
    dome.update(atmosphere,f);
    if(f===1 || Math.floor(blend.left*6)!==Math.floor((blend.left-dt)*6))gl.shadowMap.needsUpdate=true;
    blend.left=f===1?-1:blend.left-dt;
  }
  useLayoutEffect(()=>{
    lightBlend.current.left=Math.max(0,lightBlend.current.left);
    life.setCloudColor(sky.cloud);
    pool.setLanternGlow(sky.lanternGlow);
    invalidate();
  },[sky,life,pool,dome,edge,invalidate]);
  const current = plants.find((p) => p.id === selected);

  useLayoutEffect(() => {
    const controls = new OrbitControls(camera, gl.domElement);
    controls.minDistance = 1.85;
    controls.minPolarAngle = 0.12;
    controls.maxPolarAngle = Math.PI * 0.455;
    controls.enableDamping = !reduced.matches;
    controls.dampingFactor = 0.105;
    controls.screenSpacePanning = false;
    controls.zoomSpeed = 0.84;
    controls.rotateSpeed = .72;
    controls.addEventListener('change', () => invalidate());
    controls.addEventListener('start', () => {
      flight.current.active = false;
    });
    control.current = controls;
    const lost = (e: Event) => {
      e.preventDefault();
      failed();
    };
    gl.domElement.addEventListener('webglcontextlost', lost);
    gl.shadowMap.autoUpdate = false;
    return () => {
      gl.domElement.removeEventListener('webglcontextlost', lost);
      controls.dispose();
    };
  }, [camera, gl, reduced, failed]);

  useLayoutEffect(() => {
    const canvas = gl.domElement;
    let down: PointerEvent | undefined;
    const start = (e: PointerEvent) => {
      down = e.isPrimary && e.button === 0 ? e : undefined;
    };
    const move = (e: PointerEvent) => {
      if (down && Math.hypot(e.clientX - down.clientX, e.clientY - down.clientY) > 6) {
        gesture();
        down=undefined;
      }
    };
    const end = (e: PointerEvent) => {
      move(e);
      if (down?.pointerId !== e.pointerId) return;
      down = undefined;
      const bounds = canvas.getBoundingClientRect();
      const ray = new T.Raycaster();
      ray.setFromCamera(
        new T.Vector2(
          ((e.clientX - bounds.left) / bounds.width) * 2 - 1,
          1 - ((e.clientY - bounds.top) / bounds.height) * 2,
        ),
        camera,
      );
      const id = pick(ray.ray, plants);
      if (id !== undefined && id===selected) gesture();
      else if (id !== undefined) select(id);
    };
    const cancel = () => { down = undefined; };
    canvas.addEventListener('pointercancel', cancel);
    canvas.addEventListener('pointerdown', start);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', end);
    return () => {
      canvas.removeEventListener('pointercancel', cancel);
      canvas.removeEventListener('pointerdown', start);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', end);
    };
  }, [plants, camera, gl, select, selected, gesture]);

  useLayoutEffect(() => {
    gl.domElement.dataset.quality = quality === 'Auto' ? auto : quality;
  },[budget,quality,gl,auto]);

  useLayoutEffect(() => {
    const world = landscape(profile,edge,budget,climate);
    scene.add(world);
    const sun = light.current!;
    scene.add(sun.target);
    control.current!.maxDistance = edge * 2.8;
    camera.far = Math.max(180, edge * 6);
    camera.updateProjectionMatrix();
    return () => {
      disposeGroup(world);
      sun.target.removeFromParent();
    };
  }, [profile, scene, edge, camera,budget,climate]);

  useLayoutEffect(() => {
    const patches = cells.current;
    return () => {
      patches.forEach(retirePatch);
      patches.clear();
    };
  }, [profile, edge,budget]);

  const consumed = useRef(changes);
  const activeReveal = useRef<ReturnType<typeof reveal>>(undefined);
  function updateDetail(center: T.Vector3, cue?:InventoryChanges) {
    const col = Math.round(center.x / cellSize);
    const row = Math.round(center.z / cellSize);
    const visible = new Set<string>();
    for (let x = col - 1; x <= col + 1; x++) {
      for (let z = row - 1; z <= row + 1; z++) {
        const key = x + ',' + z;
        visible.add(key);
        if (cells.current.has(key)) continue;
        const patch = understory(profile, x, z, edge, assets,budget);
        scene.add(patch);
        cells.current.set(key, patch);
      }
    }
    for (const [key, patch] of cells.current) {
      if (visible.has(key)) continue;
      retirePatch(patch);
      cells.current.delete(key);
    }
    nav.rebuild(plants,cells.current.values());
    life.relocate(center,cells.current);
    activeReveal.current = cue && reveal(plants,center,climate,budget,cue);
    const trees = activeReveal.current?.group ?? grove(plants,center,climate,budget);
    scene.add(trees);
    if (detail.current) disposeGroup(detail.current.trees);
    detail.current = { center: center.clone(), trees };
    const sun = light.current!;
    sun.position.copy(center).add(v().fromArray(sky.position));
    sun.target.position.copy(center);
    gl.shadowMap.needsUpdate = true;
    invalidate();
  }

  useLayoutEffect(() => {
    const fresh = changes && changes !== consumed.current && !reduced.matches;
    updateDetail(control.current!.target,fresh ? changes : undefined);
    consumed.current = changes;
    gl.domElement.dataset.plants = String(plants.length);
    return () => {
      if (!detail.current) return;
      disposeGroup(detail.current.trees);
      detail.current = null;
    };
  }, [plants, scene, gl, edge, profile, climate,budget]);

  const celebrated = useRef(changes);
  // Only complete comparisons can trigger a short arrival or net star gain cue.
  useLayoutEffect(() => {
    if (!changes || reduced.matches || changes === celebrated.current) return;
    celebrated.current = changes;
    const ids = new Set([
      ...changes.newlyListed,
      ...(changes.growth ?? []).map(g=>g.id),
      ...changes.starDeltas.filter((s) => s.delta > 0).map((s) => s.id),
    ]);
    const points: number[] = [];
    for (const p of plants) {
      if (points.length >= 144) break;
      if (!ids.has(p.id)) continue;
      for (let i = 0; i < 6; i++) {
        const a = i * 2.4 + p.seed;
        points.push(
          p.root.x + Math.cos(a) * p.width,
          p.root.y + p.h * (0.47 + i * 0.084),
          p.root.z + Math.sin(a) * p.width,
        );
      }
    }
    if (!points.length) return;
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(points, 3));
    const cue = new T.Points(
      g,
      new T.PointsMaterial({ color: '#ffe363', size: 0.12, transparent: true, depthWrite: false }),
    );
    scene.add(cue);
    burst.current = cue;
    burstStart.current = climate.value;
    return () => {
      burst.current = null;
      cue.removeFromParent();
      cue.material.dispose();
      g.dispose();
    };
  }, [changes, plants, scene, climate, reduced]);

  const targetHeight = current?.h;
  const targetWidth = current?.width;
  const root = current?.root;
  const smallCollection = plants.length <= 1;
  const solo = plants.length === 1 ? plants[0] : undefined;
  const groundY = elevation(0, 0, profile);
  useLayoutEffect(() => {
    const { width: w, height: h } = size;
    const aspect = w / h;
    const goal = flight.current;
    const side = w >= 760 || (w >= 580 && w > h);
    const panel = side ? Math.min(350, w * 0.42) : Math.min(250, h * 0.39);
    goal.x = selected && side ? -panel / 2 : 0;
    goal.y = selected && !side ? panel * 0.32 : 0;
    const half = Math.tan(T.MathUtils.degToRad(camera.fov / 2));
    if (root && targetHeight && targetWidth) {
      goal.target.copy(root).add(v(0, targetHeight * 0.51, 0));
      const distance = Math.max(
        3.4,
        (targetHeight * 0.72 + 0.32) / (half * (side ? 0.86 : 1 - panel / h)),
        (targetWidth * 1.45 + 0.45) / (half * aspect * (side ? 1 - panel / w : 0.92)),
      );
      goal.position.copy(clearView(goal.target,root,plants,distance,side));
    } else {
      const span = solo ? Math.max(6,solo.h*2.26,solo.width*3.55) : smallCollection ? 11 : Math.min(edge * 1.61, 29);
      const distance = Math.max(span, Math.min(1.34 * span, (span * 1.22) / aspect));
      if (solo) goal.target.copy(solo.root).add(v(0,solo.h*.56,0));
      else goal.target.set(0, groundY + 1.9, smallCollection ? 0 : 1.2);
      goal.position.copy(goal.target).add(
        v(0.24, smallCollection ? 0.31 : 0.47, 1)
          .normalize()
          .multiplyScalar(distance),
      );
    }
    goal.active = true;
    if (!ready.current || reduced.matches) {
      ready.current = true;
      camera.position.copy(goal.position);
      control.current!.target.copy(goal.target);
      camera.setViewOffset(w, h, goal.x, goal.y, w, h);
      control.current!.update();
      camera.updateMatrixWorld();
      goal.active = false;
    }
  }, [
    size.width,
    size.height,
    selected,
    reset,
    root?.x,
    root?.y,
    root?.z,
    targetHeight,
    targetWidth,
    smallCollection, solo?.h, solo?.width, solo?.id,
    groundY,
    camera,
    reduced,
  ]);

  useFrame((_, dt) => {
    const controls = control.current!;
    const goal = flight.current;
    if (!reduced.matches) climate.value += Math.min(0.09, dt);
    if (activeReveal.current?.step()) updateDetail(controls.target);
    lightStep(dt);
    const creatures=wildlife[atmosphere];
    pool.swim();
    guide.select(current);
    const far=camera.position.distanceToSquared(child.group.position)>32*32;
    elapsedActors.current+=Math.min(dt,.1);
    // Leave the hero full-rate when nearby. The off-axis companion and
    // contact batch can advance at 20 Hz on Low during distant pans.
    if(reduced.matches || budget.shadows || !far || elapsedActors.current>=.05){
      const delta=reduced.matches?0:elapsedActors.current;
      elapsedActors.current=0;
      colony.step(creatures.squirrels,delta,climate.value,child.group.position,reduced.matches);
      const interest=creatures.squirrels ? colony.nearest : direction.set(2,0,creatures.motes?6:3);
      const state=guide.step(delta,climate.value,camera.position,goal.active,interest);
      if(import.meta.env.DEV || import.meta.env.MODE==='diagnostics'){
        if(gl.domElement.dataset.guide!==state) gl.domElement.dataset.guide=state;
      }
      shadows.step(child.group,colony.group);
    }

    motes.step(creatures.motes?sky.fireflies:0,reduced.matches);
    life.step(reduced.matches ? 0 : Math.min(.12,dt),climate.value,creatures.flight);
    if (burst.current?.visible) {
      const age = (climate.value - burstStart.current) / 1.6;
      burst.current.position.y = age * 1.42;
      burst.current.material.opacity = Math.max(0, 1 - age * age);
      if (age >= 1) burst.current.visible = false;
    }
    if (goal.active) {
      const alpha = 1 - Math.exp(-Math.min(0.4, dt) * 6.8);
      camera.position.lerp(goal.position, alpha);
      controls.target.lerp(goal.target, alpha);
      if (
        camera.position.distanceToSquared(goal.position) < 0.0002 &&
        controls.target.distanceToSquared(goal.target) < 0.0002
      )
        goal.active = false;
    }
    const view = camera.view;
    if (
      view &&
      (view.offsetX !== goal.x ||
        view.offsetY !== goal.y ||
        view.fullWidth !== size.width ||
        view.fullHeight !== size.height)
    ) {
      const a = goal.active ? 1 - Math.exp(-dt * 7) : 1;
      camera.setViewOffset(
        size.width,
        size.height,
        T.MathUtils.lerp(view.offsetX, goal.x, a),
        T.MathUtils.lerp(view.offsetY, goal.y, a),
        size.width,
        size.height,
      );
    }
    controls.update();
    const t = controls.target;
    const d = Math.hypot(t.x, t.z);
    if (d > edge) {
      t.x *= edge / d;
      t.z *= edge / d;
    }
    if (!goal.active) {
      t.y = T.MathUtils.clamp(t.y, elevation(t.x, t.z, profile), elevation(t.x, t.z, profile) + 6);
      camera.position.y = Math.max(
        camera.position.y,
        elevation(camera.position.x, camera.position.z, profile) + 0.62,
      );
      if (detail.current && t.distanceToSquared(detail.current.center) > 64) updateDetail(t);
    }
    const perfWindow = perf.current;
    perfWindow.frames++;
    perfWindow.elapsed += dt;
    if (perfWindow.elapsed > 2 || reduced.matches) {
      const fps = perfWindow.frames / perfWindow.elapsed;
      const resolution = gl.getPixelRatio();
      if (!reduced.matches && quality === 'Auto' && perfWindow.elapsed < 12) {
        const next=adaptiveTier(auto,fps,perfWindow.streak);
        perfWindow.streak=next.streak;
        if(next.tier!==auto) setAuto(next.tier);
      } else perfWindow.streak=0;
      perfWindow.frames = perfWindow.elapsed = 0;
      if (!import.meta.env.DEV && import.meta.env.MODE!=='diagnostics') return;
      // Record counters after this frame's draws, including resource changes on sync.
      const previous = scene.onAfterRender;
      scene.onAfterRender = function (...args) {
        scene.onAfterRender = previous;
        previous.apply(this, args);
        gl.domElement.dataset.render = JSON.stringify({
          fps: reduced.matches ? null : +fps.toFixed(1),
          frameMs: reduced.matches ? null : +(1000/fps).toFixed(2),
          quality: gl.domElement.dataset.quality,
          atmosphere, flight:creatures.flight,
          fireflies:creatures.motes?motes.points.geometry.attributes.position.count:0,
          squirrels:creatures.squirrels?colony.group.children.length:0,
          calls: gl.info.render.calls,
          triangles: gl.info.render.triangles,
          geometries: gl.info.memory.geometries,
          textures: gl.info.memory.textures,
          dpr: resolution,
        });
      };
    }
  });

  return (
    <>
      <color attach="background" args={[initial.sky]} />
      <fog attach="fog" args={[initial.fog, Math.max(24, edge), Math.max(83, edge * 3.1)]} />
      <hemisphereLight ref={fill} args={[initial.fill,initial.bounce,initial.ambient]} />
      <directionalLight
        key={budget.shadows}
        ref={light}
        castShadow={budget.shadows > 0}
        intensity={initial.power}
        color={initial.sun}
        shadow-mapSize-width={budget.shadows || 1}
        shadow-mapSize-height={budget.shadows || 1}
        shadow-radius={2.6} shadow-bias={-0.00022} shadow-normalBias={0.043}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
        shadow-camera-near={0.2}
        shadow-camera-far={60}
      />
      {atmosphere==='Nighttime' && <>
        <pointLight position={[6.28,elevation(6.28,0.72,profile)+1.05,0.72]} intensity={10} color="#ffc266" distance={10} decay={2}/>
        <pointLight position={[3.84,elevation(3.84,7.22,profile)+1.05,7.22]} intensity={10} color="#ffc266" distance={10} decay={2}/>
      </>}
      {atmosphere==='Golden hour' && <pointLight position={[5.05,elevation(4,4,profile)+2.4,4]} intensity={2.4} color="#ffc266" distance={9} decay={2}/>}
      {current && <Marker tree={current} />}
    </>
  );
}

function Marker({ tree }: { tree: Planted }) {
  return (
    <mesh position={[tree.root.x, tree.root.y + 0.16, tree.root.z]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[0.76, 0.81, 64]} />
      <meshBasicMaterial color="#fff6bb" side={T.DoubleSide} transparent opacity={0.92} depthWrite={false} />
    </mesh>
  );
}

function World(props: Props) {
  const [auto,setAuto] = useState<Tier>('Medium');
  const budget = tiers[props.quality === 'Auto' ? auto : props.quality];
  return (
    <Canvas
      frameloop={matchMedia('(prefers-reduced-motion: reduce)').matches ? 'demand' : 'always'}
      shadows="percentage"
      dpr={Math.min(devicePixelRatio,budget.dpr)}
      camera={{ fov: 44, near: 0.07, far: 180, position: [6, 10, 22] }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
    >
      <Scene {...props} auto={auto} setAuto={setAuto} />
    </Canvas>
  );
}

export default memo(World);
