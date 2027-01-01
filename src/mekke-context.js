import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {grade} from './antaragange.js'
import {dist,nearby,gap} from './roads.js'
import {modelParts} from './model-parts.js'
import {pavedWidth} from './road-hierarchy.js'
// Anonymous source-supported streetscape, plus resident-provided Jan 2023
// public-road reference for the landscaped median and booth. No interiors,
// real schedules, or exact signal timings; signal phases are game scenery.
const inside=([x,z],r)=>{let hit=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])hit=!hit}return hit}
const mean=r=>r.reduce((a,p)=>[a[0]+p[0]/r.length,a[1]+p[1]/r.length],[0,0])
const line=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
const nearRoad=(p,pad=.25)=>nearby(p).some(s=>gap(p,s)<Math.max(pavedWidth(s),s.w)/2+pad)
const roadClear=(p,pad=.25)=>!nearRoad(p,pad)
const dRing=(p,r)=>inside(p,r)?0:Math.min(...r.map((a,i)=>{const b=r[(i+1)%r.length];return gap(p,{a,b,length:dist(a,b)})}))
export const mekkeBuildings=layout=>layout?layout.blocks.map(b=>[b.id,b.height,[b.ring]]):[]
export const mekkeStyles=layout=>Object.fromEntries((layout?.blocks||[]).map((b,i)=>[b.id,{style:(i*3)%7,commercial:b.commercial}]))
export function mekkeReserved(x,z,l){return !!l&&(l.auditMasks?.some(([a,b,c,d])=>x>=a&&x<=b&&z>=c&&z<=d)||[l.island,l.sideIsland,...l.blocks.map(b=>b.ring)].some(r=>r?.length>2&&inside([x,z],r)))}
export function mekkeCanopyClear(l){return p=>!l||![l.island,...l.blocks.map(b=>b.ring)].some(r=>inside(p,r))}
function plane(m,r,y,c){if(r.length<3)return;const points=r.map(([x,z])=>new T.Vector2(x,z)),faces=T.ShapeUtils.triangulateShape(points,[]),positions=[]
 for(const f of faces)for(const i of f){const p=r[i];positions.push(p[0],grade(...p)+y,p[1])}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.computeVertexNormals();m.add(g,c)}
function atBox(m,p,y,w,h,d,yaw,c){m.add(new T.BoxGeometry(w,h,d).rotateY(yaw).translate(p[0],grade(...p)+y,p[1]),c)}
function frame(a,b,r){const L=dist(a,b),t=[(b[0]-a[0])/L,(b[1]-a[1])/L],mid=line(a,b,.5);let n=[-t[1],t[0]]
 if(inside(mid.map((v,i)=>v+n[i]*.09),r))n=n.map(v=>-v)
 return {L,n,mid,yaw:Math.atan2(-t[1],t[0]),at:(u,v)=>[a[0]+u*t[0]+v*n[0],a[1]+u*t[1]+v*n[1]]}}
function facadePlan(l){const rows=[]
 for(const [i,b] of l.blocks.entries()){if(!b.commercial)continue
  const r=b.ring,all=r.map((a,j)=>frame(a,r[(j+1)%r.length],r)).filter(f=>f.L>3.1)
  let best=null,score=-Infinity
  for(const f of all){const a=f.at(f.L*.5,.22),c=f.at(f.L*.5,1.1),ds=nearby(a);if(!ds.length||!roadClear(a,.19))continue
   const near=Math.min(...ds.map(s=>gap(a,s))),next=Math.min(...ds.map(s=>gap(c,s)));const q=(near-next)*8+f.L*.1-near
   if(near-next>.15&&near<22&&q>score){score=q;best=f}
  }
  if(!best)continue
  const count=Math.max(1,Math.round((best.L-.3)/3.5)),width=best.L/count
  for(let j=0;j<count;j++){const u=(j+.5)*width,base=best.at(u,.10),out=best.at(u,.8)
   if(!roadClear(base,.18))continue
   rows.push({id:b.id,i,j,base,out,n:best.n,yaw:best.yaw,width:Math.min(width-.23,4.4),h:Math.min(3.25,b.height*.82),canopy:roadClear(out,.8)})
  }
 }
 return rows}
