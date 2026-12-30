export const lighting = {
  Morning: {sky:'#a4d5ef',fog:'#c3dfec',fill:'#cfebff',bounce:'#f1bc94',ambient:1.84,sun:'#ffebce',power:1.91,position:[17,14,-7]},
  Daytime: {sky:'#79cefc',fog:'#a6d8ed',fill:'#d4edff',bounce:'#bcce99',ambient:1.66,sun:'#fff4dc',power:2.24,position:[-9,24,8]},
  'Golden hour': {sky:'#ffd5a1',fog:'#f7d6ae',fill:'#bbd9ff',bounce:'#ffad71',ambient:1.68,sun:'#ffd08c',power:2.72,position:[-20,12,-9]},
  Nighttime: {sky:'#142649',fog:'#264169',fill:'#93adff',bounce:'#765686',ambient:.76,sun:'#a9d6ff',power:1.08,position:[13,18,-12]},
};
export type Atmosphere=keyof typeof lighting;
export function savedLight():Atmosphere {
  try {
    const key=localStorage.getItem('rooted.light');
    if(key && Object.hasOwn(lighting,key)) return key as Atmosphere;
  } catch { /* Optional storage */ }
  return 'Golden hour';
}
