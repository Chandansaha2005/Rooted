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
        vec3 color=mix(vec3(.014,.29,.31),vec3(.18,.64,.49),edge);
        color=mix(color,skyColor,.13+.67*fresnel);
        color+=vec3(.8,.78,.59)*smoothstep(1.73,2.,a+b)*.45;
        gl_FragColor=vec4(color,.42+.41*fresnel-.22*edge);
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
  const deck=(z:number)=>level+.36+.42*Math.cos((z-4)*.45);
  function beam(x:number,z:number,y:number,w:number,h:number,d:number,color:string,angle=0) {
    boards.put(v(x,y,z),tint(color,.9+.1*Math.sin(23*z)),v(w,h,d),0,angle);
  }
  for(let i=-12;i<=12;i++){
    const z=4+i*.292;
    const slope=Math.atan(.189*Math.sin((z-4)*.45));
    beam(5.05,z,deck(z),1.51,.093,.278,i%3?'#bc7746':'#d28f58',slope);
    for(const x of [4.42,5.68]){
      beam(x,z,deck(z)-.15,.14,.23,.31,'#5d3526',slope);
      beam(x,z,deck(z)+.68,.114,.093,.31,'#b83f24',slope);
      beam(x,z,deck(z)+.31,.06,.06,.31,'#923720',slope);
      if(i%4===0){
        beam(x,z,deck(z)-.12,.143,1.82,.143,'#923821');
        beam(x,z,deck(z)+.82,.19,.11,.19,'#443939');
        beam(x,z,deck(z)+.89,.12,.05,.12,'#eab56a');
      }
    }
  }
  const map=grain(true);
  const bridge=boards.mesh(new T.BoxGeometry(),new T.MeshStandardMaterial({map,emissive:'#72341a',emissiveIntensity:.38,roughness:.88,bumpMap:map,bumpScale:.027}));
  bridge.castShadow=bridge.receiveShadow=true;
  group.add(bridge);
  const stones=new Instances(), pads=new Instances();
  for(let i=0;i<100;i++){
    const a=i*2.4,r=.95+.14*Math.sin(i*8);
    const x=4+3.6*r*Math.cos(a),z=4+2.93*r*Math.sin(a);
    if(Math.abs(x-5.05)<.85) continue;
    const size=.11+.25*(.5+.5*Math.sin(i*17));
    stones.put(v(x,elevation(x,z,profile),z),tint(i%4?'#979679':'#57783d'),v(size*1.33,size*.83,size),a);
    if(i%3===0 && Math.sin(a*3)>.1 && shore(x,z)<.99){
      pads.put(v(4+(x-4)*.84,level+.019+i*.0001,4+(z-4)*.84),tint(i%2?'#85bf3c':'#488d42'),v(size,1,size),a);
    }
  }
  const rock=stones.mesh(new T.IcosahedronGeometry(1,1),new T.MeshStandardMaterial({roughness:.98}));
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
  const koi=new T.InstancedMesh(fish.geometry(),new T.MeshLambertMaterial({side:T.DoubleSide,emissive:'#f37923',emissiveIntensity:.22}),rich?6:budget.shadows?4:2);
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
  return {group,swim};
}
