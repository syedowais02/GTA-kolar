import * as T from 'three'
import {modelParts} from './model-parts.js'
import {motorcycle} from './traffic.js'
import {grade} from './antaragange.js'
import {dist,gap,nearby} from './roads.js'

// The Jan 2023 panorama shows densely parked motorcycles, worn open aprons,
// overhead utility lines, and small groups of shop goods. Counts, positions,
// and texture details are scenic interpretations, not a vehicle inventory.
const roadClear=(p,pad=.65)=>nearby(p).every(s=>gap(p,s)>s.w/2+pad)
const lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
const nrm=(a,b)=>{const len=dist(a,b);return [(b[1]-a[1])/len,(a[0]-b[0])/len]}
function front(layout){
 const [a,b]=layout.jamia.ring
 const n=nrm(a,b),yaw=Math.atan2(n[0],n[1])
 return {a,b,n,yaw}
}
function worldAt(front,t,offset){
 const p=lerp(front.a,front.b,t)
 return [p[0]+front.n[0]*offset,p[1]+front.n[1]*offset]
}
export function barlineParkedBikes(layout){
 const f=front(layout),bikes=[]
 // Stay clear of the central gateway and near the actual mixed-use frontage.
 for(const [i,t] of [.055,.11,.17,.23,.29,.35,.66,.72,.78,.84,.90,.95].entries()){
  const p=worldAt(f,t,1.65+(i%3)*.23),yaw=f.yaw+Math.PI+(i%4-1.5)*.16
  const [c,s]=[Math.cos(yaw),Math.sin(yaw)]
  if([[-.41,-.98],[-.41,.98],[.41,-.98],[.41,.98]].every(([u,v])=>roadClear([p[0]+c*u+s*v,p[1]-s*u+c*v],.55)))bikes.push({p,yaw,paint:[0x3e5265,0x232326,0x7a322d,0x817e77,0x52716b][i%5]})
 }
 return bikes
}
function bikeMesh(layout){
 const bikes=barlineParkedBikes(layout)
 if(!bikes.length)return null
 const base=motorcycle(true),mesh=new T.InstancedMesh(base.geometry,base.material,bikes.length)
 const matrix=new T.Object3D()
 for(let i=0;i<bikes.length;i++){
  const {p,yaw}=bikes[i]
  matrix.position.set(p[0],grade(...p)+.03,p[1]);matrix.rotation.y=yaw;matrix.updateMatrix()
  mesh.setMatrixAt(i,matrix.matrix)
  mesh.setColorAt(i,new T.Color([0xffffff,0xd6e2ea,0xd8c4b6,0xe0dfd1,0xc7e0d2][i%5]))
 }
 mesh.computeBoundingSphere();mesh.castShadow=mesh.receiveShadow=true
 mesh.name='Parked motorcycles – illustrative street context'
 return mesh
}
function apron(layout){
 const f=front(layout),positions=[],colors=[],v=new T.Color()
 let seed=27
 const rng=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
 function patch(points,c){
  if(!points.every(p=>roadClear(p,.30)))return
  v.set(c)
  for(const i of [0,1,2,0,2,3]){
   const p=points[i],level=grade(...p)+.022
   positions.push(p[0],level,p[1]);colors.push(v.r,v.g,v.b)
  }
 }
 const rows=3,n=Math.ceil(dist(f.a,f.b)/1.15)
 for(let i=0;i<n;i++)for(let j=0;j<rows;j++){
  const t=i/n,u=(i+1)/n,lo=.06+j*.87,hi=lo+.856
  const col=new T.Color(0xaaa18f).lerp(new T.Color(0x857e70),rng()*.6)
  patch([worldAt(f,t,lo),worldAt(f,u,lo),worldAt(f,u,hi),worldAt(f,t,hi)],col)
 }
 // Thin isolated dusty repair patches, never piles or exact reported litter.
 for(let i=0;i<32;i++){
  const t=rng()*.96,u=t+.008+rng()*.015,s=.4+rng()*1.4,r=s+.16+rng()*.32
  patch([worldAt(f,t,s),worldAt(f,u,s+.08),worldAt(f,u,r),worldAt(f,t,r)],0x938676)
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));geometry.computeVertexNormals()
 const mesh=new T.Mesh(geometry,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
 mesh.receiveShadow=true;mesh.name='Worn commercial forecourt';return mesh
}
// Source photos show cables near the shrine and commercial strip. Positions
// are approximate, safely beside the road. The cables are visual-only; no
// fabricated transmission tower is placed in the vehicle lanes.
function utilities(layout){
 const f=front(layout),m=modelParts(),posts=[]
 for(const t of [.025,.52,.975]){
  const q=worldAt(f,t,.43)
  if(!roadClear(q,.60))continue
  const y=grade(...q),h=6.0+.25*Math.sin(t*7)
  m.rod([q[0],y,q[1]],[q[0],y+h,q[1]],.11,0x77736b,.085,8)
  m.box(q[0],y+.19,q[1],.26,.38,.26,0x81796c)
  const run=[(f.b[0]-f.a[0])/dist(f.a,f.b),(f.b[1]-f.a[1])/dist(f.a,f.b)]
  m.rod([q[0]-run[0]*.55,y+h-.2,q[1]-run[1]*.55],[q[0]+run[0]*.55,y+h-.2,q[1]+run[1]*.55],.041,0x4a4e49)
  posts.push({q,y:y+h-.2})
 }
 for(let i=1;i<posts.length;i++)for(let line=0;line<3;line++){
  const a=posts[i-1],b=posts[i],offset=(line-1)*.12
  const pts=Array.from({length:15},(_,j)=>{let t=j/14,p=lerp(a.q,b.q,t);return new T.Vector3(p[0]+f.n[0]*offset,a.y*(1-t)+b.y*t-.36*Math.sin(Math.PI*t)+line*.12,p[1]+f.n[1]*offset)})
  m.add(new T.TubeGeometry(new T.CatmullRomCurve3(pts),14,.018,5),0x55544c)
 }
 const mesh=m.mesh();mesh.castShadow=true;mesh.name='Local overhead services';return mesh
}
export function barlineStreetLandmark(scene,layout){
 const group=new T.Group();group.name='Gangamma/Barline roadside context'
 const bikes=bikeMesh(layout);if(bikes)group.add(bikes)
 group.add(apron(layout),utilities(layout),infillShops());scene.add(group);return group
}

