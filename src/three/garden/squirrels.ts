import * as T from 'three';
import { type Paths, turn } from './navigation.ts';
import { sculpt } from './character.ts';
import { elevation, trail } from '../../engine/garden/layout.ts';
import { createSeededRandom } from '../../utils/format.ts';
import { tau, v } from './mesh.ts';
import type { Budget } from '../../engine/garden/quality.ts';

function squirrel() {
  const root = new T.Group(),
    fur = new T.MeshStandardMaterial({ roughness: 0.94, vertexColors: true });
  const red = '#a64018',
    copper = '#d36a26',
    milk = '#ffe1ac';
  const torso = sculpt(root, fur, 0, 0.16, 0);
  torso.round(red, 0, 0.055, -0.03, 0.139, 0.147, 0.245);
  torso.round(milk, 0, 0.026, 0.078, 0.117, 0.101, 0.183);
  const neck = sculpt(torso.joint, fur, 0, 0.123, 0.174);
  neck.round(copper, 0, 0.044, 0.036, 0.151, 0.144, 0.153);
  neck.round(milk, 0, 0.006, 0.146, 0.115, 0.065, 0.077);
  neck.round('#3c2223', 0, 0.036, 0.213, 0.034, 0.024, 0.021);
  for (const side of [-1, 1]) {
    neck.round(
      red,
      side * 0.084,
      0.165,
      0.004,
      0.052,
      0.091,
      0.04,
      -side * 0.23,
    );
    neck.round(
      '#f08d61',
      side * 0.084,
      0.17,
      0.029,
      0.033,
      0.06,
      0.014,
      -side * 0.23,
    );
    neck.round('#29161d', side * 0.091, 0.081, 0.148, 0.03, 0.041, 0.022);
    neck.round('#fff7cf', side * 0.094, 0.095, 0.166, 0.011, 0.012, 0.007);
  }
  neck.finish();
  torso.finish();
  const brush = sculpt(root, fur, 0, 0.203, -0.21);
  for (let j = 0; j < 10; j++) {
    const t = j / 9,
      r = 0.046 + 0.104 * Math.sin(t * 2.72);
    brush.round(
      j > 7 ? milk : j % 3 ? copper : red,
      0,
      0.54 * t,
      -0.24 * Math.sin(t * 3.15),
      r,
      r * 1.17,
      r,
      0,
      8,
    );
  }
  brush.finish();
  for (const side of [-1, 1]) {
    const feet = sculpt(root, fur, 0, 0.136);
    feet.round(red, side * 0.096, 0.034, -0.124, 0.084, 0.114, 0.104);
    feet.round(copper, side * 0.104, -0.089, -0.066, 0.057, 0.046, 0.119);
    feet.round(red, -side * 0.091, -0.043, 0.126, 0.039, 0.088, 0.047);
    feet.round('#803519', -side * 0.091, -0.107, 0.156, 0.039, 0.029, 0.072);
    feet.finish();
  }
  return root;
}

