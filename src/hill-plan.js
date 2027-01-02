import data from './hill-plan-data.json' with {type:'json'}
import {dist,gap} from './roads.js'
export const hillBounds=data.bounds
export const hillBase=[-2341.3,-1036.7],hillApproach=[-2240.2,-912.7],hillGate=[-2353,-1049.2]
export const hillViewName='Antaragange · temple terrace (view only)',hillStepViewName='Antaragange · wooded stairway (view only)',hillLookName='Antaragange · hillside lookout (view only)'
export const hillView=[-2820.9,-1146.6],hillLook=[-2634,-1114],hillStepView=[-2420.7,-1080.4]
export const hillViews={
 [hillViewName]:{position:hillView,target:[-2835,-1153],rise:2.3,lookRise:1.85},
 [hillStepViewName]:{position:hillStepView,target:[-2470,-1090],rise:1.8,lookRise:1.2},
 [hillLookName]:{position:hillLook,target:[-2360,-1045],rise:2.25,lookRise:1.5}
}
export const hillTerrace=data.terrace,hillStairs=data.stairs,hillPed=data.ped,hillApproachLine=data.approach
const {dem,cover}=data
const lc=Uint8Array.from(atob(cover.base64),c=>c.charCodeAt(0)),clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),smooth=v=>{const t=clamp(v);return t*t*(3-2*t)}
export function hillSample(x,z){
 const u=clamp((x-dem.x0)/dem.dx,0,dem.width-1),v=clamp((z-dem.z0)/dem.dz,0,dem.height-1),i=Math.min(dem.width-2,Math.floor(u)),j=Math.min(dem.height-2,Math.floor(v)),f=u-i,g=v-j,a=j*dem.width+i,b=a+dem.width,k=dem.values
 return (k[a]+(k[a+1]-k[a])*f)*(1-g)+(k[b]+(k[b+1]-k[b])*f)*g
}
export function hillCover(x,z){const i=Math.round((x-cover.x0)/cover.dx),j=Math.round((z-cover.z0)/cover.dz);return i>=0&&i<cover.width&&j>=0&&j<cover.height?lc[j*cover.width+i]:20}
export function hillScope(p){const [x,z]=p,[a,b,c,d]=hillBounds;return x>a&&x<b&&z>c&&z<d}
function source(x,z){return .5*hillSample(x,z)+.125*(hillSample(x-9,z)+hillSample(x+9,z)+hillSample(x,z-9)+hillSample(x,z+9))}
function raw(x,z){const [a,b,c,d]=hillBounds;if(!hillScope([x,z]))return 0;return source(x,z)*smooth((x-a)/360)*smooth((b-x)/610)*smooth((z-c)/260)*smooth((d-z)/270)}
const roadSpecs=[]
const roadPoints=hillApproachLine.slice(Math.max(0,hillApproachLine.findIndex(p=>p[0]<-1100)-1))
const roadHeights=roadPoints.map(p=>raw(...p))
// Bound short noisy DSM road grades with a small symmetric relaxation.
// Retain both endpoint elevations and the original mapped plan.
for(let pass=0;pass<18;pass++)for(let i=1;i<roadPoints.length;i++){
 const L=dist(roadPoints[i-1],roadPoints[i]),delta=roadHeights[i]-roadHeights[i-1],max=.085*L
 if(Math.abs(delta)<=max)continue
 const excess=delta-Math.sign(delta)*max
 if(i===roadPoints.length-1)roadHeights[i-1]+=excess
 else if(i===1)roadHeights[i]-=excess
 else {roadHeights[i-1]+=excess*.5;roadHeights[i]-=excess*.5}
}
for(let i=1;i<roadPoints.length;i++){const a=roadPoints[i-1],b=roadPoints[i];roadSpecs.push({a,b,length:dist(a,b),ha:roadHeights[i-1],hb:roadHeights[i]})}
const fraction=(p,s)=>clamp(((p[0]-s.a[0])*(s.b[0]-s.a[0])+(p[1]-s.a[1])*(s.b[1]-s.a[1]))/s.length**2)
const interpolate=(p,s)=>s.ha+(s.hb-s.ha)*fraction(p,s)
function nearest(p,specs){let best=null,d=Infinity;for(const s of specs){const v=gap(p,s);if(v<d){d=v;best=s}}return best?{s:best,d,h:interpolate(p,best)}:null}
export const hillRoadNearest=p=>nearest(p,roadSpecs)
export const hillStepSpecs=[]
let last=raw(...hillStairs[0][1][0]),station=0
// Approximate exterior terrace level from source DSM, not a surveyed excavation.
export const hillCourtLevel=106.8
for(const [kind,pts] of hillStairs)for(let j=1;j<pts.length;j++){
 const a=pts[j-1],b=pts[j],length=dist(a,b),end=b===hillStairs.at(-1)[1].at(-1)
 const y=Math.max(last+.035,end?hillCourtLevel:raw(...b))
 hillStepSpecs.push({kind,a,b,length,ha:last,hb:y,station});station+=length;last=y
}
export const hillStepNearest=p=>nearest(p,hillStepSpecs)
const walkSpecs=data.ped.flatMap(([,pts])=>pts.slice(1).map((b,i)=>({a:pts[i],b,length:dist(pts[i],b)})))
export function hillPedestrianOnly(p){if(p[0]>-2350||p[0]<-2940||p[1]>-1015||p[1]<-1220)return false;const road=hillRoadNearest(p);if(road&&road.d<4&&p[0]>hillGate[0]+.6)return false;return walkSpecs.some(s=>gap(p,s)<2.2)}
export function hillPathReplaced(a,b){return hillStepSpecs.some(s=>dist(a,s.a)<.05&&dist(b,s.b)<.05||dist(a,s.b)<.05&&dist(b,s.a)<.05)}
export function hillOffset(x,z){
 const p=[x,z];if(!hillScope(p))return 0
 let h=raw(x,z)
 // Level the mapped vehicle carriageway across its width, blend into DSM.
 if(x>-2390&&x<-1100&&z>-1110&&z<-490){const q=hillRoadNearest(p);if(q&&q.d<21){const blend=1-smooth((q.d-4)/17);h+=(q.h-h)*blend}}
 const dx=Math.max(-2848-x,0,x+2815),dz=Math.max(-1166-z,0,z+1139),distance=Math.hypot(dx,dz)
 if(distance<16)h+=(hillCourtLevel-h)*(1-smooth(distance/16))
 // The final mapped stair remains a clear graded notch through the
 // approximate terrace blend, ending at the terrace's source-based level.
 if(x<-2340&&x>-2845&&z>-1190&&z<-1010){const q=hillStepNearest(p);if(q&&q.d<11){const blend=1-smooth((q.d-1.7)/9.3);h+=(q.h-h)*blend}}
 return h
}
export const hillReserved=(x,z)=>hillScope([x,z])&&x<-1770
