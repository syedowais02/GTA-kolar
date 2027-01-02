import * as T from 'three'
import {createStreamer} from './streaming.js'
import {hillBounds,hillOffset} from './hill-plan.js'
import {hillGroundMaterial,colorHillGround} from './hill-ground.js'
import {terrainBase,terrainBounds} from './mb-terrain.js'
import {campusOffset,campusBounds} from './campus-terrain.js'
import {eastTerrainOffset,eastTerrainRegions} from './east-terrain.js'
import {drainBounds,drainGroundOffset} from './bilal-drain-plan.js'
export {terrainBase}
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
export const slopeBounds=terrainBounds
export const slopeRegions=[terrainBounds,campusBounds,...eastTerrainRegions,hillBounds]
function ease(t){
 const u=Math.min(1,Math.max(0,t))
 return u*u*(3-2*u)
}
export function splitLevelOffset(x,z){
 if(x<=64||x>=284||z<=-522||z>=-250)return 0
 const west=276.7+(-441.4-z)*.51-x
 const north=-444.7+(x-260.2)*.20-z
 // Level at SH99, easing down over the first turn. Hold the lower
 // carriageways together, then taper back to the surrounding street grid.
 const drop=(.76*ease((-z-254)/57)+.49*ease((-z-311)/129))
 // Local correction only along the service road. Blend out before the
 // Antaragange junction so its existing cross slope stays unchanged.
 const trench=1.85*ease((-z-255)/55)*(1-ease((-z-390)/54))
 const lower=drop*ease((west-4)/14)+trench*ease((west-6)/4)*(1-ease((west-25)/24))
 return -lower*ease((x-64)/95)*(1-ease((north-10.7)/3.2))||0
}
export function grade(x,z){return terrainBase(x,z)+splitLevelOffset(x,z)+campusOffset(x,z)+eastTerrainOffset(x,z)+hillOffset(x,z)}
export function visualGround(x,z){return grade(x,z)+drainGroundOffset(x,z)}
export function slopeGround(scene,material,{streamed=false}={}){
 const hillMaterial=hillGroundMaterial()
 function mesh(a,b,c,d,nx,nz,hill=false){
  const g=new T.PlaneGeometry(b-a,d-c,nx,nz)
  g.rotateX(-Math.PI/2).translate((a+b)/2,0,(c+d)/2)
  const pos=g.attributes.position
  for(let i=0;i<pos.count;i++)pos.setY(i,visualGround(pos.getX(i),pos.getZ(i))-.045)
  g.computeVertexNormals()
  // Analytic finite-difference gradients avoid a normal seam where two
  // independently generated tiles share an otherwise identical grid edge.
  if(streamed){const normals=g.attributes.normal,v=new T.Vector3();for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),z=pos.getZ(i),h=.25
   v.set(visualGround(x-h,z)-visualGround(x+h,z),2*h,visualGround(x,z-h)-visualGround(x,z+h)).normalize()
   normals.setXYZ(i,v.x,v.y,v.z)
  }}
  const surface=new T.Mesh(hill?colorHillGround(g):g,hill?hillMaterial:material);if(hill)surface.userData.antaragangeHill=true;surface.receiveShadow=true;return surface
 }
 if(!streamed){for(const [a,b,c,d] of slopeRegions)scene.add(mesh(a,b,c,d,Math.ceil((b-a)/(a===hillBounds[0]?4:2.5)),Math.ceil((d-c)/(a===hillBounds[0]?4:2.5)),a===hillBounds[0]));return}
 const entries=[]
 for(const [i,[a,b,c,d]] of slopeRegions.entries()){
  const hill=a===hillBounds[0],spacing=hill?4:2.5,tile=hill?30:48
  const nx=Math.ceil((b-a)/spacing),nz=Math.ceil((d-c)/spacing),sx=(b-a)/nx,sz=(d-c)/nz
  for(let u=0;u<nx;u+=tile)for(let v=0;v<nz;v+=tile){
   const w=Math.min(tile,nx-u),h=Math.min(tile,nz-v),l=a+u*sx,r=a+(u+w)*sx,t=c+v*sz,k=c+(v+h)*sz
   // Finer triangles along the steep embankment prevent soil crossing
   // the service road. Limit extra geometry to the affected tiles.
   const bank=i===0&&r>175&&l<260&&k> -430&&t< -260
   const [dl,dr,dt,db]=drainBounds
   const drain=r>dl&&l<dr&&k>dt&&t<db
   const marketBank=i>=2&&r>300&&l<505&&k>-1100&&t< -885
   const parts=bank||drain||marketBank?2:1
   for(let j=0;j<parts;j++)for(let q=0;q<parts;q++){
    const x0=l+j*(r-l)/parts,x1=l+(j+1)*(r-l)/parts
    const z0=t+q*(k-t)/parts,z1=t+(q+1)*(k-t)/parts
    entries.push({key:[i,u,v,j,q].join(),bounds:[x0,x1,z0,z1],build:()=>mesh(x0,x1,z0,z1,w,h,hill)})
   }
  }
 }
 return createStreamer(scene,entries,{loadRadius:330,keepRadius:475,disposeMaterials:false})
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

