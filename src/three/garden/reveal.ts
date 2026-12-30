import * as T from 'three';
import type { InventoryChanges } from '../../services/github/sync.ts';
import { growth } from '../../engine/garden/plant.ts';
import type { Budget } from '../../engine/garden/quality.ts';
import type { Planted } from './botany.ts';
import { grove } from './grove.ts';
import { v } from './mesh.ts';

// Temporarily isolate at most four nearby changes. Rebatch once the reveal settles.
export function reveal(plants: Planted[], center: T.Vector3, clock: {value:number}, budget: Budget, changes: InventoryChanges) {
  const changed = new Set([...changes.newlyListed, ...changes.starDeltas.filter(s=>s.delta>0).map(s=>s.id),
    ...(changes.growth ?? []).map(s=>s.id)]);
  const nearby = plants.filter(p=>changed.has(p.id) && p.root.distanceToSquared(center)<400)
    .sort((a,b)=>a.root.distanceToSquared(center)-b.root.distanceToSquared(center)).slice(0,4);
  if (!nearby.length) return;
  const group = grove(plants.filter(p=>!nearby.includes(p)),center,clock,budget);
  const updates = nearby.map(p=>{
    const tree = grove([p],center,clock,budget);
    group.add(tree);
    const prior = changes.growth?.find(g=>g.id===p.id);
    const milestone = prior && growth(prior.from).stage !== p.stage;
    const start = changes.newlyListed.includes(p.id) || prior?.from===0 ? .05 : milestone ? .68 : prior ? .9 : 1;
    const added = changes.starDeltas.find(s=>s.id===p.id && s.delta>0);
    const fruit = added ? tree.children.filter(obj=>obj.name==='fruit') as T.InstancedMesh[] : [];
    const matrices = fruit.map(mesh=>Array.from({length:mesh.count},(_,i)=>{
      const m = new T.Matrix4();
      mesh.getMatrixAt(i,m);
      return m;
    }));
    const matrix = new T.Matrix4(), scale = v();
    return (t:number)=>{
      const ease = 1-(1-t)**3;
      const h = start+(1-start)*ease;
      tree.scale.set(Math.sqrt(h),h,Math.sqrt(h));
      tree.position.copy(p.root).multiply(scale.set(1-tree.scale.x,1-h,1-tree.scale.z));
      fruit.forEach((mesh,k)=>{
        const size = .1 + .9*T.MathUtils.smoothstep(t,.18,.93);
        const first = Math.max(0,mesh.count-Math.min(3,added!.delta));
        for(let i=first;i<mesh.count;i++) mesh.setMatrixAt(i,matrix.copy(matrices[k][i]).scale(scale.setScalar(size)));
        mesh.instanceMatrix.needsUpdate=true;
      });
    };
  });
  const began = clock.value;
  return {group, step(){
    const t=Math.min(1,(clock.value-began)/1.45);
    for(const update of updates) update(t);
    return t>=1;
  }};
}
