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
