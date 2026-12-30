import { surface } from './landscape.ts';
import type { Budget } from '../../engine/garden/quality.ts';
import * as T from 'three';
import type { Species } from '../../engine/garden/plant.ts';
import { createContactShadowTexture } from '../geometry/taperedTube.ts';
import { type Planted, blade, foliageMap, sprayMap, distant, growTree } from './botany.ts';
import { Instances, Shapes, breeze, tint, v } from './mesh.ts';

function batch(map: Map<Species, Instances>, key: Species) {
  const list = map.get(key) ?? new Instances();
  map.set(key, list);
  return list;
}

export function grove(plants: Planted[], center: T.Vector3, clock: { value: number }, budget: Budget) {
  const group = new T.Group();
  if (!plants.length) return group;
  const sorted = [...plants].sort((a, b) => a.root.distanceToSquared(center) - b.root.distanceToSquared(center));
  const wood = new Shapes();
  const foliage = new Map<Species, Instances>();
  const far = new Map<Species, Instances>();
  const fruits = new Instances(),
    buds = new Instances(),
    contacts = new Instances();
  for (const [i, p] of sorted.entries()) {
    const r = Math.max(0.85, p.width * 2.15);
    contacts.put(p.root.clone().add(v(0, 0.063, 0)), tint('#ffffff'), v(r, r, 1), 0, -Math.PI / 2);
    if (i < budget.near) {
      growTree(p, wood, batch(foliage, p.kind), fruits, buds, budget.leaves * (i < 10 ? 1 : .52));
    } else if (!p.level) {
      buds.put(
        p.root.clone().add(v(0, p.h * 0.42, 0)),
        tint(p.level === null ? '#bde7ed' : '#a25d28'),
        v(0.27, p.h * 0.52, 0.27),
      );
    } else {
      batch(far, p.kind).put(
        p.root,
        tint(p.dormant ? '#aaa090' : '#ffffff'),
        v(p.width * 2, p.h, p.width * 2),
        p.seed % 60,
      );
    }
  }

  const bark = new T.Mesh(
    wood.geometry(),
    surface(true,!!budget.shadows),
  );
  bark.material.onBeforeCompile = shader => {
    shader.uniforms.windTime=clock;
    shader.vertexShader='uniform float windTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      transformed.x+=.002*pow(max(0.,position.y-1.4),2.)*sin(.93*windTime+.28*position.x+.22*position.z);
    `);
  };
  bark.castShadow = bark.receiveShadow = true;
  group.add(bark);
  const leafMaterial = breeze(clock, 0.079);
  if (foliage.size && typeof document !== 'undefined') {
    leafMaterial.map = foliageMap();
    leafMaterial.alphaTest = .36;
  }
  for (const [kind, leaves] of foliage) {
    const crown = leaves.mesh(blade(kind), leafMaterial);
    crown.castShadow = true;
    group.add(crown);
  }
  const simple = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  if(far.size){
    const sprays=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,alphaTest:.35,
      map:typeof document==='undefined'?null:sprayMap()});
    for (const [kind, trees] of far) {
      const geometry=distant(kind);
      group.add(trees.mesh(geometry.wood,simple),trees.mesh(geometry.leaves,sprays));
    }
  }
  if (buds.matrices.length) {
    // IcosahedronGeometry has no vertex color attribute; use instanceColor directly.
    const budMaterial = new T.MeshStandardMaterial({ roughness: 0.56, metalness: 0.1 });
    group.add(buds.mesh(new T.IcosahedronGeometry(1, 1), budMaterial));
  }
  if (fruits.matrices.length) {
    const apples = fruits.mesh(
      new T.IcosahedronGeometry(1, 1),
      new T.MeshStandardMaterial({
        emissive: '#ff9212',
        emissiveIntensity: .32,
        roughness: .22,
        metalness: .34,
      }),
    );
    apples.name = 'fruit';
    group.add(apples);
    const glints = new Instances();
    for (const matrix of fruits.matrices) {
      const scale = v().setFromMatrixScale(matrix).x;
      glints.put(
        v()
          .setFromMatrixPosition(matrix)
          .add(v(-0.39, 0.57, 0.66).multiplyScalar(scale)),
        tint('#fffccb'),
        v(0.26, 0.25, 0.24).multiplyScalar(scale),
      );
    }
    const highlights = glints.mesh(new T.OctahedronGeometry(1), new T.MeshBasicMaterial());
    highlights.name = 'fruit';
    group.add(highlights);
  }
  group.add(
    contacts.mesh(
      new T.PlaneGeometry(1, 1),
      new T.MeshBasicMaterial({
        map: createContactShadowTexture(),
        transparent: true,
        depthWrite: false,
        opacity: 0.95,
      }),
    ),
  );
  return group;
}

// Test the visible crown and lower trunk separately. This avoids raycasting every leaf.
export function pick(ray: T.Ray, plants: Planted[]) {
  let nearest = Infinity;
  let selected: number | undefined;
  const point = v(),
    sphere = new T.Sphere();
  for (const tree of plants) {
    for (const [y, radius] of [
      [0.72, tree.width * 1.05],
      [0.34, Math.max(0.38, tree.h * 0.18)],
    ]) {
      sphere.center.copy(tree.root);
      sphere.center.y += tree.h * y;
      sphere.radius = radius;
      if (ray.intersectSphere(sphere, point)) {
        // Prefer a direct trunk or crown hit over the sparse outer edge of a closer canopy.
        const grazing = ray.distanceToPoint(sphere.center) / radius;
        const distance = point.distanceTo(ray.origin) + 14 * grazing ** 5;
        if (distance < nearest) {
          nearest = distance;
          selected = tree.id;
        }
      }
    }
  }
  return selected;
}

// Compare a fan of sight lines on selection only, never in the render loop.
export function clearView(target: T.Vector3, root: T.Vector3, plants: Planted[], distance: number, side: boolean) {
  const segment = new T.Line3(target, v());
  const point = v(), closest = v(), best = v();
  const preferred = Math.atan2(root.z < -3 ? -1 : 1,root.x < -3 ? -1 : 1);
  const nearby = plants.filter(p => p.root !== root && p.root.distanceTo(root) < distance + 5);
  let min = Infinity;
  for (let i=0; i<16; i++) {
    const angle = preferred + i*Math.PI/8;
    segment.end.set(Math.cos(angle),side ? .38 : .68,Math.sin(angle)).normalize().multiplyScalar(distance).add(target);
    let penalty = (1-Math.cos(angle-preferred))*.2;
    for (const tree of nearby) {
      point.copy(tree.root).y += tree.h*.69;
      segment.closestPointToPoint(point,true,closest);
      penalty += Math.max(0, tree.width*1.18+1.4-point.distanceTo(closest))**2;
    }
    if (penalty < min) { min = penalty; best.copy(segment.end); }
    if (!min) break;
  }
  return best;
}
