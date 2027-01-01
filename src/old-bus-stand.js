import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {grade} from './antaragange.js'
import {gap,nearby,dist} from './roads.js'
import {modelParts} from './model-parts.js'

// This is the private-bus / flower market behind Immaculate Heart of Mary
// Church, not the Doddapet KSRTC terminal. Yard/slots are illustrative and
// road-bounded; names, service routes, schedules and bus operators are absent.
const inside=([x,z],r)=>{let hit=false;for(let i=0,j=r.length-1;i<r.length;j=i++){
 const a=r[i],b=r[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])hit=!hit
}return hit}
const color=(n)=>new T.Color(n)
const centerOf=r=>r.reduce((p,q)=>[p[0]+q[0]/r.length,p[1]+q[1]/r.length],[0,0])
const roadClear=(p,pad=.10)=>nearby(p).every(s=>gap(p,s)>s.w/2+pad)
export const oldStandBuildings=data=>data?[[data.shelter.sourceId,4.26,[data.shelter.ring]]]:[]
export const oldStandReserved=(x,z,data)=>!!data&&inside([x,z],data.yard)
export const oldStandCanopyClear=data=>p=>!data||!inside(p,data.yard)
const rnd=(i,j=0)=>{const q=Math.sin(i*135.71+j*53.12)*32677.33;return q-Math.floor(q)}
function court(ring){
 const vertices=[],colors=[]
 const groups=T.ShapeUtils.triangulateShape(ring.map(p=>new T.Vector2(...p)),[])
 function tri(a,b,c,k=0){
  const ab=dist(a,b),bc=dist(b,c),ca=dist(c,a),L=Math.max(ab,bc,ca)
  if(L>3.7&&k<16){
   const mid=(p,q)=>[(p[0]+q[0])/2,(p[1]+q[1])/2]
   if(ab===L){const p=mid(a,b);tri(a,p,c,k+1);tri(p,b,c,k+1)}
   else if(bc===L){const p=mid(b,c);tri(a,b,p,k+1);tri(a,p,c,k+1)}
   else {const p=mid(c,a);tri(a,b,p,k+1);tri(p,b,c,k+1)}
   return
  }
  if(![a,b,c].every(p=>roadClear(p)))return
  for(const p of [a,b,c]){
   const t=Math.abs(Math.sin(p[0]*.073+Math.sin(p[1]*.16))),q=color(0xab9b84).lerp(color(0xc2b49c),t)
   q.multiplyScalar(.95+.10*rnd(Math.round(p[0]*5),Math.round(p[1]*5)))
   vertices.push(p[0],grade(...p)+.039,p[1]);colors.push(q.r,q.g,q.b)
  }
 }
 for(const a of groups)tri(...a.map(i=>ring[i]))
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals()
 const m=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));m.name='Old stand weathered paved court';m.receiveShadow=true;return m
}
function extrude(m,r,y,h,c){const shape=new T.Shape(r.map(([x,z])=>new T.Vector2(x,-z)));m.add(new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false}).rotateX(-Math.PI/2).translate(0,y,0),c)}
function local(parts,p,yaw,height=grade(...p)){
 const o=parts.mesh();o.geometry.rotateY(yaw).translate(p[0],height,p[1]);return o.geometry
}
function merged(items,name){const geom=mergeGeometries(items);items.forEach(g=>g.dispose());const m=new T.Mesh(geom,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));m.name=name;m.receiveShadow=m.castShadow=true;return m}
// Full-size private coach silhouette, anonymous patterned paint, window
// frames, curtains, luggage rail/ladder, doors, mirrors, tyres and hubs.
// Work in model local metres; no network textures or proprietary livery.
const busColors=[[0xd4d2bd,0x203b4a,0xdb4935],[0xece2c7,0x296a6f,0xc39b35],[0xd7d7cf,0x303841,0xbd3d29],[0xe8e4d3,0x3b608e,0xd5ae4d],[0xc9c8b7,0x395b4a,0xe5a330],[0xd9c5ac,0x543c54,0xe4c749],[0xe4d6ae,0x30556c,0xc64f44]]
function poly(m,ps,c){const g=new T.BufferGeometry();const a=[];for(let i=1;i<ps.length-1;i++)a.push(...ps[0],...ps[i],...ps[i+1]);g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.computeVertexNormals();m.add(g,c)}
function coach(s,i){
 const m=modelParts(),{box,rod}=m,L=s.length-.22,W=2.42,[paint,top,accent]=busColors[i%busColors.length],A=L*.5,black=0x252525,glass=0x344c50,frame=0x191c20,silver=0xbebdb0
 const hullPoints=[[-W/2,-A+.3],[-W/2+.19,-A],[W/2-.19,-A],[W/2,-A+.3],[W/2,A-.3],[W/2-.19,A],[-W/2+.19,A],[-W/2,A-.3]]
 // A continuous chamfered body prevents blocky bus front/rear corners.
 extrude(m,hullPoints,.44,1.23,paint);extrude(m,hullPoints,1.67,1.63,top)
 const roof=hullPoints.map(([x,z])=>[x*.95,z*.985]);extrude(m,roof,3.30,.22,paint)
 box(0,.43,0,2.34,.16,L-.30,black)
 for(const side of [-1,1]){
  let x=side*W/2
  // Glass area divided into long narrow window bays; door near the front.
  const windows=Math.max(5,Math.floor(L/.98)-1),low=-A+.43,span=L-1.37,step=span/windows
  for(let k=0;k<windows;k++){
   const z=low+step*(k+.5)
   box(x+side*.004,2.46,z,.025,1.02,step-.065,glass)
   box(x+side*.018,2.46,z-step/2+.025,.035,1.05,.035,frame)
   box(x+side*.019,2.81,z,.035,.16,step-.08,0x6a8272)
   for(let u=0;u<3;u++)box(x+side*.014,2.68,z-(step-.11)*.3+u*(step-.11)*.27,.024,.26,.018,0x879584)
  }
  box(x+side*.018,1.83,0,.031,.07,L-.50,frame)
  box(x+side*.019,1.35,0,.029,.16,L-.45,accent)
  // Geometric chevron stripes, no copied operator graphics.
  for(const j of [-1,1])poly(m,[[x+side*.024,.86,j*A*.90],[x+side*.024,1.10,j*A*.34],[x+side*.024,1.50,j*A*.72],[x+side*.024,1.35,j*A*.95]],accent)
  for(const z of [-A+2.1,A-2.1]){
   rod([x-side*.10,.49,z],[x+side*.035,.49,z],.48,black,.48,12)
   rod([x+side*.042,.49,z],[x+side*.056,.49,z],.29,silver,.29,10)
   rod([x+side*.058,.49,z],[x+side*.065,.49,z],.105,0x4d4f51,.105,8)
  }
  // Narrow vertical luggage ladder at rear and mirrors tucked in width.
  if(side===-1){
   const z=-A+.77
   for(const v of [-.18,.18])rod([x+side*.025,1.05,z+v],[x+side*.025,3.53,z+v],.025,0x4a4c47,.025,6)
   for(let j=0;j<8;j++)rod([x+side*.045,1.17+j*.31,z-.18],[x+side*.045,1.17+j*.31,z+.18],.02,0x4a4c47,.02,6)
   const q=A-1.0
   box(x+side*.025,1.85,q,.035,2.16,.70,frame)
   box(x+side*.049,2.45,q,.039,1.03,.54,glass)
   box(x+side*.042,1.37,q,.035,.94,.54,paint)
   box(x+side*.065,.75,q,.09,.08,.69,black)
  }
  rod([x-side*.035,2.55,A-.36],[x+side*.10,2.56,A-.10],.026,black,.026,6)
  box(x+side*.092,2.57,A-.08,.105,.22,.16,0x414545)
  for(const dir of [-1,1]){
   box(side*.76,.84,dir*(A-.007),.42,.21,.045,dir===1?0xf4e6c8:0xb53b28)
   box(side*.78,1.05,dir*(A-.004),.23,.12,.045,0xc39535)
  }
 }
 for(const dir of [-1,1]){
  box(0,2.50,dir*(A-.01),1.90,1.08,.045,glass)
  box(0,2.50,dir*(A+.012),.065,1.12,.035,frame)
  box(0,3.12,dir*(A-.004),1.91,.20,.035,0xdccca6)
  box(0,.64,dir*(A+.005),2.13,.13,.041,black)
  box(0,.77,dir*(A+.019),.52,.13,.04,0xe0b94f) // anonymous yellow plate
 }
 box(0,1.16,A+.016,1.18,.28,.04,0x414443)
 for(let j=0;j<3;j++)box(0,1.10+j*.075,A+.039,1.14,.019,.018,silver)
 // Sun visor and roof rail. No protrusion beyond planned slot.
 box(0,3.19,A-.09,1.97,.08,.13,top);box(0,3.57,-A*.38,1.40,.10,L*.27,0xbebbac)
 return local(m,s.p,s.yaw)
}
const flowers=[0xefb82a,0xe99a24,0xffde5c,0xd45c35,0xf4e8c7,0xdd6392,0xe9c26d]
function flowerHeap(m,x,y,z,r,c,seed){
 // 7 low-poly clusters on each mound; many varied loose garlands read
 // as market produce without costly particles or hundreds of textures.
 for(let i=0;i<7;i++){
  const a=i*2.39,rr=i===0?0:r*.55,px=x+rr*Math.cos(a),pz=z+rr*Math.sin(a)
  const h=r*(.18+rnd(seed,i)*.19)
  const g=new T.DodecahedronGeometry(r*(.27+.17*rnd(seed,i+15)),0).scale(1,h/(r*.35),1).translate(px,y+h*.42,pz)
  m.add(g,c)
 }
}
function stall(s,i,high){
 const m=modelParts(),{box,rod}=m,W=s.width-.14,D=s.length-.15,cloth=[0x396b8c,0x427d63,0xb76643,0xccab56,0x477689][i%5],bend=(i%3)*.06
 // Low table, trays and jute sacks; backed by hanging cloth under a tarp.
 box(0,.63,-.22,W*.80,.12,D*.48,0x836a4e)
 for(const x of [-W*.35,W*.35])for(const z of [-D*.36,-D*.03])
  box(x,.31,z,.11,.62,.11,0x735d42)
 for(const x of [-W*.43,W*.43])for(const z of [-D*.42,D*.42])
  rod([x,0,z],[x,2.23-(z>0?.13:0)+bend,z],.045,0x715d46,.045,6)
 const tarp=[[-W*.49,2.27+bend,-D*.47],[W*.49,2.27+bend,-D*.47],[W*.49,2.14+bend,D*.47],[-W*.49,2.14+bend,D*.47]]
 poly(m,tarp,cloth)
 poly(m,[tarp[3],tarp[2],[W*.49,1.98+bend,D*.47],[-W*.49,1.98+bend,D*.47]],cloth)
 for(let z=0;z<2;z++)for(let x=0;x<4;x++){
  const u=(x-1.5)*W*.18,v=-.44+z*.51,r=Math.min(.22,W*.075),c=flowers[(i+x+z*3)%flowers.length]
  box(u,.72,v,r*2.06,.055,r*2.08,0x9b8361)
  if(high)flowerHeap(m,u,.76,v,r,c,20*i+x+10*z)
  else {const g=new T.IcosahedronGeometry(r,0).scale(1,.47,1).translate(u,.80,v);m.add(g,c)}
 }
 // Hanging jasmine / marigold strings, simple coloured alternating beads.
 for(let k=0;k<4;k++){
  const x=(k-1.5)*W*.23,c=flowers[(k+i+1)%flowers.length]
  rod([x,1.95+bend,-D*.30],[x,1.27+bend,-D*.30],.045,c,.036,6)
 }
 for(const x of [-W*.30,W*.30])box(x,.18,-D*.39,.43,.33,.35,0x9d8c72)
 // Anonymous waiting/vendor figure entirely within the modeled stall.
 if(i%3===0){
  const x=-W*.34,z=D*.29,shirt=[0xc3a389,0x915051,0x526a74][i%3]
  rod([x-.08,.1,z],[x-.06,.72,z],.072,0x483e36,.079,6);rod([x+.09,.1,z],[x+.08,.72,z],.072,0x483e36,.079,6)
  rod([x,.72,z],[x,1.36,z],.16,shirt,.20,8)
  const g=new T.IcosahedronGeometry(.137,1).scale(1,1.17,1).translate(x,1.52,z);m.add(g,0x9d7050)
  for(const sg of [-1,1])rod([x+sg*.17,1.32,z],[x+sg*.24,.93,z-.07],.054,0x9d7050,.057,6)
 }
 return local(m,s.p,s.yaw)
}
function shelter(record,high){
 const r=record.ring,c=centerOf(r),base=grade(...c),m=modelParts()
 // The photographed shelter is a simple slab over open bays. Candidate
 // ring is retained as roof; supports adapt to the site's source grade.
 extrude(m,r,base+3.23,.33,0xbbad98)
 for(let j=0;j<r.length;j++){
  const a=r[j],b=r[(j+1)%r.length],L=dist(a,b),n=Math.max(1,Math.ceil(L/4.8))
  for(let i=0;i<n;i++){
   const t=(i+.1)/n,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t
   const p=[x+(c[0]-x)*.019,z+(c[1]-z)*.025],h=base+3.23-grade(...p)
   m.box(p[0],grade(...p)+h/2,p[1],.24,h,.24,0x977a65)
  }
 }
 const {box,rod}=m,y=base
 // Old stand's separate rectangular clock tower: reference 2021 photo,
 // visual estimated proportions, unmeasured siting inside source shelter.
 box(c[0],y+6.21,c[1],3.58,5.33,3.35,0xd4bf8d)
 box(c[0],y+9.08,c[1],4.06,.26,3.82,0x97896f)
 box(c[0],y+9.43,c[1],4.48,.36,4.28,0xc4ad7d)
 box(c[0],y+9.67,c[1],3.63,.14,3.43,0xa38e73)
 // Four simple original square clock faces and hands; no exact clock time.
 for(const yaw of [0,Math.PI/2,Math.PI,Math.PI*1.5]){
  function face(u,dy,v,w,h,d,col){const p=new T.Vector3(u,dy,v).applyAxisAngle(new T.Vector3(0,1,0),yaw);const g=new T.BoxGeometry(w,h,d).rotateY(yaw).translate(c[0]+p.x,y+p.y,c[1]+p.z);m.add(g,col)}
  const v=1.82
  face(0,7.72,v,1.26,1.23,.09,0x464236)
  face(0,7.72,v+.053,1.11,1.09,.035,0xe6ded0)
  for(let k=0;k<12;k++){
   const a=k*Math.PI/6
   face(Math.sin(a)*.43,7.72+Math.cos(a)*.43,v+.08,.046,.063,.025,0x4b4032)
  }
  face(.03,7.91,v+.105,.043,.38,.03,0x302d29)
  face(-.13,7.73,v+.105,.27,.045,.03,0x302d29)
  for(const u of [-.54,0,.54]){
   face(u,5.62,v-.04,.20,1.46,.10,0x645f56)
   for(let j=0;j<7;j++)face(u,5.01+j*.18,v+.03,.19,.036,.02,0xd4c5a3)
   face(u,6.55,v-.02,.22,.20,.09,0x837463)
  }
 }
 // Copper-brown dome and finial silhouette from publicly observed photo.
 const profile=[[0,0],[.95,0],[.95,.13],[.83,.27],[.69,.54],[.47,.79],[.22,.97],[0,1.02]].map(([x,y])=>new T.Vector2(x,y))
 m.add(new T.LatheGeometry(profile,high?16:12).translate(c[0],y+9.76,c[1]),0xa57a5c)
 rod([c[0],y+10.72,c[1]],[c[0],y+11.27,c[1]],.065,0x725c43,.026,6)
 m.oval(c[0],y+10.83,c[1],.14,.11,.14,0xa28153)
 const mesh=m.mesh();mesh.name='Old bus stand clock tower and roof shelter';mesh.castShadow=mesh.receiveShadow=true;return mesh
}
export function oldStandLandmark(data,{high=true}={}){
 const g=new T.Group();g.name='Kolar Old Bus Stand · resident-informed private buses and flower market'
 g.add(court(data.yard),shelter(data.shelter,high))
 const buses=[],stalls=[]
 for(const [i,s] of data.slots.entries())(s.kind==='bus'?buses:stalls).push(s.kind==='bus'?coach(s,i):stall(s,i,high))
 g.add(merged(buses,'Seven anonymous private coaches · stationary scenery'),merged(stalls,'Illustrative centre and corner flower stalls'))
 return g
}
export function oldStandEntries(data,{high=true}={}){
 return data?[{key:'old-bus-stand',bounds:[Math.min(...data.yard.map(p=>p[0])),Math.max(...data.yard.map(p=>p[0])),Math.min(...data.yard.map(p=>p[1])),Math.max(...data.yard.map(p=>p[1]))],loadRadius:high?250:180,keepRadius:high?405:310,build:()=>oldStandLandmark(data,{high})}]:[]
}
export function oldStandCollisions(p,scenery,data){
 if(!data||dist(p,data.pin)>140)return
 // Parked coaches and stalls use their actual reserved oriented slots.
 for(const s of data.slots)if(s.ring.every(q=>roadClear(q,.20)))
  scenery.box(s.p[0],grade(...s.p)+(s.kind==='bus'?1.74:1.12),s.p[1],s.width,s.kind==='bus'?3.48:2.24,s.length,s.yaw)
 // Historic shelter is intentionally pedestrian-only. Conservative outline
 // blocking the auto stays inside the road-clear roof envelope.
 scenery.outline(data.shelter.ring)
}