// Street images show commercial units on both sides of the lane between
// the shrine and mosque. The open building layer misses these narrow units.
// Bound two small exterior-only approximations to the free mapped plots;
// preserve the side road and do not claim the roof shapes are surveyed.
export const barlineInfill=[
 {id:'reference:gangamma-east-shop',center:[741.3,-863.3],yaw:Math.PI+.18,w:3.6,d:7.8,h:5.7,trade:'repair',status:'street-corroborated shop presence; approximate envelope'},
 {id:'reference:barline-west-shop',center:[753.4,-863.4],yaw:Math.PI+.18,w:3.6,d:5.6,h:3.4,trade:'market',status:'street-corroborated shop presence; approximate envelope'}
]
export function barlineInfillRing(r){
 const {center:[x,z],w,d,yaw}=r,c=Math.cos(yaw),s=Math.sin(yaw)
 return [[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]].map(([u,v])=>[x+c*u+s*v,z-s*u+c*v])
}
export function barlineInfillReserved(x,z){
 return barlineInfill.some(({center:[u,v],w,d,yaw})=>{const c=Math.cos(yaw),s=Math.sin(yaw);return Math.abs(c*(x-u)-s*(z-v))<w/2+.2&&Math.abs(s*(x-u)+c*(z-v))<d/2+.2})
}
export function barlineInfillCollisions(p,scenery){
 for(const {center,w,d,yaw} of barlineInfill)if(dist(p,center)<180)scenery.box(center[0],grade(...center)+1.5,center[1],w,3,d,yaw)
}
function infillShops(){
 const root=new T.Group();root.name='Two illustrated roadside shop envelopes'
 for(const r of barlineInfill){
  const {center,w,d,h,yaw,trade}=r,m=modelParts(),front=d/2-.10
  const b=m.box,plaster=trade==='repair'?0xcbb79d:0xc0a58b,base=0x80766a
  b(0,.10,0,w-.1,.2,d-.10,base)
  b(0,h/2,-d/2+.12,w-.10,h,.20,plaster)
  for(const j of [-1,1])b(j*(w/2-.12),h/2,0,.2,h,d-.10,plaster)
  b(0,2.8,0,w-.12,.25,d-.14,0xaa9581)
  b(0,h-.14,0,w-.06,.24,d-.08,0x77736b)
  b(0,h+.08,front-.06,w-.07,.22,.16,plaster)
  b(0,1.5,front-.47,w-.44,2.50,.12,0x423b32)
  // Deep storefront, roll shutter box, open goods shelves and counter.
  const xOpen=trade==='repair'?.58:-.53,xClose=-xOpen
  b(xClose,1.32,front-.32,1.23,2.33,.095,0x888780)
  for(let i=0;i<22;i++)b(xClose,.26+i*.10,front-.263,1.21,.019,.022,0x626765)
  b(xOpen,1.1,front-.38,1.19,2.04,.08,0x51483a)
  for(let y=0;y<3;y++){
   b(xOpen,.51+y*.55,front-.29,1.12,.055,.19,0x80705d)
   for(let k=0;k<5;k++)b(xOpen+(k-2)*.19,.67+y*.55,front-.22,.15,.23-(k%3)*.037,.16,[0x354f62,0xb27348,0xc2b178,0x697f72,0x9f7769][(k+y)%5])
  }
  b(xOpen,.52,front-.04,1.12,.69,.35,0xa08365)
  b(xOpen,.89,front-.04,1.18,.08,.42,0x5d5247)
  b(0,2.48,front-.10,w-.15,.38,.18,trade==='repair'?0x3d6576:0x8a5337)
  // Hand-lettered shop type, original browser canvas; no trademark logo.
  const mesh=m.mesh();mesh.castShadow=mesh.receiveShadow=true
  const unit=new T.Group();unit.add(mesh);unit.position.set(center[0],grade(...center),center[1]);unit.rotation.y=yaw
  if(typeof document!=='undefined'){
   const cv=document.createElement('canvas');cv.width=384;cv.height=64;const ctx=cv.getContext('2d')
   ctx.fillStyle=trade==='repair'?'#3d6576':'#8a5337';ctx.fillRect(0,0,384,64)
   ctx.fillStyle='#fff1d5';ctx.font='bold 36px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(trade==='repair'?'ELECTRICAL REPAIRS':'GENERAL STORE',192,32,366)
   const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace
   const sign=new T.Mesh(new T.PlaneGeometry(w-.20,.36),new T.MeshLambertMaterial({map}));sign.position.set(0,2.48,front-.001);unit.add(sign)
  }
  if(h>4){
   const n=modelParts(),box=n.box
   box(0,4.20,front-.38,w-.45,2.4,.20,plaster)
   for(const j of [-1,1]){
    box(j*.75,4.10,front-.23,1.18,1.27,.07,0x66594f)
    box(j*.75,4.10,front-.18,1.04,1.13,.06,0x37464a)
    for(let k=0;k<5;k++)box(j*.75+(k-2)*.20,4.10,front-.135,.027,1.10,.021,0xaaa399)
    box(j*.75,3.48,front-.16,1.29,.10,.19,0x96816d)
   }
   box(0,3.05,front-.12,w-.07,.15,.17,0x9d7e62)
   box(0,h+.16,-d/2+.15,w-.08,.29,.21,0x9e8067)
   const more=n.mesh();more.castShadow=more.receiveShadow=true;unit.add(more)
  }
  root.add(unit)
 }
 return root
}
