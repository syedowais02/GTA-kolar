import layout from './tamaka-layout.json' with {type:'json'}
import {dist,gap,mix,nearby} from './roads.js'

export const tmPaths=layout.paths
export const tmBridgeIds=new Set(layout.bridges)
const lowerIds=new Set(layout.lower),serviceIds=new Set(layout.service)
const key=(a,b)=>[a.join(','),b.join(',')].sort().join('|')
const segments=new Map()
export const tmSegments=[]
for(const [path,def] of tmPaths.entries()){
 let station=0
 for(let i=1;i<def.points.length;i++){
  const a=def.points[i-1],b=def.points[i],length=dist(a,b),id=def.ids[i-1]
  const s={id,a,b,length,path,station,w:7}
  segments.set(id+':'+key(a,b),s);tmSegments.push(s);station+=length
 }
 def.length=station
}
export const tmCustom=s=>!!s.a&&!!s.b&&segments.has(s.id+':'+key(s.a,s.b))
export const tmSpec=s=>s?.a&&s?.b?segments.get(s.id+':'+key(s.a,s.b)):null
export const tmScope=(p)=>p[0]>=2800&&p[0]<=4300&&p[1]>=-180&&p[1]<=900
const within=s=>!!s.a&&!!s.b&&tmScope(mix(s.a,s.b,.5))
export const tmLower=s=>within(s)&&lowerIds.has(s.id)
export const tmService=s=>within(s)&&serviceIds.has(s.id)

export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x))
const smooth=t=>{const q=clamp(t);return q*q*(3-2*q)}
// Source bridge decks are layer 1. Heights and ramp transitions are
// illustrative and intentionally conservative, not surveyed dimensions.
export const tmMainLift=x=>5.85*smooth((x-3200)/309)*(1-smooth((x-3550)/287))
export const tmMainHalf=x=>3.5
export const tmFraction=(p,s)=>clamp(((p[0]-s.a[0])*(s.b[0]-s.a[0])+(p[1]-s.a[1])*(s.b[1]-s.a[1]))/s.length**2)
export function tmLift(s,p){return tmMainLift(p[0])}
export const tmHalf=(s,p)=>3.5
export function tmNearest(p){
 if(!tmScope(p))return null
 let q=null,d=Infinity
 for(const s of tmSegments){const n=gap(p,s);if(n<d){q=s;d=n}}
 return q?{s:q,d,lift:tmLift(q,p)}:null
}
// Layer awareness: crossing below never snaps to a raised deck while ground-level parallel links retain the exact source network.
export function tmElevation(p,previous,base){
 if(!tmScope(p))return null
 let best=null,score=Infinity
 for(const s of tmSegments){
  const d=gap(p,s)
  if(d>tmHalf(s,p)+.8)continue
  const h=base+tmLift(s,p),delta=Math.abs(previous-h)
  if(delta>.78&&h-base>.49)continue
  const a=d+delta*2.3
  if(a<score){score=a;best=h}
 }
 return best
}
export function tmReserved(x,z,layoutData){
 const p=[x,z];if(!tmScope(p))return false
 const q=tmNearest(p)
 if(q&&q.d<tmHalf(q.s,p)+9)return true
 // Keep the immediate mapped lower-road apron and ramp islands open.
 if(x>3080&&x<4058&&z>-50&&z<700&&nearby(p,2).some(s=>(tmLower(s)||tmService(s))&&gap(p,s)<s.w/2+8))return true
 if(layoutData?.fields?.some(([,ring])=>{let inside=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[i],b=ring[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])inside=!inside}return inside}))return true
 return !!layoutData?.context?.some(([,,[ring]])=>{const xs=ring.map(pt=>pt[0]),zs=ring.map(pt=>pt[1]);return x>=Math.min(...xs)-2&&x<=Math.max(...xs)+2&&z>=Math.min(...zs)-2&&z<=Math.max(...zs)+2})
}
