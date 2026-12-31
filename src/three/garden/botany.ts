import * as T from 'three';
import type { Plant, Species } from '../../engine/garden/plant.ts';
import { createSeededRandom } from '../../utils/format.ts';
import { createTaperedBranchGeometry } from '../geometry/taperedTube.ts';
import { Instances, Shapes, polar, tau, tint, v } from './mesh.ts';

// Crown spread, height, trunk girth, fork height, lean, branch arc and tier depth.
interface Habit {
  palette: [string, string, string];
  spread: number;
  height: number;
  girth: number;
  fork: number;
  lean: number;
  arc: number;
  tier: number;
}
export const habits: Record<Species, Habit> = {
  JavaScript: {
    palette: ['#bf5810', '#ffa907', '#ffed42'],
    spread: 0.93,
    height: 1.06,
    girth: 1,
    fork: 0.34,
    lean: 0.09,
    arc: -0.07,
    tier: 0.36,
  },
  TypeScript: {
    palette: ['#453aab', '#6069fb', '#acb5ff'],
    spread: 1.1,
    height: 0.96,
    girth: 0.92,
    fork: 0.4,
    lean: 0.16,
    arc: -0.11,
    tier: 0.2,
  },
  Python: {
    palette: ['#087561', '#3cb842', '#c3ed54'],
    spread: 0.99,
    height: 1.06,
    girth: 1.15,
    fork: 0.26,
    lean: 0.14,
    arc: 0.19,
    tier: 0.21,
  },
  Java: {
    palette: ['#802144', '#ce4036', '#ff9953'],
    spread: 1,
    height: 0.97,
    girth: 0.94,
    fork: 0.26,
    lean: 0.12,
    arc: -0.04,
    tier: 0.39,
  },
  'C++': {
    palette: ['#492566', '#9b40be', '#dc81ff'],
    spread: 1.09,
    height: 0.93,
    girth: 1.43,
    fork: 0.28,
    lean: 0.16,
    arc: 0.08,
    tier: 0.32,
  },
  HTML: {
    palette: ['#c8527b', '#ff9fba', '#fff5f3'],
    spread: 1.04,
    height: 0.87,
    girth: 1.03,
    fork: 0.2,
    lean: 0.19,
    arc: -0.07,
    tier: 0.29,
  },
  CSS: {
    palette: ['#59369d', '#a163ff', '#f0b9ff'],
    spread: 0.65,
    height: 1.08,
    girth: 0.71,
    fork: 0.17,
    lean: 0.05,
    arc: -0.1,
    tier: 0.42,
  },
  Rust: {
    palette: ['#8d3028', '#e36821', '#ffb44c'],
    spread: 0.76,
    height: 1.1,
    girth: 1.18,
    fork: 0.36,
    lean: 0.04,
    arc: -0.12,
    tier: 0.45,
  },
  Other: {
    palette: ['#0c6755', '#44a835', '#c7ee52'],
    spread: 0.93,
    height: 1,
    girth: 1,
    fork: 0.29,
    lean: 0.15,
    arc: 0.04,
    tier: 0.32,
  },
};
export type Planted = Plant & { root: T.Vector3; h: number; width: number };
export function dimensions(plant: Plant, root: T.Vector3): Planted {
  const form = habits[plant.kind];
  const size = plant.maturity ?? 0;
  const variation = createSeededRandom(plant.seed)() * 0.12 + 0.94;
  const h = plant.level === null ? 0.98 : !plant.level ? 0.55 : (0.66 + 6 * size) * form.height * variation;
  const width = !plant.level ? 0.49 : Math.min(3.2, (0.45 + 2.64 * size) * form.spread);
  return { ...plant, root, h, width };
}

