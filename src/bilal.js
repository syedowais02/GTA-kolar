import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {grade} from './antaragange.js'
import {dist} from './roads.js'

// The public-road viewpoint uses an existing OSM junction on way 72102109.
// Actual roof outlines derive from Overture/Google Open Buildings, not
// Google Maps imagery. Qualitative exterior traits come from dated public
// street-level visual references and the resident's identification.
export const bilalRoad=[754.8,-1144]
export const bilalTarget=[711,-1144]
export const bilalBounds=[610,-1250,800,-1040]
export const bilalCourtyard=Object.freeze({left:-8.5,right:5.5,depth:-19.5,gateHalf:2.45})
export const bilalMask=(x,z)=>x>=bilalBounds[0]&&x<=bilalBounds[2]&&z>=bilalBounds[1]&&z<=bilalBounds[3]
export const bilalLandmarkIds=new Set([
 'overture:63a33e64-e70a-48bf-b4b5-93a655886f48',
 'overture:dd3a1164-1f14-4e49-a9cd-f6afb213754d'
])
// Determine east-facing rectangle axes directly from the independent source
// roof. The four source corners are near-orthogonal; widths/depths remain
// roof estimates, not a surveyed floor plan.
export function bilalFrame(record){
 const ring=record.ring,edges=ring.map((a,i)=>[a,ring[(i+1)%ring.length]])
 let [a,b]=edges.reduce((best,edge)=>edge[0][0]+edge[1][0]>best[0][0]+best[1][0]?edge:best)
 if(a[1]>b[1])[a,b]=[b,a] // local +u goes south, +d into building west
 const front=[(a[0]+b[0])/2,(a[1]+b[1])/2],width=dist(a,b)
 const across=[(b[0]-a[0])/width,(b[1]-a[1])/width],inward=[across[1]*-1,across[0]]
 const projected=ring.map(p=>(p[0]-front[0])*inward[0]+(p[1]-front[1])*inward[1])
 const depth=Math.max(...projected)
 const local=(u,d)=>[front[0]+u*across[0]+d*inward[0],front[1]+u*across[1]+d*inward[1]]
 return {front,width,depth,across,inward,local,angle:Math.atan2(-across[1],across[0])}
}
const white=0xf0eee7,lightWhite=0xf9f8f2,shadowWhite=0xd2d8cf,ivory=0xe7e1d1
const mint=0x9ad0b2,mintDeep=0x5b9e82,dark=0x304840,rib=0x85928a
const green=0x69b998,greenTop=0x9acfb1,greenDark=0x277e55,gold=0xcba14f
const silver=0xc7cec7

