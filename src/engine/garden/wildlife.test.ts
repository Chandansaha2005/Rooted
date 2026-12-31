import { expect, it, vi } from 'vitest';
import { wildlife } from './light.ts';
import { tiers } from './quality.ts';
import { fireflies } from '../../three/garden/sky.ts';
it('keeps night and dusk populations exclusive', () => {
  expect(
    Object.values(wildlife).map((x) => [x.flight, x.squirrels, x.motes]),
  ).toEqual([
    [true, false, false],
    [true, false, false],
    [true, true, false],
    [false, false, true],
  ]);
});
it('bounds non-shadow lights and freezes inactive positions', () => {
  const clock = { value: 5 };
  for (const [tier, count, lights] of [
    [tiers.Low, 20, 0],
    [tiers.Medium, 34, 2],
    [tiers.High, 54, 3],
  ] as const) {
    const errors = vi.spyOn(console, 'error');
    const f = fireflies(41, tier, clock);
    expect(errors).not.toHaveBeenCalled();
    errors.mockRestore();
    f.step(1, true);
    const pos = f.points.geometry.attributes.position;
    expect(pos.count).toBe(count);
    expect(f.points.children).toHaveLength(lights);
    const before = pos.array.slice();
    clock.value += 1;
    f.step(0);
    expect(pos.array).toEqual(before);
    f.step(1, true);
    expect(pos.array).not.toEqual(before);
  }
});

import { squirrels } from '../../three/garden/squirrels.ts';
import { paths } from '../../three/garden/navigation.ts';
import { disposeGroup, v } from '../../three/garden/mesh.ts';
it('bounds dusk squirrels, avoids obstacles and freezes outside dusk', () => {
  const nav = paths(411);
  nav.rebuild([], []);
  nav.obstacle(4, 9, 0.5);
  const child = v(5, 1, 4);
  for (const [i, tier] of Object.values(tiers).entries()) {
    const s = squirrels(nav, tier);
    expect(s.group.children).toHaveLength(i + 1);
    s.step(true, 0.05, 0, child, false);
    const start = s.nearest.clone();
    for (let j = 1; j < 420; j++) {
      s.step(true, 0.05, j * 0.05, child, false);
      for (const a of s.group.children)
        expect(nav.safe(a.position.x, a.position.z, false)).toBe(true);
    }
    expect(s.nearest.distanceTo(start)).toBeGreaterThan(0.1);
    const last = s.nearest.clone();
    s.step(false, 1, 32, child, false);
    expect(s.group.visible).toBe(false);
    expect(s.nearest.equals(last)).toBe(true);
    disposeGroup(s.group);
  }
});