// Notched fans, palms, paired pinnae, flower spikes and folded blades.
// A raised midrib and a lighter margin catch highlights as the leaf turns.
const outlines: Record<Species, [number, number][]> = {
  JavaScript: [
    [0, 0],
    [0.54, 0.64],
    [0.48, 0.86],
    [0.14, 1],
    [0, 0.72],
    [-0.14, 1],
    [-0.48, 0.86],
    [-0.54, 0.64],
  ],
  TypeScript: [
    [0, 0],
    [0.29, 0.08],
    [0.37, 0.32],
    [0.06, 0.22],
    [0.25, 0.42],
    [0.27, 0.62],
    [0.03, 0.48],
    [0, 1],
    [-0.1, 0.59],
    [-0.32, 0.7],
    [-0.29, 0.48],
    [-0.06, 0.38],
    [-0.36, 0.38],
    [-0.29, 0.16],
  ],
  Python: [
    [0, 0],
    [0.14, 0.36],
    [0.08, 0.74],
    [0, 1],
    [-0.12, 0.47],
  ],
  Java: [
    [0, 0],
    [0.51, 0.27],
    [0.25, 0.35],
    [0.47, 0.77],
    [0.14, 0.56],
    [0, 1],
    [-0.14, 0.56],
    [-0.47, 0.77],
    [-0.25, 0.35],
    [-0.51, 0.27],
  ],
  'C++': [
    [0, 0],
    [0.32, 0.17],
    [0.22, 0.32],
    [0.4, 0.47],
    [0.22, 0.6],
    [0.27, 0.8],
    [0, 1],
    [-0.27, 0.8],
    [-0.22, 0.6],
    [-0.4, 0.47],
    [-0.22, 0.32],
    [-0.32, 0.17],
  ],
  HTML: [
    [0, 0],
    [0.26, 0.22],
    [0.54, 0.32],
    [0.45, 0.6],
    [0.23, 0.62],
    [0.26, 0.88],
    [0, 1],
    [-0.26, 0.88],
    [-0.23, 0.62],
    [-0.45, 0.6],
    [-0.54, 0.32],
    [-0.26, 0.22],
  ],
  CSS: [
    [0, 0],
    [0.17, 0.34],
    [0.09, 0.38],
    [0.16, 0.6],
    [0.08, 0.64],
    [0.12, 0.75],
    [0, 1],
    [-0.12, 0.75],
    [-0.08, 0.64],
    [-0.16, 0.6],
    [-0.09, 0.38],
    [-0.17, 0.34],
  ],
  Rust: [
    [0, 0],
    [0.35, 0.45],
    [0.2, 0.64],
    [0.17, 0.6],
    [0, 1],
    [-0.17, 0.6],
    [-0.2, 0.64],
    [-0.35, 0.45],
  ],
  Other: [
    [0, 0],
    [0.32, 0.28],
    [0.35, 0.51],
    [0.18, 0.84],
    [0, 1],
    [-0.26, 0.76],
    [-0.35, 0.4],
  ],
};
// Paint a padded, mipmapped atlas once. The leaf bends across the midrib
// while the alpha cutout carries fine serrations, petal notches and veins.
const kinds = Object.keys(outlines) as Species[];
let atlas: HTMLCanvasElement | undefined;
export function foliageMap() {
  if (!atlas) {
    atlas=document.createElement('canvas');
    atlas.width=atlas.height=384;
    const ctx=atlas.getContext('2d')!;
    kinds.forEach((kind,i)=>{
      ctx.save();
      ctx.translate(64+i%3*128,116+Math.floor(i/3)*128);
      ctx.scale(100,-100);
      if (kind==='HTML') {
        ctx.translate(0,.5);
        for (let k=0;k<5;k++) {
          ctx.rotate(tau/5);
          const petal=ctx.createRadialGradient(0,0,.02,0,0,.5);
          petal.addColorStop(0,'#c94d74');
          petal.addColorStop(.52,'#ffdce7');
          petal.addColorStop(1,'#fff9fb');
          ctx.fillStyle=petal;
          ctx.beginPath();
          ctx.moveTo(0,0);
          ctx.bezierCurveTo(-.43,.26,-.19,.6,0,.435);
          ctx.bezierCurveTo(.19,.6,.43,.26,0,0);
          ctx.fill();
          ctx.fillStyle='#ffe986';
          ctx.beginPath(); ctx.arc(0,.08,.023,0,tau); ctx.fill();
        }
      } else {
        const grad=ctx.createLinearGradient(0,0,0,1);
        grad.addColorStop(0,'#799478'); grad.addColorStop(.7,'#faf7da'); grad.addColorStop(1,'white');
        ctx.fillStyle=grad;
        const loop=outlines[kind];
        ctx.beginPath(); ctx.moveTo(0,0);
        loop.forEach(([x,y],k)=>{
          const [a,b]=loop[(k+1)%loop.length];
          const smoothing=kind==='Java'?.17:.42;
          const [px,py]=loop[(k+loop.length-1)%loop.length];
          ctx.lineTo(x+(px-x)*smoothing,y+(py-y)*smoothing);
          ctx.quadraticCurveTo(x,y,x+(a-x)*smoothing,y+(b-y)*smoothing);
        });
        ctx.closePath(); ctx.fill(); ctx.clip();
        ctx.lineWidth=.013; ctx.strokeStyle='rgba(255,255,215,.56)';
        ctx.beginPath();
        for(let k=-4;k<=4;k++) {
          ctx.moveTo(0,kind==='JavaScript'?0:.14*Math.abs(k));
          ctx.lineTo(.14*k,kind==='JavaScript'?1:.55+.13*Math.abs(k));
        }
        ctx.stroke();
      }
      ctx.restore();
    });
  }
  return new T.CanvasTexture(atlas);
}

