import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {dist} from './roads.js'

// Sir M. Visvesvaraya District Stadium, Kolar. The outer plot is OSM
// way 496076065; the track centre and angle are fitted to 10m Sentinel-2C
// 2026-11-23 red surface pixels, not a surveyed running-track layout.
export const stadiumCenter=[-385.1028,-454.7006]
export const stadiumYaw=.3615971
export const stadiumRoad=[-305.1,-465.7]
const c=Math.cos(stadiumYaw),s=Math.sin(stadiumYaw)
const halfStraight=42.195,inner=36.5,lane=1.22,lanes=8,outer=49.61
export function stadiumPoint(u,v){return [stadiumCenter[0]+c*u+s*v,stadiumCenter[1]-s*u+c*v]}
export function trackRing(radius,n=96){
 const ring=[]
 for(let i=0;i<=n/2;i++){const a=Math.PI*i/(n/2);ring.push(stadiumPoint(radius*Math.cos(a),halfStraight+radius*Math.sin(a)))}
 for(let i=0;i<=n/2;i++){const a=Math.PI*i/(n/2);ring.push(stadiumPoint(-radius*Math.cos(a),-halfStraight-radius*Math.sin(a)))}
 return ring
}
// North entrance on the road frontage; approximate location inferred from
// the coarse optical approach and user description, not a cadastral survey.
export const stadiumGate=[-480,-588.06]
export function stadiumBoundarySegments(layout){
 const result=[]
 for(let i=1;i<layout.boundary.length;i++){
  const a=layout.boundary[i-1],b=layout.boundary[i],l=dist(a,b)
  if(i!==2){result.push({a,b});continue}
  const t=((stadiumGate[0]-a[0])*(b[0]-a[0])+(stadiumGate[1]-a[1])*(b[1]-a[1]))/l**2
  result.push({a,b:mixPoint(a,b,t-3.5/l)},{a:mixPoint(a,b,t+3.5/l),b})
 }
 return result
}
function mixPoint(a,b,t){return a.map((v,i)=>v+(b[i]-v)*t)}
function edgeAngle(a,b){return Math.atan2(b[0]-a[0],b[1]-a[1])}
const terraces=[{start:-50,end:-27},{start:16,end:36}]
function shape(ring){return new T.Shape(ring.map(([x,z])=>new T.Vector2(x,-z)))}
const white=0xf2eee5,orange=0xca6c36,red=0xad4a36,green=0x397b46,roof=0x97a3a6
export function stadiumLandmark(scene,layout){
 const group=new T.Group(),pieces=new Map()
 const add=(g,color,cast=true)=>{
  const key=color+':'+Number(cast)
  if(!pieces.has(key))pieces.set(key,{color,cast,list:[]})
  pieces.get(key).list.push(g)
 }
 function surface(ring,y,color,holes=[]){
  const sh=shape(ring);for(const h of holes)sh.holes.push(new T.Path(h.map(([x,z])=>new T.Vector2(x,-z))))
  const g=new T.ShapeGeometry(sh);g.rotateX(-Math.PI/2);g.translate(0,y,0);add(g,color,false)
 }
 function part(u,y,v,w,h,l,color,roll=0){
  const [x,z]=stadiumPoint(u,v)
  const g=new T.BoxGeometry(w,h,l);g.rotateZ(roll);g.rotateY(stadiumYaw);g.translate(x,y,z);add(g,color)
 }
 function line(a,b,width,color,y=.16){
  const length=dist(a,b);if(length<1e-6)return
  const [x,z]=[(a[0]+b[0])/2,(a[1]+b[1])/2]
  const g=new T.PlaneGeometry(width,length+.012);g.rotateX(-Math.PI/2);g.rotateY(Math.atan2(b[0]-a[0],b[1]-a[1]));g.translate(x,y,z);add(g,color,false)
 }
 function path(pts,w,color,closed=true,y=.16){
  for(let i=1;i<pts.length;i++)line(pts[i-1],pts[i],w,color,y)
  if(closed)line(pts.at(-1),pts[0],w,color,y)
 }
 // Coarse source fit and official images support the shape/materials. Lane
 // count and standard 400m track dimensions are a visualization (not survey).
 surface(trackRing(outer+4),.055,0xc5beae,[trackRing(outer)])
 surface(trackRing(outer),.065,0xb34e39,[trackRing(inner)])
 surface(trackRing(inner),.075,0x6c9b48)
 // Unlike a thin ellipse, the oval has two exactly straight sections and
 // semicircular bends; preserve the characteristic track layout.
 for(let i=0;i<=lanes;i++)path(trackRing(inner+i*lane),.115,white,true,.13)
 // Football pitch is confirmed by district records. Markings are inferred
 // standard-style dimensions, not measured field dimensions.
 const pitch=([u,v])=>stadiumPoint(u,v)
 const rect=(u1,v1,u2,v2)=>[[u1,v1],[u2,v1],[u2,v2],[u1,v2]].map(pitch)
 for(let i=0;i<10;i++)surface(rect(-32,-50+i*10,32,-40+i*10),.14,i%2?0x75a04d:0x6d9846)
 path(rect(-32,-50,32,50),.12,white,true,.205)
 line(pitch([-32,0]),pitch([32,0]),.12,white,.205)
 const circle=Array.from({length:64},(_,i)=>pitch([9.15*Math.cos(i*Math.PI/32),9.15*Math.sin(i*Math.PI/32)]));path(circle,.12,white,true,.205)
 for(const sign of [-1,1]){
  path(rect(-20.16,sign*50,20.16,sign*33.5),.12,white,true,.205)
  path(rect(-9.16,sign*50,9.16,sign*44.5),.12,white,true,.205)
  for(const u of [-3.66,3.66])part(u,1.22,sign*50,.12,2.44,.12,white)
  part(0,2.44,sign*50,7.44,.12,.12,white)
  part(0,.065,sign*41,.24,.008,.24,white)
 }
 // Chain-link track fence documented in the official district booklet;
 // posts and a narrow mesh line preserve a low poly budget.
 const fence=trackRing(outer+1.5,88),fenceT=[]
 for(let i=0;i<fence.length;i++){
  const a=fence[i],b=fence[(i+1)%fence.length],l=dist(a,b);if(l<.01)continue
  // Two gaps near the west gallery are illustrative access openings.
  const mid=[(a[0]+b[0])/2,(a[1]+b[1])/2]
  const u=(mid[0]-stadiumCenter[0])*c-(mid[1]-stadiumCenter[1])*s
  const v=(mid[0]-stadiumCenter[0])*s+(mid[1]-stadiumCenter[1])*c
  if(u<0&&Math.abs(v-4)<3)continue
  const post=new T.BoxGeometry(.13,1.25,.13);post.translate(a[0],.625,a[1]);add(post,0x345b40)
  for(const y of [.18,1.2]){fenceT.push(a[0],y,a[1],b[0],y,b[1])}
  for(let t=0;t<l;t+=.39){const f=t/l,ff=Math.min(1,(t+.53)/l)
   fenceT.push(a[0]+(b[0]-a[0])*f,.18,a[1]+(b[1]-a[1])*f,a[0]+(b[0]-a[0])*ff,1.2,a[1]+(b[1]-a[1])*ff)
   fenceT.push(a[0]+(b[0]-a[0])*f,1.2,a[1]+(b[1]-a[1])*f,a[0]+(b[0]-a[0])*ff,.18,a[1]+(b[1]-a[1])*ff)
  }
 }
 const fg=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(fenceT,3))
 group.add(new T.LineSegments(fg,new T.LineBasicMaterial({color:0x305e3b,transparent:true,opacity:.7})))
 // Exact mapped perimeter, unverified stylistic wall and north gate.
 const masonry=0xc5baa5,cap=0xe0d7c2
 function worldBox(x,y,z,w,h,l,color,r=0,cast=true){
  const g=new T.BoxGeometry(w,h,l);g.rotateY(r);g.translate(x,y,z);add(g,color,cast)
 }
 const border=stadiumBoundarySegments(layout)
 for(const {a,b} of border){
  const [x,z]=mixPoint(a,b,.5),l=dist(a,b),r=edgeAngle(a,b)
  worldBox(x,.87,z,.40,1.74,l,masonry,r)
  worldBox(x,1.77,z,.53,.13,l+.03,cap,r)
  for(let t=0;t<=l;t+=8){
   const [u,v]=mixPoint(a,b,t/l);worldBox(u,1.03,v,.62,2.06,.62,cap,r)
  }
 }
 // Simple double-leaf metal gate, left open along the inside edge.
 const left=border[1].b,right=border[2].a
 const r=edgeAngle(left,right),inward=[-Math.cos(r),Math.sin(r)]
 for(const [x,z] of [left,right]){
  worldBox(x,1.45,z,.88,2.9,.88,cap,r)
  worldBox(x,2.94,z,1.04,.15,1.04,masonry,r)
  const end=[x+inward[0]*3.1,z+inward[1]*3.1],g=edgeAngle([x,z],end)
  const [u,v]=mixPoint([x,z],end,.5)
  for(const y of [.23,1.9])worldBox(u,y,v,.09,.10,3.1,green,g)
  for(let j=0;j<=12;j++){const [a,b]=mixPoint([x,z],end,j/12);worldBox(a,1.06,b,.066,1.8,.066,green,g)}
 }
 // Five-six broad uncovered stone/concrete step seating rows beside the
 // grandstand, as shown in district photographs and described by the user.
 for(const {start,end} of terraces){
  const length=end-start,v=(start+end)/2
  for(let j=0;j<6;j++){
   const h=.39*(j+1),u=-63.75-j*1.07
   part(u,h/2,v,1.08,h,length,0xb6afa1)
   part(u,h+.035,v,1.12,.07,length,0xd5cdbc)
   part(u+.53,h-.19,v,.045,.2,length,0x758b69)
  }
  // Central narrow stone stair aisle extends up the terraced rows.
  for(let j=0;j<12;j++)part(-63.4-j*.54,.10+(j*.195)/2,v,.56,.2+j*.195,2.15,0xd6d0c2)
 }
 // Gallery aligned to accepted Overture footprint c82367ab…: local
 // u=-77.5..-63.3 and v=-26..14. 2023 estimated height 10.09m.
 // Official district photos show two-tier red seating, stairs and single
 // slope grey roof, orange Y braces, green bases and tricolour fascia.
 const mid=-6
 part(-70.4,1.35,mid,14.0,2.7,39.8,white)
 part(-77.1,4.1,mid,.62,5.6,39.8,white)
 for(const side of [-1,1]){
  const v=mid+side*11
  for(let j=0;j<6;j++){
   const u=-63.95-j*.99,y=2.7+j*.43
   part(u,y+.21,v,1.02,.43,17.1,0xc5bdab)
   part(u-.17,y+.49,v,.68,.13,17.1,red)
  }
  for(let j=0;j<4;j++){
   const u=-70.7-j*1.34,y=6.0+j*.48
   part(u,y+.23,v,1.35,.46,17.1,0xbab8ab)
   part(u-.2,y+.5,v,.88,.14,17.1,red)
  }
 }
 for(let j=0;j<13;j++)part(-63.6-j*.5,2.7+j*.22,mid,.53,.24,3.0,0xd6d1c3)
 for(const v of [mid-11,mid+11]){
  part(-63.75,5.1,v,.55,.6,5.3,white)
  for(let i=0;i<8;i++)part(-63.43,5.67,v-2.3+i*.65,.045,.83,.05,0x344849)
  part(-63.43,6.1,v,.06,.06,5.3,0x344849)
 }
 // Broad grey single-slope roof, roof high side at rear, white/green
 // column shafts and orange branches that read clearly from the road.
 part(-70.5,9.35,mid,15.1,.28,40.5,roof,-.105)
 for(const v of [-25,-15,-5,5,13]){
  part(-63.7,1.1,v,.71,2.2,.71,green)
  part(-63.7,5.47,v,.46,6.54,.46,white)
  part(-64.2,8.55,v,.22,2.2,.27,orange,-.52)
  part(-65.1,8.55,v,.22,2.45,.27,orange,.65)
 }
 part(-62.96,9.19,mid,.23,.24,40.4,green)
 part(-62.96,9.43,mid,.23,.24,40.4,white)
 part(-62.96,9.67,mid,.23,.24,40.4,orange)
 // Preserve other accepted mapped footprints, using only available estimated
 // heights. Two candidate footprints with unknown heights remain unrendered.
 for(const b of layout.buildings){
  if(b.id==='overture:c82367ab-3701-404a-bab9-bbad686a4501'||b.height.height_m==null)continue
  const h=b.height.height_m
  const g=new T.ExtrudeGeometry(shape(b.ring.slice(0,-1)),{depth:h,bevelEnabled:false})
  g.rotateX(-Math.PI/2);add(g,b.id==='overture:c8790b6a-e4ef-43a2-8703-a7e5dd704a18'?0xd0c7b7:0xe3dacf)
  surface(b.ring.slice(0,-1),h+.08,b.id==='overture:c8790b6a-e4ef-43a2-8703-a7e5dd704a18'?roof:0xbeb9ad)
 }
 for(const {color,cast,list} of pieces.values()){
  const converted=list.map(g=>g.index?g.toNonIndexed():g)
  const geo=mergeGeometries(converted)
  const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({color,side:T.DoubleSide}))
  mesh.castShadow=cast;mesh.receiveShadow=true;group.add(mesh)
  for(const g of new Set([...list,...converted]))g.dispose()
 }
 scene.add(group);return group
}
export function stadiumCollisions(p,layout,collision){
 if(dist(p,stadiumCenter)>350)return
 for(const b of layout.buildings)if(b.height.height_m!=null)collision.outline(b.ring)
 for(const {a,b} of stadiumBoundarySegments(layout)){
  const [x,z]=mixPoint(a,b,.5);collision.box(x,.87,z,.4,1.74,dist(a,b),edgeAngle(a,b))
 }
 for(const {start,end} of terraces){
  const [x,z]=stadiumPoint(-66.4,(start+end)/2);collision.box(x,1.15,z,6.4,2.3,end-start,stadiumYaw)
 }
}
