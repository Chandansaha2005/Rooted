import { tiers } from './quality.ts';
import { expect, it } from 'vitest';
import { Group, InstancedMesh, MeshLambertMaterial, PlaneGeometry, Ray, Texture } from 'three';
import { describe, growth, species, stages } from './plant.ts';
import { extendLayout, trail } from './layout.ts';
import type { Repository } from '../../services/github/model.ts';
import { blade, dimensions, growTree } from '../../three/garden/botany.ts';
import { disposeGroup, Instances, Shapes, v } from '../../three/garden/mesh.ts';
import { pick } from '../../three/garden/grove.ts';

const now = '2026-02-02T00:00:00Z';
const repo: Repository = {
  id: 37,
  seed: 915,
  language: 'JavaScript',
  stars: 10,
  forks: 0,
  fork: true,
  archived: false,
  createdAt: '2026-02-01T00:00:00Z',
  updatedAt: now,
  pushedAt: now,
  branch: 'main',
  attemptedAt: now,
  commits: { tip: '3'.repeat(40), count: 100, checkedAt: now },
  stale: false,
  name: 'project',
  fullName: 'owner/project',
  description: null,
  url: 'https://github.com/owner/project',
};
const plant = (changes: Partial<Repository> = {}) => describe({ ...repo, ...changes }, now, false);

it.each(stages)('measures growth around %i commits', (threshold, stage) => {
  const index = stages.findIndex(([n]) => n === threshold);
  expect(growth(threshold).stage).toBe(stage);
  if (threshold > 0) expect(growth(threshold - 1).stage).toBe(stages[index - 1][1]);
  expect(growth(threshold + 1).stage).toBe(stages[index === 0 ? 1 : index][1]);
  expect(growth(threshold + 1).maturity).toBeGreaterThan(growth(threshold).maturity!);
});
it('keeps post-ancient variation bounded', () => {
  expect(growth(2300).maturity).toBeGreaterThan(growth(250).maturity!);
  expect(growth(Number.MAX_SAFE_INTEGER).maturity).toBeLessThanOrEqual(1);
});
it('distinguishes empty, unknown and dated history and keeps archived plants dormant', () => {
  expect(plant({ commits: null })).toMatchObject({ level: null, history: 'unknown', fruits: 0, maturity: null });
  expect(plant({ commits: { count: 0, checkedAt: now, tip: null } })).toMatchObject({
    stage: 'Seed',
    gold: true,
    fruits: 0,
  });
  expect(plant({ archived: true, stale: true })).toMatchObject({
    history: 'cached',
    dormant: true,
    stage: 'Flourishing Tree',
    ageDays: 1,
    fork: true,
  });
  expect(describe(repo, now, true).history).toBe('cached');
  expect(plant({ language: null }).species).toBe('Wildwood');
  expect(plant({ language: 'Lua' }).kind).toBe('Other');
});
it('bounds golden fruit while retaining the first star', () => {
  expect(plant({ stars: 0 })).toMatchObject({ fruits: 0, gold: false });
  expect(plant({ stars: 1 }).fruits).toBe(1);
  expect(plant({ stars: 10_000_000 }).fruits).toBe(15);
});
it('appends sorted IDs and reserves missing slots across reorder, rename and reload', () => {
  const a = extendLayout(77, [6, 9, 2, 6]);
  expect(a).toEqual(extendLayout(77, [2, 6, 9]));
  const b = extendLayout(77, [1, 9, 2], structuredClone(a));
  expect(b.slots.slice(0, 3)).toEqual(a.slots);
  expect(extendLayout(77, [1, 6, 9, 2], b)).toEqual(b);
  expect(plant({ name: 'renamed' })).toEqual(plant());
});
it('allows 1000 reserved roots with clearance along the path', () => {
  const { slots } = extendLayout(
    17,
    Array.from({ length: 1000 }, (_, i) => i + 1),
  );
  let min = Infinity;
  for (let i = 0; i < slots.length; i++) {
    const a = slots[i];
    expect(Math.abs(a.x - trail(a.z))).toBeGreaterThan(1.8);
    for (let j = 0; j < i; j++) min = Math.min(min, Math.hypot(a.x - slots[j].x, a.z - slots[j].z));
  }
  expect(min).toBeGreaterThan(6.4);
});

function grow(language: string, count: number) {
  const p = dimensions(plant({ language, commits: { tip: 'a'.repeat(40), checkedAt: now, count } }), v());
  const trunk = new Shapes(),
    leaves = new Instances(),
    fruit = new Instances();
  growTree(p, trunk, leaves, fruit, new Instances());
  return {
    positions: trunk.geometry().attributes.position.array,
    leaves: leaves.matrices.length,
    fruits: fruit.matrices.length,
    outline: blade(p.kind).attributes.position.array,
  };
}
it('generates nine distinct repeatable skeletons and blades at the same maturity', () => {
  const trees = Object.keys(species).map((language) => grow(language, 100));
  expect(new Set(trees.map((t) => String(t.positions))).size).toBe(9);
  expect(new Set(trees.map((t) => String(t.outline))).size).toBe(9);
  expect(grow('Python', 100)).toEqual(trees[2]);
  expect(trees[0].fruits).toBe(plant().fruits);
  const sprout = grow('JavaScript', 1);
  expect(sprout.positions.length).toBeLessThan(trees[0].positions.length);
  expect(sprout.leaves).toBeLessThan(trees[0].leaves);
});
it('picks the closest repository along the ray and ignores misses', () => {
  const a = dimensions(plant(), v()),
    b = dimensions(plant({ id: 51 }), v(0, 0, -8));
  expect(pick(new Ray(v(0, 3, 12), v(0, 0, -1)), [b, a])).toBe(a.id);
  expect(pick(new Ray(v(0, 3, 12), v(0, 1, 0)), [b, a])).toBeUndefined();
});