export function blade(kind: Species) {
  const shape=new Shapes(), index=kinds.indexOf(kind);
  for(let j=0;j<=2;j++) for(let i=0;i<=2;i++) {
    const x=i-1,y=j/2;
    const form=habits[kind];
    const p=v(.64*x,y,form.lean*(1-x*x)-(.18+form.arc)*y*y+form.tier*x*y*.22);
    const id=shape.vertex(p,tint('#ffffff',.92+.24*y), (index%3+i/2)/3,1-(Math.floor(index/3)+1-y)/3);
    if(i && j) shape.quad(id-4,id-3,id,id-1);
  }
  return shape.geometry();
}

function limb(batch: Shapes, points: T.Vector3[], r: number, color: T.Color, trunk = false) {
  const g = createTaperedBranchGeometry(points, r, r * 0.15, {
    rootFlare: trunk ? r * 0.63 : 0,
    fluteAmp: 0.14,
    radialSegments: trunk ? 10 : 5,
    tubularSegments: trunk ? 11 : 5,
  });
  batch.add(g, color);
  g.dispose();
}

export function growTree(
  p: Planted,
  wood: Shapes,
  leaves: Instances,
  fruit: Instances,
  buds: Instances,
  detail = 1,
) {
  const { kind, seed, h, root, width, dormant } = p;
  const form = habits[kind];
  const stage = p.level ?? 0;
  const m = p.maturity ?? 0;
  const random = createSeededRandom(seed);
  const angle = random() * tau;
  const bark = tint(dormant ? '#817269' : kind === 'HTML' ? '#753d4d' : kind === 'Rust' ? '#a95031' : '#865135');
  const palette = form.palette.map((c) => (dormant ? tint(c).lerp(tint('#ac956f'), 0.56) : tint(c)));
  const radius = (0.05 + 0.33 * m ** 1.38) * form.girth;
  if (!stage) {
    // Unresolved histories get a closed, silver bud. Empty repositories show a split seed.
    const pending = p.level === null;
    if (pending)
      limb(
        wood,
        [root, root.clone().add(v(0.07, 0.3, 0)), root.clone().add(v(0, 0.59, 0))],
        0.047,
        tint('#48803f'),
      );
    buds.put(
      root.clone().add(v(0, pending ? 0.69 : 0.21, 0)),
      tint(pending ? '#bde7ed' : '#a25d28'),
      v(0.22, 0.32, 0.22),
      angle,
      pending ? 0 : 0.9,
    );
    for (let i = 0; i < 5; i++) {
      const a = angle + (tau * i) / 5;
      leaves.put(
        root.clone().add(v(0, pending ? 0.5 : 0, 0)),
        tint(pending ? '#93cfc4' : '#90bf42'),
        v(0.31, 0.48, 0.36),
        a,
        pending ? 0.62 : 1.25,
      );
    }
    if (p.gold) fruit.put(root.clone().add(v(0, h + 0.06, 0)), tint('#ffcb18'), v(0.085, 0.13, 0.085));
    return;
  }
  const trunk = (t: number) =>
    root
      .clone()
      .add(polar(angle, form.lean * h * Math.sin(t * 5) * t, h * t))
      .add(polar(angle + 1.57, 0.046 * h * Math.sin(t * 9), 0));
  const spine = [trunk(0).add(v(0, -0.34, 0)), trunk(0.2), trunk(0.39), trunk(0.61), trunk(0.83)];
  limb(wood, spine, radius, bark, true);
  for (let i = 0; i < stage + 2; i++) {
    const a = angle + i * 2.4;
    limb(
      wood,
      [
        trunk(0.08),
        root.clone().add(polar(a, radius * 1.4, 0.02)),
        root.clone().add(polar(a, radius * 2.85, -0.26)),
      ],
      radius * 0.54,
      bark,
    );
  }
  // Main stem and two primary orders are always stable. Add tapered lateral
  // shoots only to mature crowns, spending at most 38 extra segments per plant.
  let remaining = Math.min(38,Math.floor(detail*stage*7));
  function fork(at:T.Vector3, a:number, length:number, depth:number) {
    if (depth<1 || remaining<=0) return;
    remaining--;
    const lift = kind==='Python' ? -.58 : kind==='CSS' ? 1.3 : .48+form.arc;
    const end=at.clone().add(polar(a,length,length*lift));
    limb(wood,[at,at.clone().lerp(end,.53).add(polar(a+1.57,length*.17,.025)),end],length*.086,bark);
    fork(end,a+.68,length*.64,depth-1);
    fork(end,a-.82,length*.57,depth-1);
  }
  const branches = 2 + stage * 2;
  const sockets: { anchor: T.Vector3; at: T.Vector3 }[] = [];
  const cluster = (center: T.Vector3, a: number, index: number, scale: number) => {
    const rand = createSeededRandom(seed + 1721 * (index + 1));
    const size = (0.24 + width * 0.245) * scale;
    const vertical = kind === 'CSS' ? 1.45 : kind === 'Java' ? 0.46 : 0.68;
    const density = detail * (kind === 'Python' || kind === 'TypeScript' ? 1.35 : kind === 'HTML' ? 1.24 : 1) * (dormant ? 0.73 : 1);
    const light = 0.75 + 0.33 * rand();
    const count = Math.floor((22 + stage * 6) * density);
    for (let i = 0; i < count; i++) {
      const u = rand() * tau;
      const y = rand() * 1.8 - 0.8;
      const spread = size * Math.sqrt(1 - y * y) * (0.32 + 0.68 * Math.sqrt(rand()));
      const pivot = center.clone().add(polar(u, spread, size * y * vertical));
      const value = T.MathUtils.clamp(0.33 + 0.45 * y + rand() * 0.4, 0, 1);
      const c =
        value < 0.5
          ? palette[0].clone().lerp(palette[1], value * 2)
          : palette[1].clone().lerp(palette[2], value * 2 - 1);
      const length = size * (0.38 + 0.39 * rand()) * (detail < 1 ? 1.16 : 1) * (kind === 'HTML' ? 0.72 : 1);
      const tilt = kind === 'CSS' ? rand() * 0.48 : 1.1 - 0.66 * y + 0.64 * rand();
      leaves.put(
        pivot,
        c.multiplyScalar(light),
        v(length * (kind === "HTML" ? 1 : 1.16), length, length),
        -u + Math.PI / 2,
        tilt,
        rand() * 1.9 - 0.95,
      );
    }
    if (kind === 'Python') {
      for (let k = 0; k < 6; k++) {
        const dir = a + k * 1.05;
        const length = (0.15 + 0.31 * rand()) * h;
        const start = center.clone().add(polar(dir, size * 0.86, 0));
        for (let i = 0; i < 11; i++) {
          const t = i / 11;
          const pos = start.clone().add(polar(dir, size * 0.53 * Math.sin(t * 2.4), -length * t));
          leaves.put(
            pos,
            palette[1].clone().lerp(palette[2], rand() * 0.67),
            v(size * 0.8, 0.16 + length * 0.2, size * 0.4),
            -dir + (i % 2 ? 0 : 2.8),
            2.65,
          );
        }
      }
    }
    sockets.push({ anchor: center, at: center.clone().add(polar(a, size * 0.64, -size * 0.42)) });
  };

  cluster(trunk(0.83), angle, 0, 1.04);
  for (let i = 0; i < branches; ++i) {
    const t = i / branches;
    const a = angle + 2.4 * i + random() * 0.34;
    const start = trunk(form.fork + t * (0.72 - form.fork));
    const reach = width * (0.8 + random() * 0.15) * (1 - 0.54 * t);
    const end = root.clone().add(polar(a, reach, h * (0.88 - form.tier * (1 - t) + 0.075 * random())));
    const mid = start
      .clone()
      .lerp(end, 0.54)
      .add(polar(a + 1.57, reach * (kind === 'C++' ? 0.35 : 0.15), h * form.arc));
    limb(wood, [start, mid, end], radius * (0.61 - 0.29 * t), bark);
    cluster(end, a, 1 + i * 3, 1);
    for (let j = 0; j < (stage >= 5 ? 2 : stage >= 2 ? 1 : 0); j++) {
      const b = a + (j ? -0.98 : 0.92);
      const tip = mid.clone().add(polar(b, reach * 0.56, h * (0.08 + 0.12 * random())));
      limb(
        wood,
        [
          mid,
          mid
            .clone()
            .lerp(tip, 0.52)
            .add(v(0, 0.04, 0)),
          tip,
        ],
        radius * 0.23,
        bark,
      );
      fork(tip,b+.5,reach*.23,Math.max(0,Math.floor((stage-2)*detail)));
      cluster(tip, b, 2 + i * 3 + j, 0.78);
    }
  }
  for (let i = 0; i < p.fruits; i++) {
    const { anchor, at } = sockets[1 + (i % (sockets.length - 1))];
    const bend = at.clone().lerp(anchor, 0.22);
    bend.y += 0.1;
    limb(wood, [anchor, bend, at], 0.018, bark);
    const r = 0.068 + 0.072 * m;
    fruit.put(at, tint('#ffca28'), v(r, r * 1.05, r));
  }
}

