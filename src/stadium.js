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
// Resident correction: entrance lies opposite the railway, on the east
// boundary facing the covered west gallery. OSM way 792927295 terminates
// at stadiumRoad (node 7414690836), 7.60 m from edge 3; project the mapped
// endpoint onto that boundary. Gate dimensions and exact architecture
// remain provisional, not a survey.
export const stadiumGate=[-312.2352373770354,-463.09147161544456]
const stadiumGateEdge=3
const stadiumGateWidth=7
const entranceApproach=dist(stadiumRoad,stadiumGate)
function entranceApronHalfWidth(along){
 // Resident describes a junction/entrance: flare the illustrative paved
 // threshold outside the gate, taper to the existing 4m modeled street,
 // and do not add a new public-road leg to the mapped network.
 if(along>=0)return 2.85
 const t=Math.max(0,Math.min(1,1+along/entranceApproach))
 return 2+(2.85-2)*t+.95*Math.sin(Math.PI*t)
}

export function stadiumBoundarySegments(layout){
 const result=[]
 for(let i=1;i<layout.boundary.length;i++){
  const a=layout.boundary[i-1],b=layout.boundary[i],l=dist(a,b)
  if(i!==stadiumGateEdge){result.push({a,b});continue}
  const t=((stadiumGate[0]-a[0])*(b[0]-a[0])+(stadiumGate[1]-a[1])*(b[1]-a[1]))/l**2
  result.push({a,b:mixPoint(a,b,t-stadiumGateWidth/(2*l))},{a:mixPoint(a,b,t+stadiumGateWidth/(2*l)),b})
 }
 return result
}
function mixPoint(a,b,t){return a.map((v,i)=>v+(b[i]-v)*t)}
function edgeAngle(a,b){return Math.atan2(b[0]-a[0],b[1]-a[1])}
export function stadiumEntrance(layout){
 const border=stadiumBoundarySegments(layout),left=border[stadiumGateEdge-1].b,right=border[stadiumGateEdge].a
 const center=mixPoint(left,right,.5),angle=edgeAngle(left,right)
 const inward=[-Math.cos(angle),Math.sin(angle)],across=[Math.sin(angle),Math.cos(angle)]
 const point=(u,v)=>center.map((x,i)=>x+u*across[i]+v*inward[i])
 const leaves=[-1,1].map(side=>{
  const hinge=point(side*stadiumGateWidth/2,.42),end=point(side*stadiumGateWidth/2,3.32)
  return {side,hinge,end}
 })
 return {center,left,right,angle,inward,across,point,leaves}
}
// Open stone bleachers visually follow the running oval. The supplied
// photo and linked public short show curved tiers, grey block-jointed
// treads and risers, a paved concourse, plus a separate covered gallery.
// Positions, count and dimensions are visual estimates, not a survey.
export const terraceSpec=Object.freeze({firstRadius:58.8,depth:1.0,rise:.36,rows:6})
// A real stadium entrance needs access through the seating ring too.
// Open the game terraces in line with the resident-confirmed east gate;
// the exact width/stair arrangement is a provisional circulation detail.
const gateLocalU=(stadiumGate[0]-stadiumCenter[0])*c-(stadiumGate[1]-stadiumCenter[1])*s
const gateLocalV=(stadiumGate[0]-stadiumCenter[0])*s+(stadiumGate[1]-stadiumCenter[1])*c
const entryGapHalf=3.85
const terraceSections=[
 {type:'east',a:-halfStraight,b:gateLocalV-entryGapHalf},
 {type:'east',a:gateLocalV+entryGapHalf,b:halfStraight},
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
 return !(u<0&&v>-27&&v<16)&&!(u>0&&Math.abs(v-gateLocalV)<entryGapHalf-padding)&&r>=terraceSpec.firstRadius-padding&&r<=terraceSpec.firstRadius+terraceSpec.depth*terraceSpec.rows+padding
}
// The hardscape includes the track, complete paved concourse, stone tiers and
// the apron in front of the covered west stand. Do not render historical
// canopy detections on these later constructed surfaces.
export function onStadiumHardscape(p,padding=0){
 const dx=p[0]-stadiumCenter[0],dz=p[1]-stadiumCenter[1],u=dx*c-dz*s,v=dx*s+dz*c
 const r=Math.hypot(u,Math.max(0,Math.abs(v)-halfStraight))
 // Hide historical canopy crossing the gate apron; surrounding source-
 // derived trees behind seating and outside the approach remain.
 const gdx=p[0]-stadiumGate[0],gdz=p[1]-stadiumGate[1],aLen=dist(stadiumGate,stadiumRoad)
 const ix=(stadiumGate[0]-stadiumRoad[0])/aLen,iz=(stadiumGate[1]-stadiumRoad[1])/aLen
 const along=gdx*ix+gdz*iz,across=gdx*iz-gdz*ix
 const entryApron=along>=-aLen-.12-padding&&along<=4.6+padding&&Math.abs(across)<=entranceApronHalfWidth(along)+padding
 return entryApron || (u>=terraceSpec.firstRadius-padding&&u<=gateLocalU+padding&&Math.abs(v-gateLocalV)<=entryGapHalf+padding) || r<=terraceSpec.firstRadius+padding || onStadiumTerrace(p,padding) ||
    (u>=-77.6-padding&&u<=-58+padding&&v>=-27-padding&&v<=16+padding)
}
// Public stadium short shows high masts on both sides of the oval, with
// maintenance ladders, platforms and multiple horizontal light banks.
// Representative four locations in the concourse; count/position/height
// are deliberately approximate until a surveyed lighting plan exists.
export const floodlightPositions=Object.freeze([-1,1].flatMap(side=>[-33,33].map(v=>Object.freeze({u:side*53,v,side,height:19.5}))))
// The resident identifies a basketball court to the left (south) entering
// from the east gate. Honda's 2018–19 report independently names basketball;
// a public 10m Sentinel crop supports reddish southern infield hardscape but
// cannot resolve court lines. This is an illustrative crosswise full court
// on that apron, not measured geometry or imagery-derived dimensions.
export const basketballCourtSpec=Object.freeze({u:0,v:63,length:28,width:15})
export function basketballCourtCorners(padding=0){
 const {u,v,length,width}=basketballCourtSpec,l=length/2+padding,w=width/2+padding
 return [[u-l,v-w],[u+l,v-w],[u+l,v+w],[u-l,v+w]].map(p=>stadiumPoint(...p))
}
function shape(ring){return new T.Shape(ring.map(([x,z])=>new T.Vector2(x,-z)))}
// The 2023 modeled adjacent canopy/roof record projects directly across
// the track-facing half of the west gallery. The 2024 completion images
// show an unobstructed red-seated frontage rather than a separate closed
// building. Retain its source polygon for review but don't extrude the
// obsolete/ambiguous detection as a free-standing house or blocker.
export const stadiumReviewOnlyBuildings=Object.freeze(['overture:c8790b6a-e4ef-43a2-8703-a7e5dd704a18'])
const white=0xf2eee5,orange=0xc77142,red=0xa84736,green=0x397b46,roof=0x747d80
export function stadiumLandmark(scene,layout){
 const group=new T.Group(),pieces=new Map(),netLines=[]
 group.name='Sir M. Visvesvaraya District Stadium'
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
 // The public stills show broad grey paved circulation between the track
 // and open seating, including the gap across the covered stand's frontage.
 surface(trackRing(terraceSpec.firstRadius),.056,0xb0afa5,[trackRing(outer)])
 // Continuous paved pedestrian opening between the gate and the apron.
 // End at the existing perimeter walk, not on the running lanes.
 surface([stadiumPoint(terraceSpec.firstRadius-.2,gateLocalV-entryGapHalf),
          stadiumPoint(gateLocalU-.3,gateLocalV-entryGapHalf),
          stadiumPoint(gateLocalU-.3,gateLocalV+entryGapHalf),
          stadiumPoint(terraceSpec.firstRadius-.2,gateLocalV+entryGapHalf)],.059,0xb0afa5)
 surface(trackRing(outer),.065,0xb9503c,[trackRing(inner)])
 surface(trackRing(inner),.075,0x7b9053)
 // A continuous drainage edge is confirmed in the district completion
 // report. The exact grate dimensions are not documented.
 path(trackRing(inner-.18),.16,0x8b8b7d,true,.086)
 path(trackRing(outer+.16),.16,0x777c75,true,.068)
 // Light slab divisions on the large apron. Thin joints avoid raised curbs
 // or loose geometry on the circulation surface; no photographed texture.
 for(const section of terraceSections){
  const n=Math.ceil(terraceLength(section,(outer+terraceSpec.firstRadius)/2)/2.2)
  for(let k=0;k<n;k++)line(terracePoint(section,k/n,outer+.3),terracePoint(section,k/n,terraceSpec.firstRadius),.025,0x97998f,.061)
 }
 for(const r of [outer+2.4,outer+4.8,outer+7.2])path(trackRing(r),.026,0x97998f,true,.061)
 surface([stadiumPoint(-64,-27),stadiumPoint(-58,-27),stadiumPoint(-58,16),stadiumPoint(-64,16)],.057,0xb0afa5)
 // Unlike a thin ellipse, the oval has two exactly straight sections and
 // semicircular bends; preserve the characteristic track layout.
 for(let i=0;i<=lanes;i++)path(trackRing(inner+i*lane),.115,white,true,.13)
 // Football pitch is confirmed by district records. Markings are inferred
 // standard-style dimensions, not measured field dimensions.
 const pitch=([u,v])=>stadiumPoint(u,v)
 const rect=(u1,v1,u2,v2)=>[[u1,v1],[u2,v1],[u2,v2],[u1,v2]].map(pitch)
 for(let i=0;i<10;i++)surface(rect(-32,-50+i*10,32,-40+i*10),.14,i%2?0x7e9455:0x7b9053)
 path(rect(-32,-50,32,50),.12,white,true,.205)
 line(pitch([-32,0]),pitch([32,0]),.12,white,.205)
 const circle=Array.from({length:64},(_,i)=>pitch([9.15*Math.cos(i*Math.PI/32),9.15*Math.sin(i*Math.PI/32)]));path(circle,.12,white,true,.205)
 for(const sign of [-1,1]){
  path(rect(-20.16,sign*50,20.16,sign*33.5),.12,white,true,.205)
  path(rect(-9.16,sign*50,9.16,sign*44.5),.12,white,true,.205)
  for(const u of [-3.66,3.66])part(u,1.22,sign*50,.12,2.44,.12,white)
  part(0,2.44,sign*50,7.44,.12,.12,white)
  // Simple open goal frames with fine netting, rather than solid backs.
  // Football pitch documented; these are generic regulation-style goals.
  const net=netLines
  const netPoint=(u,y,v)=>{const [x,z]=stadiumPoint(u,v);return [x,y,z]}
  const edge=(a,b)=>net.push(...netPoint(...a),...netPoint(...b))
  for(const u of [-3.66,3.66]){
   part(u,1.22,sign*51.7,.07,2.44,.07,white)
   part(u,2.44,sign*50.85,.07,.07,1.7,white)
   for(let y=.15;y<2.44;y+=.22)edge([u,y,sign*50],[u,y,sign*51.7])
   for(let depth=.22;depth<1.7;depth+=.22)edge([u,.06,sign*(50+depth)],[u,2.44,sign*(50+depth)])
  }
  for(let u=-3.66;u<=3.66;u+=.25){
   edge([u,.075,sign*51.7],[u,2.44,sign*51.7])
   edge([u,2.44,sign*50],[u,2.44,sign*51.7])
  }
  for(let y=.075;y<=2.44;y+=.22)edge([-3.66,y,sign*51.7],[3.66,y,sign*51.7])
  for(let depth=.22;depth<1.7;depth+=.22)edge([-3.66,2.44,sign*(50+depth)],[3.66,2.44,sign*(50+depth)])
  part(0,.16,sign*41,.24,.008,.24,white)
 }
 // Approximate reddish hardscape visible in the open southern infield.
 // The court is left of the corrected east gate and separated from the
 // football goal and track; model only the independently documented sport.
 const apronV=52,arcA=Math.asin((apronV-halfStraight)/(inner-.17))
 const southApron=Array.from({length:61},(_,i)=>{
  const a=arcA+(Math.PI-2*arcA)*i/60
  return pitch([(inner-.17)*Math.cos(a),halfStraight+(inner-.17)*Math.sin(a)])
 })
 surface(southApron,.082,0xb26e56)
 const {u:cu,v:cv,length:cl,width:cw}=basketballCourtSpec,L=cl/2,W=cw/2
 const courtPoint=([u,v])=>pitch([cu+u,cv+v])
 const courtRect=(u1,v1,u2,v2)=>[[u1,v1],[u2,v1],[u2,v2],[u1,v2]].map(courtPoint)
 // Muted red court surface with white lines. Standard-style dimensions
 // are used solely to visualize the court; surface finish, dimensions
 // and line positions are explicitly unverified.
 surface(basketballCourtCorners(.28),.095,0xa65b49)
 path(courtRect(-L,-W,L,W),.075,white,true,.103)
 line(courtPoint([0,-W]),courtPoint([0,W]),.075,white,.103)
 const courtCircle=(u,v,r,a,b,n=40)=>Array.from({length:n+1},(_,i)=>{const q=a+(b-a)*i/n;return courtPoint([u+r*Math.cos(q),v+r*Math.sin(q)])})
 path(courtCircle(0,0,1.8,0,Math.PI*2),.075,white,false,.103)
 for(const side of [-1,1]){
  path(courtRect(side*L,-2.45,side*(L-5.8),2.45),.075,white,true,.103)
  const free=side*(L-5.8)
  path(courtCircle(free,0,1.8,side===1?Math.PI/2:-Math.PI/2,side===1?Math.PI*1.5:Math.PI/2),.075,white,false,.103)
  const hoop=side*(L-1.6),r3=6.55
  // Continuous three-point arc clipped within side boundary.
  const theta=Math.acos(.95/r3),arc=side===1?courtCircle(hoop,0,r3,theta,Math.PI*2-theta):courtCircle(hoop,0,r3,-Math.PI+theta,Math.PI-theta)
  path(arc,.075,white,false,.103)
  for(const sign of [-1,1])line(courtPoint([side*L,sign*r3*Math.sin(theta)]),courtPoint([hoop+side*.95,sign*r3*Math.sin(theta)]),.075,white,.103)
  // Generic practice-style goal posts, straight boom, open backboard
  // and fine net lines (no unverified logos or permanent structures).
  const pole=cu+side*(L+.95),board=cu+side*(L-1.12),rimU=cu+hoop
  part(pole,1.78,cv,.15,3.50,.15,0x616865)
  part((pole+board)/2,3.39,cv,Math.abs(pole-board),.12,.12,0x616865)
  part(board,3.56,cv,.09,1.06,1.8,white)
  const faceU=board-side*.052
  for(const sign of [-1,1])part(faceU,3.56,cv+sign*.29,.014,.45,.04,0x737d7c)
  for(const y of [3.335,3.785])part(faceU,y,cv,.014,.04,.58,0x737d7c)
  const [x,z]=stadiumPoint(rimU,cv),ring=new T.TorusGeometry(.225,.025,8,24)
  ring.rotateX(Math.PI/2);ring.translate(x,3.13,z);add(ring,orange)
  const net=netLines
  for(let i=0;i<12;i++){
   let a=i*Math.PI/6,b=(i+.5)*Math.PI/6
   net.push(x+.225*Math.cos(a),3.105,z+.225*Math.sin(a),x+.14*Math.cos(b),2.74,z+.14*Math.sin(b))
   net.push(x+.225*Math.cos(a),3.105,z+.225*Math.sin(a),x+.14*Math.cos(b-Math.PI/6),2.74,z+.14*Math.sin(b-Math.PI/6))
  }
 }
 group.add(new T.LineSegments(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(netLines,3)),new T.LineBasicMaterial({color:0xd8d8cc,transparent:true,opacity:.65})))
 // The green fence seen in the video has closely spaced mesh diamonds
 // and regular vertical posts, not tall diagonal bars. Line geometry is
 // batched and adds no textured assets.
 const fence=trackRing(outer+1.5,88),fenceT=[]
 for(let i=0;i<fence.length;i++){
  const a=fence[i],b=fence[(i+1)%fence.length],l=dist(a,b);if(l<.01)continue
  const mid=mixPoint(a,b,.5),u=(mid[0]-stadiumCenter[0])*c-(mid[1]-stadiumCenter[1])*s
  const v=(mid[0]-stadiumCenter[0])*s+(mid[1]-stadiumCenter[1])*c
  if(u<0&&Math.abs(v-4)<3)continue
  const post=new T.BoxGeometry(.075,1.3,.075);post.translate(a[0],.705,a[1]);add(post,0x34895c)
  const point=(x,y)=>{const p=mixPoint(a,b,x/l);return [p[0],y,p[1]]}
  for(const y of [.15,1.32])fenceT.push(...point(0,y),...point(l,y))
  // Two clipped families of 45-degree diagonal wires create diamond cells.
  const h=1.17,spacing=.22
  for(const dir of [-1,1])for(let k=-h;k<=l+h;k+=spacing){
   const lo=Math.max(0,dir===1?-k:k-l),hi=Math.min(h,dir===1?l-k:k)
   if(hi>lo)fenceT.push(...point(k+dir*lo,.15+lo),...point(k+dir*hi,.15+hi))
  }
 }
 const fg=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(fenceT,3))
 group.add(new T.LineSegments(fg,new T.LineBasicMaterial({color:0x328556,transparent:true,opacity:.6})))
 // Tall stadium lights: galvanised tapered mast, ladder rungs, grated
 // maintenance basket, and two banks of fixtures angled toward the pitch.
 const steel=0x96988d,darkSteel=0x616865
 for(const {u,v,side,height:h} of floodlightPositions){
  part(u,.14,v,1.05,.28,1.05,0xa9a89d)
  const [x,z]=stadiumPoint(u,v),g=new T.CylinderGeometry(.11,.24,h,10)
  g.translate(x,h/2+.28,z);add(g,steel)
  const ladderU=u+side*.32
  for(const d of [-.20,.20])part(ladderU,h/2+.28,v+d,.042,h,.042,darkSteel)
  for(let y=.65;y<h-.3;y+=.39)part(ladderU,y,v,.055,.042,.41,darkSteel)
  const deckU=u-side*.62,deckY=h-1.1
  for(let d=-1.6;d<=1.6;d+=.22)part(deckU,deckY,v+d,1.34,.055,.04,darkSteel)
  for(const d of [-.65,.65])part(deckU+d,deckY,v,.09,.09,3.45,darkSteel)
  for(const d of [-1.68,1.68]){
   part(deckU,deckY+.06,v+d,1.34,.075,.07,darkSteel)
   for(const t of [-.65,.65])part(deckU+t,deckY+.5,v+d,.045,1,.045,darkSteel)
  }
  for(const d of [-.65,.65])part(deckU+d,deckY+.98,v,.045,.045,3.45,darkSteel)
  for(const row of [h-.20,h+.67]){
   part(u,row,v,.12,.12,3.4,darkSteel)
   for(let f=-1.26;f<=1.27;f+=.84){
    part(u-side*.12,row,v+f,.22,.45,.63,0xb3b2a0,.12*side)
    part(u-side*.245,row,v+f,.035,.34,.52,0xdfdfcd,.12*side)
   }
  }
 }
 // Exact mapped perimeter, resident-confirmed east entry side and unverified styling.
 const masonry=0x979b94,cap=0xb2b2a7
 function worldBox(x,y,z,w,h,l,color,r=0,cast=true){
  const g=new T.BoxGeometry(w,h,l);g.rotateY(r);g.translate(x,y,z);add(g,color,cast)
 }
 const border=stadiumBoundarySegments(layout)
 for(const {a,b} of border){
  const [x,z]=mixPoint(a,b,.5),l=dist(a,b),r=edgeAngle(a,b)
  worldBox(x,.87,z,.40,1.74,l,masonry,r)
  worldBox(x,.11,z,.45,.22,l,0x777d75,r)
  worldBox(x,1.77,z,.48,.13,l+.03,cap,r)
  // Original generic block masonry, drawn as a low-cost batch of mortar
  // seams; this illustrates an enclosed plot without copying a map image.
  const mortarLines=[],norm=[Math.cos(r),-Math.sin(r)]
  const wallPoint=(t,y,side)=>{const p=mixPoint(a,b,t/l);return [p[0]+side*.203*norm[0],y,p[1]+side*.203*norm[1]]}
  for(const side of [-1,1]){
   for(let row=0;row<5;row++){
    const bottom=.23+row*.29,top=bottom+.29
    mortarLines.push(...wallPoint(0,bottom,side),...wallPoint(l,bottom,side))
    for(let t=.60+(row%2)*.60;t<l;t+=1.20)mortarLines.push(...wallPoint(t,bottom,side),...wallPoint(t,top,side))
   }
  }
  group.add(new T.LineSegments(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(mortarLines,3)),new T.LineBasicMaterial({color:0x626862,transparent:true,opacity:.45})))
 }
 // The actual entrance architecture is unverified; no invented arch,
 // lettering, crest or gatehouse. Keep the approximate mapped-wall break
 // and open a modest working gate with an evidently passable entry apron.
 const entry=stadiumEntrance(layout),{left,right,angle:r,point:entryPoint}=entry
 const iron=0x41554e,ironEdge=0x657269
 // Flush paver-like apron from shoulder to inside. The 2017 stadium report
 // confirms paver work on site (not specifically at its entrance). This
 // threshold is illustrative; do not alter the mapped road alignment.
 // Connect the mapped road terminus to the inner threshold; do not
 // extend the apron through the adjacent stone seating or invent a road.
 const approachLength=dist(stadiumRoad,stadiumGate)
 const apronStart=-approachLength-.12,apronEnd=4.6
 for(let j=0;j<15;j++){
  const a=apronStart+(apronEnd-apronStart)*j/15,b=apronStart+(apronEnd-apronStart)*(j+1)/15-.012
  const aw=entranceApronHalfWidth(a),bw=entranceApronHalfWidth(b)
  for(let i=0;i<8;i++){
   const f=-1+i/4,ff=f+1/4
   surface([entryPoint(f*aw,a),entryPoint(ff*aw-.013,a),entryPoint(ff*bw-.013,b),entryPoint(f*bw,b)],.045,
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
 const stoneTop=[0xa3a5a3,0x9da29f,0x959d9c,0xa7aaaa,0x969e9e],
       stoneFace=[0x777e7c,0x818783,0x737d7c,0x878b87], mortar=0x6f7775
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
 // Gallery aligned to accepted west stand footprint. Photo page 62 of
 // the 2024 district booklet shows an upper deck, ground-level stepped
 // seating divided by central stairs and two raised VIP balconies, with
 // the orange/white/green band at BALCONY level, not at the roof edge.
 // All heights/widths and individual door locations below are estimates.
 const mid=-6,front=-63.4,rear=-77.1,z0=-25.9,z1=13.9,length=z1-z0
 const grey=0xa6aca7,rail=0x3f4746,glass=0x6b797b,roofEdge=0x596d80
 // Low plinth and continuous rear wall; keep the seating frontage open.
 part((front+rear)/2,.17,mid,front-rear,.34,length,grey)
 part(rear,3.1,mid,.46,5.88,length,white)
 // Upper floor slab and thin tricolour fascia. Actual photo shows stairs
 // at both ends and a mostly white wall just below the fascia.
 const deckY=4.35
 part(-70.30,deckY,mid,14.30,.33,length+.35,white)
 for(const [height,color] of [[4.5,green],[4.73,white],[4.97,orange]])
  part(front+.32,height,mid,.17,.23,length+.55,color)
 // Lower red-painted stepped seating flanks the centre opening. Red
 // terraces are integrated masonry rather than loose seats. Preserve
 // the photographer's long white wall, balcony panels and black rails.
 const lowerTiers=5,lowerWidth=.97,lowerRise=.31
 for(const side of [-1,1]){
  const vc=mid+side*11.2,span=16.7
  for(let j=0;j<lowerTiers;j++){
   const u=front-.52-j*lowerWidth,y=.34+(j+1)*lowerRise
   part(u,y/2,vc,lowerWidth+.02,y,span,red)
   part(u+.42,y+.015,vc,.12,.04,span,0xb76148)
  }
  // Lower tier white back wall under this balcony; discrete dark
  // doorway recesses are illustrative and remain inside the envelope.
  part(-70.62,2.74,vc,.22,2.90,span,white)
  const vipV=mid+side*6.7
  part(-67.4,2.38,vipV,5.7,.27,7.8,white)
  part(-64.63,2.72,vipV,.19,.55,7.8,white)
  for(let d=-3.7;d<=3.7;d+=.32)part(-64.63,3.20,vipV+d,.045,.52,.04,rail)
  part(-64.63,3.48,vipV,.06,.055,7.9,rail)
  part(-67.4,3.68,vipV,5.7,.11,8.0,0x464b4a)
  for(const d of [-3.74,3.74])part(-64.65,3.5,vipV+d,.07,1.45,.07,rail)
 }
 // Central entrance to gallery (photo evidence, not stadium road gate).
 part(-72.5,1.4,mid,.12,2.58,3.1,0x525b59)
 part(-72.42,1.4,mid,.14,2.64,.12,white)
 // Pair of stairs rise alongside the centre passage to the two balconies.
 function stair(baseU,v,w,steps,tread,rise,color,orientation=-1,baseY=.34){
  for(let j=0;j<steps;j++){
   const u=baseU+orientation*(j+.5)*tread,y=baseY+(j+1)*rise
   part(u,(baseY+y)/2,v,tread+.015,y-baseY,w,color)
   part(u-orientation*tread*.42,y+.016,v,.08,.032,w,0xd4d3c8)
  }
  for(const dv of [-w*.46,w*.46]){
   for(let j=0;j<=steps;j+=2){
    const y=baseY+Math.min(j+1,steps)*rise+.48,u=baseU+orientation*j*tread
    part(u,y,v+dv,.06,.96,.06,rail)
   }
   part(baseU+orientation*steps*tread/2,baseY+steps*rise/2+.94,v+dv,Math.hypot(steps*tread,steps*rise),.055,.055,rail,Math.atan2(steps*rise,orientation*steps*tread))
  }
 }
 for(const v of [mid-2.45,mid+2.45])stair(-63.4,v,1.45,11,.58,.183,white)
 // Outer stair flights give the raised upper deck a plausible structure
 // without projecting beyond the mapped stand footprint.
 for(const v of [z0+1.05,z1-1.05])stair(-63.45,v,1.65,20,.55,.20,white)
 // Upper tier: red seats running from the walkway toward the rear white
 // wall. The upper photo shows clerestory strip and rectangular openings.
 const upperBase=deckY+.165
 for(let j=0;j<6;j++){
  const y=upperBase+(j+1)*.38,u=-68.2-j*1.05
  // continuous tier except side stairs and central circulation opening
  for(const v of [mid-9.3,mid+9.3])part(u,(upperBase+y)/2,v,1.07,y-upperBase,15.35,red)
 }
 part(-77.0,7.04,mid,.42,5.31,length,white)
 // Thin dark openings in upper rear wall, visible under the roof.
 for(let v=z0+2.4;v<z1-1;v+=4.35){
  part(-76.76,8.40,v,.10,.63,3.8,glass)
  for(const d of [-1.2,0,1.2])part(-76.70,8.40,v+d,.055,.67,.055,white)
 }
 for(const v of [mid-3.3,mid+6.2])part(-76.75,5.85,v,.10,2.35,1.10,0x5b6463)
 // Front upper-deck balustrade and exposed orange Y-shaped column heads.
 const colPositions=[z0+1.2,z0+7.6,z0+14,z0+20.4,z0+26.8,z0+33.2,z1-1.2]
 for(let v=z0+.12;v<z1;v+=.42)part(front+.37,5.25,v,.045,.88,.045,rail)
 part(front+.37,5.68,mid,.06,.07,length,rail)
 // Roof slopes up toward the field side, over the complete gallery.
 // Long thin ribs and steel purlins reproduce the visible underside.
 const roofY=u=>9.27+(u+70.2)*.088,roll=Math.atan(.088),roofW=14.75
 part(-70.2,roofY(-70.2),mid,roofW,.18,length+.5,roof,roll)
 for(let u=-77.2;u<=-63.1;u+=.33)part(u,roofY(u)+.105,mid,.09,.07,length+.5,roofEdge,roll)
 for(const u of [-77.52,-62.88])part(u,roofY(u),mid,.16,.21,length+.55,roofEdge)
 for(const v of colPositions){
  const top=roofY(-64.2)-.25
  part(-64.0,upperBase+.43,v,.62,.86,.62,green)
  part(-64.0,(upperBase+.86+top-1.15)/2,v,.43,top-1.15-upperBase-.86,.43,white)
  // Accent braces with upper ends meeting underside near the column.
  part(-64.57,top-.57,v,.19,1.57,.24,orange,.67)
  part(-63.46,top-.57,v,.19,1.57,.24,orange,-.67)
  part(-70.2,roofY(-70.2)-.23,v,roofW,.20,.17,0x444e50,roll)
 }
 for(let u=-76.8;u<=-63.3;u+=2.3)part(u,roofY(u)-.33,mid,.16,.17,length,0x414949)
  // Preserve other accepted mapped footprints, using only available estimated
 // heights. Two candidate footprints with unknown heights remain unrendered.
 for(const b of layout.buildings){
  if(b.id==='overture:c82367ab-3701-404a-bab9-bbad686a4501'||stadiumReviewOnlyBuildings.includes(b.id)||b.height.height_m==null)continue
  const h=b.height.height_m
  const g=new T.ExtrudeGeometry(shape(b.ring.slice(0,-1)),{depth:h,bevelEnabled:false})
  g.rotateX(-Math.PI/2);add(g,0xe3dacf)
  surface(b.ring.slice(0,-1),h+.08,0xbeb9ad)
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
 for(const b of layout.buildings)if(b.height.height_m!=null&&!stadiumReviewOnlyBuildings.includes(b.id))collision.outline(b.ring)
 for(const {a,b} of stadiumBoundarySegments(layout)){
  const [x,z]=mixPoint(a,b,.5);collision.box(x,.87,z,.4,1.74,dist(a,b),edgeAngle(a,b))
 }
 const entrance=stadiumEntrance(layout)
 for(const [x,z] of [entrance.left,entrance.right])collision.box(x,1.35,z,1.02,2.8,1.02,entrance.angle)
 for(const {hinge,end} of entrance.leaves){
  const [x,z]=mixPoint(hinge,end,.5)
  collision.box(x,1.04,z,.085,1.9,dist(hinge,end),edgeAngle(hinge,end))
 }
 const {u:cu,v:cv,length:cl}=basketballCourtSpec
 for(const side of [-1,1]){
  const [x,z]=stadiumPoint(cu+side*(cl/2+.95),cv)
  collision.box(x,1.78,z,.22,3.5,.22,stadiumYaw)
 }
 for(const {u,v,height} of floodlightPositions){
  const [x,z]=stadiumPoint(u,v);collision.box(x,height/2,z,1.05,height,1.05,stadiumYaw)
 }
 const {depth,rise,rows}=terraceSpec
 for(const {a,b} of terraceFootprints()){
  const [x,z]=mixPoint(a,b,.5);collision.box(x,rows*rise/2,z,rows*depth,rows*rise,dist(a,b)+.025,edgeAngle(a,b))
 }
}
