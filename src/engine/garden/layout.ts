import { z } from 'zod';
import { createSeededRandom } from '../../utils/format.ts';

export const layoutSchema = z.object({
  version: z.literal(1),
  slots: z.array(z.object({ id: z.int().positive(), x: z.number(), z: z.number() })),
});
export type Layout = z.infer<typeof layoutSchema>;
export type Slot = Layout['slots'][number];

export function trail(z: number) {
  return 3.9 + 1.25 * Math.sin(z * 0.32) + 0.36 * Math.sin(z * 0.69);
}
// Cubic lattice noise keeps terrain heights and normals continuous across cells.
export function noise(x: number, z: number, seed = 0) {
  const at = (i: number, j: number) => {
    let h = Math.imul(i, 73856093) ^ Math.imul(j, 19349663) ^ seed;
    h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
    return (h ^ (h >>> 16)) / 2147483648;
  };
  const i = Math.floor(x), j = Math.floor(z);
  const smooth = (t: number) => t * t * (3 - 2 * t);
  const u = smooth(x-i), w = smooth(z-j);
  const row = (k: number) => at(i,k)*(1-u) + at(i+1,k)*u;
  return row(j)*(1-w) + row(j+1)*w;
}
function hill(x: number, z: number, profile: number) {
  return 1.48*noise(x*.073,z*.073,profile) + .45*noise(x*.18,z*.18,profile+91)
    + .105*noise(x*.41,z*.41,profile+44);
}

// Square rings with the trail running between two columns. The append order is
// part of layout v1. Vacant historical slots stay reserved for returning IDs.
function position(index: number, profile: number) {
  if (index === 0) return { x: 0, z: 0 };
  const ring = Math.ceil((Math.sqrt(index + 1) - 1) / 2);
  const step = index - (2 * ring - 1) ** 2;
  const side = Math.floor(step / (2 * ring));
  const offset = (step % (2 * ring)) - ring;
  const col = [offset, ring, -offset, -ring][side];
  const row = [-ring, offset, ring, -offset][side];
  const random = createSeededRandom(profile ^ Math.imul(index, 73939));
  const z = 8 * row + 1.55 * (random() - 0.5);
  const x = 8 * col + 1.25 * (random() - 0.5) + 0.35 * (trail(z) - 3.9);
  return { x, z };
}
export function extendLayout(profile: number, ids: number[], previous?: Layout): Layout {
  const slots = previous?.slots.slice() ?? [];
  const occupied = new Set(slots.map((slot) => slot.id));
  for (const id of [...ids].sort((a, b) => a - b)) {
    if (occupied.has(id)) continue;
    slots.push({ id, ...position(slots.length, profile) });
    occupied.add(id);
  }
  return { version: 1, slots };
}

// The pond occupies the gap between the first four slots, never a planting site.
export function shore(x:number,z:number) {
  const r=Math.hypot((x-4)/3.6,(z-4)/2.93);
  return r>1.6 ? r : r+.083*noise(x*.76,z*.76,23)+.064*noise(x*.31,z*.31,39);
}
export function pondLevel(profile:number) {
  return hill(4,4,profile)-.18;
}
export function elevation(x:number,z:number,profile:number) {
  const r=shore(x,z);
  if (r>=1.4) return hill(x,z,profile);
  const floor=pondLevel(profile)+Math.max(-.85,(r-1)*1.73);
  const t=Math.max(0,(r-1.14)/.26);
  return floor+(hill(x,z,profile)-floor)*t*t*(3-2*t);
}
