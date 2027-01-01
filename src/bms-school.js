import * as T from 'three'
import {grade} from './antaragange.js'
import {dist,nearby,gap} from './roads.js'
import {modelParts} from './model-parts.js'

// Source-envelope school exteriors only. Roof silhouettes are interpreted
// from public aerial views, and the resident reports newer 3–4 storeys.
// Architectural finish, window rhythm and open-ground surface are original
// approximations; no interiors, access plan or real pupil/vehicle inventory.
const mean=r=>r.reduce((a,p)=>[a[0]+p[0]/r.length,a[1]+p[1]/r.length],[0,0])
const inside=([x,z],r)=>{let hit=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])hit=!hit}return hit}
function ringDistance(p,r){if(inside(p,r))return 0;let d=Infinity;for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length],length=dist(a,b);if(length>.002)d=Math.min(d,gap(p,{a,b,length}))}return d}
const roadClear=(p,pad=.25)=>nearby(p).every(s=>gap(p,s)>s.w/2+pad)
function oriented(m,x,y,z,w,h,d,yaw,col){if(Math.min(w,h,d)>.001)m.add(new T.BoxGeometry(w,h,d).rotateY(yaw).translate(x,y,z),col)}
function extrude(m,r,base,h,col){const shape=new T.Shape(r.map(([x,z])=>new T.Vector2(x,-z)));m.add(new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false}).rotateX(-Math.PI/2).translate(0,base,0),col)}
function frame(a,b,r){const L=dist(a,b),t=[(b[0]-a[0])/L,(b[1]-a[1])/L],mid=[(a[0]+b[0])/2,(a[1]+b[1])/2];let n=[-t[1],t[0]];if(inside([mid[0]+n[0]*.08,mid[1]+n[1]*.08],r))n=n.map(v=>-v);return{L,n,t,at:(u,v)=>[a[0]+u*t[0]+v*n[0],a[1]+u*t[1]+v*n[1]],yaw:Math.atan2(-t[1],t[0])}}
function surface(m,r,h,col){
 const pts=r.map(([x,z])=>new T.Vector2(x,z));const tris=T.ShapeUtils.triangulateShape(pts,[]),positions=[]
 for(const tri of tris){for(const id of tri){const p=r[id];positions.push(p[0],grade(...p)+h,p[1])}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.computeVertexNormals();m.add(g,col)
}
function plate(m,pts,col){const g=new T.BufferGeometry(),p=pts.flat();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals();m.add(g,col)}
export const bmsBuildings=layout=>layout?layout.blocks.map(b=>[b.id,b.height,[b.ring]]):[]
export function bmsReserved(x,z,layout){return !!layout&&(inside([x,z],layout.ground)||layout.blocks.some(b=>inside([x,z],b.ring))||layout.context.some(b=>inside([x,z],b[2][0])))}
export function bmsCanopyClear(layout){
 const rings=layout?layout.blocks.map(b=>b.ring).concat([layout.ground],layout.context.map(b=>b[2][0])):[]
 return p=>!rings.some(r=>inside(p,r))
}
function roofOld(m,r,base,h){
 // Narrow blue-grey shallow-pitched sheet roof, within accepted outline.
 // Use the actual long edge orientation and original roof polygon vertices.
 const edges=r.map((a,i)=>[a,r[(i+1)%r.length]]),[a,b]=edges.reduce((p,q)=>dist(...q)>dist(...p)?q:p)
 const L=dist(a,b),t=[(b[0]-a[0])/L,(b[1]-a[1])/L],n=[-t[1],t[0]],uv=r.map(p=>[p[0]*t[0]+p[1]*t[1],p[0]*n[0]+p[1]*n[1]])
 const vmin=Math.min(...uv.map(p=>p[1])),vmax=Math.max(...uv.map(p=>p[1])),mid=(vmin+vmax)/2
 const elev=p=>base+h-.07-.72*Math.abs((p[0]*n[0]+p[1]*n[1]-mid)/(vmax-mid||1))
 const center=mean(r),cap=[center[0],elev(center),center[1]]
 for(let i=0;i<r.length;i++){
  const p=r[i],q=r[(i+1)%r.length]
  plate(m,[cap,[p[0],elev(p),p[1]],[q[0],elev(q),q[1]]],i%2?0x627f91:0x6e899a)
  plate(m,[[p[0],base+h-.85,p[1]],[q[0],base+h-.85,q[1]],[q[0],elev(q),q[1]],[p[0],base+h-.85,p[1]],[q[0],elev(q),q[1]],[p[0],elev(p),p[1]]],0x71889b)
 }
}
function sign(root,f,base,old){
 if(typeof document==='undefined')return
 const c=document.createElement('canvas');c.width=768;c.height=128
 const ctx=c.getContext('2d');if(!ctx)return
 ctx.fillStyle=old?'#304e65':'#375768';ctx.fillRect(0,0,768,128);ctx.strokeStyle='#ded6c3';ctx.lineWidth=5;ctx.strokeRect(6,6,756,116)
 ctx.fillStyle='#fff6dc';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 45px sans-serif'
 ctx.fillText('BANGALORE MONTESSORI SCHOOL',384,50,710);ctx.font='bold 29px sans-serif';ctx.fillText(old?'BMS  •  KOLAR':'BMS  •  SCHOOL BLOCK',384,95,700)
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
 const w=Math.min(old?9.5:11.5,f.L-.4),h=.78,p=f.at(f.L/2,.15)
 const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshLambertMaterial({map:tex,side:T.DoubleSide}))
 mesh.rotation.y=Math.atan2(f.n[0],f.n[1]);mesh.position.set(p[0],base,p[1]);root.add(mesh)
}
function building(m,root,b,layout,high){
 const r=b.ring,old=b.kind==='old',base=grade(...mean(r)),h=b.height,wallH=old?h-.85:h-.22
 extrude(m,r,base-.18,.55,0x9e9a8a)
 extrude(m,r,base+.37,wallH-.37,old?0xd6c9ac:0xe1dfd6)
 if(old)roofOld(m,r,base,h)
 else extrude(m,r,base+wallH,.22,0xc5c3b6)
 let signFrame=null,score=-1
 for(let i=0;i<r.length;i++){
  const a=r[i],q=r[(i+1)%r.length],f=frame(a,q,r),{L,at,yaw}=f
  if(L<1.0)continue
  const add=(u,y,v,w,hh,d,col)=>{const p=at(u,v);if(v>.10&&!roadClear(p,.15))return;oriented(m,p[0],base+y,p[1],w,hh,d,yaw,col)}
  const panel=(u,y,v,w,hh,col)=>{const p=at(u,v);if(!roadClear(p,.12))return;m.add(new T.PlaneGeometry(w,hh).rotateY(yaw).translate(p[0],base+y,p[1]),col)}
  add(L/2,.46,.015,L,.25,.055,old?0xa4a092:0xc0bcb1)
  add(L/2,wallH-.12,.03,L,.15,.08,old?0x9eaaa8:0x9ca9a7)
  if(!old){add(L/2,h-.08,-.035,L,.32,.15,0xa9b7b4);add(L/2,h+.13,-.035,L,.12,.17,0x697b78)}
  if(L<2.5)continue
  const floor=wallH/b.floors,bays=Math.max(1,Math.floor((L-.6)/(old?2.8:2.75))),bay=L/bays
  for(let k=0;k<b.floors;k++){
   if(k>0)add(L/2,k*floor,.035,L,.14,.10,old?0xc1b69d:0xb8c7c5)
   for(let j=0;j<bays;j++){
    const u=bay*(j+.5),ww=Math.min(old?1.45:1.6,bay*.67),hh=old?1.50:1.33,y=k*floor+floor*.52
    // Repeated classroom-style windows; closed exteriors, no interior.
    panel(u,y,.045,ww+.22,hh+.20,old?0xada587:0xaab8b6)
    panel(u,y,.060,ww,hh,old?0x46595f:0x45646e)
    panel(u,y,.076,.045,hh,0xc4cec3);panel(u,y+.16,.078,ww,.035,0xc4cec3)
    if(old&&high)for(const a of [-.37,-.17,.17,.37])panel(u+ww*a,y,.082,.016,hh,0xb3b7a7)
    if(high)add(u,y-hh/2-.08,.06,ww+.16,.11,.19,old?0xa89f83:0xb7c0bd)
    if(old&&high)add(u,y+hh/2+.07,.05,ww+.18,.09,.16,0xb3aa95)
   }
  }
  if(!old)for(let j=0;j<=bays;j++){
   const u= Math.max(.07,Math.min(L-.07,L*j/bays))
   add(u,wallH*.5,.015,.115,wallH,.07,j%2?0xb3bfba:0x98aba8)
  }
  // Select a public-road facing elevation for a decorative text fascia,
  // without modelling its actual entrances or access arrangements.
  const p=at(L/2,.25),d=Math.min(...nearby(p).map(s=>gap(p,s)))
  if(L>4.5&&Number.isFinite(d)&&roadClear(p,.15)){
   const q=at(L/2,1.4),dd=Math.min(...nearby(q).map(s=>gap(q,s)))
   const rank=d<20&&dd<d?L/(d+.5):-1
   if(rank>score){signFrame=f;score=rank}
  }
 }
 if(signFrame)sign(root,signFrame,base+(old?wallH*.91:wallH*.91),old)
}
export function bmsSceneryPlan(layout){
 const rings=layout.blocks.map(b=>b.ring).concat(layout.context.map(b=>b[2][0]),[layout.ground])
 const trees=[],poles=[]
 for(let i=0;i<layout.verges.length;i+=5){
  const r=layout.verges[i],c=mean(r)
  if(!roadClear(c,.55)||rings.some(r=>ringDistance(c,r)<1.2)||trees.some(q=>dist(q,c)<12)||poles.some(q=>dist(q,c)<10))continue
  // Sparse nonidentifying public roadside props. No exact utility layout.
  if(i%3===0){if(roadClear(c,.75)&&rings.every(r=>ringDistance(c,r)>1.55))trees.push(c)}
  else if(roadClear(c,.65)&&rings.every(r=>ringDistance(c,r)>.5))poles.push(c)
  if(trees.length>=4&&poles.length>=5)break
 }
 return {trees:trees.slice(0,4),poles:poles.slice(0,5)}
}
export function bmsLandmark(layout,{high=true}={}){
 const root=new T.Group();root.name='Bangalore Montessori School exterior context'
 const m=modelParts()
 for(const b of layout.blocks)building(m,root,b,layout,high)
 surface(m,layout.ground,.035,0xb2a591)
 // Visual ground is open; no internal school activity or access is modelled.
 for(let i=0;i<layout.verges.length;i++)surface(m,layout.verges[i],.028,[0xb5a38a,0xa89b87,0xbcb0a0][i%3])
 const sc=bmsSceneryPlan(layout)
 for(const [i,p] of sc.trees.entries()){
  const y=grade(...p),h=3.7+i*.23;m.rod([p[0],y,p[1]],[p[0],y+h,p[1]],.12,0x76674c,.075,7)
  for(let j=0;j<(high?4:2);j++){const a=j*2.4,r=1.1+(i%2)*.2;m.add(new T.IcosahedronGeometry(r,1).scale(1,.75,1).translate(p[0]+Math.cos(a)*.65,y+h+.27+(j%2)*.28,p[1]+Math.sin(a)*.65),[0x61784c,0x72894f][j%2])}
 }
 for(const p of sc.poles){const y=grade(...p);m.rod([p[0],y,p[1]],[p[0],y+5.1,p[1]],.075,0x99978f,.055,7);m.box(p[0],y+.12,p[1],.22,.24,.22,0x989082)}
 if(m.count()){const mesh=m.mesh();mesh.castShadow=mesh.receiveShadow=true;root.add(mesh)}
 return root
}
export function bmsEntries(layout,{high=true}={}){
 if(!layout)return []
 return [{key:'bms-school',bounds:[layout.pin[0]-76,layout.pin[0]+76,layout.pin[1]-76,layout.pin[1]+76],loadRadius:high?220:170,keepRadius:high?340:260,build:()=>bmsLandmark(layout,{high})}]
}
export function bmsCollisions(p,scenery,layout){
 if(!layout||dist(p,layout.pin)>205)return
 for(const b of layout.blocks)scenery.outline(b.ring)
}
