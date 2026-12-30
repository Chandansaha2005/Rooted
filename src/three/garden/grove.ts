import type { Budget } from '../../engine/garden/quality.ts';
import * as T from 'three';
import type { Species } from '../../engine/garden/plant.ts';
import { createContactShadowTexture } from '../geometry/taperedTube.ts';
import { type Planted, blade, distant, growTree } from './botany.ts';
import { Instances, Shapes, breeze, grain, tint, v } from './mesh.ts';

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
    new T.MeshLambertMaterial({ vertexColors: true, map: grain(true), side: T.DoubleSide }),
  );
  bark.castShadow = bark.receiveShadow = true;
  group.add(bark);
  const leafMaterial = breeze(clock, 0.079);
  for (const [kind, leaves] of foliage) {
    const crown = leaves.mesh(blade(kind), leafMaterial);
    crown.castShadow = true;
    group.add(crown);
  }
  const simple = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  for (const [kind, trees] of far) group.add(trees.mesh(distant(kind), simple));
  if (buds.matrices.length) group.add(buds.mesh(new T.IcosahedronGeometry(1, 1), simple));
  if (fruits.matrices.length) {
    const apples = fruits.mesh(
      new T.IcosahedronGeometry(1, 1),
      new T.MeshStandardMaterial({
        emissive: '#ff9212',
        emissiveIntensity: 0.56,
        roughness: 0.28,
        metalness: 0.14,
      }),
    );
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
    group.add(glints.mesh(new T.OctahedronGeometry(1), new T.MeshBasicMaterial()));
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
        const distance = point.distanceToSquared(ray.origin);
        if (distance < nearest) {
          nearest = distance;
          selected = tree.id;
        }
      }
    }
  }
  return selected;
}
