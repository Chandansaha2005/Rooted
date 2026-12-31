import * as T from 'three';
import { elevation, shore, trail } from '../../engine/garden/layout.ts';
import { createSeededRandom } from '../../utils/format.ts';
import { deckHeight, type gardener } from './character.ts';
import { v } from './mesh.ts';

type Point = { x: number; z: number };
type Tree = { root: Point; id: number; h: number };
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
export const onBridge = (x: number, z: number) =>
  Math.abs(x - 5.05) < 0.39 && z >= 0.34 && z <= 7.66;
export function ground(profile: number, x: number, z: number) {
  const y = elevation(x, z, profile);
  if (Math.abs(x - 5.05) > 0.4) return y;
  const edge = Math.max(0.34 - z, z - 7.66);
  return T.MathUtils.lerp(
    deckHeight(profile, z) + 0.047,
    y,
    T.MathUtils.smoothstep(edge, 0, 0.46),
  );
}

// Rebuild a spatial index only when the visible ground cells or inventory change.
export function paths(profile: number) {
  const grid = new Map<number, (Point & { r: number })[]>();
  const index = (x: number, z: number) =>
    Math.floor(x / 2) * 65536 + Math.floor(z / 2);
  function obstacle(x: number, z: number, r: number) {
    for (let a = Math.floor((x - r) / 2); a <= Math.floor((x + r) / 2); a++)
      for (let b = Math.floor((z - r) / 2); b <= Math.floor((z + r) / 2); b++) {
        const k = a * 65536 + b;
        if (!grid.has(k)) grid.set(k, []);
        grid.get(k)!.push({ x, z, r });
      }
  }
  function rebuild(trees: Tree[], cells: Iterable<T.Group>) {
    grid.clear();
    obstacle(6.28, 0.72, 0.75);
    obstacle(3.84, 7.22, 0.75);
    for (const tree of trees)
      obstacle(tree.root.x, tree.root.z, 0.51 + 0.06 * tree.h);
    const matrix = new T.Matrix4(),
      p = v(),
      scale = v();
    for (const cell of cells) {
      const rocks = cell.getObjectByName('stones') as T.InstancedMesh;
      if (!rocks) continue;
      for (let i = 0; i < rocks.count; i++) {
        rocks.getMatrixAt(i, matrix);
        p.setFromMatrixPosition(matrix);
        scale.setFromMatrixScale(matrix);
        if (scale.x > 0.19)
          obstacle(p.x, p.z, 0.32 + Math.max(scale.x, scale.z) * 1.14);
      }
    }
  }
  function safe(x: number, z: number, bridge = true) {
    if (onBridge(x, z)) return bridge;
    if (Math.abs(x - 5.05) < 1.05 && z >= 0.34 && z <= 7.66) return false;
    if (
      shore(x, z) < 1.27 &&
      !(bridge && Math.abs(x - 5.05) < 0.4 && z > -0.5 && z < 8.5)
    )
      return false;
    return !grid
      .get(index(x, z))
      ?.some((o) => (x - o.x) ** 2 + (z - o.z) ** 2 < o.r ** 2);
  }
  function clear(a: Point, b: Point, bridge = true) {
    const n = Math.max(1, Math.ceil(distance(a, b) / 0.035));
    for (let i = 1; i <= n; i++)
      if (
        !safe(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n, bridge)
      )
        return false;
    return true;
  }
  // Bounded best-first search on a half-unit lattice. Use line-of-sight
  // shortcuts in open meadow, including straight approaches to distant trees.
  function route(from: Point, to: Point, bridge = true): Point[] {
    if (!safe(to.x, to.z, bridge)) return [];
    if (clear(from, to, bridge)) return [to];
    type Node = Point & { cost: number; rank: number; parent?: Node };
    const queue: Node[] = [{ x: from.x, z: from.z, cost: 0, rank: 0 }];
    const seen = new Set<number>();
    for (let tries = 0; queue.length && tries < 3200; tries++) {
      const best = queue.pop()!;
      const d = distance(best, to);
      if (d < 0.7 && clear(best, to, bridge)) {
        const steps = [to];
        for (let k: Node | undefined = best; k?.parent; k = k.parent)
          steps.push(k);
        const path: Point[] = [];
        let p = from;
        while (steps.length) {
          let i = Math.max(0, steps.length - 18);
          while (i < steps.length - 1 && !clear(p, steps[i], bridge)) i++;
          p = steps[i];
          path.push(p);
          steps.length = i;
        }
        return path;
      }
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++) {
          const x = Math.round(best.x * 2) + i,
            z = Math.round(best.z * 2) + j,
            key = x * 65536 + z;
          if (seen.has(key)) continue;
          const next = { x: x / 2, z: z / 2 };
          if (!clear(best, next, bridge)) continue;
          seen.add(key);
          const cost = best.cost + distance(best, next);
          const rank = cost + distance(next, to) * 1.35;
          let lo = 0,
            hi = queue.length;
          while (lo < hi) {
            const mid = (lo + hi) >> 1;
            if (queue[mid].rank > rank) lo = mid + 1;
            else hi = mid;
          }
          queue.splice(lo, 0, { ...next, cost, rank, parent: best });
        }
    }
    return [];
  }
  return { profile, rebuild, safe, clear, route, obstacle };
}
export type Paths = ReturnType<typeof paths>;