it('releases shared GPU resources once and detaches retired detail groups', () => {
  const scene = new Group();
  const detail = new Group();
  scene.add(detail);
  const geometry = new PlaneGeometry();
  const map = new Texture();
  const material = new MeshLambertMaterial({map});
  const a = new InstancedMesh(geometry,material,1);
  const b = new InstancedMesh(geometry,material,1);
  detail.add(a,b);
  let disposed = 0;
  const count = () => { disposed++; };
  a.addEventListener('dispose',count);
  b.addEventListener('dispose',count);
  geometry.addEventListener('dispose',count);
  map.addEventListener('dispose',count);
  material.addEventListener('dispose',count);
  disposeGroup(detail);
  expect(disposed).toBe(5);
  expect(scene.children).toHaveLength(0);
});

it('pins ground cover to world cells and keeps shared geometry alive across eviction', async () => {
  const { groundAssets, understory, retirePatch } = await import('../../three/garden/landscape.ts');
  const assets = groundAssets({ value: 0 });
  let releases = 0;
  assets.grass.addEventListener('dispose', () => { releases++; });
  const cell = () => understory(411, 2, -1, 75, assets, tiers.High);
  const patch = cell();
  const first = (patch.children[0] as InstancedMesh).instanceMatrix.array.slice(0, 32);
  retirePatch(patch);
  expect(releases).toBe(0);
  const restored = cell();
  expect((restored.children[0] as InstancedMesh).instanceMatrix.array.slice(0, 32)).toEqual(first);
  retirePatch(restored);
  assets.dispose();
  expect(releases).toBe(1);
});

it('chooses a different focus angle when a foreground crown blocks the default view', async () => {
  const {clearView} = await import('../../three/garden/grove.ts');
  const root = v(), target = v(0,3,0);
  const view = clearView(target,root,[],13,true);
  const obstacle = dimensions(plant(), v(6,0,6));
  const clear = clearView(target,root,[obstacle],13,true);
  expect(clear.distanceTo(view)).toBeGreaterThan(3);
  expect(clear.distanceTo(target)).toBeCloseTo(13);
});

it('seeds independent flights and lands before a new journey', async () => {
  const {flight} = await import('./flight.ts');
  const a=flight(312,false),b=flight(312,false),c=flight(313,false);
  expect(a(0)).not.toEqual(c(0));
  const states = new Set<boolean>();
  for(let i=0;i<250;i++){
    const pose=a(.1);
    expect(pose).toEqual(b(.1));
    states.add(pose.resting);
    if(pose.resting) expect(pose.lift).toBe(0);
  }
  expect(states.size).toBe(2);
});

it('anchors temporary germination to the root and stops when the reveal finishes', async () => {
  const { reveal } = await import('../../three/garden/reveal.ts');
  const clock = { value: 12 };
  const tree = dimensions(plant(),v(4,2,3));
  const effect = reveal([tree],v(),clock,tiers.Low,{newlyListed:[tree.id],starDeltas:[]})!;
  const branch = effect.group.children[0];
  expect(effect.step()).toBe(false);
  expect(branch.scale.y).toBeLessThan(.1);
  expect(branch.localToWorld(tree.root.clone()).distanceTo(tree.root)).toBeLessThan(.001);
  clock.value += 2;
  expect(effect.step()).toBe(true);
  expect(branch.scale.y).toBe(1);
  disposeGroup(effect.group);
  expect(reveal([tree],v(),clock,tiers.Low,{newlyListed:[],starDeltas:[]})).toBeUndefined();
});

it('keeps the pond outside planted slots and below the bank',async()=>{
  const {elevation,pondLevel,shore}=await import('./layout.ts');
  for(let profile=1;profile<=100;profile++){
    const layout=extendLayout(profile,Array.from({length:25},(_,i)=>i+1));
    expect(layout.slots.every(p=>shore(p.x,p.z)>1)).toBe(true);
    expect(elevation(4,4,profile)).toBeLessThan(pondLevel(profile));
    expect(elevation(4,7.3,profile)).toBeGreaterThan(pondLevel(profile));
  }
});

it('keeps organic outer slots stable across incremental discovery and legacy layouts',()=>{
  const ids=Array.from({length:128},(_,i)=>i+1);
  const initial=extendLayout(42,ids.slice(0,28));
  const full=extendLayout(42,ids);
  expect(extendLayout(42,ids,initial)).toEqual(full);
  expect(full.slots.slice(9).some(p=>Math.abs(p.z-8*Math.round(p.z/8))>1.2)).toBe(true);
  initial.slots[12].x+=.15;
  expect(extendLayout(42,ids,initial).slots.slice(0,28)).toEqual(initial.slots);
});
