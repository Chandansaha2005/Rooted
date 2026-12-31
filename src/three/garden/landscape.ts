import type { Budget } from '../../engine/garden/quality.ts';
import * as T from 'three';
import { elevation, noise, pondLevel, shore, trail } from '../../engine/garden/layout.ts';
import { createSeededRandom } from '../../utils/format.ts';
import { createGrassBladeGeometry } from '../geometry/taperedTube.ts';
import { Shapes, Instances, breeze, grain, polar, tau, tint, v } from './mesh.ts';

const pathDistance = (x: number, z: number) => Math.abs(x - trail(z));
const rough = (x: number, z: number) =>
  .67*noise(x*.42,z*.42) + .24*noise(x*1.2,z*1.2) + .09*noise(x*4,z*4);
function height(x: number, z: number, profile: number, edge: number) {
  const d = Math.max(0, Math.hypot(x, z) - edge);
  return elevation(x, z, profile) + Math.min(d * 0.28, 7) * (0.67 + 0.49 * noise(x*.08,z*.08));
}

export function landscape(profile: number, edge: number, budget: Budget, clock:{value:number}) {
  const group = new T.Group();
  const random = createSeededRandom(profile);
  const earth = new Shapes();
  const size = edge + Math.max(50, edge * 0.45);
  const steps = budget.shadows ? Math.min(340,Math.max(188,Math.ceil(size*2))) : Math.min(260,Math.max(150,Math.ceil(size*1.68)));
  // Allocate extra samples around the shoreline without tessellating the entire map.
  const axis=(i:number)=>{
    const t=i/steps*2-1, w=Math.abs(t);
    return Math.sign(t)*(w<.27?w*10/.27:10+(w-.27)*(size-10)/.73);
  };
  for (let row = 0; row <= steps; row++) {
    for (let col = 0; col <= steps; col++) {
      const x=axis(col),z=axis(row);
      const n = rough(x, z);
      const y = height(x, z, profile, edge);
      const dist = pathDistance(x, z) + .36*n + .19*Math.sin(.97*z);
      const bank = noise(x*.116,z*.116,profile+12);
      const slope = Math.hypot(height(x+.6,z,profile,edge)-y,height(x,z+.6,profile,edge)-y);
      const grass = tint('#117455').lerp(tint('#b9da59'), T.MathUtils.clamp(.47 + bank*.37 + n*.27 + .065*y,0,1));
      grass.lerp(tint('#636d56'),T.MathUtils.smoothstep(slope,.24,.53));
      const path = tint('#855539').lerp(tint('#ffda99'), .93 + .22*n - .29*dist);
      const color = grass.lerp(path, 1 - T.MathUtils.smoothstep(dist, .7, 1.65));
      const bankR=shore(x,z);
      if(bankR<1.12) color.lerp(tint('#17635b').lerp(tint('#b8b17f'),Math.min(1,bankR ** 3)),1-T.MathUtils.smoothstep(bankR,.89,1.12));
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
    surface(false, !!budget.shadows),
  );
  // High only. Project two interfering bands onto submerged terrain.
  if(budget.shadows>1000) ground.material.onBeforeCompile=shader=>{
    shader.uniforms.rippleTime=clock;
    shader.uniforms.waterHeight={value:pondLevel(profile)};
    shader.vertexShader='varying vec3 soil;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nsoil=position;');
    shader.fragmentShader='varying vec3 soil; uniform float rippleTime,waterHeight;\n'+
      shader.fragmentShader.replace('#include <opaque_fragment>',`
        float depth=waterHeight-soil.y;
        if(depth>0. && distance(soil.xz,vec2(4.))<3.9){
          vec2 p=soil.xz*9.;
          float glow=sin(p.x+sin(p.y+rippleTime))+sin(p.y*1.21+cos(p.x-rippleTime*.7));
          outgoingLight+=vec3(.16,.32,.25)*(1.-smoothstep(.01,.19,abs(glow)))*smoothstep(.06,.24,depth)*(1.-depth*.83);
        }
        #include <opaque_fragment>
      `);
  };
  ground.receiveShadow = true;
  group.add(ground);

  // Continuous rolling ridgelines fade from wooded foothills to misty alpine horizons.
  const ridge = new Shapes();
  for (let layer=0;layer<3;layer++) {
    const tone = ['#35645b','#557d8d','#8da6ba'][layer];
    for (let j=0;j<=6;j++) {
      for (let i=0;i<=384;i++) {
        const a = tau*i/384, f = j/6;
        const field = (k:number) => noise(Math.cos(a)*k,Math.sin(a)*k,layer*123+28);
        const crest = (4.8+layer*3.8+field(2.2)*5.2+field(4.8)*2.2+field(9.5)*.65)*Math.max(1,edge/34);
        const r = edge+15+layer*16+f*23 + field(3.2)*4.5;
        const point = polar(a,r,-3.5+(crest+3.5)*Math.sin(f*1.57)+f*field(13)*.8);
        const n = ridge.vertex(point,tint(tone,.68+.36*f+.09*field(7)));
        if(i && j) ridge.quad(n-386,n-385,n,n-1);
      }
    }
  }
  group.add(new T.Mesh(ridge.geometry(),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})));
  // Varied broadleaf and soft tiered cedar woodland with upward-biased canopy normals.
  const background = new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  for (let variant=0;variant<3;variant++) {
    const trees = new Instances(), crown = new Shapes();
    const normals:number[]=[];
    const trunkH = variant === 1 ? .92 : .76;
    const stem = new T.CylinderGeometry(.024,.068,trunkH,6).translate(0,trunkH*.32,0);
    crown.add(stem,tint('#463830'));
    normals.push(...stem.attributes.normal.array);
    stem.dispose();
    const lobeCount = variant === 1 ? 7 : 10;
    const baseColors = [
      ['#154c43', '#8fb556'],
      ['#144642', '#5f8f54'],
      ['#245646', '#a8b75e'],
    ][variant];
    for(let j=0;j<lobeCount;j++) {
      const t=j/(lobeCount-1);
      const w = variant === 1
        ? (.36 - .16*t) * (0.95 + .14*noise(j*1.7,variant,5))
        : (.29 - .1*t) * (variant === 2 ? 1.08 : .96);
      const spread = variant === 1 ? (1-t)*.11 + .04*noise(j,variant,2) : (1-t)*w*1.12;
      const center = polar(j*2.399+variant*1.3, spread, (variant === 1 ? .34+.56*t : .34+.56*t));
      const lobe=new T.IcosahedronGeometry(1,budget.shadows && j%2===0 ? 1 : 0);
      const pos=lobe.attributes.position, colors=[];
      for(let k=0;k<pos.count;k++){
        const x=pos.getX(k), y=pos.getY(k), z=pos.getZ(k);
        const r=w*(1+.24*noise(x*2.6,y*2.6+z,j+variant*11));
        const yScale = variant === 1 ? .52 : .64;
        pos.setXYZ(k,x*r*1.1,y*r*yScale,z*r*1.06);
        normals.push(...v(x,y+.78,z).normalize().toArray());
        colors.push(...tint(baseColors[0]).lerp(tint(baseColors[1]),T.MathUtils.clamp(.22+.24*y+.36*t+.16*noise(x*4,z*4,j),0,1)).toArray());
      }
      lobe.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      crown.add(lobe.translate(center.x,center.y,center.z),tint('#ffffff'));
      lobe.dispose();
    }
    const g=crown.geometry();
    g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
    for(let i=0;i<budget.woodland/3;i++){
      const a=random()*tau;
      const pos=polar(a,edge+4.5+random()*16,0);
      pos.y=height(pos.x,pos.z,profile,edge)-.36;
      const scale=2.4+random()*3.1+1.5*noise(pos.x*.08,pos.z*.08);
      trees.put(pos,tint(['#b4dac9','#d3e3a4','#96c2b6'][variant],.68+.44*random()),v(scale,scale*(variant===1?1.16:.96),scale),a);
    }
    group.add(trees.mesh(g,background));
  }
  return group;
}

