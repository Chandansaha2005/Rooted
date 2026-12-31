import * as T from 'three';
import { flight } from '../../engine/garden/flight.ts';
import { elevation, pondLevel, shore, trail } from '../../engine/garden/layout.ts';
import type { Budget } from '../../engine/garden/quality.ts';
import { Shapes, polar, tau, tint, v } from './mesh.ts';

function animal(bird:boolean, count:number, group:T.Group) {
  const body = new Shapes(), wing = new Shapes();
  function oval(point:T.Vector3, scale:T.Vector3, shade:string) {
    const g = new T.IcosahedronGeometry(1,1).scale(scale.x,scale.y,scale.z).translate(point.x,point.y,point.z);
    body.add(g,tint(shade));
    g.dispose();
  }
  const ink = tint('#162341');
  if (bird) {
    oval(v(),v(.13,.14,.29),'#2375b4');
    oval(v(0,-.066,.06),v(.116,.093,.2),'#ffdb95');
    oval(v(0,.09,.21),v(.13,.126,.14),'#234480');
    for(const side of [-1,1]) {
      oval(v(.106*side,.12,.267),v(.022,.025,.025),'#10162a');
      body.triangle(v(0,0,-.18),v(.14*side,0,-.51),v(.08*side,.03,-.12),ink);
      body.triangle(v(.06*side,.1,.3),v(0,.066,.432),v(0,.03,.3),tint('#ff9021'));
    }
  } else {
    oval(v(),v(.033,.035,.165),'#231b41');
    for(const side of [-1,1]) body.triangle(v(.018*side,.01,.13),v(0,.01,.13),v(.073*side,.09,.23),ink);
  }
  const rim = bird ? [[0,.15],[.27,.12],[.56,.01],[.73,-.2],[.5,-.13],[.48,-.22],[.2,-.16],[0,-.18]]
    : [[0,.066],[.22,.242],[.33,.23],[.316,.1],[.225,.01],[.25,-.09],[.172,-.173],[.07,-.16],[0,-.07]];
  const base=v(0,.022,0);
  for (let i=0;i<rim.length-1;i++) {
    const edge = (j:number) => v(rim[j][0],.06,rim[j][1]);
    const a=edge(i),b=edge(i+1);
    const aa=base.clone().lerp(a,.81),bb=base.clone().lerp(b,.81);
    wing.triangle(aa,bb,base,tint(i%2 ? '#fcfbde':'#b0e7ff'),tint('#29315f'));
    wing.triangle(a,b,aa,ink);
    wing.triangle(aa,b,bb,ink);
  }
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const bodies=new T.InstancedMesh(body.geometry(),material,count);
  const wings=new T.InstancedMesh(wing.geometry(),material,count*2);
  bodies.frustumCulled=wings.frustumCulled=false;
  for(let j=0;j<count*2;j++) wings.setColorAt(j,tint(bird?'#508eff':['#18eaff','#ff8121','#fffcc3'][Math.floor(j/2)%3]));
  group.add(bodies,wings);
  const rotation=new T.Matrix4();
  return (i:number,pose:T.Matrix4,angle:number) => {
    bodies.setMatrixAt(i,pose);
    for(let side=0;side<2;side++){
      rotation.makeRotationZ(side?Math.PI-angle:angle).premultiply(pose);
      wings.setMatrixAt(i*2+side,rotation);
    }
    if(i===count-1) bodies.instanceMatrix.needsUpdate=wings.instanceMatrix.needsUpdate=true;
  };
}

