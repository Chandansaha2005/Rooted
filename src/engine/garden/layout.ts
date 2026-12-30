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
export function elevation(x: number, z: number, profile: number) {
  const phase = profile % 79;
  return (
    0.54 * Math.sin(x * 0.21 + phase) * Math.cos(z * 0.24) +
    0.26 * Math.sin(z * 0.42 + x * 0.16 + phase) +
    0.1 * Math.sin(z * 0.71 - x * 0.47) +
    0.85 * Math.sin((x - z) * 0.085 + phase)
  );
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