// Source geometry stays in the station layout. The rear and southern
// enclosure is masonry (user's correction and dated visual references).
// Road-facing portions use an open forecourt and low wall/metal railing.
// The offsets, gates, construction and dimensions are NOT a survey.
const terminalPortal=[277.4514,-497.7105],terminalDoor=[258.7,-506.275]
const terminalFrontDir=[terminalPortal[0]-terminalDoor[0],terminalPortal[1]-terminalDoor[1]]
const terminalFrontSpan=Math.hypot(...terminalFrontDir)
function terminalPassageClear(q){
 const v=[q[0]-terminalPortal[0],q[1]-terminalPortal[1]]
 const along=(v[0]*terminalFrontDir[0]+v[1]*terminalFrontDir[1])/terminalFrontSpan
 const side=Math.abs(v[0]*terminalFrontDir[1]-v[1]*terminalFrontDir[0])/terminalFrontSpan
 return along>=-3&&along<=65&&side<14
}
const accessWays=new Set(['792931088','795921001'])
export function terminalBoundarySegments(ring){
 const pieces=[]
 for(let i=1;i<ring.length;i++){
  const a=ring[i-1],b=ring[i],len=dist(a,b)
  if(len<.01)continue
  const n=Math.ceil(len/1.7),l=len/n,r=Math.atan2(b[0]-a[0],b[1]-a[1])
  // Counterclockwise plot in x/z; its interior is the left side. Choose
  // the smallest inset with room for both the mapped carriageway and wall.
  const inward=[-Math.cos(r),Math.sin(r)]
  const fence=i>=6&&i<=10
  const samples=Array.from({length:n},(_,j)=>mix(a,b,(j+.5)/n))
  // An entire edge's offset is stable, avoiding a jagged fence. Where
  // OSM has a road coincident with the plot boundary, allow the wall to
  // sit on the compound side, clear of the mapped road.
  const parallel=samples.some(q=>nearby(q).some(s=>Math.abs(Math.sin(s.angle-r))<.3&&gap(q,s)<s.w/2+1.0&&!accessWays.has(s.id)))
  const shift=parallel?3.6:.48
  for(let j=0;j<n;j++){
   const q=samples[j].map((v,k)=>v+inward[k]*shift)
   const roads=nearby(q)
   // Never close the actual car/bus access ways or block road users.
   // The deeper setback is approximate; this uses the original OSM
   // geometry, not a tracing of satellite or Street View images.
   const opening=roads.some(s=>gap(q,s)<(accessWays.has(s.id)?Math.max(5.8,s.w/2+3):s.w/2+1.35))
   if(opening||terminalPassageClear(q))continue
   pieces.push({p:q,r,l,edge:i,index:j,fence,shift})
  }
 }
 return pieces
}
const boundaries=new WeakMap()
export function terminalEdge(p,ring,box){
 if(dist(p,[234,-546])>285)return
 if(!boundaries.has(ring))boundaries.set(ring,terminalBoundarySegments(ring))
 const pieces=boundaries.get(ring)
 for(const {p:q,r,l,edge,index:j,fence} of pieces){
  const [x,z]=q
  if(dist(q,p)>205)continue
  const base=grade(x,z)
  // Both the visible wall and its physical collision use the same edge.
  if(!fence){
   const tone=[0xc0af90,0xbdae94,0xb6a68c,0xc7b59b][(edge+j)%4]
   box(x,base+.21,z,.4,.43,l+.05,0x7d7668,r)
   box(x,base+1.02,z,.31,1.64,l+.05,tone,r)
   box(x,base+1.89,z,.43,.13,l+.05,0x8b7d69,r)
   // Subtle darker, weathered lower band and columns; original simple
   // material banding rather than pasted photographs.
   box(x,base+.54,z,.325,.44,l+.02,0xa0947b,r,0,false)
   if(j%3===0)box(x,base+.98,z,.47,1.96,.43,0xc6b59a,r)
   if(edge===ring.length-1&&j%4!==0){
    // Anonymous faded notice panels on the exterior of the south wall.
    const tile=(u,y,w,h,l,col)=>box(x+Math.cos(r)*u,base+y,z-Math.sin(r)*u,w,h,l,col,r,0,false)
    tile(.17,1.03,.025,.91,l*.84,0xe2d7b9)
    tile(.185,1.34,.029,.23,l*.81,[0xb77056,0x6f8e83,0xc2a36e][j%3])
    tile(.186,.8,.03,.09,l*.72,0x9d8971)
   }
  }else{
   // Low masonry plinth with metal rail, not a waist-high kerb alone.
   box(x,base+.29,z,.36,.58,l+.035,0xc2b194,r)
   box(x,base+.61,z,.45,.10,l+.035,0x9c8d74,r)
   for(const y of [.81,1.56])box(x,base+y,z,.065,.075,l+.04,0x353b37,r,0,false)
   for(let k=0;k<Math.ceil(l/.20);k++){
    const d=l*(k+.5)/Math.ceil(l/.20)-l/2
    const u=x+Math.sin(r)*d,v=z+Math.cos(r)*d
    box(u,base+1.14,v,.045,1.12,.045,0x303933,r,0,false)
    box(u,base+1.73,v,.07,.10,.07,0x8e7c46,r,0,false)
   }
   if(j%3===0){
    box(x,base+1.18,z,.18,1.3,.17,0x414842,r)
    box(x,base+1.84,z,.22,.10,.20,0x93875d,r,0,false)
   }
   // Rail itself physically encloses the lot, matching its visible span.
   // Collision spec is on the plinth at vehicle height, so no fake wall.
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
const medianSamples=new Map()
export function additionalMedian(p,box){
 if(p[0]<-590||p[0]>380||p[1]<-805||p[1]>-255)return
 for(let x=-371;x<159;x+=1.55){
  // Query along the known westward corridor; its central strip follows
  // OSM geometry rather than this coarse search axis.
  if(Math.abs(x-p[0])>220)continue
  if(!medianSamples.has(x))medianSamples.set(x,pairedMedianAt([x,-494+.20*x]))
  const result=medianSamples.get(x)
  if(!result)continue
  const {q,width,r}=result
  if(dist(q,p)>195)continue
  const [u,v]=q,h=grade(...q)
  // The resident's western corridor and dated references show a
  // grassy centre strip edged with faded dark/light curb blocks.
  // Retain the mapped gap and open junctions; visual-only low treatment.
  const i=Math.round((x+371)/1.55),kerb=Math.min(.16,width*.25)
  box(u,h+.09,v,width,.18,1.60,0xa19481,r,0,false)
  const inner=Math.max(.08,width-2*kerb-.035)
  const turf=[0x7e8649,0x858b51,0x78834b,0x91905b][i%4]
  box(u,h+.205,v,inner,.045,1.60,width>.52?turf:0xaea28a,r,0,false)
  for(const side of [-1,1]){
   const offset=side*(width/2-kerb/2),x1=u+Math.cos(r)*offset,z1=v-Math.sin(r)*offset
   const tone=i%2?[0xaca28b,0xb4ad99,0x9f9785][i%3]:[0x55524d,0x625c51,0x4b4b45][i%3]
   box(x1,grade(x1,z1)+.162,z1,kerb,.324,1.58,tone,r,0,false)
   box(x1,grade(x1,z1)+.328,z1,kerb-.02,.013,1.58,i%2?0xc1b7a0:0x68645b,r,0,false)
  }
 }
}