export function habitat(profile:number,budget:Budget){
  const group=new T.Group();
  const n=budget.butterflies, birds=Math.ceil(n/4);
  const flock=new T.Group();
  group.add(flock);
  const butterfly=animal(false,n,flock),bird=animal(true,birds,flock);
  const agents=Array.from({length:n+birds},(_,i)=>flight(profile+971*i,i>=n));
  const frame=new T.Matrix4(), pos=v(), start=v(), end=v();
  const petals=new Shapes();
  petals.triangle(v(-.064,0,0),v(.064,0,0),v(0,.045,.159),tint('#fff4d8'));
  petals.triangle(v(.064,0,0),v(-.064,0,0),v(0,.04,-.071),tint('#ffedba'));
  const drift=new T.InstancedMesh(petals.geometry(),new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),n*8);
  drift.frustumCulled=false;
  for(let i=0;i<drift.count;i++) drift.setColorAt(i,tint(['#fffecf','#ff9eaa','#ffcb32','#b4ef57'][i%4]));
  group.add(drift);
  const blooms:T.Vector3[]=[];
  const temp=new T.Matrix4();
  const center=v();
  function relocate(target:T.Vector3,cells:Map<string,T.Group>){
    center.copy(target);
    blooms.length=0;
    for(const cell of cells.values()){
      const flowers=cell.getObjectByName('blooms') as T.InstancedMesh;
      for(let i=0;i<flowers.count;i+=3){
        flowers.getMatrixAt(i,temp);
        const point=v().setFromMatrixPosition(temp);
        point.y+=v().setFromMatrixScale(temp).y*.54;
        blooms.push(point);
      }
    }
    blooms.sort((a,b)=>a.distanceToSquared(center)-b.distanceToSquared(center));
  }
  function destination(out:T.Vector3,index:number,isBird:boolean){
    if(!isBird && blooms.length) return out.copy(blooms[(index*17)%Math.min(60,blooms.length)]);
    const z=center.z+7*Math.cos(index*2.37);
    const x=Math.abs(center.x)<9?trail(z):center.x+6*Math.sin(index*2.1);
    if(shore(x,z)<1.13) return out.set(4.42,pondLevel(profile)+1.18+.42*Math.cos((z-4)*.45),z);
    return out.set(x,elevation(x,z,profile)+.17,z);
  }
  function step(dt:number,time:number,active:boolean){
    flock.visible=active;
    if(active)agents.forEach((motion,i)=>{
      const pose=motion(dt),isBird=i>=n;
      destination(start,pose.from,isBird);
      destination(end,pose.to,isBird);
      pos.lerpVectors(start,end,pose.mix);
      pos.x+=pose.lift*.4*Math.sin(i+pose.mix*tau);
      pos.y=Math.max(pos.y+pose.lift,elevation(pos.x,pos.z,profile)+.15);
      if(shore(pos.x,pos.z)<1.08) pos.y=Math.max(pos.y,pondLevel(profile)+.41);
      const yaw=Math.atan2(end.x-start.x,end.z-start.z);
      frame.makeRotationFromEuler(rotation.set(0,yaw,pose.lift*.085*Math.sin(pose.mix*tau),'YXZ')).setPosition(pos);
      if(isBird) bird(i-n,frame,pose.flap);
      else butterfly(i,frame,pose.flap);
    });
    for(let i=0;i<drift.count;i++){
      const t=(time*(.058+i%5*.009)+i*.618)%1;
      frame.makeRotationFromEuler(rotation.set(i+time*1.3,i*2.4+time,t*tau));
      frame.setPosition(center.x+8*Math.sin(i*3.4)+Math.sin(t*tau),center.y-1+(1-t)*6,center.z+8*Math.cos(i*7.2)+t*2);
      drift.setMatrixAt(i,frame);
    }
    drift.instanceMatrix.needsUpdate=true;
    clouds.rotation.y=time*.009;
  }
  const rotation=new T.Euler();
  const clouds=new T.Group();
  const cloud=new Shapes();
  for(let i=0;i<10;i++){
    const p=polar(i*2.4,54+i%3*5,14+i%4*1.8);
    for(let j=-2;j<=2;j++){
      const g=new T.IcosahedronGeometry(1,1).scale(4.2,2.6-Math.abs(j)*.55,3.1).translate(p.x+j*3.1,p.y+(j===0?.8:0),p.z);
      const pos=g.attributes.position;
      const colors=[];
      for(let k=0;k<pos.count;k++){
        const shade=T.MathUtils.clamp((pos.getY(k)-p.y+2.5)/5.2,0,1);
        colors.push(...tint('#b6c5dc').lerp(tint('#ffffff'),shade).toArray());
      }
      g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      cloud.add(g,tint('#ffffff'));
      g.dispose();
    }
  }
  const cloudMat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.9});
  clouds.add(new T.Mesh(cloud.geometry(),cloudMat));
  group.add(clouds);
  return {group,relocate,step,setCloudColor(hex:string){cloudMat.color.set(hex);}};
}
