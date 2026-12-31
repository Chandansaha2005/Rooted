import * as T from 'three';
import { createContactShadowTexture } from '../geometry/taperedTube.ts';
import { elevation } from '../../engine/garden/layout.ts';
import { ground } from './navigation.ts';
import { v } from './mesh.ts';

// One transparent draw for the four possible foot contacts. Sample two slopes
// so the contact follows the bridge and meadow, even with shadows disabled.
export function contacts(profile: number) {
  const geometry = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const material = new T.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    map: createContactShadowTexture(),
    color: '#0b2016',
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const mesh = new T.InstancedMesh(geometry, material, 4);
  mesh.frustumCulled = false;
  const normal = v(),
    up = v(0, 1, 0),
    frame = new T.Object3D();
  function stamp(p: T.Vector3, child: boolean) {
    const { x, z } = p;
    const y = child ? ground(profile, x, z) : elevation(x, z, profile);
    if (p.y < y - 0.13) return;
    const height = (u: number, w: number) =>
      child ? ground(profile, u, w) : elevation(u, w, profile);
    const size = (child ? 0.96 : 0.7) / (1 + Math.max(0, p.y - y) * 1.5);
    normal
      .set(
        height(x - 0.12, z) - height(x + 0.12, z),
        0.24,
        height(x, z - 0.12) - height(x, z + 0.12),
      )
      .normalize();
    frame.position.set(x, y + 0.035, z);
    frame.scale.set(size, 1, size * 0.82);
    frame.quaternion.setFromUnitVectors(up, normal);
    frame.updateMatrix();
    mesh.setMatrixAt(mesh.count++, frame.matrix);
  }
  function step(child: T.Group, animals: T.Group) {
    mesh.count = 0;
    stamp(child.position, true);
    if (animals.visible && animals.position.y > -0.09)
      for (const model of animals.children)
        if (model.visible) stamp(model.position, false);
    mesh.instanceMatrix.needsUpdate = true;
  }
  return {
    mesh,
    step,
    dispose() {
      mesh.removeFromParent();
      mesh.dispose();
      geometry.dispose();
      material.map?.dispose();
      material.dispose();
    },
  };
}
