import type { Repository } from '../../services/github/model.ts';

export const rulesVersion = 1;
export const stages = [
  [0, 'Seed'],
  [1, 'Sprout'],
  [10, 'Sapling'],
  [25, 'Young Tree'],
  [50, 'Mature Tree'],
  [100, 'Flourishing Tree'],
  [250, 'Ancient Tree'],
] as const;
export const species = {
  JavaScript: 'Golden Ginkgo',
  TypeScript: 'Blue Jacaranda',
  Python: 'Emerald Willow',
  Java: 'Crimson Maple',
  'C++': 'Violet Oak',
  HTML: 'Cherry Blossom',
  CSS: 'Lavender Tree',
  Rust: 'Copperwood',
  Other: 'Wildwood',
} as const;
export type Species = keyof typeof species;

export function growth(count: number | null) {
  if (count === null) return { level: null, stage: 'Unknown', maturity: null };
  let level = 0;
  while (level + 1 < stages.length && count >= stages[level + 1][0]) level++;
  const [start, stage] = stages[level];
  const next = stages[level + 1]?.[0];
  const progress = next ? (count - start) / (next - start) : 1 - 250 / count;
  return { level, stage, maturity: (level + progress) / stages.length };
}

export function describe(repo: Repository, observedAt: string, cached: boolean) {
  const kind = repo.language && Object.hasOwn(species, repo.language) ? (repo.language as Species) : 'Other';
  const state = growth(repo.commits?.count ?? null);
  const fruitLimit = state.level ? state.level * 3 : 0;
  return {
    ...state,
    version: rulesVersion,
    id: repo.id,
    seed: repo.seed,
    kind,
    species: species[kind],
    dormant: repo.archived,
    fork: repo.fork,
    cached,
    history: !repo.commits ? 'unknown' : cached || repo.stale ? 'cached' : 'verified',
    ageDays: Math.max(0, Math.floor((Date.parse(observedAt) - Date.parse(repo.createdAt)) / 86400000)),
    gold: repo.stars > 0,
    fruits: Math.min(fruitLimit, Math.ceil(Math.log2(1 + repo.stars) * 1.5), repo.stars),
  };
}
export type Plant = ReturnType<typeof describe>;
