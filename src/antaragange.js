import * as T from 'three'
import {dist,gap,mix,nearby,route} from './roads.js'

// SH99 / service way 792925957 / Antaragange Road 495847903.
// The two joins are mapped. The shared descent is a local visual estimate.
export const fork=[186.5,-254.2],signalTurn=[276.7,-441.4],lowerJoin=[260.2,-444.7]
export const lowerRoad=[151,-468.6]
export function planDescent(driver){
 // Route through the join explicitly. The general shortest path can otherwise
 // take residential streets west of the service lane.
 driver.plan(lowerJoin)
 driver.path.push(...route(lowerJoin,lowerRoad).slice(1))
 driver.goal=lowerRoad
 driver.end=lowerRoad
}
export const slopeBounds=[64,284,-522,-250]
function ease(t){
 const u=Math.min(1,Math.max(0,t))
 return u*u*(3-2*u)
}
export function grade(x,z){
 if(x<=64||x>=284||z<=-522||z>=-250)return 0
 const west=276.7+(-441.4-z)*.51-x
 const north=-444.7+(x-260.2)*.20-z
 // Level at SH99, easing down over the first turn. Hold the lower
 // carriageways together, then taper back to the surrounding street grid.
 const drop=(.76*ease((-z-254)/57)+.49*ease((-z-311)/129))
 return -drop*ease((west-4)/14)*ease((x-64)/95)*(1-ease((north-10.7)/3.2))||0
}
export function slopeGround(scene,material){
 const [a,b,c,d]=slopeBounds
 const g=new T.PlaneGeometry(b-a,d-c,(b-a)/2,(d-c)/2)
 g.rotateX(-Math.PI/2).translate((a+b)/2,0,(c+d)/2)
 const pos=g.attributes.position
 for(let i=0;i<pos.count;i++)pos.setY(i,grade(pos.getX(i),pos.getZ(i))-.045)
 g.computeVertexNormals()
 const surface=new T.Mesh(g,material)
 surface.receiveShadow=true
 scene.add(surface)
}

// Subdivide the declining roads and follow both the longitudinal grade
// and the cross slope. Keep edge paint continuous on the short sections.
export function slopeRoad({a,b,w,length,angle:r,id},box){
 const [x1,x2,z1,z2]=slopeBounds
 if(Math.max(a[0],b[0])<x1||Math.min(a[0],b[0])>x2||
    Math.max(a[1],b[1])<z1||Math.min(a[1],b[1])>z2)return false
 if(a[0]>=180&&b[0]>=180&&[a,b].every(([x,z])=>276.7+(-441.4-z)*.51-x<1))return false
 const n=Math.ceil(length/1.6),len=length/n,s=Math.sin(r),c=Math.cos(r)
 for(let i=0;i<n;i++){
  const [x,z]=mix(a,b,(i+.5)/n)
  const span=len+.08+((i===0||i===n-1) ? .38 : 0)
  const center=grade(x,z)
  const pitch=-Math.atan((grade(x+s*.6,z+c*.6)-grade(x-s*.6,z-c*.6))/1.2)
  const roll=Math.atan((grade(x+c*.6,z-s*.6)-grade(x-c*.6,z+s*.6))/1.2)
  const slab=(u,y,width,height,col,kind)=>{
   box(x+c*u,center+y+u*Math.tan(roll),z-s*u,width,height,span,col,r,pitch,false,kind,roll)
  }
  slab(0,-.015,w+.78,.042,0xa36e49,-1)
  slab(0,.005,w,.05,0x585556,w)
  if(id==='792925957'&&length>35&&i>1&&i<n-2){
   for(const side of [-1,1])slab(side*(w/2+.16),.046,.22,.12,0xaf977e,0)
  }
  if(w>=4.5&&length>11&&i>0&&i<n-1)for(const side of [-1,1])slab(side*(w/2-.16),.037,.07,.01,0xdac7a3,0)
 }
 return true
}

// Follow the mapped premises, leaving road crossings and frontage open.
// A low visual edging avoids inventing gates or a continuous perimeter wall.
export function terminalEdge(p,ring,box){
 if(dist(p,[234,-546])>285)return
 for(let i=1;i<ring.length;i++){
  const a=ring[i-1],b=ring[i],len=dist(a,b),n=Math.ceil(len/2)
  const r=Math.atan2(b[0]-a[0],b[1]-a[1])
  for(let j=0;j<n;j++){
   const q=mix(a,b,(j+.5)/n),[x,z]=q
   if(dist(q,p)>185||dist(q,[310,-493])<17||dist(q,[319.4,-538.7])<15)continue
   if(nearby(q).some(s=>gap(q,s)<s.w/2+3))continue
   if(i===ring.length-1){
    // The photographed station-side wall carries a changing row of posters.
    const base=grade(x,z)
    box(x,base+.85,z,.35,1.76,len/n+.04,0xd8bf96,r)
    box(x,base+1.77,z,.46,.12,len/n+.05,0x8f785e,r)
    const tile=(u,y,w,h,l,col)=>box(x+Math.cos(r)*u,base+y,z-Math.sin(r)*u,w,h,l,col,r,0,false)
    if(j%6!==0){
     tile(.19,.99,.04,1.2,1.68,0xece2cb)
     tile(.22,1.32,.025,.39,1.57,[0xb54535,0x377a85,0xda9338,0x89476c][j%4])
     tile(.22,.55,.025,.14,1.57,0x8b3728)
     tile(.22,.89,.025,.32,.53,j%2?0xdd952b:0x336a77)
    }
    continue
   }
   box(x,.119,z,.32,.21,len/n+.015,j%2?0xc2afa0:0x797670,r,0,false)
  }
 }
}

