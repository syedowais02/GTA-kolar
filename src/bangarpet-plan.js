import layout from './bangarpet-layout.json' with {type:'json'}
import {dist,gap,mix,nearby} from './roads.js'

export const bpPaths=layout.paths
export const bpBridgeIds=new Set(layout.bridges)
const lowerIds=new Set(layout.lower),serviceIds=new Set(layout.service)
const key=(a,b)=>[a.join(','),b.join(',')].sort().join('|')
const segments=new Map()
export const bpSegments=[]
for(const [path,def] of bpPaths.entries()){
 let station=0
 for(let i=1;i<def.points.length;i++){
  const a=def.points[i-1],b=def.points[i],length=dist(a,b),id=def.ids[i-1]
  const s={id,a,b,length,path,station,w:path<2?(bpBridgeIds.has(id)?10.5:7):6.2}
  segments.set(id+':'+key(a,b),s);bpSegments.push(s);station+=length
 }
 def.length=station
}
export const bpCustom=s=>!!s.a&&!!s.b&&segments.has(s.id+':'+key(s.a,s.b))
export const bpSpec=s=>s?.a&&s?.b?segments.get(s.id+':'+key(s.a,s.b)):null
export const bpScope=(p)=>p[0]>=640&&p[0]<=1750&&p[1]>=1480&&p[1]<=2220
const within=s=>!!s.a&&!!s.b&&bpScope(mix(s.a,s.b,.5))
export const bpLower=s=>within(s)&&lowerIds.has(s.id)
export const bpService=s=>within(s)&&serviceIds.has(s.id)
export const bpRail=layout.rail.slice(1).map((b,i)=>({a:layout.rail[i],b,length:dist(layout.rail[i],b)}))
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x))
const smooth=t=>{const q=clamp(t);return q*q*(3-2*q)}
// Source bridge decks are layer 1. Heights and ramp transitions are
// illustrative and intentionally conservative, not surveyed dimensions.
export const bpMainLift=x=>7.1*smooth((x-700)/445)*(1-smooth((x-1282)/350))
export const bpMainHalf=x=>3.5+1.75*smooth((x-1090)/77.5)*(1-smooth((x-1277)/112))
export const bpFraction=(p,s)=>clamp(((p[0]-s.a[0])*(s.b[0]-s.a[0])+(p[1]-s.a[1])*(s.b[1]-s.a[1]))/s.length**2)
export function bpLift(s,p){
 if(s.path<2)return bpMainLift(p[0])
 const u=clamp((s.station+s.length*bpFraction(p,s))/bpPaths[s.path].length)
 return s.path===2?bpMainLift(bpPaths[2].points[0][0])*(1-smooth(u)):bpMainLift(bpPaths[3].points.at(-1)[0])*smooth(u)
}
export const bpHalf=(s,p)=>s.path<2?bpMainHalf(p[0]):3.1
export function bpNearest(p){
 if(!bpScope(p))return null
 let q=null,d=Infinity
 for(const s of bpSegments){const n=gap(p,s);if(n<d){q=s;d=n}}
 return q?{s:q,d,lift:bpLift(q,p)}:null
}
// Layer awareness: crossing below never snaps to a raised deck and
// adjoining slip-road nodes share the same illustrative height as NH75.
export function bpElevation(p,previous,base){
 if(!bpScope(p))return null
 let best=null,score=Infinity
 for(const s of bpSegments){
  const d=gap(p,s)
  if(d>bpHalf(s,p)+.8)continue
  const h=base+bpLift(s,p),delta=Math.abs(previous-h)
  if(delta>.78&&h-base>.49)continue
  const a=d+delta*2.3
  if(a<score){score=a;best=h}
 }
 return best
}
export function bpReserved(x,z,layoutData){
 const p=[x,z];if(!bpScope(p))return false
 const q=bpNearest(p)
 if(q&&q.d<bpHalf(q.s,p)+9)return true
 if(bpRail.some(s=>gap(p,s)<7))return true
 // Keep the immediate mapped lower-road apron and ramp islands open.
 if(x>1144&&x<1480&&z>1760&&z<2070&&nearby(p,2).some(s=>(bpLower(s)||bpService(s))&&gap(p,s)<s.w/2+8))return true
 return !!layoutData?.context?.some(([,,[ring]])=>{const xs=ring.map(pt=>pt[0]),zs=ring.map(pt=>pt[1]);return x>=Math.min(...xs)-2&&x<=Math.max(...xs)+2&&z>=Math.min(...zs)-2&&z<=Math.max(...zs)+2})
}
