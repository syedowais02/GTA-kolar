import {tmElevation} from './tamaka-plan.js'
import {bpElevation} from './bangarpet-plan.js'
import {nh75Elevation} from './nh75-plan.js'
import {grade} from './antaragange.js'
import {underpassDepth,railElevation,railChainage,railCrossing,railDeckHalfSpan} from './underpass.js'
// OSM ways 793000644 (outbound), 496076063 (inbound), railway 1296006604.
// Measured plan geometry, illustrative elevation and street furniture.
import {dist,gap,mix,nearby} from './roads.js'
export const crossing=new Set(['793000644','496076063','793000645','496076062'])
export const destination=[-365.7,165.2]
export const track=[[-384.7,-72.6],[-373,-45.7],[-353.8,-4.5],[-326.8,43.4],[-301.4,79.1],[-256.7,128.1],[-225.1,155.8],[-180.3,184.6],[-132.5,208],[-90.5,222.4]]
const spans=track.slice(1).map((b,i)=>({a:track[i],b,length:dist(track[i],b)}))
export function clearTrack(x,z){
 return x< -70&&x> -402&&z<240&&z> -90&&spans.some(s=>gap([x,z],s)<8)
}
export function rise([x,z]){
 // Local description places the ramp immediately beyond the roundabout.
 // Keep the deck above the railway, easing both grade changes.
 const d=-x*.914+z*.406
 const smooth=v=>{const u=Math.max(0,Math.min(1,v));return u*u*(3-2*u)}
 return 5.8*smooth((d-23)/231)*(1-smooth((d-284)/59))
}
export function elevation(p,previous=0){
 const under=underpassDepth(p);if(under!==null)return under
 const nh=nh75Elevation(p,previous,grade(...p));if(nh!==null)return nh
 const bp=bpElevation(p,previous,grade(...p));if(bp!==null)return bp
 const tm=tmElevation(p,previous,grade(...p));if(tm!==null)return tm
 if(p[0]>-18||p[0]<-321)return grade(...p)
 const h=rise(p)
 if(Math.abs(h-previous)>.6)return grade(...p)
 return nearby(p).some(s=>crossing.has(s.id)&&gap(p,s)<3)?h:grade(...p)
}
export function deck(s,box){
 const {a,b,angle:r,length,w}=s
 const steps=Math.ceil(length/3)
 for(let i=0;i<steps;i++){
  const start=mix(a,b,i/steps),end=mix(a,b,(i+1)/steps)
  const [x,z]=mix(start,end,.5),h=(rise(start)+rise(end))/2
  const pitch=-Math.atan2(rise(end)-rise(start),length/steps)
  const l=length/steps/Math.cos(pitch)
  function slab(u,y,width,height,color,roadWidth=0){
   box(x+u*Math.cos(r),h+y,z-u*Math.sin(r),width,height,l+.13,color,r,pitch,y>0,roadWidth)
  }
  slab(0,-.34,w+.85,.62,0x9a8f7c)
  // Original mapped bridge lane width is unchanged. A shallow paved
  // shoulder hides the bare sliver at the lane edge, especially where
  // the two approaches join the Clock Tower's existing paved loop.
  // The structural deck and load-bearing barriers retain their geometry.
  const extra=h<.20&&x> -40?1.15:.70
  slab(0,-.065,w+extra,.13,0x696861,w+extra)
  slab(0,-.04,w,.14,0x585556,w)
  if(x> -204&&h>.25)slab(0,-h*.5-.35,w+.25,h,0xc3a889)
  if(x> -29)continue
  // Fill the space between the two independently mapped carriageways.
  slab(-2.86,-.21,1.57,.43,0x847c70)
  const stripe=i%2?0x35343a:0xffc148
  slab(-2.35,.22,.44,.4,stripe)
  slab(-2.35,.43,.46,.055,0xb5ac93)
  if(x> -53)continue
  slab(2.36,.18,.52,.31,stripe)
  slab(2.41,.8,.34,1,0xe2d9c5)
  slab(2.41,1.32,.4,.065,0xaaa18f)
  for(const side of [-1,1]){
   box(x+2.22*Math.cos(r),h+.8+.21*side,z-2.22*Math.sin(r),.048,.218,.79,0x393d41,r,pitch+side*.62)
  }
  if(x< -204&&i%8===2&&h>1&&!spans.some(t=>gap([x,z],t)<5))
   box(x,h/2-.3,z,4,h-.5,.85,0xb3a594,r)
 }
}
export function rails(p,box,lines=spans){
 for(const {a,b,length} of lines){
  if(gap(p,{a,b,length})>200)continue
  const [x,z]=mix(a,b,.5),r=Math.atan2(b[0]-a[0],b[1]-a[1])
  // Only the stadium-side railway is raised. Keep the other mapped
  // railway spans (especially the SH99 overbridge) at their old level.
  if(gap(railCrossing,{a,b,length})<250){
   const steps=Math.ceil(length/3.5)
   const cuts=Array.from({length:steps+1},(_,i)=>i/steps)
   const s0=railChainage(a),s1=railChainage(b)
   // Split precisely at the bridge ends: the ballast spans the cut,
   // whereas the earth embankment must stop at its abutments.
   if(Math.abs(s1-s0)>1e-7)for(const s of [-railDeckHalfSpan,railDeckHalfSpan]){
    const t=(s-s0)/(s1-s0)
    if(t>1e-6&&t<1-1e-6)cuts.push(t)
   }
   cuts.sort((u,v)=>u-v)
   const c=Math.cos(r),s=Math.sin(r)
   for(let i=1;i<cuts.length;i++){
    const begin=mix(a,b,cuts[i-1]),end=mix(a,b,cuts[i])
    const d=dist(begin,end)
    if(d<1e-5||gap(p,{a:begin,b:end,length:d})>245)continue
    const q=mix(begin,end,.5),[u,v]=q
    const h0=railElevation(begin),h1=railElevation(end),h=(h0+h1)/2
    const pitch=-Math.atan2(h1-h0,d),len=Math.hypot(d,h1-h0)
    if(h>.025&&Math.abs(railChainage(q))>railDeckHalfSpan){
     // Raised earth centre and sloped shoulders are visual context,
     // not new obstacles or an implied surveyed track-bed profile.
     box(u,(h-.075)/2,v,3.5,h+.005,d+.065,0x947458,r,0,false)
     const run=1.45,roll=Math.atan2(h,run),slopeWidth=Math.hypot(h,run)
     for(const k of [-1,1]){
      const offset=k*(1.75+run/2)
      box(u+offset*c,(h-.045)/2,v-offset*s,slopeWidth,.10,len+.07,
       0x967555,r,pitch,false,0,-k*roll)
     }
    }
    box(u,h,v,3.5,.07,len+.075,0x635e57,r,pitch,false)
    for(const side of [-.84,.84])box(u+side*c,h+.12,v-side*s,
     .09,.12,len+.1,0xb4b7b3,r,pitch,false)
   }
  }else{
   box(x,0,z,3.5,.07,length,0x635e57,r)
   for(const side of [-.84,.84])box(x+side*Math.cos(r),.12,z-side*Math.sin(r),.09,.12,length+.1,0xb4b7b3,r)
  }
  for(let i=.5;i<length;i+=1.1){
   const [u,v]=mix(a,b,i/length)
   box(u,railElevation([u,v])+.058,v,2.7,.09,.24,0x97856e,r,0,false)
  }
 }
}