// Bake small sprays from the same painted leaves for distant crowns.
// Crossed curved sprays retain negative space between branches at orbit angles.
let cachedSprays:HTMLCanvasElement | undefined;
export function sprayMap() {
  if(cachedSprays) return new T.CanvasTexture(cachedSprays);
  const source=foliageMap();
  const sheet=document.createElement('canvas');
  sheet.width=sheet.height=768;
  const ctx=sheet.getContext('2d')!;
  const random=createSeededRandom(71);
  kinds.forEach((kind,i)=>{
    const x=256*(i%3), y=256*Math.floor(i/3);
    ctx.save();
    ctx.beginPath(); ctx.rect(x+2,y+2,252,252); ctx.clip();
    for(let j=0;j<56;j++){
      const a=j*2.4, r=78*Math.sqrt(random());
      ctx.save();
      ctx.translate(x+128+Math.cos(a)*r,y+128+Math.sin(a)*r);
      ctx.rotate(kind==='Python'?Math.PI+random()-.5:a+1.57);
      const length=50+random()*34;
      ctx.drawImage(source.image,i%3*128,Math.floor(i/3)*128,128,128,-length*.5,-length*.5,length,length);
      ctx.restore();
    }
    ctx.restore();
  });
  source.dispose();
  cachedSprays=sheet;
  return new T.CanvasTexture(sheet);
}

