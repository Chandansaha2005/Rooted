import type { Budget } from '../../engine/garden/quality.ts';
import * as T from 'three';
import { elevation, trail } from '../../engine/garden/layout.ts';
import { createSeededRandom } from '../../utils/format.ts';
import { createGrassBladeGeometry } from '../geometry/taperedTube.ts';
import { Shapes, Instances, breeze, grain, polar, tau, tint, v } from './mesh.ts';

const pathDistance = (x: number, z: number) => Math.abs(x - trail(z));
const rough = (x: number, z: number) =>
  0.38 * Math.sin(0.68 * x + 0.51 * z) +
  0.29 * Math.sin(1.34 * z - 0.5 * x) +
  0.22 * Math.cos(x * 1.38 + 1.83 * z) +
  0.11 * Math.sin(5 * x - z);
function height(x: number, z: number, profile: number, edge: number) {
  const d = Math.max(0, Math.hypot(x, z) - edge);
  return elevation(x, z, profile) + Math.min(d * 0.28, 7) * (0.76 + 0.33 * Math.cos(0.33 * x + 0.2 * z));
}

export function landscape(profile: number, edge: number, budget: Budget) {
  const group = new T.Group();
  const random = createSeededRandom(profile);
  const earth = new Shapes();
  const size = edge + Math.max(50, edge * 0.45);
  const steps = Math.min(360, Math.max(148, Math.ceil(size * 1.7)));
  for (let row = 0; row <= steps; row++) {
    for (let col = 0; col <= steps; col++) {
      const x = ((col / steps) * 2 - 1) * size,
        z = ((row / steps) * 2 - 1) * size;
      const n = rough(x, z);
      const y = height(x, z, profile, edge);
      const dist = pathDistance(x, z) + .36*n + .19*Math.sin(.97*z);
      const bank = .5 + .5*Math.sin(.29*x + 1.2*Math.sin(.23*z) + .13*z);
      const grass = tint('#137958').lerp(tint('#bdde35'), T.MathUtils.clamp(.28 + bank*.44 + n * .42 + .1*y, 0, 1));
      const path = tint('#ac663b').lerp(tint('#ffdb91'), .69 + .24*n - .22*dist);
      const color = grass.lerp(path, 1 - T.MathUtils.smoothstep(dist, 0.87, 1.51));
      const i = earth.vertex(
        v(x, y, z),
        color,
        x * .29 + n*.21 + Math.sin(z*.53)*.16,
        z * 0.31 + 0.14 * Math.sin(x * 0.58 + z * 0.25),
      );
      if (row && col) earth.quad(i - steps - 2, i - 1, i, i - steps - 1);
    }
  }
  const ground = new T.Mesh(
    earth.geometry(),
    new T.MeshLambertMaterial({ vertexColors: true, map: grain(false) }),
  );
  ground.receiveShadow = true;
  group.add(ground);

  // Layered pine fringes and folded ridges form one distant backdrop beyond the garden.
  const ridge = new Shapes();
  const pines = new Instances();
  const pine = new Shapes();
  pine.triangle(v(-0.045, -0.22, 0), v(0.045, -0.22, 0), v(0, 0.64, 0), tint('#553527'));
  pine.triangle(v(0, -0.22, -0.045), v(0, -0.22, 0.045), v(0, 0.64, 0), tint('#553527'));
  for (let tier = 0; tier < 5; tier++) {
    const r = 0.27 - tier * 0.037;
    const ring = (i: number) =>
      polar((tau * i) / 11, r * (i % 2 ? 0.76 : 1), 0.12 + tier * 0.155 + 0.065 * Math.cos(i * 4));
    for (let j = 0; j < 11; j++) {
      const col = tint('#206957', 0.66 + 0.43 * random() + tier * 0.08);
      pine.triangle(ring(j), ring(j + 1), v(0, 0.5 + tier * 0.14, 0), col, tint('#78ac55'));
      const tip = polar((tau * (j + 0.4)) / 11, r * 1.18, tier * 0.155 + 0.07);
      pine.triangle(ring(j), ring(j + 1), tip, col, tint('#419057'));
    }
  }
  for (let layer = 0; layer < 2; layer++) {
    let last = 0;
    for (let i = 0; i <= 200; i++) {
      const a = (i * tau) / 200;
      const r = edge + 28 + layer * 16;
      const y =
        (9 + 6 * layer + 4 * Math.sin(a * 8 + layer) + 3 * Math.sin(17 * a) + 4 * random()) *
        Math.max(1, edge / 28);
      const upper = polar(a, r, y);
      const low = polar(a, r - 10, -4);
      const index = ridge.vertex(upper, tint(layer ? '#95cbd8' : '#45899b', 0.83 + 0.29 * random()));
      ridge.vertex(low, tint('#236f64'));
      if (i) ridge.quad(last, last + 1, index + 1, index);
      last = index;
    }
  }
  for (let i = 0; i < budget.pines; i++) {
    const a = random() * tau,
      r = edge + 1 + random() * 21;
    const pos = polar(a, r, 0);
    pos.y = height(pos.x, pos.z, profile, edge) - 0.7;
    const scale = 2.5 + random() * 5;
    pines.put(pos, tint('#ffffff', 0.5 + random() * 0.7), v(scale, scale, scale), a);
  }
  const background = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  group.add(new T.Mesh(ridge.geometry(), background), pines.mesh(pine.geometry(), background));
  return group;
}