export function surface(bark: boolean, detailed: boolean) {
  const map = grain(bark);
  const common = {vertexColors:true, map, side: T.DoubleSide};
  return detailed ? new T.MeshStandardMaterial({...common, roughness:.94, bumpMap:map, bumpScale:bark?.09:.044})
    : new T.MeshLambertMaterial(common);
}

function stoneShape() {
  const block = new T.IcosahedronGeometry(1, 1);
  const pos = block.attributes.position;
  const color = [];
  for (let i = 0; i < pos.count; ++i) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i);
    const n = rough(x * 2, z * 3);
    const shade = y + n * 0.5 > 0.43 ? tint('#70943a') : tint('#718185').lerp(tint('#d1c7aa'), 0.4 + y * 0.38);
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
    if(shore(x,z)<1.09 || (x>3.65 && x<6.45 && z>-.3 && z<8.3)) continue;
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
    const colony = noise(x*.21,z*.21,profile+31);
    if (colony < -.32 && d>2) continue;
    const bloom = colony > .48 || (d<2.3 && colony>.18);
    const petal = ['#ffcb14', '#fffdf2', '#fffdf2', '#ff6744', '#ab81ff'][Math.floor(2.5+2.48*noise(x*.12,z*.12,97))];
    for (let j = 0; j < 13; j++) {
      const point = sample(x + random() * 1.35 - 0.67, z + random() * 1.35 - 0.67);
      if (shore(point.x,point.z)<1.04 || pathDistance(point.x, point.z) < 1.06) continue;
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
  stones.name='stones';
  stones.castShadow = stones.receiveShadow = true;
  if (fungi.matrices.length) group.add(fungi.mesh(assets.mushroom, assets.rock));
  const blooms = flowers.mesh(assets.petals, assets.sway);
  blooms.name = 'blooms';
  group.add(meadow, blooms, stones);
  return group;
}