// Centre strip fitted between the mapped carriageways. Tree spacing and
// extent estimated from local January 2023 references looking west.
const strip=[[264,-447.8],[256,-449.55],[242,-452.8],[216,-458.1],[190,-463.4],[162,-469]]
export const dividerTrees=[]
for(let i=1;i<strip.length;i++){
 const a=strip[i-1],b=strip[i],count=Math.round(dist(a,b)/8.6)
 for(let j=0;j<count;j++)dividerTrees.push(mix(a,b,(j+.55)/count))
}
export function plantedMedian(p,box){
 if(dist(p,lowerJoin)>295)return
 for(let i=1;i<strip.length;i++){
  const a=strip[i-1],b=strip[i],len=dist(a,b),n=Math.ceil(len/1.55)
  const r=Math.atan2(b[0]-a[0],b[1]-a[1])
  for(let j=0;j<n;j++){
   const [x,z]=mix(a,b,(j+.5)/n),h=grade(x,z)
   box(x,h+.16,z,1.64,.31,len/n+.035,0x85904c,r)
   for(const k of [-1,1]){
    const dx=k*.86*Math.cos(r),dz=-k*.86*Math.sin(r)
    box(x+dx,h+.16,z+dz,.18,.34,len/n+.035,j%2?0x948362:0x565248,r)
   }
  }
 }
 for(const [x,z] of dividerTrees){
  const h=grade(x,z)
  box(x,h+2.2,z,.28,4.15,.28,0x594333)
  box(x,h+.65,z,.295,.6,.295,0xeee3cb)
  box(x,h+1.06,z,.29,.23,.29,0x944431)
 }
}

// Continue the *visual* divider only where two actual mapped carriageways
// bound a usable central gap. The user-supplied westward view supports an
// elevated central strip, but its exact later width and ends are unknown.
// Retain the already documented planted section east of x=162 unchanged.
const westDividers=new Set(['495847903','495847904','495847905','795920999','795921000'])
function pairedMedianAt(point){
 const roads=nearby(point,2).filter(s=>s.id&&westDividers.has(s.id))
 const x=point[0]
 const crossing=s=>{
  if(x<Math.min(s.a[0],s.b[0])||x>Math.max(s.a[0],s.b[0])||Math.abs(s.b[0]-s.a[0])<.01)return null
  const z=mix(s.a,s.b,(x-s.a[0])/(s.b[0]-s.a[0]))[1]
  return {z,s}
 }
 const hits=roads.map(crossing).filter(Boolean).sort((a,b)=>a.z-b.z)
 if(hits.length!==2||hits[1].z-hits[0].z<4)return null
 const a=hits[0].s,b=hits[1].s,q=[x,(hits[0].z+hits[1].z)/2]
 const available=Math.min(gap(q,a)-a.w/2,gap(q,b)-b.w/2)*2
 if(available<.6)return null
 // Use the mean of the mapped slopes (directions of the two ways are
 // opposite, so averaging their headings would turn the curb 90°).
 const r=Math.atan2(1,((a.b[1]-a.a[1])/(a.b[0]-a.a[0])+(b.b[1]-b.a[1])/(b.b[0]-b.a[0]))/2)
 const width=Math.min(1.55,available-.23)
 if(nearby(q).some(s=>s!==a&&s!==b&&gap(q,s)<s.w/2+width/2+1.05))return null
 return {q,width,r}
}
export function additionalMedian(p,box){
 if(p[0]<-590||p[0]>380||p[1]<-805||p[1]>-255)return
 for(let x=-371;x<159;x+=1.55){
  // Query along the known westward corridor; its central strip follows
  // OSM geometry rather than this coarse search axis.
  const result=pairedMedianAt([x,-494+.20*x])
  if(!result)continue
  const {q,width,r}=result
  if(dist(q,p)>195)continue
  const [u,v]=q,h=grade(...q)
  // Low profile so road shoulder remains physically traversable in the
  // current game; no additional guessed collision barriers.
  box(u,h+.10,v,width,.20,1.60,0xa19481,r,0,false)
  box(u,h+.215,v,width-.04,.045,1.6,x%5<1.5?0xb3aa91:0xb5ae9c,r,0,false)
 }
}
