import data from './east-terrain-grid.json' with { type: 'json' }
import {terrainBase} from './mb-terrain.js'

// Copernicus DSM uses the same source raster, smoothing and Clock Tower
// datum as MB Road. The documented old station approach is unchanged.
// Broad downhill continuation only; no surveyed road bumps or grading.
const {origin_game_xz:[x0,z0],spacing_game_m:step,width,height,relative_elevation_m:values}=data
export const eastTerrainBounds=[270,1080,-1410,-300]
// Disjoint patches outside the existing MB terrain mesh. Its overlapping
// rectangle is already evaluated through grade() so never draws twice.
export const eastTerrainRegions=[[540,1080,-1410,-300],[270,540,-1410,-780]]
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)}
const lerp=(a,b,t)=>a+(b-a)*t
export function eastSource(x,z){
 const u=clamp((x-x0)/step,0,width-1),v=clamp((z-z0)/step,0,height-1)
 const i=Math.min(Math.floor(u),width-2),j=Math.min(Math.floor(v),height-2),a=j*width+i,b=a+width
 return lerp(lerp(values[a],values[a+1],u-i),lerp(values[b],values[b+1],u-i),v-j)
}
// Resident describes the THIS portion of OSM 72102109: from the turn
// at Gangamma towards Bilal a steady downhill stretch until halfway,
// followed by a nearly level street. The 30m DSM includes roof/canopy
// effects and distributes the fall over the whole route. Keep the mapped
// alignment and the original elevations at both ends, redistribute the
// longitudinal grade using C1 Hermite transitions, and blend the adjustment
// across the shopfronts into the original ground. Not survey measurements.
export const gangammaBilalPath=[
 [720,-879],[731.4,-960.2],[738.7,-1011.9],[739.5,-1017.7],
 [742.2,-1040.6],[743.7,-1052.7],[746.9,-1078.5],[747.3,-1082.5],
 [748.5,-1098.1],[749.4,-1111],[751.6,-1124.4],[754.8,-1144],[756,-1153.3]
]
const correctionPath=[...gangammaBilalPath,[752.4,-1168.6]]
let running=0
const sections=correctionPath.slice(1).map((b,i)=>{
 const a=correctionPath[i],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz),start=running
 running+=length
 return {a,b,dx,dz,length,start,end:running}
})
export const gangammaBilalLength=sections.at(-2).end
const taperLength=sections.at(-1).length,half=gangammaBilalLength/2
export function gangammaBilalPoint(chainage){
 const s=clamp(chainage,0,running),seg=sections.find(e=>s<=e.end)||sections.at(-1),t=(s-seg.start)/seg.length
 return [seg.a[0]+seg.dx*t,seg.a[1]+seg.dz*t]
}
const rawRoad=s=>eastSource(...gangammaBilalPoint(s))
const hStart=rawRoad(0),hEnd=rawRoad(gangammaBilalLength)
const hHalf=hEnd+.60 // the remaining 0.60m over ~138m is a gentle ~0.4%
const mStart=(rawRoad(6)-hStart)/6,mHalf=-.60/(gangammaBilalLength-half),mEnd=-.006
function hermite(y0,y1,m0,m1,L,s){
 const t=clamp(s/L,0,1),t2=t*t,t3=t2*t
 return (2*t3-3*t2+1)*y0+(t3-2*t2+t)*L*m0+(-2*t3+3*t2)*y1+(t3-t2)*L*m1
}
export function gangammaBilalTarget(chainage){
 const s=clamp(chainage,0,gangammaBilalLength)
 if(s>=half)return hermite(hHalf,hEnd,mHalf,mEnd,gangammaBilalLength-half,s-half)
 // Resident follow-up (Jan 1): the middle and end already feel right,
 // but the road needs to descend more immediately after the turning.
 // Redistribute the first-half drop, not the endpoint elevations.
 // This smoothly vanishes with zero derivative at the junction and
 // halfway point, avoiding a lip in the cross street or a sudden step.
 const t=s/half
 return hermite(hStart,hHalf,mStart,mHalf,half,s)-26*t*t*(1-t)**3
}
const endpointRawSlope=(rawRoad(gangammaBilalLength+3)-hEnd)/3
function longitudinalCorrection(s){
 if(s<=gangammaBilalLength)return gangammaBilalTarget(s)-rawRoad(s)
 // Short zero-height, zero-derivative fade beyond Bilal so the model
 // connects smoothly to the untouched source surface north of the route.
 const u=clamp((s-gangammaBilalLength)/taperLength,0,1)
 return (mEnd-endpointRawSlope)*taperLength*u*(1-u)*(1-u)
}
export function gangammaBilalCorrection(x,z){
 if(x<676||x>800||z> -836||z< -1211)return 0
 let distance2=Infinity,chainage=0
 for(const {a,dx,dz,length,start} of sections){
  const t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(length*length),0,1),px=a[0]+dx*t,pz=a[1]+dz*t
  const d2=(x-px)**2+(z-pz)**2
  if(d2<distance2){distance2=d2;chainage=start+t*length}
 }
 const d=Math.sqrt(distance2)
 if(d>=42)return 0
 // Carry the same longitudinal adjustment across both lanes and kerbs,
 // then gradually blend into the real shop parcels. Preserve crossfall.
 return longitudinalCorrection(chainage)*(1-smooth((d-4)/38))
}
// Riti corner: mapped tertiary way 792185986 runs northwest beside the
// jewellery shop to the fork at [451.1,-914.1], then past the burial
// ground. The resident confirms the descent; keep the source DSM instead
// of the old artificial east-zone feather, blend from the MB Road datum.
export const ritiDescentPath=[[466.1,-888.9],[451.1,-914.1],[421,-966.7],[404.7,-995.2],[369.1,-1043.8],[354.1,-1064.3]]
// Preserve the following mapped northwest continuation too. The previous
// hard x=350 cut made a visible uphill wall beyond the cemetery.
const ritiTerrainPath=ritiDescentPath.concat([[317.8,-1097.4],[313.5,-1102.1],[298.8,-1118.2],[289.9,-1127.9],[285.2,-1135.4],[281.5,-1141.3],[283.7,-1165.4],[286.1,-1191.4],[286.7,-1211.5]])
export function ritiTerrainWeight(x,z){
 if(x<=270||x>525||z> -890||z< -1325)return 0
 let min=Infinity
 for(let i=1;i<ritiTerrainPath.length;i++){
  const a=ritiTerrainPath[i-1],b=ritiTerrainPath[i],dx=b[0]-a[0],dz=b[1]-a[1],l=dx*dx+dz*dz
  const t=clamp(((x-a[0])*dx+(z-a[1])*dz)/l,0,1),px=a[0]+dx*t,pz=a[1]+dz*t
  min=Math.min(min,Math.hypot(x-px,z-pz))
 }
 return smooth((-z-890)/19)*(1-smooth((min-7)/68))*smooth((x-270)/16)*(1-smooth((-z-1205)/120))
}
// Resident follow-up: the short Riti/Jawa side-road entrance drops
// more abruptly than the long DSM feather. Front-load its existing
// 1.54m decline while leaving the V-cross and beyond untouched.
// A zero-height, zero-slope correction at each end and lateral blend
// avoids a speed bump, vertical step, or independent vehicle height.
export function ritiEntranceCorrection(x,z){
 if(x<437||x>481||z< -929||z> -874)return 0
 const [a,b]=ritiDescentPath,dx=b[0]-a[0],dz=b[1]-a[1],len2=dx*dx+dz*dz
 const t=((x-a[0])*dx+(z-a[1])*dz)/len2
 if(t<=0||t>=1)return 0
 const distance=Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)
 if(distance>=14)return 0
 return -12*t*t*(1-t)**3*(1-smooth((distance-4)/10))
}
export function eastTerrainOffset(x,z){
 const [a,b,c,d]=eastTerrainBounds
 if(x<=a||x>=b||z<=c||z>=d)return 0
 // Crossfade the prior MB patch into the same unwindowed DSM sample.
 // Replacing its artificial feather rather than summing two elevations
 // produces one smooth, continuous broad grade into the new corridor.
 const normalWeight=smooth((x-350)/150)*smooth((b-x)/250)*smooth((z-c)/250)*smooth((d-z)/190)
 // North of the Bilal crossing, the original 250m boundary feathering
 // artificially climbed toward the zero datum although the same DSM
 // falls ~2.7m. Jan 2023 north-facing Street View and resident corroborate
 // the downhill road. Hold the actual source along the nearby districts,
 // then blend outside the requested study (no claims of a surveyed grade).
 const northFocus=smooth((-z-1155)/19)*(1-smooth((-z-1300)/110))*smooth((x-610)/75)*(1-smooth((x-815)/75))
 const focus=Math.max(northFocus,ritiTerrainWeight(x,z))
 const weight=normalWeight+(1-normalWeight)*focus
 return (eastSource(x,z)-terrainBase(x,z))*weight+gangammaBilalCorrection(x,z)+ritiEntranceCorrection(x,z)
}
