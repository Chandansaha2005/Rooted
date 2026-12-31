export const lighting = {
  Morning: {
    sky: '#d9ecf5',
    zenith: '#5ca4db',
    horizon: '#f7dec4',
    glow: '#ffe6be',
    cloud: '#fff2e8',
    fog: '#e7e1d7',
    fill: '#bddcff',
    bounce: '#d8ad85',
    ambient: 1.28,
    sun: '#ffdfb8',
    power: 2.15,
    position: [22, 13, -10] as [number, number, number],
    exposure: 1.02,
    stars: 0,
    lanternGlow: 0.2,
    fireflies: 0,
  },
  Daytime: {
    sky: '#9ad5f5',
    zenith: '#2c8fd6',
    horizon: '#cbeeff',
    glow: '#fff8e2',
    cloud: '#ffffff',
    fog: '#c4e3f2',
    fill: '#c2e4ff',
    bounce: '#90b86e',
    ambient: 1.2,
    sun: '#fff4d6',
    power: 2.35,
    position: [-10, 26, 9] as [number, number, number],
    exposure: 0.98,
    stars: 0,
    lanternGlow: 0,
    fireflies: 0,
  },
  'Golden hour': {
    sky: '#f8c996',
    zenith: '#4c6fa8',
    horizon: '#ffd29a',
    glow: '#ffcf7d',
    cloud: '#ffe6c7',
    fog: '#efcc9f',
    fill: '#90b2e6',
    bounce: '#d69062',
    ambient: 1.08,
    sun: '#ffbe6b',
    power: 2.75,
    position: [-24, 10, -11] as [number, number, number],
    exposure: 1.03,
    stars: 0,
    lanternGlow: 0.85,
    fireflies: 0,
  },
  Nighttime: {
    sky: '#183052',
    zenith: '#08132a',
    horizon: '#1e3961',
    glow: '#9ec4ff',
    cloud: '#384f73',
    fog: '#1d3458',
    fill: '#6d92cf',
    bounce: '#304954',
    ambient: 0.72,
    sun: '#b5d6ff',
    power: 1.18,
    position: [15, 20, -14] as [number, number, number],
    exposure: 1.16,
    stars: 1,
    lanternGlow: 2.4,
    fireflies: 1,
  },
};
export type Atmosphere=keyof typeof lighting;
export const labels={Morning:'Dawn',Daytime:'Day','Golden hour':'Dusk',Nighttime:'Night'};
export const ranges = [[300,'Morning'],[540,'Daytime'],[990,'Golden hour'],[1140,'Nighttime']] as const;
export function localLight(date=new Date()):Atmosphere{
  const minutes=date.getHours()*60+date.getMinutes();
  let result:Atmosphere='Nighttime';
  for(const [start,key] of ranges) if(minutes>=start)result=key;
  return result;
}
export function savedLight():Atmosphere|'live'{
  try{
    const key=localStorage.getItem('rooted.light');
    if(key && Object.hasOwn(lighting,key))return key as Atmosphere;
  }catch{/* Session only */}
  return 'live';
}

export const wildlife={
  Morning:{flight:true,squirrels:false,motes:false},
  Daytime:{flight:true,squirrels:false,motes:false},
  'Golden hour':{flight:true,squirrels:true,motes:false},
  Nighttime:{flight:false,squirrels:false,motes:true},
};
