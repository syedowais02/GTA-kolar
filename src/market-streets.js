// Original grade-conforming roadway furniture for the MB Road market.
// The existing mapped lane centerlines and collision routing do not change.
import * as T from 'three'
import {grade} from './antaragange.js'
import {dist,gap,nearby} from './roads.js'
import {modelParts} from './model-parts.js'
import {motorcycle} from './traffic.js'
import {spatialBuckets} from './streaming.js'
import {marketLifeEntries} from './market-street-life.js'
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const len=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1])
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
const add=(p,n,d)=>[p[0]+n[0]*d,p[1]+n[1]*d]
const norm=(a,b)=>{let l=len(a,b);return [(b[1]-a[1])/l,(a[0]-b[0])/l]}
const rnd=i=>{const x=Math.sin(i*234.31+19.541)*43758.5453;return x-Math.floor(x)}
const c=c=>new T.Color(c)
function lineSegments(pts){return pts.slice(1).map((b,i)=>({a:pts[i],b,length:len(pts[i],b)})).filter(s=>s.length>.02)}
function project(p,s){const dx=s.b[0]-s.a[0],dz=s.b[1]-s.a[1],t=clamp(((p[0]-s.a[0])*dx+(p[1]-s.a[1])*dz)/(s.length*s.length),0,1);return mix(s.a,s.b,t)}
function nearest(p,segs){let best=null,d=Infinity;for(const s of segs){const q=project(p,s),a=dist(p,q);if(a<d){d=a;best=q}}return best}
const clear=(p,pad)=>nearby(p).every(s=>gap(p,s)>s.w/2+pad)
function inRing(p,r){let inside=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])inside=!inside}return inside}
function ringDistance(p,r){if(inRing(p,r))return 0;let d=Infinity;for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length],l=len(a,b);if(l>.01)d=Math.min(d,gap(p,{a,b,length:l}))}return d}
// Bound startup CPU: index nearby source roof polygons by 24 m cells.
// Only a few polygons can intersect a sidewalk/prop footprint.
function roofIndex(rings){
 const index=new Map(),size=24
 for(const r of rings){
  const x=r.map(p=>p[0]),z=r.map(p=>p[1]),l=Math.floor((Math.min(...x)-.30)/size),rr=Math.floor((Math.max(...x)+.30)/size),t=Math.floor((Math.min(...z)-.30)/size),b=Math.floor((Math.max(...z)+.30)/size)
  for(let i=l;i<=rr;i++)for(let j=t;j<=b;j++){const k=i+','+j;if(!index.has(k))index.set(k,[]);index.get(k).push(r)}
 }
 return p=>(index.get(Math.floor(p[0]/size)+','+Math.floor(p[1]/size))||[]).some(r=>ringDistance(p,r)<.26)
}
function meshBuffer(){
 const v=[],uv=[],cc=[]
 const push=(p,h,col)=>{v.push(p[0],grade(...p)+h,p[1]);uv.push(p[0]/2.6,p[1]/2.6);cc.push(col.r,col.g,col.b)}
 function tri(a,b,c){if((b[0][0]-a[0][0])*(c[0][1]-a[0][1])-(b[0][1]-a[0][1])*(c[0][0]-a[0][0])>0)[b,c]=[c,b];push(...a);push(...b);push(...c)}
 function quad(a,b,c,d){tri(a,b,c);tri(a,c,d)}
 function mesh(mat,name){if(!v.length)return null;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(cc,3));g.computeVertexNormals();const mesh=new T.Mesh(g,mat);mesh.name=name;mesh.castShadow=mesh.receiveShadow=true;return mesh}
 return {quad,mesh}
}
// Build each fixed 96m chunk from the actual carriageway geometry; align
// kerb and sidewalk on the OUTSIDE of both OSM lanes, not between them.
// Keep intentional cuts at side junctions, driveways and close roof edges.
export function marketEdgePlan(layout,buildingRecords=[]){
 const allRoofs=buildingRecords.map(b=>b?.[2]?.[0]).filter(r=>Array.isArray(r)&&r.length>2&&r.some(([x,z])=>x>290&&x<830&&z<-460&&z>-1150)).concat([layout.theatre.ring])
 const paths=[layout.route,layout.opposite],result=[],roofNear=roofIndex(allRoofs)
 for(let side=0;side<2;side++){
  const path=paths[side],other=lineSegments(paths[1-side]),segs=lineSegments(path)
  let chain=0
  for(const s of segs){
   const n=norm(s.a,s.b),mid=mix(s.a,s.b,.5),otherPoint=nearest(mid,other)
   if(!otherPoint)continue
   const towards=(otherPoint[0]-mid[0])*n[0]+(otherPoint[1]-mid[1])*n[1]
   const outside=towards>0?[-n[0],-n[1]]:n
   const k=Math.ceil(s.length/1.65)
   for(let j=0;j<k;j++){
    const a=mix(s.a,s.b,j/k),b=mix(s.a,s.b,(j+1)/k),m=mix(a,b,.5)
    const lane=nearby(m).filter(t=>['133159111','792443180'].includes(t.id)).sort((a,b)=>gap(m,a)-gap(m,b))[0]
    const half=(lane?.w||4.5)*.5
    // Restrict all added structures to original available space.
    const offset=half+.58,kerbA=add(a,outside,offset),kerbB=add(b,outside,offset)
    const valid=n=>[add(a,outside,n),add(b,outside,n),add(m,outside,n)].every(p=>clear(p,.22)&&!roofNear(p))
    if(!valid(offset)||!valid(offset+.17))continue
    let width=0
    for(const w of [.52,.95,1.35,1.65,2.0])if(valid(offset+.17+w))width=w;else break
    if(width<.5)continue
    const outsideMarker=add(m,outside,offset+.08)
    // Wide clear observed MB road shoulders. At cross-streets the road
    // clear test creates a break rather than a fake kerb through traffic.
    result.push({a,b,n:outside,offset,width,chain:chain+j/k*s.length,side,p:outsideMarker,paint:true})
   }
   chain+=s.length
  }
 }
 return result
}
function streetMaterials(){
 const mats={}
 for(const [key,base] of Object.entries({pavement:0xffffff,kerb:0xffffff,paint:0xffffff})){
  mats[key]=new T.MeshLambertMaterial({color:base,vertexColors:true,side:T.DoubleSide})
  mats[key].name='Market '+key
 }
 // Original weathered concrete UV pattern, generic paving rather than
 // copied imagery. World anchored; no texture-heavy per-object resources.
 const size=128,data=new Uint8Array(size*size*4)
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const k=(y*size+x)*4,cell=Math.floor(x/16)+Math.floor(y/12)*8
  const u=(x+(Math.floor(y/12)%2)*8)%16,v=y%12,grout=u<1||v<1
  let val=grout?142:Math.round(213+(rnd(cell)-.5)*21+(rnd(k)-.5)*24)
  data[k]=val;data[k+1]=Math.round(val*.99);data[k+2]=Math.round(val*.97);data[k+3]=255
 }
 const map=new T.DataTexture(data,size,size,T.RGBAFormat);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;map.needsUpdate=true
 mats.pavement.map=map
 return mats
}
function edgeGeometry(items){
 const b=meshBuffer(),k=meshBuffer(),w=meshBuffer(),mats=streetMaterials()
 for(const f of items){
  const {a,b:end,n,offset:o,width,chain}=f
  const p=(u,d,h,col)=>[add(u,n,d),h,col]
  const at=(u,d)=>add(u,n,d)
  // Continuous shallow curb top and front/back faces follow the local grade.
  const kerbCol=c([0xb1ad9b,0xada891,0xbeb7a6,0xb7ad9b][Math.floor(chain/8)%4])
  const base=c(0xb5a08a),tint=c([0xc5b2a0,0xc2ae9e,0xc9b6a3,0xbdaa98][Math.floor(chain/13)%4])
  const ko=o+.16;const endWidth=o+.16+width
  b.quad(p(a,o-.38,.028,base),p(a,o,.028,base),p(end,o,.028,base),p(end,o-.38,.028,base))
  k.quad(p(a,o,.03,kerbCol),p(a,o,.125,kerbCol),p(end,o,.125,kerbCol),p(end,o,.03,kerbCol))
  k.quad(p(a,o,.125,kerbCol),p(a,ko,.125,kerbCol),p(end,ko,.125,kerbCol),p(end,o,.125,kerbCol))
  k.quad(p(a,ko,.125,kerbCol),p(a,ko,.015,kerbCol),p(end,ko,.015,kerbCol),p(end,ko,.125,kerbCol))
  b.quad(p(a,ko,.118,tint),p(a,endWidth,.097,tint),p(end,endWidth,.097,tint),p(end,ko,.118,tint))
  // A physical outside curb riser down into the terrain; helps prevent
  // floating paver planes at visible breaks in the sloping strip.
  k.quad(p(a,endWidth,-.07,kerbCol),p(a,endWidth,.097,kerbCol),p(end,endWidth,.097,kerbCol),p(end,endWidth,-.07,kerbCol))
  for(const edge of [a,end])k.quad(p(edge,ko,-.055,kerbCol),p(edge,ko,.118,kerbCol),p(edge,endWidth,.097,kerbCol),p(edge,endWidth,-.07,kerbCol))
  // Faded narrow edge paint where observed on MB Road; road-level paint,
  // no new lane or changed traffic graph.
  if(f.paint&&Math.floor(chain/3)%11!==10){
   const from=o-.82,inner=from-.085,white=c([0xbfbca8,0xc9c6b8,0xb1ad9e][Math.floor(chain/11)%3])
   w.quad(p(a,inner,.067,white),p(a,from,.067,white),p(end,from,.067,white),p(end,inner,.067,white))
  }
 }
 const g=new T.Group();g.name='MB Road frontage edge · kerb and pavers'
 for(const [mesh,mat,name] of [[b,mats.pavement,'Pedestrian apron'],[k,mats.kerb,'Concrete kerb'],[w,mats.paint,'Faded road-edge paint']]){const o=mesh.mesh(mat,name);if(o)g.add(o);else mat.dispose()}
 return g
}
function mergedMedian(items){
 const m=modelParts()
 const mesh=meshBuffer()
 const top=c(0xaaa596),dark=c(0x393832),yellow=c(0xc59b43)
 for(const item of items){
  const {a,b,index}=item,nn=norm(a,b),p=(u,normal,d,h,col)=>[add(u,normal,d),h,col]
  const na=item.na||nn,nb=item.nb||nn
  const col=(index%2)?dark:yellow
  // A shared bevel cross-section along the exact sampled road-midpoint
  // line. Common endpoints eliminate gaps at grades and on the bend.
  for(const sign of [-1,1]){
   const d=sign*.245,v=sign*.265
   mesh.quad(p(a,na,d,.035,col),p(a,na,d,.365,col),p(b,nb,d,.365,col),p(b,nb,d,.035,col))
   mesh.quad(p(a,na,d,.365,col),p(a,na,v,.425,top),p(b,nb,v,.425,top),p(b,nb,d,.365,col))
  }
  mesh.quad(p(a,na,-.265,.425,top),p(a,na,.265,.425,top),p(b,nb,.265,.425,top),p(b,nb,-.265,.425,top))
  if(item.light){
   const p0=mix(a,b,.5),y=grade(...p0),n=norm(a,b),r=(u,h)=>[p0[0]+n[0]*u,y+h,p0[1]+n[1]*u]
   // Tapered silver-grey pole with curved paired arms and support braces.
   // The original reference showed thin swooping twin braces, not a fork
   // made of three straight cylinders; use a 6-part curved taper.
   m.rod(r(0,.43),r(0,1.53),.092,0x797970,.083,8);m.rod(r(0,1.53),r(0,6.82),.075,0xa4a398,.055,8)
   m.rod(r(0,.44),r(0,.72),.138,0x5e5c55,.13,8)
   m.rod(r(0,.72),r(0,1.04),.096,0xb58b35,.096,8)
   m.rod(r(0,1.04),r(0,1.32),.093,0x45433d,.088,8)
   m.rod(r(0,6.82),r(0,7.10),.057,0xc4c4b8,.035,8)
   for(const sign of [-1,1]){
    const pts=[[0,6.77],[.35,6.92],[.77,7.18],[1.14,7.36],[1.44,7.43],[1.68,7.44]]
    for(let j=1;j<pts.length;j++)m.rod(r(sign*pts[j-1][0],pts[j-1][1]),r(sign*pts[j][0],pts[j][1]),.038,0xa6a69e,.034,7)
    const brace=[[0,5.78],[.18,6.17],[.42,6.48],[.77,6.72],[1.09,6.85]]
    for(let j=1;j<brace.length;j++)m.rod(r(sign*brace[j-1][0],brace[j-1][1]),r(sign*brace[j][0],brace[j][1]),.024,0xc3c0b5,.024,6)
    // Slim rectangular LED head, original fixture silhouette.
    const a=r(sign*1.70,7.43),q=r(sign*1.98,7.43)
    m.rod(a,q,.09,0x565950,.065,8)
    m.rod(r(sign*1.78,7.357),r(sign*1.96,7.36),.045,0xd6d1b4,.045,7)
   }
  }
 }
 const g=new T.Group();g.name='Contiguous black-yellow median and sculpted twin lamps'
 const road=mesh.mesh(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),'Median wall and cap')
 if(road)g.add(road);if(m.count()){const lamps=m.mesh();lamps.castShadow=lamps.receiveShadow=true;g.add(lamps)}
 return g
}
function avgNormal(a,b){const x=a[0]+b[0],z=a[1]+b[1],l=Math.hypot(x,z);return l>.1?[x/l,z/l]:b}
export function marketMedianPlan(pieces){
 let last=-Infinity,run=0
 return pieces.map(([a,b],i)=>{
  const n=norm(a,b),p=mix(a,b,.5),nearLast=i>0&&dist(pieces[i-1][1],a)<.10,nearNext=i+1<pieces.length&&dist(b,pieces[i+1][0])<.10
  run+=len(a,b)
  const light=nearLast&&nearNext&&run-last>29&&clear(p,.75)
  if(light)last=run
  return {a,b,p,index:i,na:nearLast?avgNormal(norm(...pieces[i-1]),n):n,nb:nearNext?avgNormal(n,norm(...pieces[i+1])):n,light}
 })
}
// Date-stamped road reference shows parked motorcycles and utility poles
// beside the shops. Exact vehicle counts and individual locations are
// transient; this is sparse illustrative roadside activity, not an inventory.
export function activityPlan(layout,roofs,edges){
 const rings=roofs.map(b=>b?.[2]?.[0]).filter(r=>r?.length>2)
 const bikes=[],poles=[],roofNear=roofIndex(rings)
 const safe=(p,pad=.35)=>clear(p,pad)&&!roofNear(p)
 for(const [i,f] of layout.fronts.entries()){
  const dense=f.p[1]>-900&&f.p[1]<-510&&f.p[0]<490&&!!layout.streetwallPass
  if(i%(dense?2:3)!==0||f.signature||!f.projection_clear)continue
  const s=Math.sin(f.yaw),c=Math.cos(f.yaw),yaw=f.yaw+Math.PI*.43
  // Observed dense parking along the commercial blocks. Use actual
  // frontage setback and leave the walking strip and all traffic clear.
  for(const [u,v] of dense&&f.width>6?[[0,2.75],[-f.width*.29,2.75],[f.width*.29,3.18]]:[[0,2.75]]){
   const p=[f.p[0]+c*u+s*v,f.p[1]-s*u+c*v]
   const corners=[[-.45,-.98],[-.45,.98],[.45,-.98],[.45,.98]].map(([x,z])=>[p[0]+Math.cos(yaw)*x+Math.sin(yaw)*z,p[1]-Math.sin(yaw)*x+Math.cos(yaw)*z])
   if(corners.every(q=>safe(q,.45))&&bikes.every(b=>dist(b.p,p)>(dense?2.35:2.8)))bikes.push({p,yaw})
  }
 }
 for(const [i,e] of edges.entries()){
  const p=add(mix(e.a,e.b,.5),e.n,e.offset+e.width+.2)
  if(i%31!==13||!safe(p,.5)||poles.some(q=>dist(q.p,p)<24))continue
  poles.push({p,side:e.side,height:5.95+(i%3)*.22})
 }
 return {bikes,poles}
}
function activityGeometry(items){
 const group=new T.Group();group.name='Sparse market roadside activity'
 const bikes=items.filter(a=>a.yaw!==undefined),posts=items.filter(a=>a.height!==undefined)
 if(bikes.length){
  const model=motorcycle(true),bike=new T.InstancedMesh(model.geometry,model.material,bikes.length),helper=new T.Object3D()
  for(const [i,{p,yaw}] of bikes.entries()){
   helper.position.set(p[0],grade(...p)+.025,p[1]);helper.rotation.y=yaw;helper.updateMatrix();bike.setMatrixAt(i,helper.matrix)
   bike.setColorAt(i,new T.Color([0xf4f3e9,0xb8ced6,0xb7b3ad,0xa2aeaa,0xd7b6b1][i%5]))
  }
  bike.computeBoundingSphere();bike.castShadow=bike.receiveShadow=true;bike.name='Illustrative parked motorbikes';group.add(bike)
 }
 const m=modelParts()
 for(const {p,height} of posts){
  const [x,z]=p,y=grade(...p)
  m.rod([x,y,z],[x,y+height,z],.095,0x858078,.072,7)
  m.box(x,y+.13,z,.26,.26,.26,0x9a9286)
  m.rod([x-.18,y+height-.20,z],[x+.18,y+height-.20,z],.032,0x69655d,.028,5)
  for(const v of [-.14,.14])m.rod([x+v,y+height-.22,z],[x+v,y+height-.03,z],.024,0x746f65,.016,6)
 }
 for(let i=1;i<posts.length;i++){
  const a=posts[i-1],b=posts[i],l=dist(a.p,b.p);if(a.side!==b.side||l<5||l>65)continue
  const points=[];for(let j=0;j<=8;j++){const t=j/8,q=mix(a.p,b.p,t),y=grade(...a.p)+a.height*(1-t)+((grade(...b.p)-grade(...a.p))+b.height)*t-.38*Math.sin(Math.PI*t);points.push(new T.Vector3(q[0],y,q[1]))}
  for(let j=1;j<points.length;j++)m.rod(points[j-1].toArray(),points[j].toArray(),.012,0x46453e,.012,5)
 }
 if(m.count()){const mesh=m.mesh();mesh.castShadow=mesh.receiveShadow=true;group.add(mesh)}
 return group
}
export function marketStreetEntries(layout,roofRecords=[]){
 const entries=[]
 const edges=marketEdgePlan(layout,roofRecords)
 const p=activityPlan(layout,roofRecords,edges)
 entries.push(...marketLifeEntries(layout,roofRecords,edges,p))
 for(const e of spatialBuckets(p.bikes.concat(p.poles),f=>f.p,96))entries.push({...e,key:'market-activity-'+e.key,loadRadius:110,keepRadius:200,build:()=>activityGeometry(e.items)})
 for(const e of spatialBuckets(edges,f=>f.p,96))entries.push({...e,key:'market-edge-'+e.key,loadRadius:180,keepRadius:285,build:()=>edgeGeometry(e.items)})
 for(const e of spatialBuckets(marketMedianPlan(layout.medianPieces||[]),f=>f.p,96))entries.push({...e,key:'market-contiguous-median-'+e.key,loadRadius:220,keepRadius:340,build:()=>mergedMedian(e.items)})
 return entries
}