function stoneShape() {
  const block = new T.DodecahedronGeometry(1, 0);
  const pos = block.attributes.position;
  const color = [];
  for (let i = 0; i < pos.count; ++i) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i);
    const n = rough(x * 2, z * 3);
    const shade = y + n * 0.35 > 0.49 ? tint('#88b330') : tint('#718185').lerp(tint('#d1c7aa'), 0.4 + y * 0.38);
    color.push(shade.r, shade.g, shade.b);
    pos.setXYZ(i, x * (1 + n * 0.22) + y * 0.21, Math.min(0.72, y) + 0.08 * n, z * (1 + n * 0.12));
    block.attributes.uv.setXY(i, x + y * 0.32, z + y * 0.57);
  }
  block.setAttribute('color', new T.Float32BufferAttribute(color, 3));
  block.computeVertexNormals();
  return block;
}

// Anchor ground cover to world cells. Panning only adds the newly visible strip.
export const cellSize = 15;
export function understory(profile: number, col: number, row: number, edge: number, assets: ReturnType<typeof groundAssets>, budget: Budget) {
  const group = new T.Group();
  const random = createSeededRandom(profile ^ Math.imul(col, 73856093) ^ Math.imul(row, 19349663));
  const blades = new Instances(),
    rocks = new Instances(),
    flowers = new Instances(), fungi = new Instances();
  const sample = (x: number, z: number) => v(x, height(x, z, profile, edge) - 0.044, z);
  for (let i = 0; i < budget.patches; ++i) {
    const x = (col + random() - .5) * cellSize,
      z = (row + random() - .5) * cellSize;
    const d = pathDistance(x, z);
    const origin = sample(x, z);
    if (d < 1.1 || i % 17 === 0) {
      const r = d < 1.1 ? 0.054 + random() * 0.14 : 0.15 + random() ** 2 * 0.94;
      rocks.put(origin, tint('#ffffff', 0.78 + 0.36 * random()), v(r, r * 0.83, r * 0.9), random() * tau);
      if (r > 0.35)
        rocks.put(sample(x + r, z + r * 0.3), tint('#efefdb'), v(r * 0.46, r * 0.47, r * 0.67), random() * tau);
    }
    if (d < 1.28) continue;
    const base = .71 + .58 * random() + .44 * rough(x, z);
    const bloom = i % 6 === 0;
    const petal = ['#ffcb14', '#fffdf2', '#fffdf2', '#ff6744', '#ab81ff'][i % 5];
    for (let j = 0; j < 13; j++) {
      const point = sample(x + random() * 1.35 - 0.67, z + random() * 1.35 - 0.67);
      if (pathDistance(point.x, point.z) < 1.06) continue;
      const s = base * (0.48 + random() * 0.68);
      blades.put(
        point,
        tint('#ffffff', 0.69 + random() * 0.57),
        v(s * 1.9, s, s),
        random() * tau,
        random() * 0.62,
      );
      if (bloom && j < 6)
        flowers.put(point, tint(petal), v(s * 1.52, s * 1.23, s * 1.52), random() * tau, random() * 0.5);
    }
  }
  // Place tiny colonies in the lee of the larger moss stones. Batch with the flowers.
  for (const matrix of rocks.matrices) {
    if (v().setFromMatrixScale(matrix).x < .52) continue;
    const rock = v().setFromMatrixPosition(matrix);
    for (let j=0;j<3;j++) {
      const point = sample(rock.x+.64+j*.2,rock.z+.64-j*.16);
      const size = .62 + .65*random();
      fungi.put(point, tint('#ffffff'),v(size,size,size),random()*tau,.12);
    }
  }
  const meadow = blades.mesh(assets.grass, assets.wind);
  meadow.receiveShadow = true;
  const stones = rocks.mesh(assets.stone, assets.rock);
  stones.castShadow = stones.receiveShadow = true;
  if (fungi.matrices.length) group.add(fungi.mesh(assets.mushroom, assets.rock));
  const blooms = flowers.mesh(assets.petals, assets.sway);
  blooms.name = 'blooms';
  group.add(meadow, blooms, stones);
  return group;
}