type State = 'idle' | 'alert' | 'forage' | 'scurry' | 'hop' | 'hide';
export function squirrels(nav: Paths, budget: Budget) {
  const group = new T.Group(),
    template = squirrel();
  const random = createSeededRandom(nav.profile + 88);
  const agents = Array.from(
    { length: budget.shadows > 1000 ? 3 : budget.shadows ? 2 : 1 },
    (_, index) => {
      const model = index ? template.clone() : template;
      group.add(model);
      const [body, tail, left, right] = model.children,
        head = body.children[0];
      let state: State = 'idle',
        wait = 0.5 + random() * 3,
        age = 0,
        duration = 0,
        phase = random() * tau;
      const candidate=v();
      const from = v(),
        to = v(),
        pos = model.position;
      const z = [8.95, -2.8, 10.7][index];
      pos.set(trail(z) + (index === 0 ? -1.27 : 1.85), 0, z);
      model.rotation.y = 1.1 + index;
      let seeded = false;
      function rest() {
        state = random() < 0.29 ? 'alert' : random() < 0.63 ? 'forage' : 'idle';
        age = 0;
        wait = 1.4 + random() * 4.2;
      }
      function step(dt: number, time: number, child: T.Vector3) {
        if (!seeded || !nav.safe(pos.x, pos.z, false)) {
          seeded = false;
          for (let j = 0; j < 32; j++) {
            const x =
                trail(z) +
                (index === 0 ? -1.27 : 1.85) +
                j * 0.15 * Math.cos(j * 2.4),
              w = z + j * 0.15 * Math.sin(j * 2.4);
            if (nav.safe(x, w, false)) {
              pos.set(x, elevation(x, w, nav.profile), w);
              seeded = true;
              break;
            }
          }
          model.visible = seeded;
          if (!seeded) return;
          rest();
        }
        age += dt;
        const near = Math.hypot(child.x - pos.x, child.z - pos.z) < 1;
        const moving = state === 'hop' || state === 'scurry';
        let lift = 0;
        if (moving) {
          const alignment = turn(model, to, dt);
          if (alignment < 0.84) age = 0;
          const t = T.MathUtils.clamp((age - 0.097) / duration, 0, 1);
          const next = candidate.lerpVectors(from, to, t * t * (3 - 2 * t));
          if (
            !nav.clear(pos, next, false) ||
            Math.hypot(child.x - next.x, child.z - next.z) < 0.55
          ) {
            rest();
          } else {
            phase += Math.hypot(pos.x - next.x, pos.z - next.z) * 14;
            pos.copy(next);
            lift =
              (state === 'hop' ? 0.38 : 0.052) *
              Math.sin(t * Math.PI) *
              (state === 'hop' ? 1 : Math.abs(Math.sin(phase)));
            if (t >= 1) rest();
          }
        } else if ((age > wait || near) && dt > 0) {
          if (
            !near &&
            random() < 0.12 &&
            state !== 'hide' &&
            Math.abs(pos.x - trail(pos.z)) > 1.4
          ) {
            state = 'hide';
            wait = 1 + random() * 2;
            age = 0;
          } else {
            rest();
            for (let k = 0; k < 12; k++) {
              const angle = random() * tau,
                length = 0.8 + random() * 3.6;
              to.set(
                pos.x + Math.cos(angle) * length,
                0,
                pos.z + Math.sin(angle) * length,
              );
              if (
                Math.abs(to.x - trail(to.z)) > 4 ||
                Math.abs(to.z - z) > 5 ||
                Math.hypot(child.x - to.x, child.z - to.z) < 1.35 ||
                !nav.clear(pos, to, false)
              )
                continue;
              from.copy(pos);
              from.y = 0;
              state = length < 1.85 ? 'hop' : 'scurry';
              duration = length / (state === 'hop' ? 2.25 : 3.15);
              break;
            }
          }
        }
        const hide =
          state === 'hide'
            ? T.MathUtils.smoothstep(Math.min(age, wait - age), 0, 0.52)
            : 0;
        pos.y = elevation(pos.x, pos.z, nav.profile) + lift - 0.47 * hide;
        const gait = moving ? Math.sin(phase) : 0;
        left.rotation.x = 0.72 * gait;
        right.rotation.x = -0.72 * gait;
        body.rotation.x = T.MathUtils.lerp(
          body.rotation.x,
          state === 'alert' ? -0.84 : state === 'forage' ? 0.58 : 0,
          Math.min(1, dt * 6),
        );
        head.rotation.x = 0.15 * Math.sin(time * 6 + index);
        head.rotation.y = 0.33 * Math.sin(time * 1.57 + index);
        tail.rotation.z =
          0.22 * Math.sin(time * 2 + index) + 0.09 * Math.sin(time * 7.8);
        tail.rotation.x = -0.14 + 0.18 * gait;
      }
      return { step, pos };
    },
  );
  let activeSince = -1;
  function step(
    active: boolean,
    dt: number,
    time: number,
    child: T.Vector3,
    reduced: boolean,
  ) {
    group.visible = active;
    if (!active) {
      activeSince = -1;
      return;
    }
    if (activeSince < 0) activeSince = time;
    group.position.y = reduced
      ? 0
      : -0.68 * (1 - T.MathUtils.smoothstep(time - activeSince, 0, 1.1));
    agents.forEach((agent) => agent.step(dt, time, child));
  }
  return { group, step, nearest: agents[0].pos };
}