export function groundAssets(clock: { value: number }) {
  const bladeBase = createGrassBladeGeometry();
  const bladeColors = ['#23683b', '#23683b', '#5da934', '#5da934', '#a5cf4f', '#a5cf4f', '#d7e982'];
  bladeBase.setAttribute(
    'color',
    new T.Float32BufferAttribute(
      bladeColors.flatMap((c) => tint(c).toArray()),
      3,
    ),
  );
  // Combine 4 fanned curved blades per tuft so lush meadow density adds zero extra draw calls.
  const tuft = new Shapes();
  const tuftM = new T.Matrix4(), tuftQ = new T.Quaternion(), tuftE = new T.Euler();
  for (let i = 0; i < 4; i++) {
    const yaw = i * 1.57 + (i % 2 ? 0.34 : -0.18);
    const tilt = 0.16 + (i % 3) * 0.08;
    const hScale = 0.78 + (i % 3) * 0.19;
    tuftQ.setFromEuler(tuftE.set(tilt, yaw, (i - 1.5) * 0.06, 'YXZ'));
    tuftM.compose(v(Math.cos(yaw) * 0.045, 0, Math.sin(yaw) * 0.045), tuftQ, v(1.15, hScale, 1));
    tuft.add(bladeBase, tint('#ffffff', 0.92 + (i % 2) * 0.12), tuftM);
  }
  bladeBase.dispose();
  const grass = tuft.geometry();
  const flower = new Shapes();
  for (let j = 0; j < 6; j++) {
    const point = (a: number) => polar((a * tau) / 6, 0.11, 0.54);
    flower.triangle(point(j - 0.42), point(j + 0.42), v(0, 0.46, 0), tint('#ffffff'), tint('#ffda55'));
  }
  flower.triangle(v(-0.014, 0, 0), v(0.014, 0, 0), v(0, 0.48, 0), tint('#216c36'));
  const grassWind = breeze(clock, 0.16);
  const flowerWind = breeze(clock, 0.085);
  const rock = surface(false,true);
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
