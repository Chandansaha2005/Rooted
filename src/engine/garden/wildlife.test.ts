import {expect,it} from 'vitest';
import {wildlife} from './light.ts';
import {tiers} from './quality.ts';
import {fireflies} from '../../three/garden/sky.ts';
it('keeps night and dusk populations exclusive',()=>{
 expect(Object.values(wildlife).map(x=>[x.flight,x.squirrels,x.motes])).toEqual([
 [true,false,false],[true,false,false],[true,true,false],[false,false,true]]);
});
it('bounds non-shadow lights and freezes inactive positions',()=>{
 const clock={value:5};
 for(const [tier,count,lights] of [[tiers.Low,20,0],[tiers.Medium,34,2],[tiers.High,54,3]] as const){
  const f=fireflies(41,tier,clock);
  f.step(1,true);
  const pos=f.points.geometry.attributes.position;
  expect(pos.count).toBe(count);
  expect(f.points.children).toHaveLength(lights);
  const before=pos.array.slice();
  clock.value+=1;f.step(0);
  expect(pos.array).toEqual(before);
  f.step(1,true);expect(pos.array).not.toEqual(before);
 }
});