export function turn(group: T.Group, point: Point, dt: number) {
  const desired = Math.atan2(
    point.x - group.position.x,
    point.z - group.position.z,
  );
  const angle = desired - group.rotation.y;
  const delta = Math.atan2(Math.sin(angle), Math.cos(angle));
  group.rotation.y += delta * Math.min(1, dt * 11);
  return Math.max(0, Math.cos(delta));
}
export function companion(child: ReturnType<typeof gardener>, nav: Paths) {
  const { group, pose } = child,
    pos = group.position;
  const random = createSeededRandom(nav.profile);
  let steps: Point[] = [],
    target: Tree | undefined;
  let wait = 3,
    observing = false,
    speed = 0,
    look = 0;
  function select(next?: Tree) {
    if (next?.id === target?.id) return;
    target = next;
    steps = [];
    wait = next ? 0.45 : 1.2;
    observing = false;
    speed = 0;
  }
  function approach(tree: Tree, eye: Point) {
    const a = Math.atan2(eye.z - tree.root.z, eye.x - tree.root.x);
    const r = 1.04 + tree.h * 0.14;
    for (const offset of [1.12, -1.12, 0.64, -0.64, 1.85, -1.85, 0, Math.PI]) {
      const goal = {
        x: tree.root.x + Math.cos(a + offset) * r,
        z: tree.root.z + Math.sin(a + offset) * r,
      };
      if (onBridge(goal.x, goal.z)) continue;
      steps = nav.route(pos, goal);
      if (steps.length) return;
    }
  }
  function wander() {
    const z = T.MathUtils.clamp(pos.z + (random() - 0.5) * 13, -11, 12);
    const x = Math.abs(pos.x) < 13 ? trail(z) : pos.x + (random() - 0.5) * 10;
    steps = nav.route(pos, shore(x, z) < 1.3 ? { x: 5.05, z: 4 } : { x, z });
  }
  function step(dt: number, time: number, eye: Point, flying: boolean, interest?: Point) {
    let moved = 0;
    if (steps.length) {
      const next = steps[0],
        d = distance(pos, next);
      const alignment = turn(group, next, dt);
      const far = distance(eye, pos) > 24;
      const max = target ? (far ? 18 : 3.85) : 1.12;
      speed = Math.min(
        max,
        speed + dt * 9,
        steps.length === 1 ? 0.52 + d * 3 : max,
      );
      const stride = Math.min(d, dt * speed * alignment);
      if (d > 0.001 && stride > 0) {
        const point = {
          x: pos.x + ((next.x - pos.x) * stride) / d,
          z: pos.z + ((next.z - pos.z) * stride) / d,
        };
        if (nav.clear(pos, point)) {
          pos.set(point.x, ground(nav.profile, point.x, point.z), point.z);
          moved = stride;
        } else {
          steps = [];
          wait = 0.35;
          speed = 0;
        }
      }
      if (d - stride < 0.001 && steps.length) {
        steps.shift();
        if (!steps.length) {
          observing = !!target;
          wait = 3 + random() * 6;
          speed = 0;
        }
      }
    } else if (observing && target) {
      turn(group, target.root, dt);
    } else if (!flying && (wait -= dt) <= 0) {
      if (target) approach(target, eye);
      else wander();
      wait = 2.5;
    }
    if(!target && !steps.length && interest && wait>0.7) turn(group,interest,dt*.38);
    look +=
      ((observing && target ? Math.min(0.7, target.h * 0.12) : !target && !steps.length ? .18*Math.sin(time*.63) : 0) - look) *
      Math.min(1, dt * 4);
    pose(time, moved, Math.min(4, moved / Math.max(dt, 0.001)), look);
    return observing ? 'observe' : steps.length ? 'travel' : 'idle';
  }
  return { select, step };
}
