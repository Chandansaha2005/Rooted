export const tiers = {
  Low: { dpr: .85, shadows: 0, near: 6, leaves: .38, patches: 48, pines: 97, butterflies: 3 },
  Medium: { dpr: 1.2, shadows: 768, near: 14, leaves: .65, patches: 86, pines: 175, butterflies: 6 },
  High: { dpr: 1.65, shadows: 1536, near: 32, leaves: 1, patches: 131, pines: 280, butterflies: 10 },
};
export type Tier = keyof typeof tiers;
export type Quality = Tier | 'Auto';
export type Budget = typeof tiers[Tier];

export function savedQuality(): Quality {
  try {
    const name = localStorage.getItem('rooted.quality');
    if (name && Object.hasOwn(tiers,name)) return name as Tier;
  } catch { /* Storage is optional. */ }
  return 'Auto';
}