export function distant(kind: Species) {
  const wood=new Shapes(), leaves=new Shapes(), leaf=blade(kind);
  const form=habits[kind], palette=form.palette;
  const stem=createTaperedBranchGeometry([v(0,-.06,0),v(.035,.33,.02),v(0,.85,0)],.056*form.girth,.012,
    {radialSegments:5,tubularSegments:4,rootFlare:.028});
  wood.add(stem,tint('#713f26'));
  stem.dispose();
  const matrix=new T.Matrix4(),rotation=new T.Quaternion();
  for(let i=0;i<8;i++){
    const a=i*2.4;
    const center=polar(a,i===7?0:.27-i*.023,.84-(1-i/7)*form.tier);
    const start=v(.03,form.fork+.032*i,0);
    wood.triangle(start.clone().add(v(-.03,0,0)),start.clone().add(v(.03,0,0)),center,tint('#734530'));
    for(let j=0;j<3;j++){
      const girth=.48-.09*i/7;
      const scale=v(girth,kind==='Python'?.76:girth*.89,girth);
      rotation.setFromEuler(new T.Euler(j===2?1.27:.29,a+j*1.71,.23*Math.sin(a),'YXZ'));
      const anchor=center.clone().sub(v(0,scale.y*(kind==='Python'?.68:.49),0).applyQuaternion(rotation));
      const color=tint(palette[1]).lerp(tint(palette[2]),.05+.32*i/7);
      leaves.add(leaf,color,matrix.compose(anchor,rotation,scale));
    }
  }
  leaf.dispose();
  return {wood:wood.geometry(),leaves:leaves.geometry()};
}
