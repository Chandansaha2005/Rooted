import {expect,it,vi} from 'vitest';
import {localLight,savedLight} from './light.ts';
it('changes at local art boundaries including the midnight wrap',()=>{
 const at=(h:number,m:number)=>localLight(new Date(2026,11,31,h,m));
 expect([at(0,0),at(4,59),at(5,0),at(8,59),at(9,0),at(16,29),at(16,30),at(18,59),at(19,0),at(23,59)])
 .toEqual(['Nighttime','Nighttime','Morning','Morning','Daytime','Daytime','Golden hour','Golden hour','Nighttime','Nighttime']);
});
it('retains explicit legacy presets and defaults to live',()=>{
 let key:string|null=null;
 vi.stubGlobal('localStorage',{getItem:()=>key});
 expect(savedLight()).toBe('live');
 key='Golden hour';expect(savedLight()).toBe(key);
 key='live';expect(savedLight()).toBe('live');
 vi.unstubAllGlobals();
});
