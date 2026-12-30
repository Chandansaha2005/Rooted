import { createSeededRandom } from '../../utils/format.ts';

// Each animal owns a clock and a seeded sequence of destinations. Coordinates are
// supplied by the local habitat, independently of any repository observations.
export function flight(seed: number, bird: boolean) {
  const random = createSeededRandom(seed);
  const duration = () => (bird ? 6 : 4) + random() * 4;
  let span = duration(), elapsed = random() * span;
  let from = Math.floor(random() * 29), to = from + 1;
  let resting = false;
  const pose = { from, to, resting, mix: 0, lift: 0, flap: 0 };
  const rate = (bird ? 14 : 27) + random() * 6;
  let phase = random() * 6;
  return (dt: number) => {
    phase += dt * rate;
    elapsed += dt;
    if (elapsed >= span) {
      elapsed -= span;
      resting = !resting;
      if (!resting) {
        from = to;
        to += 1 + Math.floor(random() * 5);
      }
      span = resting ? 1 + random() * 3 : duration();
    }
    const t = resting ? 1 : elapsed/span;
    pose.from = from;
    pose.to = to;
    pose.resting = resting;
    pose.mix = t*t*(3-2*t);
    pose.lift = resting ? 0 : Math.sin(t*Math.PI)*(bird ? 4.6 : .95 + .25*Math.cos(phase*.16));
    pose.flap = resting ? (bird ? -.6 : 1.12) + .08*Math.sin(phase*.13)
      : .26 + (bird ? .68 : .95)*Math.sin(phase);
    return pose;
  };
}