function genericFrontage(root,m,l,high){const labels=['HOTEL','XEROX & PRINT','GENERAL STORE','FRUITS','TEA & SNACKS','MOBILE SERVICE'],colors=[0x8b4035,0x3b5e78,0x637d56,0x968245,0x7d4d36,0x375759]
 const rows=facadePlan(l),signGeos=[]
 for(const [i,f] of rows.entries()){const {base,out,n,yaw,width,h}=f,t=[Math.cos(yaw),-Math.sin(yaw)],y=grade(...base)
  const p=(u,v)=>base.map((q,k)=>q+u*t[k]+v*n[k])
  const paint=colors[i%colors.length],add=(u,v,y,ww,hh,dd,c)=>atBox(m,p(u,v),y,ww,hh,dd,yaw,c)
  add(0,.018,h*.40,width,h*.75,.06,0x4a493e)
  add(0,.055,h*.41,width*.85,h*.69,.07,i%3===0?0x46565b:0x8f8d85)
  if(i%3!==0)for(let k=0;k<(high?10:5);k++)add(0,.10,.24+(h*.63-.24)*k/(high?9:4),width*.83,.025,.022,0x75736a)
  else {for(const k of [-.28,.28])add(k*width,.10,h*.41,.055,h*.70,.035,0xbcad91);add(0,.10,h*.58,width*.83,.05,.035,0xbcad91)}
  add(0,.10,h*.86,width,.26,.10,paint)
  if(f.canopy){add(0,.57,h*.77,width+.12,.09,.78,0xa3a19a);add(0,.98,h*.75,width+.12,.17,.10,paint)}
  if(typeof document!=='undefined'){
   const q=p(0,.162),g=new T.PlaneGeometry(width*.96,.34),uv=g.attributes.uv,slot=i%labels.length
   for(let v=0;v<uv.count;v++)uv.setY(v,(labels.length-1-slot+uv.getY(v))/labels.length)
   g.rotateY(Math.atan2(n[0],n[1])).translate(q[0],y+h*.86,q[1]);signGeos.push(g)
  }
 }
 if(signGeos.length&&typeof document!=='undefined'){
  const c=document.createElement('canvas');c.width=512;c.height=labels.length*96;const ctx=c.getContext('2d')
  if(ctx){for(const [i,label] of labels.entries()){
    ctx.fillStyle='#'+colors[i].toString(16).padStart(6,'0');ctx.fillRect(0,i*96,512,96);ctx.font='bold 46px sans-serif';ctx.fillStyle='#fff5dd';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,256,48+i*96,470)
   }
   const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
   root.add(new T.Mesh(mergeGeometries(signGeos,false),new T.MeshLambertMaterial({map:tex,side:T.DoubleSide})))
  }
  for(const g of signGeos)g.dispose()
 }
 return rows
}
function curb(m,r,fence,high){if(r.length<3)return;plane(m,r,.09,0xa2a391)
 for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length],L=dist(a,b),n=Math.ceil(L/1.35)
  for(let j=0;j<n;j++){const p=line(a,b,j/n),q=line(a,b,(j+1)/n),c=line(p,q,.5),yaw=Math.atan2(p[1]-q[1],q[0]-p[0])
   atBox(m,c,.13,dist(p,q),.26,.19,yaw,0xd6d4c1)
   if(!fence)continue
   const pa=[p[0],grade(...p)+.3,p[1]],qa=[q[0],grade(...q)+.3,q[1]]
   const upP=[p[0],pa[1]+.93,p[1]],upQ=[q[0],qa[1]+.93,q[1]]
   m.rod(pa,upP,.036,0x9b9f94,.036,5);m.rod(upP,upQ,.035,0xaeb3a9,.035,5)
   for(let k=0;k<(high?3:1);k++){const count=high?3:1;const x=line(pa,qa,k/count),y=line(upP,upQ,(k+1)/count),x2=line(upP,upQ,k/count),y2=line(pa,qa,(k+1)/count)
    m.rod(x,y,.014,0xa5ada5,.014,4);m.rod(x2,y2,.014,0xa5ada5,.014,4)}
  }
 }
}
const booth=[1078.1,-949.2],tree=[1078.9,-938.2],signalP=[1076.4,-945.1]
function treeModel(m,high){const y=grade(...tree),trunk=[tree[0],y,tree[1]],top=[tree[0]+.18,y+4.2,tree[1]+.17]
 m.rod(trunk,top,.39,0x665644,.23,9)
 for(let i=0;i<7;i++){const a=i*2.4,l=2.3+.22*(i%3),p=[tree[0]+Math.cos(a)*l,y+5.3+(i%3)*.38,tree[1]+Math.sin(a)*l]
  m.rod([top[0],y+2.5+(i%3)*.3,top[2]],p,.135,0x665742,.055,7)
  for(let j=0;j<(high?3:1);j++){const a2=j*2.1+i*1.2,r=2.05+(j%2)*.3
   m.add(new T.IcosahedronGeometry(r,high?2:1).scale(1.3,.7,1.05).translate(p[0]+Math.sin(a2)*.62,p[1]+.5+j*.37,p[2]+Math.cos(a2)*.65),[0x53683d,0x667946,0x485c36][(i+j)%3])}
 }
}
function boothModel(root,m){const p=booth,y=grade(...p),yaw=-.23
 const b=(u,v,h,w,hh,d,c)=>atBox(m,[p[0]+u*Math.cos(yaw)+v*Math.sin(yaw),p[1]-u*Math.sin(yaw)+v*Math.cos(yaw)],h,w,hh,d,yaw,c)
 b(0,0,.13,1.85,.24,1.65,0xbab9b0);b(0,0,.57,1.5,.76,1.35,0xf4f2e9)
 for(const u of [-.72,.72])for(const v of [-.64,.64])b(u,v,1.45,.065,1.32,.065,0xbc9c4e)
 for(const u of [-.73,.73])b(u,0,1.49,.045,.93,1.30,0xc1c6bb)
 b(0,.65,1.5,1.43,.88,.04,0xb9c3b9)
 b(0,0,2.21,1.99,.13,1.81,0xe4e4d5)
 // Shallow four-sided canopy and the public road safety message roof band.
 m.add(new T.CylinderGeometry(.56,1.34,.43,4,1).rotateY(Math.PI/4+yaw).translate(p[0],y+2.47,p[1]),0x9b9e97)
 b(0,0,2.83,1.24,.50,1.05,0xf0f1e4)
 if(typeof document!=='undefined'){
  const c=document.createElement('canvas');c.width=384;c.height=192;const ctx=c.getContext('2d')
  if(ctx){ctx.fillStyle='#eeeeE2';ctx.fillRect(0,0,384,192);ctx.fillStyle='#5d625d';ctx.font='bold 30px sans-serif';ctx.textAlign='center';ctx.fillText('ROAD SAFETY',192,44);ctx.font='bold 27px sans-serif';ctx.fillText('SEAT BELT IS',192,98);ctx.fillText('MANDATORY',192,139)
   const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;const sign=new T.Mesh(new T.PlaneGeometry(1.24,.50),new T.MeshLambertMaterial({map:tex,side:T.DoubleSide}));sign.position.set(p[0]+Math.sin(yaw)*.53,y+2.83,p[1]+Math.cos(yaw)*.53);sign.rotation.y=yaw;root.add(sign)
  }
 }
}
function signals(root,m){const p=signalP,y=grade(...p)
 m.rod([p[0],y,p[1]],[p[0],y+6.5,p[1]],.13,0x858e8e,.09,8)
 // Visual traffic cycle only. No real-world signal timings or routing control.
 const phaseMats=Array.from({length:2},()=>[0x9d201d,0x95672b,0x236138].map(c=>new T.MeshBasicMaterial({color:c})))
 const glow=[0xff3b22,0xffba31,0x2ee971],dim=[0x5f221c,0x665120,0x1d5433]
 for(let k=0;k<3;k++){const a=k*2*Math.PI/3,dir=[Math.sin(a),Math.cos(a)],q=p.map((v,j)=>v+dir[j]*.24)
  atBox(m,q,4.25,.32,.95,.24,a,0x2c3031)
  for(let i=0;i<3;i++){const mat=phaseMats[k%2][i],sphere=new T.Mesh(new T.SphereGeometry(.102,8,6),mat);sphere.scale.set(1,1,.34);sphere.rotation.y=a;sphere.position.set(q[0]+dir[0]*.14,y+4.56-i*.31,q[1]+dir[1]*.14);root.add(sphere)}
 }
 const update=()=>{const seconds=(performance.now()/1000)%24,phase=seconds<12?0:1,a=seconds%12>10;for(let g=0;g<2;g++)for(let i=0;i<3;i++)phaseMats[g][i].color.set(i===(g===phase?(a?1:2):0)?glow[i]:dim[i])}
 update();for(const obj of root.children){if(phaseMats.flat().includes(obj.material)){obj.onBeforeRender=update;break}}
}
export function mekkeLandmark(l,{high=true}={}){const root=new T.Group();root.name='Mekke Circle streetscape and resident-referenced median'
 const m=modelParts();for(const [i,r] of l.verges.entries())plane(m,r,.031,[0xaca49a,0xb5aa98,0xbdb2a4][i%3])
 genericFrontage(root,m,l,high)
 curb(m,l.island,true,high);curb(m,l.sideIsland,false,high)
 treeModel(m,high);boothModel(root,m);signals(root,m)
 const mesh=m.mesh();mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);return root}
export function mekkeEntries(l,{high=true}={}){return l?[{key:'mekke-context',bounds:l.bounds,loadRadius:high?230:170,keepRadius:high?350:270,build:()=>mekkeLandmark(l,{high})}]:[]}
export function mekkeCollisions(p,scenery,l){if(!l||dist(p,[1078,-942])>220)return;scenery.outline(l.island);if(l.sideIsland.length>2)scenery.outline(l.sideIsland)
 for(const [q,s,h] of [[booth,1.7,2.8],[tree,.8,3],[signalP,.28,5]])scenery.box(q[0],grade(...q)+h*.5,q[1],s,h,s)}
export const mekkePlan=l=>({frontages:facadePlan(l),booth,tree,signalP})
