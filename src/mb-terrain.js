import data from './mb-terrain-grid.json' with { type: 'json' }

// A small, bounded actual Copernicus DSM sample. The east/north route
// receives broad context only; no attempts to infer bumps, lane crowns,
// or bridge/tunnel geometry from this 30m elevation model.
const {origin_game_xz:[x0,z0],spacing_game_m:step,width,height,relative_elevation_m:values}=data
export const terrainBounds=[0,540,-780,0]
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)}
const lerp=(a,b,t)=>a+(b-a)*t
export function sourceElevation(x,z){
 const u=clamp((x-x0)/step,0,width-1),v=clamp((z-z0)/step,0,height-1)
 const i=Math.min(Math.floor(u),width-2),j=Math.min(Math.floor(v),height-2),s=u-i,t=v-j
 const a=j*width+i,b=a+width
 return lerp(lerp(values[a],values[a+1],s),lerp(values[b],values[b+1],s),t)
}
export function terrainBase(x,z){
 // Feather the boundary outside the route and leave the protected
 // Clock Tower, western stadium, rail crossing and SH99 bridge unchanged.
 const [a,b,c,d]=terrainBounds
 if(x<=a||x>=b||z<=c||z>=d)return 0
 const window=smooth((x-a)/90)*smooth((b-x)/110)*smooth((z-c)/140)*smooth((d-z)/85)
 return sourceElevation(x,z)*window
}
