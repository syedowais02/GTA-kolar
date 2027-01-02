import * as T from 'three'
import {grade} from './antaragange.js'
import {dist,nearby,gap} from './roads.js'
import {modelParts} from './model-parts.js'
import {grounds,inGround,clearFallback,groundsCollisions,facadeLabel} from './civic-grounds.js'

// Exterior only. Source roofs and the historic photograph inform scale and
// visual language; finish and landscaping are original game interpretation.
const mean=r=>r.reduce((a,p)=>[a[0]+p[0]/r.length,a[1]+p[1]/r.length],[0,0])
function inside([x,z],r){
 let hit=false
 for(let i=0,j=r.length-1;i<r.length;j=i++){
  const a=r[i],b=r[j]
  if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])hit=!hit
 }return hit
}
const roadClear=(p,pad=.20)=>nearby(p).every(s=>gap(p,s)>s.w/2+pad)
const frame=(a,b,r)=>{
 const L=dist(a,b),t=[(b[0]-a[0])/L,(b[1]-a[1])/L],m=[(a[0]+b[0])/2,(a[1]+b[1])/2]
 let n=[-t[1],t[0]]
 if(inside([m[0]+n[0]*.1,m[1]+n[1]*.1],r))n=n.map(v=>-v)
 return {L,n,t,at:(u,v)=>[a[0]+t[0]*u+n[0]*v,a[1]+t[1]*u+n[1]*v],yaw:Math.atan2(-t[1],t[0])}
}
function solid(m,r,y,h,col){
 const s=new T.Shape(r.map(([x,z])=>new T.Vector2(x,-z)))
 m.add(new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:false}).rotateX(-Math.PI/2).translate(0,y,0),col)
}
function surface(m,r,h,col){
 const pts=r.map(([x,z])=>new T.Vector2(x,z)),pos=[]
 for(const tri of T.ShapeUtils.triangulateShape(pts,[]))for(const i of tri){
  const p=r[i];pos.push(p[0],grade(...p)+h,p[1])
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();m.add(g,col)
}
function box(m,f,u,y0,y,d,w,h,depth,col){
 if(Math.min(w,h,depth)<=0)return
 const p=f.at(u,d)
 if(!roadClear(p,.1))return
 m.add(new T.BoxGeometry(w,h,depth).rotateY(f.yaw).translate(p[0],y0+y,p[1]),col)
}
function sign(m,f,y){
 facadeLabel(m,f,y+.08,'BALDWIN SCHOOL',Math.min(8.8,f.L-.7),.65,0x286a91)
 facadeLabel(m,f,y-.43,'KOLAR',Math.min(3.5,f.L-.7),.32,0x286a91)
}
function block(m,root,b,high){
 const r=b.ring,y=grade(...mean(r)),h=b.height
 const skin=b.role==='east-wing'?0xbab49f:0xaaa58e
 solid(m,r,y-.22,.53,0x7c796b)
 solid(m,r,y+.31,h-.52,skin)
 solid(m,r,y+h-.21,.21,0x827f76)
 let front=null,best=-Infinity,streetFront=null,streetRank=-Infinity
 for(let i=0;i<r.length;i++){
  const a=r[i],q=r[(i+1)%r.length],f=frame(a,q,r),L=f.L
  if(L<1.5)continue
  const add=(u,Y,d,w,hh,dd,c)=>box(m,f,u,y,Y,d,w,hh,dd,c)
  // Simple horizontal plaster course lines and cream lintel strips.
  add(L/2,.46,.025,L,.22,.06,0x888675)
  add(L/2,3.09,.055,L,.25,.20,0xd8d2bf)
  add(L/2,h-.14,.055,L,.24,.23,0xe3ddc9)
  add(L/2,h-.37,.055,L,.11,.23,0x7d8175)
  if(L<4.2)continue
  const bays=Math.max(1,Math.floor((L-.8)/3.65)),bay=L/bays
  for(let j=0;j<bays;j++){
   const u=bay*(j+.5)
   const w=Math.min(bay*.75,2.35)
   for(const yy of [1.76,4.68]){
    if(yy+1.3>h)continue
    add(u,yy,.035,w+.32,1.74,.10,0xe6e1ce)
    add(u,yy,.096,w,1.38,.035,0x46595b)
    const num=high?4:2
    for(let k=1;k<num;k++)add(u-w*.5+w*k/num,yy,.13,.055,1.38,.025,0xe6e1d0)
    add(u,yy-.82,.095,w+.35,.12,.26,0xd0cbb8)
    if(high)add(u,yy+.87,.11,w+.38,.10,.24,0xd8d2bf)
   }
   if(high&&j%2===0)add(u,6.02,.034,Math.min(1.25,w),.13,.04,0x898678)
  }
  // The yard-facing public façade historically has a slightly projecting
  // upper central sign mass and a broad dark recess. This is a decorative
  // closed exterior, not an actual entrance map.
  const rank=L*f.n[1]
  if(f.n[1]>.7&&rank>best){best=rank;front=f}
  if(f.n[0]<-.6&&-L*f.n[0]>streetRank){streetRank=-L*f.n[0];streetFront=f}
 }
 if(front&&b.role==='west-main'){
  const L=front.L,u=L/2,Y=h-.74
  box(m,front,u,y,Y,.025,Math.min(L-.5,9.5),1.7,.28,0xded8c5)
  const f=front
  sign(m,f,y+Y+.10)
  // The street-facing wing also needs a readable name from the public road.
  if(streetFront){box(m,streetFront,streetFront.L/2,y,Y,.025,Math.min(streetFront.L-.5,9.5),1.7,.28,0xded8c5);sign(m,streetFront,y+Y+.10)}
 }
 if(front&&b.role==='east-wing'){
  // The historical low roof edging has warm red trim; restrained stripe only.
  box(m,front,front.L/2,y,h-.035,-.05,front.L-.1,.12,.18,0xa56f57)
 }
}
export function baldwinBuildings(l){return l?l.blocks.map(b=>[b.id,b.height,[b.ring]]):[]}
export function baldwinReserved(x,z,l){return !!l&&(clearFallback([x,z],l.grounds)||inGround([x,z],l.grounds?.reserve||[])||inside([x,z],l.dryGround)||l.blocks.some(b=>inside([x,z],b.ring))||l.context.some(b=>inside([x,z],b[2][0])))}
export const baldwinCanopyClear=l=>p=>!l||(!inGround(p,l.grounds?.reserve||[])&&!inside(p,l.dryGround)&&!l.blocks.some(b=>inside(p,b.ring))&&!l.context.some(b=>inside(p,b[2][0])))
export function baldwinLandmark(l,{high=true}={}){
 const root=new T.Group();root.name='Baldwin School exterior'
 const m=modelParts()
 for(const b of l.blocks)block(m,root,b,high)
 surface(m,l.dryGround,.035,0xbdab8a)
 grounds(m,l.grounds,{high,school:true})
 // A few representative small shade trees give the local streets the leafy
 // character visible from the exterior. No exact individual inventory.
 for(const [i,p] of l.trees.entries()){
  const y=grade(...p),h=4.2+(i%3)*.45
  m.rod([p[0],y-.12,p[1]],[p[0],y+h,p[1]],.18,0x6a5840,.085,7)
  for(let j=0;j<(high?4:2);j++){
   const a=j*2.4,rr=1.65+(i%2)*.2
   m.add(new T.IcosahedronGeometry(rr,1).scale(1,.78,1).translate(p[0]+Math.cos(a)*.85,y+h+.25+(j%2)*.45,p[1]+Math.sin(a)*.85),[0x637746,0x74814d][j%2])
  }
 }
 if(m.count()){const mesh=m.mesh();mesh.castShadow=mesh.receiveShadow=true;root.add(mesh)}
 return root
}
export function baldwinEntries(l,{high=true}={}){
 if(!l)return []
 const all=l.blocks.flatMap(b=>b.ring).concat(l.dryGround,l.trees,l.grounds?.reserve||[])
 const xs=all.map(p=>p[0]),zs=all.map(p=>p[1])
 return [{key:'baldwin-school',bounds:[Math.min(...xs)-5,Math.max(...xs)+5,Math.min(...zs)-5,Math.max(...zs)+5],loadRadius:high?320:250,keepRadius:high?430:350,build:()=>baldwinLandmark(l,{high})}]
}
export function baldwinCollisions(p,scenery,l){if(!l||dist(p,l.pin)>220)return;for(const b of l.blocks)scenery.outline(b.ring);groundsCollisions(scenery,l.grounds,{school:true})}
