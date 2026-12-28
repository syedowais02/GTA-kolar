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
export function eastTerrainOffset(x,z){
 const [a,b,c,d]=eastTerrainBounds
 if(x<=350||x>=b||z<=c||z>=d)return 0
 // Crossfade the prior MB patch into the same unwindowed DSM sample.
 // Replacing its artificial feather rather than summing two elevations
 // produces one smooth, continuous broad grade into the new corridor.
 const weight=smooth((x-350)/150)*smooth((b-x)/250)*smooth((z-c)/250)*smooth((d-z)/190)
 return (eastSource(x,z)-terrainBase(x,z))*weight
}