export function groundAssets(clock: { value: number }) {
  const grass = createGrassBladeGeometry();
  const colors = ['#287344', '#287344', '#6db835', '#6db835', '#b6df3a', '#b6df3a', '#e4f55d'];
  grass.setAttribute(
    'color',
    new T.Float32BufferAttribute(
      colors.flatMap((c) => tint(c).toArray()),
      3,
    ),
  );
  const flower = new Shapes();
  for (let j = 0; j < 6; j++) {
    const point = (a: number) => polar((a * tau) / 6, 0.11, 0.54);
    flower.triangle(point(j - 0.42), point(j + 0.42), v(0, 0.46, 0), tint('#ffffff'), tint('#ffda55'));
  }
  flower.triangle(v(-0.014, 0, 0), v(0.014, 0, 0), v(0, 0.48, 0), tint('#216c36'));
  const grassWind = breeze(clock, 0.16);
  const flowerWind = breeze(clock, 0.085);
  const rock = new T.MeshLambertMaterial({ vertexColors: true, map: grain(false) });
  const cap = new Shapes();
  const stem = new T.CylinderGeometry(.036,.062,.23,6).translate(0,.11,0);
  cap.add(stem,tint('#fff0c7'));
  stem.dispose();
  for (let j=0;j<10;j++) {
    const rim = (i:number) => polar(i*tau/10,.16,.205);
    cap.triangle(rim(j),rim(j+1),v(.025,.395,0),tint('#c83620'),tint('#ff9f43'));
    cap.triangle(rim(j+1),rim(j),v(0,.235,0),tint('#ffdda9'));
  }
  const mushroom = cap.geometry();
  const petals = flower.geometry();
  const stone = stoneShape();
  return {
    mushroom, grass, wind: grassWind, sway: flowerWind, rock, petals, stone,
    dispose() {
      rock.map?.dispose();
      for (const asset of [grass, grassWind, flowerWind, rock, petals, stone, mushroom]) asset.dispose();
    },
  };
}

// Patches own just their instance buffers. Geometry and materials span all nine cells.
export function retirePatch(patch: T.Group) {
  for (const child of patch.children) {
    if (child instanceof T.InstancedMesh) child.dispose();
  }
  patch.removeFromParent();
}
