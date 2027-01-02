import * as T from 'three'
import {grade} from './antaragange.js'
import {dist,gap,mix,nearby} from './roads.js'
import {modelParts} from './model-parts.js'
import {hillTexture} from './hill-ground.js'
import {hillGate,hillStepSpecs,hillCourtLevel,hillScope,hillRoadNearest} from './hill-plan.js'
import {hatchback,motorcycle} from './traffic.js'
const colors={rock:0x9c9282,stone:0xa89e91,dust:0xab9a82,red:0x983d32,ivory:0xe5ddc6,yellow:0xd7b73b,orange:0xc96d29,blue:0x447e99,green:0x7b9061,dark:0x454340}
const V=(p,y)=>[p[0],y,p[1]]
const norm=(a,b)=>{const l=dist(a,b);return [(b[1]-a[1])/l,(a[0]-b[0])/l]}
const shift=(p,n,d)=>[p[0]+n[0]*d,p[1]+n[1]*d]
const rnd=(seed,n)=>{const f=Math.sin(seed*12.9898+n*78.233)*43758.5453;return f-Math.floor(f)}
const bound=pts=>[Math.min(...pts.map(p=>p[0]))-9,Math.max(...pts.map(p=>p[0]))+9,Math.min(...pts.map(p=>p[1]))-9,Math.max(...pts.map(p=>p[1]))+9]
function quad(A,B,C,D){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([A,B,C,A,C,D].flat(),3));g.computeVertexNormals();return g}
function beam(m,A,B,w,h,col,dy=0){
 const L=Math.hypot(B[0]-A[0],B[2]-A[2]);if(L<.001)return
 m.add(new T.BoxGeometry(L,h,w).rotateZ(Math.atan2(B[1]-A[1],L)).rotateY(Math.atan2(A[2]-B[2],B[0]-A[0])).translate((A[0]+B[0])/2,(A[1]+B[1])/2+dy,(A[2]+B[2])/2),col)
}
function textured(m){
 if(!m.isMesh)return m
 const p=m.geometry.attributes.position,uv=[]
 for(let i=0;i<p.count;i++)uv.push((p.getX(i)+p.getY(i)*.39)/1.85,(p.getZ(i)+p.getY(i)*.28)/1.85)
 m.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));m.material.map=hillTexture();m.material.needsUpdate=true;return m
}
function rockGeo(x,z,rx,ry,rz,seed,high){
 const y=grade(x,z),g=new T.IcosahedronGeometry(1,high&&rx>3.3&&seed%3===0?2:1),a=g.attributes.position
 for(let i=0;i<a.count;i++){const u=a.getX(i),v=a.getY(i),w=a.getZ(i),variation=1+.17*Math.sin(u*4.4+v*5.3+w*3.9+seed)+.10*Math.sin(u*7.1-w*6.2+seed*.2)
  a.setXYZ(i,u*rx*variation,v*ry*variation,w*rz*variation)}
 g.computeVertexNormals();g.rotateY(rnd(seed,12)*Math.PI*2).rotateZ((rnd(seed,3)-.5)*.34).translate(x,y+ry*.28,z);return g
}
function natureTile(items,high){
 const m=modelParts(),rockColors=[0x938b7e,0xa49a89,0x827b73,0xb4a99a,0x8e8b81,0xb1a28d],treeColors=[0x516944,0x637a4b,0x738253,0x485f40,0x7b8655]
 for(const r of items.rocks){const [x,z,rx,ry,rz,seed]=r
  m.add(rockGeo(x,z,rx,ry,rz,seed,high),rockColors[seed%rockColors.length])
  // Large outcrops read as layered angular granite, not balls.
  if(rx>3.1&&(high||seed%3===0)){const a=rnd(seed,0)*Math.PI*2,d=rx*.52;const X=x+Math.cos(a)*d,Z=z+Math.sin(a)*d
   m.add(rockGeo(X,Z,rx*.62,ry*.55,rz*.59,seed+3,high),rockColors[(seed+2)%rockColors.length])}
 }
 for(const [x,z,h,r,seed] of items.trees){
  const y=grade(x,z),leanX=(rnd(seed,1)-.5)*h*.17,leanZ=(rnd(seed,2)-.5)*h*.17
  const base=[x,y-.05,z],fork=[x+leanX*.54,y+h*.56,z+leanZ*.54],top=[x+leanX,y+h*.93,z+leanZ],trunk=h>.95?Math.min(.48,.11+h*.027):.11
  m.rod(base,fork,trunk,0xa99d83,trunk*.61,6);m.rod(fork,top,trunk*.62,0xc1b6a0,trunk*.22,6)
  const n=high?3:2
  for(let i=0;i<n;i++){
   const a=rnd(seed,6+i)*Math.PI*2,d=r*(i? .6:.25),X=x+leanX+Math.cos(a)*d,Z=z+leanZ+Math.sin(a)*d,Y=y+h*(.75+.14*rnd(seed,16+i))
   if(i)m.rod(fork,[X,Y-.35,Z],trunk*.4,0x9b947e,.035,5)
   const shape=new T.IcosahedronGeometry(1,high&&i<2?1:0),aPos=shape.attributes.position;for(let j=0;j<aPos.count;j++){const x=aPos.getX(j),y=aPos.getY(j),z=aPos.getZ(j),f=1+.11*Math.sin(x*5.4+y*6.0+z*4.1+seed);aPos.setXYZ(j,x*f,y*f,z*f)}shape.scale(r*(.7+.22*rnd(seed,i+22)),r*(.58+.30*rnd(seed,i+34)),r*(.63+.35*rnd(seed,i+43))).rotateY(a).translate(X,Y,Z)
   m.add(shape,treeColors[(seed+i)%treeColors.length])
  }
 }
 for(const [x,z,r,seed] of items.bush){
  if(!high&&seed%3===0)continue
  m.add(new T.IcosahedronGeometry(1,0).scale(r,r*.58,r*.82).rotateY(rnd(seed,1)*6.28).translate(x,grade(x,z)+r*.36,z),treeColors[seed%treeColors.length])
 }
 const mesh=m.count()?textured(m.mesh()):new T.Group();mesh.castShadow=mesh.receiveShadow=true;return mesh
}
// Raised stone treads follow the exact mapped route and DSM trend.
function flights(specs,high){
 const m=modelParts()
 for(const s of specs){
  const {a,b,length,ha,hb,station}=s,n=norm(a,b),width=3.0
  const rise=hb-ha,steep=rise/length>.105,steps=s.kind==='steps'||steep
  const N=steps?Math.max(1,Math.ceil(rise/.20)):Math.max(1,Math.ceil(length/3.0))
  for(let i=0;i<N;i++){
   const t=i/N,u=(i+1)/N,A=mix(a,b,t),B=mix(a,b,u),Y=ha+rise*(steps?u:t),Z=ha+rise*u
   const len=dist(A,B),mid=mix(A,B,.5),angle=Math.atan2(A[1]-B[1],B[0]-A[0])
   if(steps){
    m.add(new T.BoxGeometry(len+.035,.21,width).rotateY(angle).translate(mid[0],Y-.045,mid[1]),(Math.floor(station+i)%6===0)?0xb4a497:0xa99e8f)
    // Darker riser and a slim worn tread nosing.
    const low=ha+rise*t;m.add(quad(V(shift(A,n,-width/2),low-.015),V(shift(A,n,width/2),low-.015),V(shift(A,n,width/2),Y+.05),V(shift(A,n,-width/2),Y+.05)),0x877b6c)
    beam(m,V(shift(A,n,-width/2),Y+.062),V(shift(A,n,width/2),Y+.062),.045,.02,0xc6bbaa)
   }else m.add(quad(V(shift(A,n,-width/2),Y+.05),V(shift(A,n,width/2),Y+.05),V(shift(B,n,width/2),Z+.05),V(shift(B,n,-width/2),Z+.05)),0xb6a998)
   // Low masonry parapets with restrained red/white paint, visible on
   // the dated approach photos. Do not infer a precise fence inventory.
   for(const sign of [-1,1]){
    const p=shift(A,n,sign*1.68),q=shift(B,n,sign*1.68),H=Math.min(.42,.18+rise/N)
    if(steps||i%3!==1){
     beam(m,V(p,Y),V(q,Z),.27,H,((Math.floor((station+length*t)/1.65)+2)%5===0)?colors.red:0xbab1a0,H/2+.025)
     beam(m,V(p,Y),V(q,Z),.31,.07,0xd0c4af,H+.04)
    }
   }
  }
 }
 const mesh=textured(m.mesh());mesh.castShadow=mesh.receiveShadow=true;return mesh
}
function archSign(){
 if(typeof document==='undefined')return null
 const text='ದಕ್ಷಿಣ ಕಾಶಿ ಕ್ಷೇತ್ರ ಅಂತರಗಂಗೆ',chars=typeof Intl.Segmenter==='function'?[...new Intl.Segmenter('kn',{granularity:'grapheme'}).segment(text)].map(a=>a.segment):Array.from(text)
 const c=document.createElement('canvas'),cell=80;c.width=cell*chars.length;c.height=cell;const g=c.getContext('2d')
 if(!g)return null
 g.clearRect(0,0,c.width,c.height);g.font='bold 52px KolarKannada, sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=4
 const pos=[],uv=[]
 for(let i=0;i<chars.length;i++){
  g.fillStyle='#f5e4c8';g.strokeStyle='#f5e4c8';g.strokeText(chars[i],cell*(i+.5),cell*.53);g.fillStyle='#292931';g.fillText(chars[i],cell*(i+.5),cell*.53)
  // One textured ring-aligned quad per grapheme, combined in one draw.
  // Actual arch centre 2.13m and mean radius 2.41m. Glyphs remain within
  // the orange face independent of the perspective or canvas transform.
  const a=Math.PI*(.075+.85*i/Math.max(1,chars.length-1)),rad=[Math.cos(a),Math.sin(a)],t=[-rad[1],rad[0]],center=[2.41*rad[0],2.13+2.41*rad[1]]
  const W=Math.min(.43,Math.PI*2.41*.85/chars.length*.93),H=.40,u0=i/chars.length,u1=(i+1)/chars.length
  const p=(x,y)=>[center[0]+t[0]*x+rad[0]*y,center[1]+t[1]*x+rad[1]*y,-.405]
  for(const [x,y,u,v] of [[-W/2,-H/2,u0,0],[W/2,-H/2,u1,0],[W/2,H/2,u1,1],[-W/2,-H/2,u0,0],[W/2,H/2,u1,1],[-W/2,H/2,u0,1]]){pos.push(...p(x,y));uv.push(u,v)}
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.userData.sharedSceneTexture=true
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals()
 return new T.Mesh(geo,new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,side:T.DoubleSide}))
}
function gate(){
 const m=modelParts(),o=new T.Group(),Y=grade(...hillGate)+.12
 o.position.set(hillGate[0],Y,hillGate[1]);o.rotation.y=Math.atan2(-8.2,-9.8)
 for(const k of [-1,1]){
  m.box(k*2.78,1.11,0,1.03,2.22,.70,colors.yellow);m.box(k*2.78,.18,0,1.26,.34,.91,0x96918b)
  m.box(k*2.78,2.20,0,1.24,.23,.93,0xc8a957);m.box(k*3.97,.70,.04,1.52,1.4,.64,colors.yellow);m.box(k*3.97,1.42,.04,1.56,.17,.78,0xd5bd79)
  // Small non-specific weathered exterior sculptural silhouette on plinth.
  m.box(k*2.92,.37,-.72,.68,.17,.60,0x8a8171);m.oval(k*2.92,.67,-.72,.26,.27,.21,0x7b7466);m.oval(k*2.92,.99,-.72,.17,.18,.16,0x817668)
 }
 const shape=new T.Shape();const R=2.69,r=2.13,c=2.13
 shape.moveTo(-R,c);for(let i=0;i<=40;i++){const a=Math.PI-i*Math.PI/40;shape.lineTo(Math.cos(a)*R,c+Math.sin(a)*R)}
 for(let i=0;i<=40;i++){const a=i*Math.PI/40;shape.lineTo(Math.cos(a)*r,c+Math.sin(a)*r)}shape.closePath()
 const arch=new T.ExtrudeGeometry(shape,{depth:.58,bevelEnabled:true,bevelThickness:.04,bevelSize:.045,bevelSegments:1,steps:1}).translate(0,0,-.29);m.add(arch,colors.orange)
 // Rounded, dark shrine crown shown on the photographed arch.
 m.box(0,4.89,0,.94,.20,.73,0x3d3d3a);m.box(0,5.10,0,.68,.20,.58,0x55504a);m.add(new T.CylinderGeometry(.30,.37,.48,16).translate(0,5.40,0),0x373c3a);m.oval(0,5.63,0,.31,.17,.31,0x393b38)
 const part=m.mesh();part.castShadow=part.receiveShadow=true;o.add(part);const sign=archSign();if(sign)o.add(sign);return o
}
function pavedPolygon(r,color,offset=.035){
 const pos=[],uv=[],rgb=[],c=new T.Color(color),pts=r.map(p=>new T.Vector2(...p))
 for(const tri of T.ShapeUtils.triangulateShape(pts,[]))for(const k of tri){const p=r[k];pos.push(p[0],grade(...p)+offset,p[1]);rgb.push(c.r,c.g,c.b);uv.push(p[0]/3.5,p[1]/3.5)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();const o=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,map:hillTexture(),side:T.DoubleSide}));o.receiveShadow=true;return o
}
function parking(r){
 const g=new T.Group();if(!r?.length)return g;g.add(pavedPolygon(r,0xb0a08b))
 // A publicly described small base parking area: representative parked
 // vehicles only on the approximate apron, out of the actual road.
 for(const [x,z,rot,kind] of [[-2321,-1020.8,.7,0],[-2316,-1022.8,.7,1],[-2314,-1024.3,.7,1]]){
  if(nearby([x,z],1).some(s=>gap([x,z],s)<s.w/2+1.15))continue
  const a=kind?motorcycle():hatchback();a.position.set(x,grade(x,z)+.055,z);a.rotation.y=rot;g.add(a)
 }
 return g
}
// Public exterior interpretation of the Kashi Vishweshwara shrine and
// stepped sacred reservoir. Source position is OSM node 676520029; photos
// corroborate the visible architectural language, not exact dimensions.
function temple(high){
 const m=modelParts(),g=new T.Group(),Y=hillCourtLevel
 const X=-2831,Z=-1151,iv=0xe3dac6,red=0x9a4238,base=0xc4b7a2
 const B=(x,y,z,w,h,l,c)=>m.box(X+x,Y+y,Z+z,w,h,l,c)
 const cyl=(x,y,z,r1,r2,h,c,n=12)=>m.add(new T.CylinderGeometry(r1,r2,h,n).translate(X+x,Y+y,Z+z),c)
 // Terrace around the tank, separate platform rings so the pool remains open.
 const tw=12.5,tl=14.5,poolW=8.8,poolL=10.8
 // Continuous low substrate prevents visible seams between approximate
 // court paving and the stepped tank walls. Below the water and treads.
 B(-.7,-.025,-.9,30.3,.11,24.0,base)
 B(-11.1,.13,0,9.5,.25,23.4,base);B(10.2,.13,-5.95,7.8,.25,11.5,base);B(10.2,.13,8.0,7.8,.25,7.3,base);B(7.20,.13,2.3,1.9,.25,4.0,base);B(0,.13,-9.55,13,.25,4.4,base);B(0,.13,9.55,13,.25,4.4,base)
 for(const k of [-1,1]){B(k*(tw/2-.16),.50,0,.41,1.04,tl,0xbba996);B(0,.50,k*(tl/2-.16),tw-.5,1.04,.41,0xbba996)}
 for(let i=0;i<5;i++){
  const w=tw-i*.78,l=tl-i*.78,y=.94-i*.18
  B(-(w/2-.195),y,0,.46,.22,l, i===0?iv:0xb7ac9d);B(w/2-.195,y,0,.46,.22,l,i===0?iv:0xb7ac9d)
  B(0,y,-l/2+.195,w-.70,.22,.46,i===0?iv:0xb7ac9d);B(0,y,l/2-.195,w-.70,.22,.46,i===0?iv:0xb7ac9d)
 }
 // Red-and-white vertical banding on the low rim, and paved walks in the
 // photos. No internal temple spaces or inferred subterranean spring route.
 for(const sign of [-1,1]){
  for(let z=-6.8;z<6.9;z+=1.4)B(sign*(tw/2+.04),.80,z,.10,.32,.40,red)
  for(let x=-5.9;x<6.0;x+=1.4)B(x,.80,sign*(tl/2+.04),.4,.32,.10,red)
 }
 // Water-surface shader uses subtle ripples via original texture, not photo.
 const waterGeo=new T.PlaneGeometry(poolW,poolL).rotateX(-Math.PI/2).translate(X,Y+.18,Z)
 const waterMat=new T.MeshPhongMaterial({color:0x557871,map:hillTexture(),specular:0x9cb5af,shininess:72,side:T.DoubleSide})
 const water=new T.Mesh(waterGeo,waterMat);water.receiveShadow=true;water.name='Antaragange sacred tank';g.add(water)
 // Two distinct and ornate small island shrine silhouettes visible in public photos.
 function shrine(x,z,scale,tall){
  const b=(u,y,v,w,h,l,c)=>B(x+u*scale,y*scale,z+v*scale,w*scale,h*scale,l*scale,c)
  b(0,.15,0,2.9,.28,2.8,0x8f8678);b(0,.35,0,2.65,.18,2.58,iv);b(0,.53,0,2.45,.16,2.4,0x997650)
  const h=tall?1.65:1.36
  for(const i of [-1,1])for(const j of [-1,1]){b(i*.93,.62,j*.87,.33,.18,.34,0xbd9d64);b(i*.93,.74+h/2,j*.87,.24,h,.25,tall?0xd4cbb8:0x807c68);b(i*.93,.72+h,j*.87,.37,.19,.38,0xc8ac71)}
  if(!tall){b(0,1.32,0,1.48,1.45,1.45,0x6c6657);b(.75,1.28,0,.045,.87,.46,0x315c65)}
  const roof=h+.84; b(0,roof,0,2.52,.20,2.46,0xd4ae72);b(0,roof+.20,0,2.70,.17,2.60,colors.blue);b(0,roof+.34,0,2.44,.13,2.39,0xc8ad75)
  const tiers=tall?5:4
  const pal=[0xb7c4b2,0xd8a968,0x5d8b9b,0xc49c85,0xe2d0a8]
  for(let j=0;j<tiers;j++){
   const w=2.14-j*.32,y=roof+.53+j*.34; m.add(new T.CylinderGeometry(w*.59*scale,w*.70*scale,.25*scale,4).rotateY(Math.PI/4).translate(X+x,Y+y*scale,Z+z),pal[j%5]);b(0,y-.12,0,w+.12,.08,w+.12,0xe4d7ad);b(0,y+.14,0,w*.90,.07,w*.90,0xd1b984)
   for(const k of [-1,1])for(const side of [-1,1]){
    b(k*w*.25,y-.03,side*w*.50,.14,.20,.08,pal[(j+k+5)%5]);b(side*w*.50,y-.03,k*w*.25,.08,.20,.14,pal[(j+k+5)%5]);m.oval(X+(x+k*w*.25*scale),Y+(y+.058)*scale,Z+(z+side*w*.50*scale),.10*scale,.10*scale,.065*scale,0xd4b68a);m.oval(X+(x+side*w*.50*scale),Y+(y+.058)*scale,Z+(z+k*w*.25*scale),.065*scale,.10*scale,.10*scale,0xd4b68a)
   }
  }
  const top=roof+.59+(tiers-1)*.34;cyl(x,top*scale+.24,z,.15*scale,.34*scale,.46*scale,0xd5c992);cyl(x,top*scale+.56,z,.03*scale,.12*scale,.17*scale,0xb69a58)
 }
 shrine(-2.8,-2.8,.96,true);shrine(2.45,2.05,.84,false)
 // Whitewashed public temple entrance, stone steps and blue doorway on
 // western court edge. Roof proportions are photo-informed visual art.
 B(-11.8,1.83,-.65,7.6,3.4,10.0,iv)
 B(-8.0,1.67,-.65,.075,2.36,2.05,colors.blue);B(-7.95,1.63,-.65,.06,1.90,1.34,0x292c28)
 for(const sign of [-1,1]){B(-7.96,1.65,-.65+sign*1.23,.18,2.35,.23,0xd0b77a);B(-7.82,.67,-.65+sign*1.22,.26,.20,.40,red)}
 B(-11.8,3.78,-.65,8.04,.29,10.5,0xd3c7ae);B(-11.8,4.04,-.65,7.7,.18,10.1,iv)
 for(let z=-5.0;z<4.4;z+=.67)B(-7.92,4.18,z,.15,.30,.22,iv)
 for(let i=0;i<4;i++)B(-7.45+i*.27,.55-i*.11,-.65,.42,.15,2.65,0xb6a797)
 B(-8.05,3.10,-.65,.14,.30,2.66,0xbda277)
 // Pale courtyard balustrade and red striped side walls, weathered stone.
 for(const z of [-11.5,11.5]){B(0,.71,z,30,.93,.33,iv);for(let x=-14;x<14;x+=2.0)B(x,.71,z,.35,.95,.35,red);B(0,1.19,z,30,.12,.48,0xccc0aa)}
 B(-15.1,1.2,0,.42,2.0,23,iv)
 for(let z=-10;z<11;z+=1.4)B(-14.86,1.35,z,.12,1.50,.39,red)
 // Respectful simplified Nandi silhouette on public platform.
 B(8.1,.28,-5.1,2.3,.30,1.3,0xa89983)
 m.oval(X+8.1,Y+.70,Z-5.14,.79,.39,.44,0x6d6b61);m.oval(X+7.38,Y+.82,Z-5.14,.39,.35,.32,0x6d6b61)
 m.oval(X+7.18,Y+.94,Z-5.14,.26,.23,.24,0x777268)
 for(const side of [-1,1])m.rod([X+7.19,Y+1.03,Z-5.14+side*.21],[X+7.28,Y+1.39,Z-5.14+side*.18],.065,0x8e897c,.022,6)
 // A few benches along public terrace, away from the source path.
 for(const z of [-8,7]){B(10.5,.52,z,1.9,.17,.55,0xad9d87);for(const k of [-1,1])B(10.5+k*.67,.28,z,.21,.45,.43,0x968976)}
 const mesh=textured(m.mesh());mesh.castShadow=mesh.receiveShadow=true;g.add(mesh);return g
}
export function hillEntries(data,{high=true}={}){
 if(!data)return []
 const tiles=new Map()
 for(const kind of ['trees','rocks','bush'])for(const item of data[kind]||[]){
  // Far forest tiles retain lower representative density on phone, with
  // exact close path density and larger exposed rock silhouettes.
  const key=item.slice(0,2).map(v=>Math.floor(v/112)).join(':')
  if(!tiles.has(key))tiles.set(key,{trees:[],rocks:[],bush:[]});tiles.get(key)[kind].push(item)
 }
 const entries=[]
 for(const [key,items] of tiles){const pts=[...items.trees,...items.rocks,...items.bush];entries.push({key:'hill:nature:'+key,bounds:bound(pts),build:()=>natureTile(items,high)})}
 for(let i=0;i<hillStepSpecs.length;i+=2){const section=hillStepSpecs.slice(i,i+2);entries.push({key:'hill:stairs:'+i,bounds:bound(section.flatMap(s=>[s.a,s.b])),build:()=>flights(section,high)})}
 entries.push({key:'hill:gate',bounds:bound([hillGate]),build:gate},{key:'hill:parking',bounds:bound(data.parking?.length?data.parking:[hillGate]),build:()=>parking(data.parking)},{key:'hill:temple',bounds:[-2855,-2811,-1173,-1135],build:()=>temple(high)})
 return entries.map(e=>({...e,build:()=>{const o=e.build();o.traverse(m=>{if(m.isMesh)m.userData.antaragangeHill=true});return o}}))
}
export function hillCollisions(p,index,data){
 if(!hillScope(p)||!data)return
 for(const [x,z,rx,ry,rz] of data.rocks||[]){if(dist(p,[x,z])>165)continue;const y=grade(x,z);index.box(x,y+ry*.36,z,rx*1.38,ry*1.42,rz*1.38)}
 for(const [x,z,h,r] of data.trees||[]){if(dist(p,[x,z])>165)continue;index.box(x,grade(x,z)+h*.34,z,.48,h*.68,.48)}
}
// Auxiliary source trails are terrain-draped visual only. Never added to road graph.
export function hillAuxPath(a,b,box,kind){
 const len=dist(a,b);if(!len)return
 const N=Math.ceil(len/3),r=Math.atan2(b[0]-a[0],b[1]-a[1])
 for(let i=0;i<N;i++){const A=mix(a,b,i/N),B=mix(a,b,(i+1)/N),p=mix(A,B,.5),y=grade(...A),z=grade(...B)
  box(p[0],(y+z)/2+.045,p[1],kind==='track'?2.2:1.2,.07,len/N+.04,0xa7967d,r,-Math.atan2(z-y,len/N),false,-1)
 }
}
