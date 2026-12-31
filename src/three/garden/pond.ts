import { deckHeight } from './character.ts';
import * as T from 'three';
import { elevation, pondLevel, shore } from '../../engine/garden/layout.ts';
import type { Budget } from '../../engine/garden/quality.ts';
import { Instances, Shapes, grain, tau, tint, v } from './mesh.ts';

export function pond(profile:number,budget:Budget,clock:{value:number}) {
  const group=new T.Group();
  const level=pondLevel(profile);
  const rich=budget.shadows>1000;
  const water=new T.ShaderMaterial({
    uniforms:{time:clock,skyColor:{value:tint("#aacdee")}},transparent:true,depthWrite:false,
    vertexShader:`
      varying vec3 world;
      void main(){
        world=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      varying vec3 world;
      uniform float time; uniform vec3 skyColor;
      void main(){
        vec2 p=world.xz-4.;
        float a=sin(p.x*7.+p.y*5.+time*.94);
        float b=sin(p.y*14.-p.x*3.+a*1.5-time*1.37);
        vec3 n=normalize(vec3(a*.082,1.,b*.073));
        vec3 view=normalize(cameraPosition-world);
        float fresnel=pow(1.-clamp(dot(view,n),0.,1.),3.);
        float edge=smoothstep(.48,1.1,length(p/vec2(3.6,2.93))+.022*b);
        vec3 color=mix(vec3(.014,.31,.33),vec3(.20,.67,.53),edge);
        color=mix(color,skyColor,.12+.64*fresnel);
        color+=vec3(.82,.84,.72)*smoothstep(1.73,2.,a+b)*.42;
        float foam=smoothstep(.82,.96,edge)*(1.-smoothstep(.97,1.09,edge));
        color=mix(color,vec3(.82,.92,.9),foam*.24);
        gl_FragColor=vec4(color,.40+.42*fresnel-.22*edge);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const surface=new T.Mesh(new T.CircleGeometry(1,80).rotateX(-Math.PI/2).scale(4.18,1,3.42),water);
  surface.onBeforeRender=(_renderer,scene)=>{
    if(scene.background instanceof T.Color) water.uniforms.skyColor.value.copy(scene.background);
  };
  surface.position.set(4,level,4);
  group.add(surface);
  const boards=new Instances();
  const deck=(z:number)=>deckHeight(profile,z);
  function beam(x:number,z:number,y:number,w:number,h:number,d:number,color:string,angle=0) {
    boards.put(v(x,y,z),tint(color,.9+.1*Math.sin(23*z)),v(w,h,d),0,angle);
  }
  for(let i=-12;i<=12;i++){
    const z=4+i*.292;
    const slope=Math.atan(.189*Math.sin((z-4)*.45));
    beam(5.05,z,deck(z),1.51,.093,.264,i%3?'#c48653':'#d69b66',slope);
    for(const x of [4.42,5.68]){
      beam(x,z,deck(z)-.14,.145,.24,.32,'#5d3526',slope);
      beam(x,z,deck(z)+.68,.118,.092,.32,'#b34029',slope);
      beam(x,z,deck(z)+.31,.062,.058,.32,'#8f3722',slope);
      if(i%4===0){
        beam(x,z,deck(z)-.12,.146,1.82,.146,'#8d3923');
        beam(x,z,deck(z)+.82,.19,.11,.19,'#3a3533');
        beam(x,z,deck(z)+.89,.12,.06,.12,'#d4a259');
      }
    }
  }
  const map=grain(true);
  const bridge=boards.mesh(new T.BoxGeometry(),new T.MeshStandardMaterial({map,roughness:.84,bumpMap:map,bumpScale:.032}));
  bridge.castShadow=bridge.receiveShadow=true;
  group.add(bridge);

  // Sculpted Japanese stone lanterns (toro) flanking the bridge ends.
  const stoneParts = new Shapes(), shojiParts = new Shapes();
  for (const [lx, lz] of [[6.28, 0.72], [3.84, 7.22]] as const) {
    const ly = elevation(lx, lz, profile) - 0.06;
    const addCylinder = (target: Shapes, rTop: number, rBot: number, h: number, y: number, segs: number, shade: string) => {
      const g = new T.CylinderGeometry(rTop, rBot, h, segs).translate(lx, ly + y, lz);
      target.add(g, tint(shade));
      g.dispose();
    };
    addCylinder(stoneParts, 0.24, 0.29, 0.14, 0.07, 6, '#7b8074'); // base
    addCylinder(stoneParts, 0.09, 0.12, 0.56, 0.42, 6, '#8b9084'); // column
    addCylinder(stoneParts, 0.22, 0.12, 0.11, 0.75, 6, '#7a7f73'); // lotus shelf
    addCylinder(shojiParts, 0.11, 0.11, 0.22, 0.91, 6, '#ffe5a3'); // shoji firebox core
    addCylinder(stoneParts, 0.135, 0.135, 0.04, 0.81, 6, '#6e7368'); // lower sill
    addCylinder(stoneParts, 0.135, 0.135, 0.04, 1.01, 6, '#6e7368'); // upper lintel
    for (let s = 0; s < 3; s++) {
      const a = (s * Math.PI) / 3;
      const g = new T.BoxGeometry(0.032, 0.22, 0.27).rotateY(a).translate(lx, ly + 0.91, lz);
      stoneParts.add(g, tint('#686d62'));
      g.dispose();
    }
    addCylinder(stoneParts, 0.04, 0.34, 0.18, 1.11, 6, '#73796c'); // curved roof
    const cap = new T.SphereGeometry(0.055, 7, 5).translate(lx, ly + 1.22, lz);
    stoneParts.add(cap, tint('#8b9084'));
    cap.dispose();
  }
  const lanternMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 });
  const lanterns = new T.Mesh(stoneParts.geometry(), lanternMat);
  lanterns.castShadow = lanterns.receiveShadow = true;
  const shojiMat = new T.MeshStandardMaterial({
    vertexColors: true,
    emissive: '#ffb84d',
    emissiveIntensity: 0.85,
    roughness: 0.4,
  });
  const lanternGlow = new T.Mesh(shojiParts.geometry(), shojiMat);
  group.add(lanterns, lanternGlow);

  // Flat stepping stones linking both bridge approaches into the ochre trail.
  const steps = new Instances();
  for (const [sx, sz, sw, sd, sa] of [
    [5.05, 0.15, 0.46, 0.28, 0.12], [4.95, -0.45, 0.42, 0.25, -0.2], [5.12, 7.95, 0.48, 0.28, -0.1], [4.88, 8.55, 0.4, 0.24, 0.25],
  ] as const) {
    steps.put(v(sx, elevation(sx, sz, profile) + 0.015, sz), tint('#9c9d8e'), v(sw, 0.075, sd), sa);
  }
  const stepMesh = steps.mesh(new T.CylinderGeometry(1, 1.08, 1, 7), new T.MeshStandardMaterial({ roughness: 0.95 }));
  stepMesh.receiveShadow = true;
  group.add(stepMesh);
  const stones=new Instances(), pads=new Instances();
  for(let i=0;i<100;i++){
    const a=i*2.4,r=.95+.14*Math.sin(i*8);
    const x=4+3.6*r*Math.cos(a),z=4+2.93*r*Math.sin(a);
    if(Math.abs(x-5.05)<.85) continue;
    const size=.11+.25*(.5+.5*Math.sin(i*17));
    stones.put(v(x,elevation(x,z,profile),z),tint(i%4?'#9a9981':'#58793e'),v(size*1.35,size*.62,size),a);
    if(i%3===0 && Math.sin(a*3)>.1 && shore(x,z)<.94){
      pads.put(v(4+(x-4)*.84,level+.019+i*.0001,4+(z-4)*.84),tint(i%2?'#82bc3a':'#43893f'),v(size,1,size),a);
    }
  }
  const stoneMap=grain(false);
  const rock=stones.mesh(new T.IcosahedronGeometry(1,1),new T.MeshStandardMaterial({map:stoneMap,bumpMap:stoneMap,bumpScale:.03,roughness:.96}));
  rock.receiveShadow=true;
  group.add(rock,pads.mesh(new T.CircleGeometry(1,15,0,tau-.38).rotateX(-Math.PI/2),new T.MeshLambertMaterial({side:T.DoubleSide})));
  const fish=new Shapes();
  for(const [x,y,z,w,h,d,c] of [
    [0,0,0,.095,.08,.26,'#fff2cf'],[0,.04,.12,.085,.059,.11,'#fc4e14'],
    [.03,.058,-.064,.055,.035,.077,'#f96420'],[0,0,-.26,.046,.047,.11,'#ffaa3b'],
  ] as const) {
    const g=new T.SphereGeometry(1,9,6).scale(w,h,d).translate(x,y,z);
    fish.add(g,tint(c));g.dispose();
  }
  for(const side of [-1,1]){
    fish.triangle(v(0,0,-.32),v(.12*side,0,-.44),v(0,.01,-.22),tint('#ff9755'));
    fish.triangle(v(0,0,.13),v(.19*side,0,-.08),v(0,.01,0),tint('#fff2bb'));
  }
  const koi=new T.InstancedMesh(fish.geometry(),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:'#ff9c47',emissiveIntensity:.08}),rich?6:budget.shadows?4:2);
  koi.frustumCulled=false;
  group.add(koi);
  const frame=new T.Matrix4();
  function swim(){
    for(let i=0;i<koi.count;i++){
      const t=clock.value*(.26+i*.036)+i*2.4, r=1.16+i*.209;
      frame.makeRotationY(Math.atan2(-Math.sin(t),.7*Math.cos(t))+.12*Math.sin(t*17));
      frame.setPosition(3.74+r*Math.cos(t),level-.17-.055*(i%3),4+.7*r*Math.sin(t));
      koi.setMatrixAt(i,frame);
    }
    koi.instanceMatrix.needsUpdate=true;
  }
  return {group,swim,setLanternGlow(intensity:number){shojiMat.emissiveIntensity=intensity;}};
}