function model(scene,record,name,decorate){
 const f=bilalFrame(record),frame=new T.Group(),pieces=new Map(),base=grade(...f.local(0,f.depth/2))
 frame.name=name;frame.position.set(f.front[0],base,f.front[1]);frame.rotation.y=f.angle
 const add=(g,color,cast=true)=>{
  const key=color+':'+Number(cast)
  if(!pieces.has(key))pieces.set(key,{color,cast,list:[]})
  pieces.get(key).list.push(g)
 }
 function box(x,y,z,w,h,d,color,roll=0){
  if(w<=0||h<=0||d<=0)return
  const g=new T.BoxGeometry(w,h,d);if(roll)g.rotateZ(roll);g.translate(x,y,z);add(g,color)
 }
 function cyl(x,y,z,r1,r2,h,color,n=24){
  const g=new T.CylinderGeometry(r1,r2,h,n);g.translate(x,y,z);add(g,color)
 }
 function sphere(x,y,z,r,color,ys=1){
  const g=new T.SphereGeometry(r,18,12);g.scale(1,ys,1);g.translate(x,y,z);add(g,color)
 }
 function torus(x,y,z,r,t,color){
  const g=new T.TorusGeometry(r,t,8,48);g.rotateX(Math.PI/2);g.translate(x,y,z);add(g,color)
 }
 function line3(a,b,t,color,n=8){
  const d=new T.Vector3(...b).sub(new T.Vector3(...a)),l=d.length()
  if(!l)return
  const g=new T.CylinderGeometry(t,t,l,n)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()))
  g.translate(...a.map((v,i)=>(v+b[i])/2));add(g,color)
 }
 function archPath(w,h,dx=0,dy=0){
  const spring=h*.54,p=new T.Shape()
  p.moveTo(dx-w/2,dy);p.lineTo(dx+w/2,dy);p.lineTo(dx+w/2,dy+spring)
  p.quadraticCurveTo(dx+w*.47,dy+h*.86,dx,dy+h)
  p.quadraticCurveTo(dx-w*.47,dy+h*.86,dx-w/2,dy+spring)
  p.closePath();return p
 }
 function arch(x,y,z,w,h,trim=0.15,fill=dark){
  const recess=archPath(w,h,x,y),g=new T.ShapeGeometry(recess,16)
  g.translate(0,0,z);add(g,fill,false)
  const surround=archPath(w+trim*2,h+trim*1.6,x,y-trim*.25)
  surround.holes.push(new T.Path(recess.getPoints(18)))
  const bg=new T.ShapeGeometry(surround,18);bg.translate(0,0,z-.035);add(bg,mint)
  const inner=archPath(w+trim*.55,h+trim*.5,x,y)
  inner.holes.push(new T.Path(recess.getPoints(18)))
  const ig=new T.ShapeGeometry(inner,18);ig.translate(0,0,z-.051);add(ig,lightWhite)
 }
 // Building crown courses and a slotted ornamental parapet. All bay
 // repetition/count and dimensions are approximate visual interpretation.
 function crown(w,d,y,color=white,height=.9,slots=false){
  const th=.20
  for(const [edge,len] of [['front',w],['rear',w],['left',d],['right',d]]){
   const horizontal=edge==='front'||edge==='rear',z=edge==='front'?.1:edge==='rear'?d-.1:d/2
   const x=edge==='left'?-w/2+.10:edge==='right'?w/2-.10:0
   if(!slots){box(x,y+height/2,z,horizontal?len:th,height,horizontal?th:len,color);continue}
   box(x,y+.11,z,horizontal?len:th,.22,horizontal?th:len,color)
   box(x,y+height-.095,z,horizontal?len:th,.19,horizontal?th:len,color)
   const n=Math.ceil(len/.61),step=len/n
   for(let i=0;i<=n;i++){
    const u=-len/2+step*i
    box(x+(horizontal?u:0),y+height/2,z+(horizontal?0:u),horizontal?step*.56:th,height-.28,horizontal?th:step*.56,color)
   }
  }
 }
 // Onion dome profile built with original smooth lathe geometry. Rib count,
 // base/peak height, drum diameter and ring dimensions are illustrative.
 const profile=[[.69,0],[.77,.035],[.87,.10],[.96,.20],[1,.32],[.995,.41],[.93,.52],[.79,.63],[.59,.73],[.37,.83],[.17,.93],[.065,1]]
 function radiusAt(y,r,h){
  const t=Math.max(0,Math.min(1,y/h))
  for(let i=1;i<profile.length;i++)if(t<=profile[i][1]){
   const [a,ya]=profile[i-1],[b,yb]=profile[i]
   return r*(a+(b-a)*(t-ya)/(yb-ya))
  }
  return r*.065
 }
 function dome(x,y,z,r,h,body,top=null,ribs=0,chevrons=false,topIndex=7,ribFraction=1){
  const points=profile.map(([a,b])=>new T.Vector2(a*r,b*h))
  const ext=top?[[points.slice(0,topIndex+1),body],[points.slice(topIndex),top]]:[[points,body]]
  for(const [p,color] of ext){
   const g=new T.LatheGeometry(p,64);g.translate(x,y,z);add(g,color)
  }
  if(ribs)for(let i=0;i<ribs;i++){
   const a=i*Math.PI*2/ribs
   const pts=profile.filter(([rr,yy])=>yy<=ribFraction).map(([rr,yy])=>new T.Vector3(x+(rr*r+.022)*Math.sin(a),y+yy*h,z+(rr*r+.022)*Math.cos(a)))
   const g=new T.TubeGeometry(new T.CatmullRomCurve3(pts),40,.035,5,false);add(g,rib)
  }
  if(chevrons){
   // Two prominent white zigzag rows observed around green shrine dome;
   // generate procedural ribbons following the lathe surface, not image
   // texture or traced proportions.
   for(const center of [.35,.58]){
    const seg=144,positions=[]
    const p=(i,side)=>{
     const a=i*2*Math.PI/seg,triangle=1-4*Math.abs(((i/seg*8)%1)-.5)
     const yy=h*(center+.045*triangle+side*.033)
     const rr=radiusAt(yy,r,h)+.023
     return [x+rr*Math.sin(a),y+yy,z+rr*Math.cos(a)]
    }
    for(let i=0;i<seg;i++){
     const a=p(i,-1),b=p(i+1,-1),c=p(i+1,1),d=p(i,1)
     positions.push(...a,...b,...c,...a,...c,...d)
    }
    const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(positions,3))
    const uv=new Float32Array(positions.length/3*2);g.setAttribute('uv',new T.BufferAttribute(uv,2));g.computeVertexNormals();add(g,lightWhite)
   }
   // Observed yellow-orange teardrops along the lower dome. Angular
   // spacing and count are illustrative; each decal is original geometry
   // draped analytically onto the dome surface.
   for(let k=0;k<14;k++){
    const a=k*2*Math.PI/14,coords=[],outline=[
      [0,.265],[-.036,.218],[-.054,.173],[-.037,.135],[0,.12],[.037,.135],[.054,.173],[.036,.218]
    ]
    const p=([delta,t])=>{const yy=t*h,rr=radiusAt(yy,r,h)+.027;return [x+rr*Math.sin(a+delta),y+yy,z+rr*Math.cos(a+delta)]}
    for(let i=0;i<outline.length;i++)coords.push(...p([0,.185]),...p(outline[i]),...p(outline[(i+1)%outline.length]))
    const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(coords,3))
    g.setAttribute('uv',new T.BufferAttribute(new Float32Array(coords.length/3*2),2));g.computeVertexNormals();add(g,0xd6a048)
   }
  }
 }
 function crescent(x,y,z,r,color){
  // Original crescent geometry for the visible white mosque crescents.
  const a=Math.acos((1-.82*.82+.38*.38)/(.76)),b=Math.atan2(Math.sin(a),Math.cos(a)-.38),shape=new T.Shape()
  for(let i=0;i<=30;i++){
   const q=a+(Math.PI*2-2*a)*i/30,px=r*Math.cos(q),py=r*Math.sin(q)
   if(i===0)shape.moveTo(px,py);else shape.lineTo(px,py)
  }
  for(let i=0;i<=24;i++){
   const q=-b-(Math.PI*2-2*b)*i/24;shape.lineTo(r*(.38+.82*Math.cos(q)),r*.82*Math.sin(q))
  }
  shape.closePath()
  const g=new T.ExtrudeGeometry(shape,{depth:.075,bevelEnabled:false});g.translate(x,y,z-.0375);add(g,color)
 }
 function finial(x,y,z,s,color,withCrescent=false){
  cyl(x,y+s*.13,z,s*.14,s*.23,s*.26,color)
  for(const [v,r] of [[.34,.25],[.78,.19],[1.17,.12]])sphere(x,y+s*v,z,r*s,color,1.15)
  cyl(x,y+s*1.35,z,.025*s,s*.075,.33*s,color,12)
  if(withCrescent)crescent(x,y+s*1.73,z,.30*s,color)
 }
 decorate({f,base,box,cyl,sphere,torus,line3,arch,crown,dome,finial,add})
 for(const {color,cast,list} of pieces.values()){
  const converted=list.map(g=>g.index?g.toNonIndexed():g)
  const g=mergeGeometries(converted)
  if(!g)throw Error('Bilal mesh merge failed')
  const mesh=new T.Mesh(g,new T.MeshLambertMaterial({color,side:T.DoubleSide}))
  mesh.castShadow=cast;mesh.receiveShadow=true;frame.add(mesh)
  for(const old of new Set([...list,...converted]))old.dispose()
 }
 scene.add(frame);return frame
}
function mosque(scene,record){
 return model(scene,record,'Bilal Masjid · white mosque',({f,base,box,cyl,torus,line3,arch,crown,dome,finial,add})=>{
  const w=f.width,d=f.depth,h=record.height_m
  // Two-storey, white panelled elevation with pale mint horizontal
  // courses (direct Jan 2023 exterior observation). Side arch counts are
  // corroborated: two per side on EACH storey, eight in total.
  box(0,h*.5,d/2,w,h,d,white)
  box(0,.27,d/2,w+.15,.54,d+.10,ivory)
  box(0,h*.47,-.035,w,.15,.15,mintDeep)
  box(0,h*.50,-.047,w,.21,.18,mint)
  box(0,h*.93,d/2,w+.16,.22,d+.16,mint)
  box(0,h*.97,d/2,w+.28,.17,d+.26,mintDeep)
  box(0,h,d/2,w,.23,d,lightWhite)
  crown(w,d,h+.10,white,.75,true)
  for(const side of [-1,1]){
   box(side*(w/2-.24),h/2,-.035,.35,h,.14,mint)
   for(const j of [1,2]){
    const x=side*w*(.245+(j-1)*.135)
    for(const floor of [0,1])arch(x,floor?h*.56:.61,-.065,w*.10,h*.33,.12)
   }
  }
  // Centered tall rectangular portal extending nearly to parapet.
  // Grey pointed arch, rich brown double doors, pale/teal panels and
  // arched glazing above; non-text geometric header rather than invented
  // script or copied sacred calligraphy.
  const pw=w*.257,doorW=pw*.63
  box(0,h*.515,-.13,pw+.55,h*.99,.38,white)
  for(const side of [-1,1])box(side*(pw/2+.10),h*.51,-.34,.18,h*.95,.16,mint)
  box(0,h-.12,-.25,pw+.44,.25,.50,mintDeep)
  arch(0,.40,-.39,pw*.83,h*.83,.20,0x58645e)
  box(0,1.93,-.435,doorW,3.04,.13,0x744630)
  for(const side of [-1,1]){
   const x=side*doorW/4
   box(x,1.92,-.52,doorW/2-.035,2.96,.06,0x9a6642)
   for(let k=0;k<3;k++){
    box(x,.86+k*.88,-.558,doorW*.36,.65,.035,0x795036)
    box(x,.86+k*.88,-.58,doorW*.32,.55,.03,0xad7750)
   }
   box(side*.1,1.84,-.62,.045,.21,.08,gold)
  }
  arch(0,3.43,-.437,doorW,2.92,.105,0x507f7b)
  for(let j=0;j<3;j++)for(let k=0;k<2;k++){
   const x=(j-1)*doorW*.30,y=3.85+k*.64
   box(x,y,-.49,doorW*.265,.55,.055,(j+k)%2?0xb8d1bd:0x6ca19a)
  }
  for(const x of [-doorW*.166,doorW*.166])box(x,4.23,-.53,.075,1.72,.045,white)
  box(0,4.16,-.53,doorW*.94,.07,.04,white)
  box(0,h-.54,-.44,pw*.91,.40,.15,0x39463f)
  for(let j=0;j<7;j++)box((j-3)*pw*.116,h-.54,-.542,.115,.115,.05,gold,Math.PI/4)
  const r=Math.min(w*.285,d*.235),drumY=h+.32,dc=d*.47
  cyl(0,drumY+.33,dc,r*.70,r*.74,.66,white,64)
  torus(0,drumY+.18,dc,r*.73,.075,mintDeep)
  torus(0,drumY+.62,dc,r*.71,.06,mint)
  dome(0,drumY+.66,dc,r,r*1.2,lightWhite,ivory,32,false,9,.73)
  torus(0,drumY+.66+r*1.2*.83,dc,r*.37,.046,mintDeep)
  finial(0,drumY+.66+r*1.2,dc,1.0,silver,true)
  // The only visible large minaret was at the south-east corner. A solid
  // masonry cylindrical tower, repeated shallow bands, two balconies and
  // an open column gallery below a ribbed white onion cap.
  const x=w/2-2.0,z=1.9,rr=1.33,sh=h+7.40
  cyl(x,.35,z,rr+.19,rr+.27,.70,ivory,32)
  cyl(x,sh/2+.32,z,rr*.91,rr,sh,white,32)
  for(let y=.76;y<sh-.1;y+=.47)torus(x,y,z,rr*(1-.09*y/sh)+.005,.026,shadowWhite)
  for(const y of [h-.65,h+7.22]){
   cyl(x,y,z,rr*1.43,rr*.99,.37,white,40)
   cyl(x,y+.25,z,rr*1.48,rr*1.48,.17,mint,40)
   torus(x,y+.39,z,rr*1.40,.065,mintDeep)
   for(let j=0;j<18;j++){
    const a=j*Math.PI/9,b=(j+1)*Math.PI/9
    cyl(x+rr*1.39*Math.cos(a),y+.53,z+rr*1.39*Math.sin(a),.055,.055,.46,lightWhite,8)
    line3([x+rr*1.39*Math.cos(a),y+.76,z+rr*1.39*Math.sin(a)],[x+rr*1.39*Math.cos(b),y+.76,z+rr*1.39*Math.sin(b)],.045,lightWhite)
   }
  }
  // Three mint rings below the high open gallery.
  for(const y of [h*.42,h*.71,h+1.65,h+4.45])cyl(x,y,z,rr*.98,rr*.98,.19,mint,32)
  const galleryY=h+7.67
  for(let j=0;j<8;j++){const a=j*Math.PI/4
   cyl(x+rr*.82*Math.cos(a),galleryY+1.0,z+rr*.82*Math.sin(a),.12,.12,2.0,lightWhite,10)
  }
  cyl(x,galleryY+2.05,z,rr*1.21,rr*1.13,.29,mint)
  for(let j=0;j<8;j++){const a=(j+.5)*Math.PI/4
   const g=new T.SphereGeometry(.10,10,8);g.translate(x+rr*1.17*Math.cos(a),galleryY+1.98,z+rr*1.17*Math.sin(a));add(g,greenDark)
  }
  cyl(x,galleryY+2.31,z,rr*.91,rr*1.18,.29,white)
  dome(x,galleryY+2.46,z,rr*1.04,rr*1.19,lightWhite,null,10)
  finial(x,galleryY+2.46+rr*1.19,z,.55,silver,true)
  // Sandy forecourt and open, low masonry/metal gate observed in front
  // of the central portal. Width/depth approximate, fitted between the
  // two source roofs and short of the mapped carriageway, not a traced
  // cadastral boundary.
  const {left,right,depth:gateD,gateHalf}=bilalCourtyard
  const level=(u,d)=>grade(...f.local(u,d))-base
  const pos=[],uv=[]
  for(let u=left;u<right;u+=1.0)for(let d=gateD;d<0;d+=1){
   const a=[u,level(u,d)+.025,d],u1=Math.min(right,u+1),d1=Math.min(0,d+1)
   const b=[u1,level(u1,d)+.025,d],c=[u1,level(u1,d1)+.025,d1],e=[u,level(u,d1)+.025,d1]
   pos.push(...a,...b,...c,...a,...c,...e);uv.push(0,0,1,0,1,1,0,0,1,1,0,1)
  }
  const floor=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(pos,3)).setAttribute('uv',new T.Float32BufferAttribute(uv,2));floor.computeVertexNormals();add(floor,0xc9b794,false)
  for(const [a,b] of [[left,-gateHalf],[gateHalf,right]]){
   const u=(a+b)/2,y=level(u,gateD)
   box(u,y+.53,gateD,b-a,1.06,.38,white)
   box(u,y+1.09,gateD,b-a+.025,.14,.47,ivory)
  }
  // Both leaves are open inside the courtyard. A simple curved medallion
  // and fine vertical bars approximate the observed ornamental ironwork.
  for(const side of [-1,1]){
   const u=side*gateHalf,y=level(u,gateD)
   box(u,y+.83,gateD,.67,1.66,.67,white)
   box(u,y+1.71,gateD,.78,.14,.78,ivory)
   const leafD=gateD+1.49
   for(const yy of [.24,.35,1.68])box(u,y+yy,leafD,.06,.065,2.5,0x46554b)
   for(let i=0;i<=10;i++)box(u,y+.98,gateD+.25+i*.25,.052,1.4,.045,0x46554b)
   for(const d of [leafD-.72,leafD+.72]){
    const g=new T.TorusGeometry(.27,.035,8,20);g.rotateY(Math.PI/2);g.translate(u,y+.79,d);add(g,0x46554b)
   }
  }

 })
}
function shrine(scene,record){
 return model(scene,record,'Bilal Masjid · adjacent green-domed dargah',({f,box,cyl,torus,dome,finial})=>{
  const w=f.width,d=f.depth,h=record.height_m
  // Qualitative exterior is partly obscured by nearby shops. The visible
  // pale screened veranda and corrugated brown eave are modelled only on
  // the documented front, without inventing an entrance or interior.
  box(0,h*.5,d/2,w,h,d,ivory)
  box(0,.20,d/2,w+.11,.40,d+.11,mint)
  box(0,h-.16,d/2,w+.12,.30,d+.12,white)
  box(0,h+.12,d/2,w+.10,.18,d+.10,mintDeep)
  const n=5,span=w*.90
  for(let i=0;i<n;i++){
   const x=-span/2+(i+.5)*span/n,bw=span/n-.23
   box(x,1.64,-.028,bw,2.60,.045,0xd9ddd2)
   box(x,1.65,-.067,bw-.25,2.32,.030,0x8f9c91)
   for(let j=0;j<7;j++)box(x+(j-3)*(bw-.25)/7,1.65,-.103,.047,2.30,.045,lightWhite)
   for(let j=0;j<7;j++)box(x,.51+j*.38,-.106,bw-.23,.049,.038,lightWhite)
   if(i<n-1)box(x+span/n*.5,1.64,-.11,.15,2.83,.16,white)
  }
  // Narrow weathered corrugated canopy along the front screened row.
  box(0,3.25,.03,w,.12,.82,0x867966)
  for(let x=-w/2+.09;x<w/2;x+=.24)box(x,3.33,.03,.055,.055,.81,0xa99a80)

  const r=Math.min(w*.32,d*.36),dc=d*.51,y=h+.31
  cyl(0,y+.21,dc,r*.7,r*.77,.42,mint)
  torus(0,y+.10,dc,r*.77,.055,ivory)
  dome(0,y+.4,dc,r,r*1.05,green,greenTop,0,true)
  finial(0,y+.4+r*1.05,dc,.80,gold)
  // Two observed slender front minarets, contrasting pale mint shafts,
  // cream/gold bands and dark green pointed tips. Unseen rear omitted.
  for(const x of [-w/2+1.0,w/2-1.0]){
   const z=.95,r=.46,sy=h+4.60
   cyl(x,sy/2,z,r*.75,r,sy,mint,20)
   for(const level of [h*.7,h-.18,h+1.36,h+2.84,sy-.16]){
    cyl(x,level,z,r*1.29,r*1.12,.18,ivory)
    torus(x,level+.105,z,r*1.27,.042,gold)
   }
   cyl(x,sy+.37,z,r*.84,r*1.08,.74,greenTop)
   cyl(x,sy+1.02,z,.075,r*.94,.61,greenDark)
   finial(x,sy+1.33,z,.27,silver)
  }
 })
}
export function bilalLandmark(scene,layout){
 if(!layout?.landmarks?.mosque||!layout?.landmarks?.dargah)throw Error('Bilal layout is absent')
 const group=new T.Group();group.name='Khaki Shah Mohalla · Bilal mosque and dargah'
 mosque(group,layout.landmarks.mosque)
 shrine(group,layout.landmarks.dargah)
 scene.add(group);return group
}
export function bilalCollisions(p,layout,collision){
 if(dist(p,bilalTarget)>300||!layout?.landmarks)return
 for(const b of Object.values(layout.landmarks))collision.outline(b.ring)
 const f=bilalFrame(layout.landmarks.mosque),{left,right,depth:d,gateHalf}=bilalCourtyard
 for(const [a,b] of [[left,-gateHalf],[gateHalf,right]]){
  const [x,z]=f.local((a+b)/2,d);collision.box(x,grade(x,z)+.53,z,b-a,1.06,.38,f.angle)
 }
 for(const side of [-1,1]){
  const [x,z]=f.local(side*gateHalf,d);collision.box(x,grade(x,z)+.83,z,.67,1.66,.67,f.angle)
  const [lx,lz]=f.local(side*gateHalf,d+1.49);collision.box(lx,grade(lx,lz)+.98,lz,.06,1.50,2.5,f.angle)
 }
}
