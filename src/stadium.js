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
export function stadiumEntrance(layout){
 const border=stadiumBoundarySegments(layout),left=border[1].b,right=border[2].a
 const center=mixPoint(left,right,.5),angle=edgeAngle(left,right)
 const inward=[-Math.cos(angle),Math.sin(angle)],across=[Math.sin(angle),Math.cos(angle)]
 const point=(u,v)=>center.map((x,i)=>x+u*across[i]+v*inward[i])
 const leaves=[-1,1].map(side=>{
  const hinge=point(side*3.5,.42),end=point(side*3.5,3.32)
  return {side,hinge,end}
 })
 return {center,left,right,angle,inward,across,point,leaves}
}
// Open stone bleachers visually follow the running oval. The supplied
// photo and linked public short show curved tiers, grey block-jointed
// treads and risers, a paved concourse, plus a separate covered gallery.
// Positions, count and dimensions are visual estimates, not a survey.
export const terraceSpec=Object.freeze({firstRadius:58.8,depth:1.0,rise:.36,rows:6})
const terraceSections=[
 {type:'east',a:-halfStraight,b:halfStraight},
 {type:'south',a:0,b:Math.PI},
 {type:'west',a:halfStraight,b:16},
 {type:'west',a:-27,b:-halfStraight},
 {type:'north',a:0,b:Math.PI},
]
function terracePoint(section,t,r){
 const q=section.a+(section.b-section.a)*t
 if(section.type==='east')return stadiumPoint(r,q)
 if(section.type==='west')return stadiumPoint(-r,q)
 if(section.type==='south')return stadiumPoint(r*Math.cos(q),halfStraight+r*Math.sin(q))
 return stadiumPoint(-r*Math.cos(q),-halfStraight-r*Math.sin(q))
}
function terraceLength(section,r){return Math.abs(section.b-section.a)*(section.type==='east'||section.type==='west'?1:r)}
export function terraceFootprints(){
 const {firstRadius,depth,rows}=terraceSpec,mid=firstRadius+depth*rows/2
 return terraceSections.flatMap(section=>{
  // Short chord segments retain the actual smooth outer curve while giving
  // the driving collision index efficient local oriented boxes.
  const n=Math.ceil(terraceLength(section,mid)/2)
  return Array.from({length:n},(_,i)=>({
   a:terracePoint(section,i/n,mid),b:terracePoint(section,(i+1)/n,mid),
   ring:[terracePoint(section,i/n,firstRadius),terracePoint(section,(i+1)/n,firstRadius),terracePoint(section,(i+1)/n,firstRadius+depth*rows),terracePoint(section,i/n,firstRadius+depth*rows)]
  }))
 })
}
export function onStadiumTerrace(p,padding=0){
 const dx=p[0]-stadiumCenter[0],dz=p[1]-stadiumCenter[1],u=dx*c-dz*s,v=dx*s+dz*c
 const r=Math.hypot(u,Math.max(0,Math.abs(v)-halfStraight))
 return !(u<0&&v>-27&&v<16)&&r>=terraceSpec.firstRadius-padding&&r<=terraceSpec.firstRadius+terraceSpec.depth*terraceSpec.rows+padding
}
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
 // The actual entrance architecture is unverified; no invented arch,
 // lettering, crest or gatehouse. Keep the approximate mapped-wall break
 // and open a modest working gate with an evidently passable entry apron.
 const entry=stadiumEntrance(layout),{left,right,angle:r,point:entryPoint}=entry
 const iron=0x41554e,ironEdge=0x657269
 // Flush paver-like apron from shoulder to inside. The 2017 stadium report
 // confirms paver work on site (not specifically at its entrance). This
 // threshold is illustrative; do not alter the mapped road alignment.
 const padHalf=2.85
 for(let j=0;j<15;j++){
  const a=-5.9+j*.83,b=a+.82
  for(let i=0;i<8;i++){
   const u=-padHalf+i*padHalf/4,w=u+padHalf/4-.013
   surface([entryPoint(u,a),entryPoint(w,a),entryPoint(w,b),entryPoint(u,b)],.045,
       [0xb5aea0,0xb9b4aa,0xb2ac9e,0xafa99e][(j*13+i*7)%4])
  }
 }
 for(const [x,z] of [left,right]){
  // Plain masonry piers with base and coping; dimensions are not measured.
  worldBox(x,.20,z,1.02,.40,1.02,masonry,r)
  worldBox(x,1.54,z,.84,2.28,.84,cap,r)
  worldBox(x,2.73,z,1.02,.14,1.02,masonry,r)
 }
 for(const {hinge,end} of entry.leaves){
  const g=edgeAngle(hinge,end),len=dist(hinge,end),[x,z]=mixPoint(hinge,end,.5)
  // Open lightweight metal leaves sit behind their respective masonry
  // piers, so they do not look closed or hang unsupported across the road.
  for(const y of [.20,1.08,1.88])worldBox(x,y,z,.085,.095,len,iron,g)
  for(let j=0;j<=13;j++){
   const [u,v]=mixPoint(hinge,end,j/13)
   worldBox(u,1.04,v,j===0||j===13?.09:.055,1.76,.065,iron,g)
  }
  // Visible hinge collars and latch frame; avoid a fictitious elaborate
  // gate design when the exterior photograph is still missing.
  for(const y of [.36,1.72])worldBox(hinge[0],y,hinge[1],.15,.13,.15,ironEdge,g)
  worldBox(end[0],1.10,end[1],.14,.10,.09,ironEdge,g)
 }
 // Broad, unpainted granite/concrete seating rather than separate chairs.
 // Softly varied slab tones and recessed joints give the rough masonry
 // character of the reference without copying any photographic texture.
 const {firstRadius,depth,rise,rows}=terraceSpec
 const stoneTop=[0x9e9e96,0xa3a29a,0x989b96,0xa8a79e,0x969993],
       stoneFace=[0x777c78,0x81837e,0x737a76,0x858781], mortar=0x6f746f
 function face(corners,color,cast=true){
  const coords=[],uv=[]
  for(const k of [0,1,2,0,2,3]){coords.push(...corners[k]);uv.push(k===1||k===2?1:0,k>=2?1:0)}
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(coords,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.computeVertexNormals();add(g,color,cast)
 }
 function slab(section,t0,t1,r0,r1,y0,y1,color,includeEnds=false){
  const p=(t,r,y)=>{const [x,z]=terracePoint(section,t,r);return [x,y,z]}
  const a=p(t0,r0,y0),b=p(t1,r0,y0),q=p(t1,r1,y0),d=p(t0,r1,y0)
  const A=p(t0,r0,y1),B=p(t1,r0,y1),Q=p(t1,r1,y1),D=p(t0,r1,y1)
  // Choose winding from the radial/tangential basis so the normals point
  // outward for either a straight section or a curved end.
  const winding=(B[2]-A[2])*(D[0]-A[0])-(B[0]-A[0])*(D[2]-A[2])
  const put=(corners,tone)=>face(winding>=0?corners:corners.slice().reverse(),tone)
  put([A,B,Q,D],color)
  put([a,b,B,A],color)
  put([q,d,D,Q],color)
  if(includeEnds){put([d,a,A,D],color);put([b,q,Q,B],color)}
 }
 for(let k=0;k<terraceSections.length;k++){
  const section=terraceSections[k],n=Math.ceil(terraceLength(section,firstRadius+rows*depth/2)/1.65)
  // Broad paved walking strip between the green fence and front of seats.
  // Segmented grey surfaces, not a sloped spectator floor.
  for(let i=0;i<n;i++){
   const a=i/n,b=(i+1)/n
   surface([terracePoint(section,a,outer+4),terracePoint(section,b,outer+4),
      terracePoint(section,b,firstRadius),terracePoint(section,a,firstRadius)],.059,
      [0xb1afa6,0xb3b1a9,0xaeaca4][(i*7+k)%3])
  }
  for(let j=0;j<rows;j++){
   const r0=firstRadius+j*depth,r1=r0+depth,y0=j*rise,y1=(j+1)*rise
   for(let i=0;i<n;i++){
    const a=i/n,b=(i+1)/n,notch=.014/Math.max(1,terraceLength(section,r0))
    // Continuous structural riser behind discrete cap blocks, avoiding
    // black holes at joints. The top face exposes the narrow mortar seam.
    slab(section,a,b,r0,r1,0,y1-.045,mortar,true)
    const tone=(i*17+j*29+k*13+(i>>2)*3)%stoneTop.length
    slab(section,a+notch,b-notch,r0-.012,r1-.012,y1-.045,y1,stoneTop[tone],true)
    const z=(t,r,y)=>{const [x,z]=terracePoint(section,t,r);return [x,y,z]}
    // Upward-facing normals are handled by double-sided material; this
    // thin plane slightly in front of the mortar adds natural block tones.
    face([z(a+notch,r0-.008,y0+.012),z(b-notch,r0-.008,y0+.012),
          z(b-notch,r0-.008,y1-.045),z(a+notch,r0-.008,y1-.045)],stoneFace[(tone+j)%stoneFace.length])
   }
  }
  // Close the high back with grey stone masonry, all the way to ground.
  // This is the visible retaining wall of the uppermost terrace.
  for(let i=0;i<n;i++){
   const a=i/n,b=(i+1)/n,r=firstRadius+rows*depth
   slab(section,a,b,r-.025,r,0,rows*rise-.045,stoneFace[(i+k)%stoneFace.length],true)
  }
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
 const entrance=stadiumEntrance(layout)
 for(const [x,z] of [entrance.left,entrance.right])collision.box(x,1.35,z,1.02,2.8,1.02,entrance.angle)
 for(const {hinge,end} of entrance.leaves){
  const [x,z]=mixPoint(hinge,end,.5)
  collision.box(x,1.04,z,.085,1.9,dist(hinge,end),edgeAngle(hinge,end))
 }
 const {depth,rise,rows}=terraceSpec
 for(const {a,b} of terraceFootprints()){
  const [x,z]=mixPoint(a,b,.5);collision.box(x,rows*rise/2,z,rows*depth,rows*rise,dist(a,b)+.025,edgeAngle(a,b))
 }
}
