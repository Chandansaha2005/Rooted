import { expect, it } from 'vitest';
import { adaptiveTier } from './quality.ts';

it('avoids oscillation after a slow interval and requires sustained headroom',()=>{
  expect(adaptiveTier('High',18,0)).toEqual({tier:'Low',streak:0});
  expect(adaptiveTier('Low',60,2)).toEqual({tier:'Low',streak:3});
  expect(adaptiveTier('Low',42,3)).toEqual({tier:'Low',streak:0});
  expect(adaptiveTier('Low',60,3)).toEqual({tier:'Medium',streak:0});
  expect(adaptiveTier('Medium',58,3)).toEqual({tier:'High',streak:0});
});
