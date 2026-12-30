export const tiers = {
  Low: { dpr: .85, shadows: 0, near: 6, leaves: .38, patches: 48, woodland: 97, butterflies: 3 },
  Medium: { dpr: 1.2, shadows: 768, near: 14, leaves: .65, patches: 86, woodland: 175, butterflies: 6 },
  High: { dpr: 1.65, shadows: 1536, near: 32, leaves: 1, patches: 131, woodland: 280, butterflies: 10 },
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

// Require sustained headroom before promoting. Slow frames can cut detail immediately.
export function adaptiveTier(tier:Tier, fps:number, streak:number): {tier:Tier; streak:number} {
  if (fps<24) return {tier:'Low',streak:0};
  if (tier==='High' || fps<=(tier==='Low'?48:54)) return {tier,streak:0};
  if (streak<3) return {tier,streak:streak+1};
  return {tier:tier==='Low'?'Medium':'High',streak:0};
}
