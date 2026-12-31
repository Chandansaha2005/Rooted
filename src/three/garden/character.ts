import * as T from 'three';
import { Shapes, tint } from './mesh.ts';
import { pondLevel } from '../../engine/garden/layout.ts';

export const deckHeight = (profile: number, z: number) =>
  pondLevel(profile) + 0.36 + 0.42 * Math.cos((z - 4) * 0.45);

// A part is one draw call, including seams, face details and accessories.
export function sculpt(
  parent: T.Group,
  material: T.Material,
  x = 0,
  y = 0,
  z = 0,
) {
  const joint = new T.Group();
  joint.position.set(x, y, z);
  parent.add(joint);
  const batch = new Shapes();
  function round(
    color: string,
    px: number,
    py: number,
    pz: number,
    w: number,
    h: number,
    d: number,
    roll = 0,
    detail = 10,
  ) {
    const g = new T.SphereGeometry(
      1,
      detail,
      Math.max(5, Math.floor(detail * 0.7)),
    );
    g.scale(w, h, d).rotateZ(roll).translate(px, py, pz);
    batch.add(g, tint(color));
    g.dispose();
  }
  function finish() {
    const mesh = new T.Mesh(batch.geometry(), material);
    joint.add(mesh);
    return joint;
  }
  return { round, finish, joint };
}

export function gardener(profile: number) {
  const group = new T.Group();
  group.name = 'Gardener';
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
  });
  const skin = '#df9765',
    hair = '#372432',
    shirt = '#779e63',
    cream = '#ffedbf',
    pants = '#704232';
  const coat = sculpt(group, material, 0, 0.48);
  coat.round(pants, 0, 0.015, 0, 0.169, 0.106, 0.126);
  coat.round(shirt, 0, 0.213, 0, 0.192, 0.239, 0.139);
  coat.round(cream, 0, 0.38, 0, 0.14, 0.052, 0.117);
  coat.round(skin, 0, 0.44, 0, 0.082, 0.085, 0.08);
  coat.round('#9c4622', 0, 0.195, -0.16, 0.191, 0.22, 0.096);
  coat.round('#db8238', 0, 0.243, -0.206, 0.19, 0.139, 0.077);
  coat.round('#edb456', 0, 0.142, -0.262, 0.123, 0.075, 0.024);
  coat.round('#65402a', 0, 0.32, -0.145, 0.056, 0.115, 0.035);
  for (const s of [-1, 1]) {
    coat.round(
      '#924729',
      s * 0.108,
      0.231,
      0.098,
      0.032,
      0.183,
      0.036,
      -s * 0.16,
    );
    coat.round('#ffba42', s * 0.1, 0.19, 0.133, 0.023, 0.027, 0.01);
  }
  const torso = coat.finish();
  const face = sculpt(torso, material, 0, 0.465, 0.014);
  face.round(skin, 0, 0.172, 0.014, 0.227, 0.227, 0.209, 0, 18);
  face.round(hair, 0, 0.267, -0.04, 0.248, 0.23, 0.227, 0, 16);
  face.round(hair, -0.058, 0.341, 0.141, 0.179, 0.076, 0.096, 0.38, 14);
  face.round('#51323a', 0.112, 0.346, 0.138, 0.115, 0.062, 0.093, -0.52);
  face.round(hair, 0.035, 0.453, 0.019, 0.049, 0.094, 0.05, -0.66);
  face.round('#f5ae7a', 0, 0.132, 0.222, 0.022, 0.019, 0.018);
  face.round('#913e30', 0, 0.088, 0.205, 0.029, 0.007, 0.008);
  for (const s of [-1, 1]) {
    face.round(skin, s * 0.223, 0.143, 0.012, 0.047, 0.061, 0.04);
    face.round(hair, s * 0.202, 0.245, 0.064, 0.042, 0.09, 0.061);
    face.round('#d97756', s * 0.129, 0.117, 0.18, 0.046, 0.025, 0.016);
    face.round(hair, s * 0.081, 0.177, 0.208, 0.022, 0.034, 0.012);
    face.round('#ffffff', s * 0.081 - 0.005, 0.188, 0.22, 0.007, 0.008, 0.006);
    face.round(hair, s * 0.081, 0.232, 0.199, 0.037, 0.009, 0.012, -s * 0.1);
  }
  const head = face.finish();
  const limbs = [-1, 1].map((s) => {
    const sleeve = sculpt(torso, material, s * 0.176, 0.314);
    sleeve.round(shirt, s * 0.022, -0.074, 0, 0.074, 0.122, 0.086, s * 0.19);
    sleeve.round(cream, s * 0.036, -0.148, 0, 0.069, 0.033, 0.077);
    sleeve.round(skin, s * 0.04, -0.219, 0.027, 0.047, 0.109, 0.05);
    sleeve.round(skin, s * 0.036, -0.303, 0.063, 0.054, 0.067, 0.054);
    const thigh = sculpt(group, material, s * 0.081, 0.478);
    thigh.round(pants, 0, -0.108, 0, 0.08, 0.159, 0.092);
    const shin = sculpt(thigh.joint, material, 0, -0.216);
    shin.round('#60362d', 0, -0.068, 0, 0.066, 0.126, 0.071);
    shin.round(cream, 0, -0.146, 0, 0.061, 0.049, 0.065);
    shin.round('#a35226', 0, -0.191, 0.029, 0.081, 0.069, 0.116);
    shin.round('#46302a', 0, -0.235, 0.034, 0.083, 0.026, 0.119);
    shin.round(cream, 0, -0.157, 0.093, 0.064, 0.015, 0.037);
    return {
      s,
      arm: sleeve.finish(),
      leg: thigh.finish(),
      foot: shin.finish(),
    };
  });
  const z = 3.7 + (profile % 7) * 0.09;
  group.position.set(5.05, deckHeight(profile, z) + 0.047, z);
  group.rotation.y = -1.17;
  let phase = 0;
  function pose(time: number, distance = 0, speed = 0, look = 0) {
    const stride = Math.min(1, speed / 1.15);
    phase += distance * (speed > 2 ? 5.6 : 8);
    const step = Math.sin(phase);
    const breathe = 0.009 * Math.sin(time * 2.2);
    torso.position.y = 0.48 + breathe + 0.035 * stride * Math.abs(step);
    torso.rotation.x = 0.035 + 0.045 * speed;
    torso.rotation.z = 0.026 * Math.sin(time * 0.8) + stride * 0.04 * step;
    head.rotation.y =
      Math.sin(time * 0.72) * 0.29 + Math.sin(time * 0.27) * 0.23;
    head.rotation.x =
      0.06 + Math.sin(time * 1.21) * 0.054 - look - torso.rotation.x;
    for (const { s, arm, leg, foot } of limbs) {
      arm.rotation.x = s * (step * stride * 0.83 + breathe * 3) - 0.14;
      leg.rotation.x = -s * step * stride * 0.74;
      foot.rotation.x =
        Math.max(0, s * Math.cos(phase)) * stride * (speed > 2 ? 1.04 : 0.52);
    }
  }
  return { group, pose };
}
