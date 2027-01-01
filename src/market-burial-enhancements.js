import * as T from 'three'
import {grade} from './antaragange.js'
import {gap,nearby,dist} from './roads.js'

// A respectful exterior interpretation of the recorded burial-ground area.
// The ring is an approximate *scene* envelope, not a surveyed compound.
// Keep the existing scene's approximate grave centres and canopy records;
// neither positions nor the illustrative grave details represent individuals.
const hash=(x,z=0,s=0)=>{let n=Math.imul(x|0,374761393)+Math.imul(z|0,668265263)+Math.imul(s|0,1274126177);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296}
const smooth=t=>t*t*(3-2*t)
function noise(x,z,s=0,period=0){
 const i=Math.floor(x),j=Math.floor(z),u=smooth(x-i),v=smooth(z-j)
 const wrap=n=>period?(n%period+period)%period:n
 const a=hash(wrap(i),wrap(j),s),b=hash(wrap(i+1),wrap(j),s),c=hash(wrap(i),wrap(j+1),s),d=hash(wrap(i+1),wrap(j+1),s)
 return (a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v
}
const inside=([x,z],ring)=>{
 let hit=false
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const a=ring[i],b=ring[j]
  if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])hit=!hit
 }
 return hit
}
const lineDist=(p,a,b)=>{
 const dx=b[0]-a[0],dz=b[1]-a[1],d=dx*dx+dz*dz
 const t=d?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/d)):0
 return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dz)
}
const edgeDist=(p,ring)=>Math.min(...ring.map((v,i)=>lineDist(p,v,ring[(i+1)%ring.length])))
const safe=(p,ring,pad=.10,holes=[])=>inside(p,ring)&&!holes.some(h=>inside(p,h))&&nearby(p).every(s=>gap(p,s)>s.w*.5+pad)
function materialTexture(soil){
 const n=128,data=new Uint8Array(n*n*4)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const coarse=noise(x*4/n,y*4/n,17,4),mid=noise(x*16/n,y*16/n,15,16),fine=hash(x,y,19)
  let value=soil?(174+37*coarse+25*mid+24*fine):(171+29*coarse+20*mid+30*fine)
  // Original small grit and pitting. Periodic in both directions.
  if(fine<.026)value-=30
  if(fine>.982)value+=24
  const i=(y*n+x)*4
  data[i]=Math.min(255,value+(soil?14:4))
  data[i+1]=Math.min(255,value+(soil?1:2))
  data[i+2]=Math.min(255,value-(soil?15:3))
  data[i+3]=255
 }
 const tex=new T.DataTexture(data,n,n,T.RGBAFormat);tex.colorSpace=T.SRGBColorSpace
 tex.name=soil?'Original dry sandy soil / fine aggregate':'Weathered mineral / fine aggregate'
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true
 return tex
}
function builder(){
 const positions=[],uv=[],colors=[]
 function emit(p,c,coords=null){
  positions.push(...p);colors.push(c.r,c.g,c.b)
  uv.push(...(coords||[p[0]/2.1,p[2]/2.1]))
 }
 function tri(a,b,c,color,variation=.08,vertical=false){
  const col=new T.Color(color)
  for(const p of [a,b,c]){
   const n=noise(p[0]*2+p[1]*.37,p[2]*2-p[1]*.43,23)
   emit(p,col.clone().multiplyScalar(1-variation+variation*2*n),vertical?[Math.abs(p[0])+Math.abs(p[2]),p[1]]:null)
  }
 }
 function quad(a,b,c,d,col,v=.08,vertical=false){tri(a,b,c,col,v,vertical);tri(a,c,d,col,v,vertical)}
 function mesh(mat,name){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.computeVertexNormals();g.computeBoundingSphere()
  const o=new T.Mesh(g,mat);o.name=name;return o
 }
 return {tri,quad,mesh,positions}
}
function gradeSoil(record){
 const m=builder(),ring=record.ring,holes=record.holes||[],poly=ring.map(([x,z])=>new T.Vector2(x,z)),holePoly=holes.map(h=>h.map(([x,z])=>new T.Vector2(x,z)))
 const pts=[...ring,...holes.flat()],triangles=T.ShapeUtils.triangulateShape(poly,holePoly),palette=[0xc5a278,0xb5926b,0xb19e76,0x9d8b68].map(c=>new T.Color(c)),col=new T.Color()
 const treeRecords=record.canopy||[]
 function soilColor(p){
  const broad=noise(p[0]*.17,p[1]*.17,11),grit=noise(p[0]*.65,p[1]*.65,13)
  const shade=treeRecords.reduce((max,t)=>Math.max(max,Math.max(0,1-Math.hypot(p[0]-t[0],p[1]-t[1])/(t[3]*1.4||2.6))),0)
  // Open footways meander between the existing scene's rows rather than
  // adding discrete tiled paving. Subtle natural dust and darker leaf litter.
  const nearGrave=record.graves.some(g=>Math.abs(p[0]-g[0])<.9&&Math.abs(p[1]-g[1])<1.35)
  col.copy(palette[0]).lerp(palette[1],broad*.78).lerp(palette[2],grit*.52).lerp(palette[3],shade*.67).multiplyScalar(nearGrave?.97:1.04)
  return col.clone()
 }
 // Split along the longest edge to follow shared grade, without visible
 // grid cells; earcut preserves the actual concave scene envelope.
 const out=[]
 function refine(a,b,c,depth=0){
  const ab=Math.hypot(a[0]-b[0],a[1]-b[1]),bc=Math.hypot(b[0]-c[0],b[1]-c[1]),ca=Math.hypot(c[0]-a[0],c[1]-a[1]),L=Math.max(ab,bc,ca)
  if(L<(record.source?.area_m2>4500?4.55:1.8)||depth>=16){out.push([a,b,c]);return}
  const mid=(v,w)=>[(v[0]+w[0])/2,(v[1]+w[1])/2]
  if(ab===L){const p=mid(a,b);refine(a,p,c,depth+1);refine(p,b,c,depth+1)}
  else if(bc===L){const p=mid(b,c);refine(b,p,a,depth+1);refine(p,c,a,depth+1)}
  else {const p=mid(c,a);refine(c,p,b,depth+1);refine(p,a,b,depth+1)}
 }
 for(const t of triangles)refine(...t.map(i=>pts[i]))
 const p=[],rgb=[],uv=[]
 for(const t of out){
  if(!t.every(q=>nearby(q).every(s=>gap(q,s)>s.w*.5+.02)))continue
  const order=(t[1][0]-t[0][0])*(t[2][1]-t[0][1])-(t[1][1]-t[0][1])*(t[2][0]-t[0][0])>0?[0,2,1]:[0,1,2]
  for(const i of order){
    const q=t[i],c=soilColor(q)
    p.push(q[0],grade(...q)+.045,q[1]);rgb.push(c.r,c.g,c.b);uv.push(q[0]/2.25,q[1]/2.25)
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals()
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,map:materialTexture(true),polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
 const mesh=new T.Mesh(g,mat);mesh.name='Grade-conforming weathered earth (scene envelope only)';mesh.receiveShadow=true;return mesh
}
function graveFrames(record){
 const rock=builder(),earth=builder(),ring=record.ring
 for(const [i,p] of record.graves.entries()){
  const [x,z]=p,ang=(hash(i,3)-.5)*.07,cs=Math.cos(ang),sn=Math.sin(ang)
  const w=.81+.24*hash(i,2),len=1.84+.26*hash(i,7),h=.17+.10*hash(i,9),th=.105+.04*hash(i,11)
  const painted=i%5<3,old=i%7===0,palette=painted?[0x719981,0x7b9c83,0x5f8b72,0x698f77]:[0x9d9584,0xb3ac98,0x8b8a7a,0xb3aa91]
  const color=palette[Math.floor(hash(i,12)*palette.length)],light=new T.Color(color).lerp(new T.Color(0xe0d8c4),.25),dark=new T.Color(color).multiplyScalar(.72)
  const plan=(u,v)=>[x+cs*u+sn*v,z-sn*u+cs*v]
  const P=(u,v,dy)=>{const q=plan(u,v);return [q[0],grade(...q)+dy,q[1]]}
  // Limit every grave to the envelope and clear the carriageway, including
  // its outline. This visual detail keeps the original collider size.
  const corners=[[-w/2,-len/2],[-w/2,len/2],[w/2,len/2],[w/2,-len/2]]
  if(!corners.every(q=>safe(plan(...q),ring,.12,record.holes)))continue
  const face=(a,b,base,top,col)=>rock.quad(P(...a,base),P(...b,base),P(...b,top),P(...a,top),col,.16,true)
  const strip=(outer,inner,base,cap)=>{
   const [a,b]=outer,[c,d]=inner
   face(a,b,base,cap-.035,dark);face(d,c,base,cap-.035,color)
   // Narrow mineral coping with distinct unpainted, worn top edges.
   rock.quad(P(...a,cap-.035),P(...b,cap-.035),P(...b,cap),P(...a,cap),light,.14,true)
   rock.quad(P(...d,cap),P(...c,cap),P(...b,cap),P(...a,cap),light,.13)
  }
  const a=-w/2,b=w/2,c=-len/2,d=len/2
  strip([[a,c],[a,d]],[[a+th,c+th],[a+th,d-th]],.01,h)
  strip([[b,d],[b,c]],[[b-th,d-th],[b-th,c+th]],.01,h)
  strip([[b,c],[a,c]],[[b-th,c+th],[a+th,c+th]],.01,h)
  strip([[a,d],[b,d]],[[a+th,d-th],[b-th,d-th]],.01,h)
  // Low earth in the enclosure, slightly mounded and following the same
  // local slope rather than a pale solid box.
  const inner=[P(a+th,c+th,.045),P(b-th,c+th,.04),P(b-th,d-th,.045),P(a+th,d-th,.04)],center=P(0,0,Math.min(h-.03,.10))
  for(let j=0;j<4;j++)earth.tri(inner[j],inner[(j+1)%4],center,old?0xb39a75:0xc2a47d,.12)
  if(i%4!==1){
   // A small blank masonry marker; the diverse forms are representative,
   // without fabricating inscriptions, dates, names, or exact identities.
   const mkW=.30+.16*hash(i,25),mkH=.23+.19*hash(i,24),mkD=.095,v=c+.02
   const slab=(u,y,zv)=>P(u,zv,y)
   const l=-mkW/2,r=mkW/2,front=v+mkD/2,back=v-mkD/2,top=h+mkH
   const shape=[[-mkW/2,h],[mkW/2,h],[mkW/2,top-.07],[mkW*.34,top],[0,top+.016],[-mkW*.34,top],[-mkW/2,top-.07]]
   for(const qz of [front,back])for(let j=1;j<shape.length-1;j++)rock.tri(slab(...shape[0],qz),slab(...shape[j],qz),slab(...shape[j+1],qz),painted?color:light,.12,true)
   for(let j=0;j<shape.length;j++){const aa=shape[j],bb=shape[(j+1)%shape.length];rock.quad(slab(...aa,front),slab(...bb,front),slab(...bb,back),slab(...aa,back),dark,.08,true)}
  }
  // Faint mineral stains/chipped paint on low sidewalls: flat tiny facets,
  // never graffiti or fictional writing on these memorial features.
  if(painted)for(let k=0;k<3;k++){
   const s=k%2?a:b,dir=k%2?-1:1,v=(hash(i,k+61)-.5)*(len-.20),span=.05+.09*hash(i,k+74),py=.05+.025*hash(i,k+82)
   rock.tri(P(s+dir*.001,v-span,py),P(s+dir*.001,v+span*.7,py+.014),P(s+dir*.001,v,py+.045),0xb1aa95,.12,true)
  }
 }
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,map:materialTexture(false)}),r=rock.mesh(mat,'Low weathered concrete and stone surrounds');r.castShadow=r.receiveShadow=true
 const e=earth.mesh(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,map:materialTexture(true)}),'Recessed soil infill');e.receiveShadow=true
 return [r,e]
}
function groundCover(record){
 const m=builder(),ring=record.ring,xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]),xmin=Math.min(...xs),zmin=Math.min(...zs),xmax=Math.max(...xs),zmax=Math.max(...zs)
 const canopy=record.canopy||[],graves=record.graves,holes=record.holes||[]
 const away=p=>!graves.some(g=>Math.abs(p[0]-g[0])<.72&&Math.abs(p[1]-g[1])<1.43)
 for(let i=0;i<(record.source?.area_m2>4500?2000:950);i++){
  const x=xmin+(xmax-xmin)*hash(i,9,43),z=zmin+(zmax-zmin)*hash(i,16,43),p=[x,z]
  if(!safe(p,ring,.30,holes)||!away(p)||record.walkway?.points.slice(1).some((b,j)=>lineDist(p,record.walkway.points[j],b)<1.15))continue
  const edge=edgeDist(p,ring),under=canopy.some(t=>Math.hypot(x-t[0],z-t[1])<(t[3]||3)*1.2),r=hash(i,29,43)
  // Dry leaf litter/grit, tufts near shaded trees and natural patch edges.
  // No new boundary routing: the exact built edge remains unverified.
  if(r<.68&&(under||edge<2.0||r<.22)){
   const size=.025+.115*hash(i,9,75),angle=hash(i,8,75)*Math.PI*2,cs=Math.cos(angle),sn=Math.sin(angle),y=grade(x,z)+.065
   const a=[x-cs*size,y,z-sn*size],b=[x+sn*size*.44,y+.007,z-cs*size*.44],c=[x+cs*size,y+.018,z+sn*size],d=[x-sn*size*.35,y+.006,z+cs*size*.35]
   if([a,b,c,d].every(q=>safe([q[0],q[2]],ring,.2,holes)))m.quad(a,b,c,d,[0x816b44,0x9a7b52,0x6e6345,0xb19262][i%4],.18)
  }else if((edge<3.0&&r>.79)||(under&&r>.91)){
   const y=grade(x,z)+.06
   for(let j=0;j<5;j++){
    const a=hash(i,j,121)*Math.PI*2,dx=Math.cos(a),dz=Math.sin(a),len=.06+.11*hash(i,j,153),ht=.10+.17*hash(i,j,167)
    m.tri([x-dz*.015,y,z+dx*.015],[x+dz*.015,y,z-dx*.015],[x+dx*len,y+ht,z+dz*len],[0x86825b,0x9b9366,0x7c8151][j%3],.23)
   }
  }else if(r>.88){
   const y=grade(x,z)+.065,r=.04+.055*hash(i,5,95),h=.023+hash(i,4,93)*.045
   const a=[x-r,y,z],b=[x,y,z-r*.71],c=[x+r,y,z],d=[x,y,z+r*.83],top=[x+r*.15,y+h,z]
   for(const q of [[a,b],[b,c],[c,d],[d,a]])m.tri(...q,top,[0x938473,0xb6a58a,0x8c7c67][i%3],.16)
  }
 }
 if(!m.positions.length)return null
 const mesh=m.mesh(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),'Scattered grit, dry leaves and sparse low growth');mesh.receiveShadow=true;return mesh
}
// Border treatments follow licensed road-buffer edges only. The public
// view does not confirm a measured boundary wall or gate, so don't add one.
// Dry, worn low shoulder edging gives the site a legible edge from the road
// without creating a false continuous enclosure or blocking the access lane.
function borderEdge(record){
 const m=builder(),ring=record.ring,holes=record.holes||[]
 let idx=0
 for(const [a,b] of record.edgeSegments||[]){
  const len=Math.hypot(b[0]-a[0],b[1]-a[1]);if(len<.45)continue
  const dx=(b[0]-a[0])/len,dz=(b[1]-a[1])/len,mid=[(a[0]+b[0])/2,(a[1]+b[1])/2]
  let nx=-dz,nz=dx
  if(!safe([mid[0]+nx*.32,mid[1]+nz*.32],ring,.75,holes)){nx=-nx;nz=-nz}
  const count=Math.max(1,Math.ceil(len/.85))
  for(let j=0;j<count;j++,idx++){
   const start=len*j/count+.014,end=len*(j+1)/count-.014
   if(end-start<.08)continue
   const offset=.07,thick=.29+hash(idx,12)*.06,top=.12+hash(idx,21)*.075
   const plan=(u,v)=>[a[0]+u*dx+v*nx,a[1]+u*dz+v*nz]
   const corners=[plan(start,offset),plan(end,offset),plan(end,offset+thick),plan(start,offset+thick)]
   if(!corners.every(p=>safe(p,ring,.65,holes)))continue
   const base=corners.map(p=>[p[0],grade(...p)+.025,p[1]])
   const upper=corners.map(p=>[p[0],grade(...p)+top,p[1]])
   const pal=[0xa6a08b,0xb0a58e,0x908b78,0xb8ae96,0xa39a85]
   const col=pal[Math.floor(hash(idx,44)*pal.length)],dark=new T.Color(col).multiplyScalar(.72)
   m.quad(...upper,col,.15)
   for(let k=0;k<4;k++){const n=(k+1)%4;m.quad(base[k],base[n],upper[n],upper[k],dark,.18,true)}
  }
 }
 if(!m.positions.length)return null
 const o=m.mesh(new T.MeshLambertMaterial({vertexColors:true,map:materialTexture(false),side:T.DoubleSide}),'Indicative weathered road shoulder edging · not surveyed wall')
 o.receiveShadow=true;return o
}
// Resident feedback: former 1.12 m wall was too small. A roughly person-
// height rendered compound boundary is an interpretation, not a surveyed
// height/material. Preserve every existing wall centerline and gate opening.
export const cemeteryBoundaryHeights=Object.freeze({wall:2.05,body:1.93,plinth:.27,gate:1.99,pier:2.30,pilaster:2.13})
const roadSafe=p=>nearby(p).every(s=>gap(p,s)>s.w*.5+.10)
function spanCorners(a,b,w){
 const l=dist(a,b);if(l<.005)return []
 const x=(b[1]-a[1])*w/(2*l),z=(a[0]-b[0])*w/(2*l)
 return [[a[0]+x,a[1]+z],[b[0]+x,b[1]+z],[b[0]-x,b[1]-z],[a[0]-x,a[1]-z]]
}
function spanSafe(a,b,w){
 const q=spanCorners(a,b,w)
 if(q.length!==4)return false
 // Sample the entire wall width and length, not merely end points.
 const n=Math.max(1,Math.ceil(dist(a,b)/.5))
 for(let i=0;i<=n;i++)for(const [a,b] of [[q[0],q[1]],[q[3],q[2]]])
  if(!roadSafe(along(a,b,i/n)))return false
 return true
}
function along(a,b,t){return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]}
function prism(m,a,b,w,base,top,color,cap=true){
 const ring=spanCorners(a,b,w);if(!spanSafe(a,b,w))return false
 const lower=ring.map(p=>[p[0],grade(...p)+base,p[1]]),upper=ring.map(p=>[p[0],grade(...p)+top,p[1]])
 if(cap)m.quad(...upper,color,.10)
 for(let i=0;i<4;i++){const j=(i+1)%4;m.quad(lower[i],lower[j],upper[j],upper[i],color,.13,true)}
 return true
}
function gateLeaves(gate){
 const {a,b}=gate,l=dist(a,b),leaf=Math.max(0,(l-1.02)/2/l)
 return [[a,along(a,b,leaf)],[along(a,b,1-leaf),b]]
}
const boundaryCache=new WeakMap()
export function cemeteryBoundaryPlan(record){
 if(boundaryCache.has(record))return boundaryCache.get(record)
 const H=cemeteryBoundaryHeights,out=[]
 const add=(kind,a,b,width,height)=>{
  if(!spanSafe(a,b,width))return
  out.push({kind,a,b,width,height})
 }
 // A shared conservative physical/visual plan includes the widest coping,
 // pilasters and gate piers. No geometry outside mapped road clearance.
 for(const [i,[a,b]] of (record.wallSegments||[]).entries()){
  // Keep base wall where the original width fit, but don't let the wider cap
  // overhang a road. The narrowest pinch points still retain a full-height wall.
  const width=spanSafe(a,b,.36)?.36:.25
  if(!spanSafe(a,b,width))continue
  add('wall',a,b,width,H.wall)
  const length=dist(a,b)
  if(i%3===0&&length>.65){
   const t=.46/length/2
   add('pilaster',along(a,b,.5-t),along(a,b,.5+t),.43,H.pilaster)
  }
 }
 for(const gate of record.gates||[]){
  for(const p of [gate.a,gate.b])
   add('pier',[p[0]-.26,p[1]],[p[0]+.26,p[1]],.52,H.pier)
  // Same 1.02 m clear pedestrian gap as the existing layout.
  for(const [a,b] of gateLeaves(gate))add('gate',a,b,.13,H.gate)
 }
 boundaryCache.set(record,out)
 return out
}
function residentBoundary(record){
 const H=cemeteryBoundaryHeights,stone=builder(),metal=builder()
 for(const [i,{kind,a,b,width,height}] of cemeteryBoundaryPlan(record).entries()){
  if(kind==='wall'){
   const color=[0xb7b09b,0xb3ad99,0xb5af9a][i%3],bodyWidth=Math.min(.30,width-.035)
   // A dark weathered mineral plinth, taller plastered panel and contrasting
   // coping silhouette. Batched, local original materials; no copied images.
   prism(stone,a,b,bodyWidth,-.035,H.plinth,0x928c7b,false)
   prism(stone,a,b,bodyWidth,H.plinth,H.body,color,false)
   prism(stone,a,b,width,H.body,height,0xc9c3ad)
  }else if(kind==='pilaster'||kind==='pier'){
   const d=kind==='pier'?.11:.08
   prism(stone,a,b,width-.04,-.025,height-d,kind==='pier'?0xbdb8a1:0xa9a493,false)
   prism(stone,a,b,width,height-d,height,0xd2cbb5)
  }else if(kind==='gate'){
   // Open central pedestrian gap remains visible and walkable. Taller,
   // restrained metal bars between masonry piers, not a barricaded road.
   for(const y of [.14,.98,H.gate-.065])prism(metal,a,b,.09,y,y+.065,0x374a43)
   const n=Math.max(1,Math.ceil(dist(a,b)/.18))
   for(let i=0;i<=n;i++){
    const p=along(a,b,i/n);prism(metal,[p[0]-.018,p[1]],[p[0]+.018,p[1]],.035,.14,H.gate,0x40564b)
   }
  }
 }
 const wall=stone.mesh(new T.MeshLambertMaterial({vertexColors:true,map:materialTexture(false),side:T.DoubleSide}),'Raised resident-informed perimeter wall · approximate gates')
 const gates=metal.mesh(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),'Three illustrative full-height metal access gates')
 wall.castShadow=wall.receiveShadow=gates.castShadow=gates.receiveShadow=true
 return [wall,gates]
}
function walkingPath(record){
 if(!record.walkway)return null
 const path=record.walkway.points,m=builder(),w=record.walkway.width
 // Low compacted earth track, not road asphalt. Grade from the same
 // terrain function; avoid any public carriageway and source roof holes.
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i],n=Math.ceil(dist(a,b)/1.4)
  for(let j=0;j<n;j++){
   const q=spanCorners(along(a,b,j/n),along(a,b,(j+1)/n),w)
   if(q.length!==4||!q.every(roadSafe)||q.some(p=>(record.holes||[]).some(h=>inside(p,h))))continue
   m.quad(...q.map(p=>[p[0],grade(...p)+.075,p[1]]),0xb9aa8b,.16)
  }
 }
 const mesh=m.mesh(new T.MeshLambertMaterial({vertexColors:true,map:materialTexture(true),side:T.DoubleSide}),'Internal cemetery pedestrian path · no vehicle route');mesh.receiveShadow=true;return mesh
}
function utilityJunction(record){
 if(!record.utilityJunction)return null
 const [x,z]=record.utilityJunction.p,m=builder()
 // Generic non-functional visual landmark based on resident report,
 // not a reconstruction of the local equipment or measured dimensions.
 prism(m,[x-1.05,z],[x+1.05,z],1.60,.015,.15,0x9b9787)
 prism(m,[x-.58,z],[x+.58,z],.78,.15,1.10,0x777f78)
 prism(m,[x-.63,z],[x+.63,z],.85,1.1,1.19,0x5d665f)
 for(const u of [-.75,.75])prism(m,[x+u-.075,z-.25],[x+u+.075,z-.25],.15,.07,2.1,0xb1afa1)
 return m.mesh(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),'Approximate resident-reported utility junction')
}
export function burialGroundLandmark(scene,record){
 const g=new T.Group();g.name='Muslim burial ground · road-and-roof aligned exterior; parcel boundary unverified'
 g.add(gradeSoil(record),...graveFrames(record))
 const cover=groundCover(record);if(cover)g.add(cover)
 if(record.wallSegments?.length){g.add(...residentBoundary(record));const path=walkingPath(record);if(path)g.add(path);const utility=utilityJunction(record);if(utility)g.add(utility)}
 else {const edging=borderEdge(record);if(edging)g.add(edging)}
 scene.add(g);return g
}
