import data from './campus-terrain-grid.json' with { type: 'json' }

// The user observed that the Mother Teresa campus north of Antaragange Road
// sits substantially below the arterial. Independently, the local 30m DSM
// shows a multi-metre northward fall toward the school and adjacent college.
// This bounded surface is relative to the existing roadway, not an absolute
// road elevation survey or a digitized fence / retaining wall.
const {origin_game_xz:[x0,z0],spacing_game_m:step,width,height,relative_elevation_m:values}=data
export const campusBounds=[-350,-20,-810,-500]
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)}
const lerp=(a,b,t)=>a+(b-a)*t
export function campusSource(x,z){
 const u=clamp((x-x0)/step,0,width-1),v=clamp((z-z0)/step,0,height-1)
 const i=Math.min(Math.floor(u),width-2),j=Math.min(Math.floor(v),height-2),a=j*width+i,b=a+width
 return lerp(lerp(values[a],values[a+1],u-i),lerp(values[b],values[b+1],u-i),v-j)
}

// Existing northern Antaragange carriageway way IDs 795920999, 495847904,
// 495847905. The nearby eastward continuation and approaches are as mapped
// by the game. The road and underpass geometry itself is not altered.
const northRoad=[[-368.7,-577.5],[-284.2,-559.2],[-181.9,-539.4],[-140.6,-533],[-125.6,-531.6],[-119.9,-531.3],[43.8,-495.9]]
export function campusRoadZ(x){
 for(let i=1;i<northRoad.length;i++){
  const a=northRoad[i-1],b=northRoad[i]
  if(x>=a[0]&&x<=b[0])return lerp(a[1],b[1],(x-a[0])/(b[0]-a[0]))
 }
 return x<northRoad[0][0]?northRoad[0][1]:northRoad.at(-1)[1]
}
export function campusOffset(x,z){
 const [a,b,c,d]=campusBounds
 if(x<=a||x>=b||z<=c||z>=d)return 0
 const roadZ=campusRoadZ(x),north=roadZ-z
 // Preserve both arterial carriageways and their shoulders, then blend
 // into the observed lower side. Never cut a cliff/pit at the road edge.
 if(north<=5)return 0
 const sourceDifference=campusSource(x,z)-campusSource(x,roadZ)
 const window=smooth((x-a)/75)*smooth((b-x)/60)*smooth((z-c)/100)*smooth((d-z)/22)*smooth((north-5)/15)
 // Only the documented depression: roof-induced positive DSM wiggles
 // do not create new terrain bumps or raise the existing streets.
 return Math.min(0,sourceDifference)*window
}
