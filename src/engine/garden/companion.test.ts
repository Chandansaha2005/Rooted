import { expect, it } from 'vitest';
import { deckHeight, gardener } from '../../three/garden/character.ts';
import { disposeGroup } from '../../three/garden/mesh.ts';
it('spawns between bridge rails and breathes without moving his feet', () => {
  for (const id of [-411, 3, 242]) {
    const { group, pose } = gardener(id);
    const root = group.position.clone();
    expect(root.x).toBe(5.05);
    expect(root.y).toBeCloseTo(deckHeight(id, root.z) + 0.047);
    pose(0);
    const y = group.children[0].position.y;
    pose(1);
    expect(group.children[0].position.y).not.toBe(y);
    expect(root.equals(group.position)).toBe(true);
    disposeGroup(group);
  }
});

import {
  paths,
  companion,
  ground,
  onBridge,
} from '../../three/garden/navigation.ts';
it('crosses the deck, avoids obstacles and observes only the most recent selection', () => {
  const nav = paths(411),
    child = gardener(411),
    guide = companion(child, nav);
  const trees = [
    { root: { x: 0, z: 0 }, h: 4, id: 1 },
    { root: { x: 8, z: 8 }, h: 5, id: 2 },
  ];
  nav.rebuild(trees, []);
  nav.obstacle(7, 8, 0.6);
  expect(nav.safe(4, 4)).toBe(false);
  expect(onBridge(5.05, 4)).toBe(true);
  const eye = { x: 11, z: 13 };
  const p = child.group.position;
  guide.select(trees[0]);
  for (let i = 0; i < 45; i++) guide.step(0.04, i * 0.04, eye, false);
  guide.select(trees[1]);
  let state = '';
  for (let i = 0; i < 250; i++) {
    state = guide.step(0.04, i * 0.04, eye, false);
    expect(nav.safe(p.x, p.z)).toBe(true);
    expect(p.y).toBeCloseTo(ground(411, p.x, p.z));
  }
  expect(state).toBe('observe');
  expect(Math.hypot(p.x - 8, p.z - 8)).toBeLessThan(2);
  guide.select();
  expect(guide.step(0.04, 12, eye, false)).toBe('idle');
  disposeGroup(child.group);
});

import { contacts } from '../../three/garden/contacts.ts';
import { Group, Matrix4 } from 'three';
it('draws contacts only under visible characters and follows the sloped deck', () => {
  const shadow = contacts(41),
    group = new Group(),
    child = gardener(41);
  group.add(new Group(), new Group(), new Group());
  shadow.step(child.group, group);
  expect(shadow.mesh.count).toBe(4);
  group.visible = false;
  shadow.step(child.group, group);
  expect(shadow.mesh.count).toBe(1);
  const m = new Matrix4();
  shadow.mesh.getMatrixAt(0, m);
  expect(m.elements[13]).toBeCloseTo(child.group.position.y + 0.035);
  shadow.dispose();
  disposeGroup(child.group);
});
