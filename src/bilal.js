import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {grade} from './antaragange.js'
import {dist} from './roads.js'
import {motorcycle} from './traffic.js'

// The public-road viewpoint uses an existing OSM junction on way 72102109.
// Actual roof outlines derive from Overture/Google Open Buildings, not
// Google Maps imagery. Qualitative exterior traits come from dated public
// street-level visual references and the resident's identification.
export const bilalRoad=[754.8,-1144]
export const bilalTarget=[711,-1144]
export const bilalBounds=[610,-1250,800,-1040]
export const bilalCourtyard=Object.freeze({left:-10.9,right:5.5,depth:-22.0,gateHalf:3.20})
export const bilalNorthAnnexId='overture:18010abd-f4b3-44b0-af2d-68ad6faaec52'
// Front wall is set out against the mapped bent road rather than being an
// arbitrary rectangle parallel to the mosque roof. Keep a dusty apron
// (7.8m from the estimated road centre) before the actual traffic lanes.
const frontRoad=[[751.6,-1124.4],[754.8,-1144],[756,-1153.3],[752.4,-1168.6]]
function roadX(z){for(let i=1;i<frontRoad.length;i++){const [a,b]=[frontRoad[i-1],frontRoad[i]];if(z>=b[1])return a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1])}return frontRoad.at(-1)[0]}
export function bilalGateDepth(f,u){let d=bilalCourtyard.depth;for(let i=0;i<4;i++){const [x,z]=f.local(u,d);d+=(roadX(z)-7.8-x)/f.inward[0]}return d}
export function bilalCourtRing(record){const f=bilalFrame(record),{left,right}=bilalCourtyard,n=12;return [f.local(left,0),...Array.from({length:n+1},(_,i)=>{const u=left+(right-left)*i/n;return f.local(u,bilalGateDepth(f,u))}),f.local(right,0)]}
export function bilalContextRoofs(layout){return layout.buildings.filter(b=>b[0]!==layout.contextFeatures?.northAnnex?.id)}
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
// Original subtle architectural mosaic, not derived from a photograph.
// Tiny warm-white ceramic squares and staggered mortar joints make the
// observed minaret shaft read as textured masonry, even from the roadway.
function minaretTile(){
 const W=128,H=128,pixels=new Uint8Array(W*H*4)
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const row=y>>3,col=(x+(row%2)*4)>>3
  const seam=(y%8===0)||((x+(row%2)*4)%8===0)
  const jitter=((row*71+col*37)%9)-4,v=seam?197:236+jitter,i=(y*W+x)*4
  pixels.set([v,Math.min(255,v+1),Math.max(0,v-4),255],i)
 }
 const map=new T.DataTexture(pixels,W,H,T.RGBAFormat)
 map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping
 map.repeat.set(6,12);map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter
 map.generateMipmaps=true;map.needsUpdate=true
 return map
}


function model(scene,record,name,decorate){
 const f=bilalFrame(record),frame=new T.Group(),pieces=new Map(),base=grade(...f.local(0,f.depth/2))
 frame.name=name;frame.position.set(f.front[0],base,f.front[1]);frame.rotation.y=f.angle
 const add=(g,color,cast=true,texture=null)=>{
  const key=color+':'+Number(cast)+':'+(texture?'tile':'plain')
  if(!pieces.has(key))pieces.set(key,{color,cast,texture,list:[]})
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
  const g=new T.TorusGeometry(r,t,6,32);g.rotateX(Math.PI/2);g.translate(x,y,z);add(g,color)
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
 function arch(x,y,z,w,h,trim=0.15,fill=dark,trimColor=mint){
  const recess=archPath(w,h,x,y),g=new T.ShapeGeometry(recess,16)
  if(fill!==null){g.translate(0,0,z);add(g,fill,false)}else g.dispose()
  const surround=archPath(w+trim*2,h+trim*1.6,x,y-trim*.25)
  surround.holes.push(new T.Path(recess.getPoints(18)))
  const bg=new T.ShapeGeometry(surround,18);bg.translate(0,0,z-.035);add(bg,trimColor)
  const inner=archPath(w+trim*.55,h+trim*.5,x,y)
  inner.holes.push(new T.Path(recess.getPoints(18)))
  const ig=new T.ShapeGeometry(inner,18);ig.translate(0,0,z-.051);add(ig,lightWhite)
 }
 // Extruded masonry with real openings in the facade, not painted dark
 // panels stuck to a box. Positions are wall-local X/Y. Rotation places
 // the same construction on the north side (local x=-width/2).
 function piercedWall(w,h,openings,at=[0,0,0],angle=0,th=.22,col=white,rim=shadowWhite){
  const face=new T.Shape();face.moveTo(-w/2,0);face.lineTo(w/2,0);face.lineTo(w/2,h);face.lineTo(-w/2,h);face.closePath()
  const translate=g=>g.rotateY(angle).translate(...at)
  for(const [x,y,aw,ah] of openings){
   const opening=archPath(aw,ah,x,y);face.holes.push(new T.Path(opening.getPoints(16).reverse()))
   const surround=archPath(aw+.15,ah+.12,x,y-.035)
   surround.holes.push(new T.Path(opening.getPoints(16).reverse()))
   const r=new T.ShapeGeometry(surround,12);r.translate(0,0,-.012);add(translate(r),rim)
  }
  const g=new T.ExtrudeGeometry(face,{depth:th,bevelEnabled:false,curveSegments:12});add(translate(g),col)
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
 decorate({f,base,frame,box,cyl,sphere,torus,line3,arch,piercedWall,crown,dome,finial,add})
 for(const {color,cast,texture,list} of pieces.values()){
  const converted=list.map(g=>g.index?g.toNonIndexed():g)
  const g=mergeGeometries(converted)
  if(!g)throw Error('Bilal mesh merge failed')
  const mesh=new T.Mesh(g,new T.MeshLambertMaterial({color,side:T.DoubleSide,...(texture?{map:texture}:{})}))
  mesh.castShadow=cast;mesh.receiveShadow=true;frame.add(mesh)
  for(const old of new Set([...list,...converted]))old.dispose()
 }
 scene.add(frame);return frame
}
function mosque(scene,record){
 return model(scene,record,'Bilal Masjid · white mosque',({f,base,frame,box,cyl,sphere,torus,line3,arch,piercedWall,crown,dome,finial,add})=>{
  const w=f.width,d=f.depth,h=record.height_m
  // January 2023 frontal and canal-side views: open arcaded two-storey
  // exterior, pale white walls, narrow mint courses, deep shadowed
  // verandas. Ground and roof retain the independent source rectangle.
  box(0,.19,d/2,w+.15,.38,d+.10,ivory)
  box(0,h*.50,d/2,w,.20,d,ivory)
  box(0,h-.10,d/2,w,.22,d,lightWhite)
  box(0,h*.54,d-.14,w,.98*h,.28,white) // unseen west remains neutral
  box(w/2-.13,h*.52,d/2,.26,h,d,white) // south partly screened by adjoining roofs
  // Shadowed inner walls approximately one bay behind the actual
  // street-facing arches. No furnished or invented prayer interior.
  box(0,2.0,2.0,w-.5,3.35,.16,0x989b91)
  box(0,h*.74,2.0,w-.50,h*.43,.16,0x989b91)
  box(-w/2+1.7,h*.51,d/2,.15,h*.96,d-.4,0x989b91)
  const pw=w*.305,doorW=pw*.76,openings=[]
  for(const side of [-1,1])for(const j of [0,1]){
   const x=side*w*(.242+j*.143)
   openings.push([x,.44,w*.10,h*.344],[x,h*.548,w*.10,h*.275])
  }
  openings.push([0,.36,pw*.83,h*.81])
  piercedWall(w,h,openings,[0,0,0],0,.24,white,shadowWhite)
  box(0,h*.48,-.045,w,.105,.18,mint)
  box(0,h*.51,-.056,w,.12,.17,shadowWhite)
  box(0,h*.97,d/2,w+.24,.16,d+.22,mintDeep)
  box(0,h+.04,d/2,w+.38,.13,d+.30,lightWhite)
  crown(w,d,h+.10,white,.75,true)
  // Single tall recessed pointed portal, pale trim and layered masonry.
  // The wood-and-glass door is inset behind the arch rather than painted
  // on the front plane. Non-text gold decoration approximates the
  // visible architectural plaque without reproducing sacred lettering.
  const portal=[0,.38,pw*.83,h*.80]
  piercedWall(pw+.40,h*.98,[portal],[0,.02,-.36],0,.35,white,shadowWhite)
  for(const side of [-1,1])box(side*(pw/2+.10),h*.50,-.38,.13,h*.96,.14,mint)
  box(0,h-.07,-.27,pw+.44,.22,.50,lightWhite)
  box(0,.37,.70,doorW+.38,.16,1.45,0x6c6b60)
  box(0,.23,-.54,doorW+.72,.16,.72,shadowWhite)
  arch(0,.49,.82,doorW,h*.70,.12,0x705141,shadowWhite)
  box(0,2.15,.77,doorW,3.30,.17,0x744630)
  for(const side of [-1,1]){
   const x=side*doorW/4
   box(x,2.12,.665,doorW/2-.04,3.2,.055,0xa16b45)
   for(let k=0;k<3;k++){
    box(x,1.13+k*.90,.605,doorW*.38,.73,.035,0x795036)
    box(x,1.13+k*.90,.577,doorW*.33,.63,.027,0xb58259)
   }
   box(side*.10,2.05,.55,.055,.24,.08,gold)
  }
  arch(0,3.65,.73,doorW,h*.32,.095,0x46706c,shadowWhite)
  for(let j=0;j<3;j++)for(let k=0;k<2;k++){
   const x=(j-1)*doorW*.30,y=3.98+k*.62
   box(x,y,.665,doorW*.27,.53,.05,(j+k)%2?0xc0d4bc:0x82a89b)
  }
  for(const x of [-doorW*.167,doorW*.167])box(x,4.32,.61,.075,1.73,.045,0x875d42)
  box(0,4.30,.61,doorW*.94,.07,.04,0x875d42)
  box(0,h-.48,-.407,pw*.95,.44,.10,0x35443d)
  for(let j=0;j<13;j++){
   const x=(j-6)*pw*.067
   box(x,h-.48,-.469,.105,.11,.04,gold,Math.PI/4)
   box(x+.10,h-.42,-.47,.022,.17,.035,gold)
  }

  // North (canal) Jan 2023 side elevation: a broad two-level arcade,
  // long upper balcony, patterned cream balustrade, scalloped overhangs
  // and thin green edge courses. Repetition count visually approximate.
  const northOpen=[],upperN=10,lowerN=8,nSpan=d-.8
  for(let i=0;i<lowerN;i++)northOpen.push([-nSpan/2+nSpan*(i+.5)/lowerN,.47,nSpan/lowerN*.67,h*.345])
  for(let i=0;i<upperN;i++)northOpen.push([-nSpan/2+nSpan*(i+.5)/upperN,h*.56,nSpan/upperN*.62,h*.26])
  piercedWall(d,h,northOpen,[-w/2,0,d/2],Math.PI/2,.22,white,shadowWhite)
  const balconyX=-w/2-.59,ledgeY=h*.50
  box(-w/2-.48,ledgeY,d/2,1.12,.15,d-.12,white)
  box(-w/2-.98,ledgeY+.05,d/2,.19,.20,d-.16,mintDeep)
  box(balconyX,ledgeY+.11,d/2,.12,.15,d-.15,mint)
  const railX=-w/2-.93,railBase=ledgeY+.17
  box(railX,railBase+.06,d/2,.12,.12,d-.14,white)
  box(railX,railBase+.77,d/2,.15,.12,d-.14,white)
  for(let i=0;i<=upperN;i++){
   const z=.12+(d-.24)*i/upperN
   box(railX,railBase+.46,z,.20,.83,.20,ivory)
   sphere(railX,railBase+.88,z,.13,lightWhite,.85)
  }
  for(let i=0;i<upperN;i++){
   const z=.12+(d-.24)*(i+.5)/upperN,bay=(d-.24)/upperN
   // Sparse repeated diamond lattice reads as the photographed decorative
   // screen yet batches with the rest of the limestone geometry.
   for(let k=-2;k<=2;k++){
    const q=z+k*bay*.15
    line3([railX,railBase+.20,q-.11],[railX,railBase+.68,q+.11],.034,ivory,5)
    line3([railX,railBase+.20,q+.11],[railX,railBase+.68,q-.11],.034,ivory,5)
   }
   // Cream shallow scalloped fascia under the projected roof slab.
   const a=bay*.48,shape=new T.Shape()
   shape.moveTo(-a,.0);shape.quadraticCurveTo(0,.43,a,0);shape.lineTo(a,.55);shape.lineTo(-a,.55);shape.closePath()
   const g=new T.ExtrudeGeometry(shape,{depth:.10,bevelEnabled:false,curveSegments:7})
   g.rotateY(Math.PI/2).translate(-w/2-.63,h-.65,z);add(g,ivory)
  }
  box(-w/2-.43,h-.03,d/2,1.10,.14,d-.08,lightWhite)
  box(-w/2-.92,h+.04,d/2,.15,.10,d-.08,mintDeep)
  // Secondary small pale circular rooftop feature near west end is
  // visible in the aerial and canal-side silhouettes. Use a neutral cap
  // rather than asserting it is a religious dome/entrance.
  const rearR=Math.min(w*.11,d*.09),rearZ=d*.82
  cyl(0,h+.35,rearZ,rearR*.77,rearR*.81,.50,white,32)
  dome(0,h+.60,rearZ,rearR,rearR*.67,lightWhite,null,0)
  finial(0,h+.60+rearR*.67,rearZ,.34,silver)
  const r=Math.min(w*.176,d*.148),drumY=h+.32,dc=d*.23
  cyl(0,drumY+.33,dc,r*.70,r*.74,.66,white,64)
  torus(0,drumY+.18,dc,r*.73,.075,mintDeep)
  torus(0,drumY+.62,dc,r*.71,.06,mint)
  dome(0,drumY+.66,dc,r,r*1.18,lightWhite,ivory,32,false,9,.73)
  torus(0,drumY+.66+r*1.2*.83,dc,r*.37,.046,mintDeep)
  finial(0,drumY+.66+r*1.2,dc,1.0,silver,true)
  // The only visible large minaret was at the south-east corner. A solid
  // masonry cylindrical tower, repeated shallow bands, two balconies and
  // an open column gallery below a ribbed white onion cap.
  const x=w/2-2.0,z=1.9,rr=1.33,sh=h+7.40
  cyl(x,.35,z,rr+.19,rr+.27,.70,ivory,32)
  const texturedShaft=new T.CylinderGeometry(rr*.91,rr,sh,40);texturedShaft.translate(x,sh/2+.32,z);add(texturedShaft,0xffffff,true,minaretTile())
  // Narrow pale masonry rings, not heavy green stripes.
  for(const y of [h*.40,h*.72,h+1.8,h+4.7])torus(x,y,z,rr*(1-.09*y/sh)+.015,.044,shadowWhite)
  for(const y of [h-.65,h+7.22]){
   cyl(x,y,z,rr*1.43,rr*.99,.37,white,40)
   cyl(x,y+.25,z,rr*1.48,rr*1.48,.17,lightWhite,40)
   torus(x,y+.39,z,rr*1.40,.055,mint)
   for(let j=0;j<18;j++){
    const a=j*Math.PI/9,b=(j+1)*Math.PI/9
    cyl(x+rr*1.39*Math.cos(a),y+.53,z+rr*1.39*Math.sin(a),.055,.055,.46,lightWhite,8)
    line3([x+rr*1.39*Math.cos(a),y+.76,z+rr*1.39*Math.sin(a)],[x+rr*1.39*Math.cos(b),y+.76,z+rr*1.39*Math.sin(b)],.045,lightWhite)
   }
  }
  // Three mint rings below the high open gallery.
  for(const y of [h*.42,h*.71,h+1.65,h+4.45])cyl(x,y,z,rr*(1-.09*y/sh)*1.035,rr*(1-.09*y/sh)*1.035,.13,shadowWhite,32)
  const galleryY=h+7.67
  for(let j=0;j<8;j++){const a=j*Math.PI/4
   cyl(x+rr*.82*Math.cos(a),galleryY+1.0,z+rr*.82*Math.sin(a),.12,.12,2.0,lightWhite,10)
  }
  cyl(x,galleryY+2.05,z,rr*1.21,rr*1.13,.29,lightWhite)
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
  const {left,right,gateHalf}=bilalCourtyard
  const gateDepth=u=>bilalGateDepth(f,u),gateD=gateDepth(0)
  const level=(u,d)=>grade(...f.local(u,d))-base
  // Contoured dusty forecourt, broken up by muted tonal variation rather
  // than a shiny solid tile. It uses the same corrected ground as the game.
  const patches=[[],[],[]]
  for(let u=left;u<right;u+=1.0)for(let i=0;i<22;i++){
   const p=patches[(Math.abs(Math.floor(u)*37+i*13))%3],u1=Math.min(right,u+1),d=(1-i/22)*gateDepth(u),d0=(1-i/22)*gateDepth(u1),d1=(1-(i+1)/22)*gateDepth(u1),d2=(1-(i+1)/22)*gateDepth(u)
   const a=[u,level(u,d)+.025,d],b=[u1,level(u1,d0)+.025,d0],c=[u1,level(u1,d1)+.025,d1],e=[u,level(u,d2)+.025,d2]
   p.push(...a,...b,...c,...a,...c,...e)
  }
  for(const [i,pos] of patches.entries()){
   const floor=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(pos,3)).setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2))
   floor.computeVertexNormals();add(floor,[0xbba280,0xbfa887,0xbfa887][i],false)
  }
  // The 2023 front photo shows white low panel walls and sand-coloured
  // pyramid pier caps. Partition into short courses to follow the grade.
  function cap(x,y,z,w,h){
   const g=new T.CylinderGeometry(0,w*.72,h,4);g.rotateY(Math.PI/4);g.translate(x,y+h*.5,z);add(g,0xcab898)
  }
  function pier(x,z,wide=.67,height=1.62){
   const y=level(x,z)
   box(x,y+height*.5,z,wide,height,wide,white)
   box(x,y+height,z,wide+.09,.10,wide+.09,ivory)
   cap(x,y+height+.06,z,wide+.09,.27)
  }
  for(const [a,b] of [[left,-gateHalf],[gateHalf,right]]){
   const n=Math.ceil((b-a)/1.70)
   for(let i=0;i<n;i++){
    const u0=a+(b-a)*i/n,u1=a+(b-a)*(i+1)/n,u=(u0+u1)/2,d0=gateDepth(u0),d1=gateDepth(u1),d=(d0+d1)/2,len=Math.hypot(u1-u0,d1-d0),y=level(u,d),theta=-Math.atan2(d1-d0,u1-u0)
    const panel=(hh,ww,dep,c,v=0,extra=0)=>add(new T.BoxGeometry(ww,hh,dep).rotateY(theta).translate(u,y+v,d+extra),c)
    panel(1.06,len+.012,.38,white,.53)
    panel(.115,len+.025,.47,ivory,1.08)
    for(const yy of [.28,.64])panel(.025,len-.06,.012,shadowWhite,yy,-.204)
   }
   pier(a,gateDepth(a),.58,1.45)
   pier(b,gateDepth(b),.58,1.45)
  }
  // Side boundary: low masonry and dark narrow metal fence, returning
  // toward the mosque. Ground-level rail/collision only within the
  // visible open forecourt envelope (not a cadastral boundary).
  for(const u of [left,right]){
   const gateD=gateDepth(u),n=Math.ceil((-gateD-2)/1.45)
   for(let i=0;i<n;i++){
    const d=gateD+(-2-gateD)*(i+.5)/n,len=(-2-gateD)/n,y=level(u,d)
    box(u,y+.30,d,.22,.60,len+.015,white)
    box(u,y+.61,d,.26,.08,len+.02,ivory)
    for(const yy of [.73,1.22])box(u,y+yy,d,.055,.055,len+.01,0x485347)
    for(let k=0;k<5;k++){
     const z=d+(k-2)*len/5
     box(u,y+1.04,z,.040,.66,.04,0x485347)
     cyl(u,y+1.39,z,0,.052,.12,0x485347,5)
    }
   }
  }
  // Both gate leaves remain open, silver-gray lower panels and gold
  // ornament above visible in the Jan 2023 photograph. They do not
  // occupy the central 6.4-m clear passage.
  for(const side of [-1,1]){
   const u=side*gateHalf,gateD=gateDepth(u),y=level(u,gateD),leafD=gateD+1.60
   box(u,y+.35,leafD,.07,.60,3.0,silver)
   for(const yy of [.11,.66,1.40])box(u,y+yy,leafD,.06,.065,3.0,0x46554b)
   for(let i=0;i<=11;i++){
    const z=gateD+.18+i*.265,yy=1.56+.26*Math.sin(Math.PI*i/11)
    box(u,y+(yy+.68)/2,z,.043,yy-.68,.043,0x46554b)
    cyl(u,y+yy,z,0,.052,.13,gold,5)
    if(i<11){
     const nz=gateD+.18+(i+1)*.265,ny=1.56+.26*Math.sin(Math.PI*(i+1)/11)
     line3([u,y+yy,z],[u,y+ny,nz],.027,0x46554b,6)
    }
    if(i>0&&i<11){
     const r=.072,g=new T.TorusGeometry(r,.022,5,12);g.rotateY(Math.PI/2);g.translate(u,y+1.12,z);add(g,gold)
    }
   }
  }
  // A tall two-head light mast is visible south of the entrance, not a
  // precise surveyed installation. Fit it outside the open gate axis.
  const lampU=5.0,lampD=-14.9,lampY=level(lampU,lampD)
  cyl(lampU,lampY+3.95,lampD,.085,.125,7.9,0x858781,12)
  box(lampU,lampY+.22,lampD,.35,.44,.35,shadowWhite)
  box(lampU,lampY+7.76,lampD,1.58,.075,.09,0x858781)
  for(const j of [-1,1]){
   const g=new T.CylinderGeometry(.27,.30,.16,22);g.rotateX(Math.PI*.28);g.translate(lampU+j*.66,lampY+7.93,lampD-.15);add(g,0x485347)
   const l=new T.CylinderGeometry(.245,.245,.032,22);l.rotateX(Math.PI*.28);l.translate(lampU+j*.66,lampY+7.865,lampD-.08);add(l,ivory)
  }
  // Two simple, already-provided game motorcycle instances along the
  // side walls, outside the door and central gate axis. Observed parked
  // bikes support the category; quantity and placement are illustrative.
  const bike=motorcycle(true),parked=new T.InstancedMesh(bike.geometry,bike.material,2)
  for(const [i,u,d] of [[0,left+1.65,-3.5],[1,right-1.25,-4.7]]){
   const m=new T.Matrix4(),q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),i?-.6:.75)
   m.compose(new T.Vector3(u,level(u,d)+.025,d),q,new T.Vector3(.93,.93,.93));parked.setMatrixAt(i,m)
  }
  parked.computeBoundingBox();parked.computeBoundingSphere();parked.castShadow=true;parked.receiveShadow=true;frame.add(parked)

 })
}
function shrine(scene,record,veranda){
 return model(scene,record,'Bilal Masjid · adjacent green-domed dargah',({f,base,box,cyl,torus,dome,finial,add})=>{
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

  const r=Math.min(w*.23,d*.30),dc=d*.39,y=h+.31
  cyl(0,y+.21,dc,r*.7,r*.77,.42,mint)
  torus(0,y+.10,dc,r*.77,.055,ivory)
  dome(0,y+.4,dc,r,r*1.05,green,greenTop,0,true)
  finial(0,y+.4+r*1.05,dc,.67,silver)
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
  // A third lower green-tipped shaft is visible behind the main dome in
  // the 123 Tippu Sultan Road panorama. Exact position is not measured.
  const rx=-w*.20,rz=d*.76,ry=h+2.55
  cyl(rx,ry*.5,rz,.25,.32,ry,mint,16)
  for(const yy of [h+.2,h+1.25,ry-.19])cyl(rx,yy,rz,.36,.34,.16,ivory,16)
  cyl(rx,ry+.30,rz,.04,.33,.57,greenDark,16);finial(rx,ry+.61,rz,.18,silver)
  // Repeating narrow eave trim/ventilators on the otherwise neutral
  // side elevations. No speculative rear doors or interior tombs.
  for(const side of [-1,1]){
   box(side*(w/2-.06),h-.30,d/2,.12,.21,d+.05,mintDeep)
   box(side*(w/2+.01),.34,d/2,.10,.39,d,shadowWhite)
   for(let i=0;i<3;i++){
    const z=d*(i+.9)/3.6
    box(side*(w/2+.03),h*.74,z,.05,.50,.80,shadowWhite)
    for(let k=0;k<4;k++)box(side*(w/2+.055),h*.74-.16+k*.10,z,.025,.032,.73,dark)
   }
  }
  // The visually corroborated lower screened annex lies between the
  // independent dargah and shop roofs. Preserve the review-only source
  // ring; do not imply its exact function, interior or surveyed height.
  if(veranda?.ring){
   const vf=bilalFrame(veranda),a=vf.front.map((v,i)=>v-f.front[i])
   const tx=a[0]*f.across[0]+a[1]*f.across[1],tz=a[0]*f.inward[0]+a[1]*f.inward[1]
   const theta=vf.angle-f.angle,dy=grade(...vf.local(0,vf.depth/2))-base
   const vw=vf.width,vd=vf.depth,vh=veranda.render_height_m
   const vb=(x,y,z,ww,hh,dd,col)=>{
    const g=new T.BoxGeometry(ww,hh,dd);g.translate(x,y,z).rotateY(theta).translate(tx,dy,tz);add(g,col)
   }
   vb(0,.13,vd/2,vw,.26,vd,ivory)
   vb(0,vh*.47,vd-.10,vw,vh*.94,.20,ivory)
   vb(0,.43,.06,vw,.86,.12,ivory)
   vb(0,vh-.20,vd/2,vw,.17,vd,0x867966)
   vb(0,vh-.08,vd/2,vw,.08,vd,0xa99a80)
   for(let x=-vw/2+.08;x<vw/2;x+=.32)vb(x,vh-.020,vd/2,.04,.04,vd,0x867966)
   const bays=6,span=vw/bays
   for(let i=0;i<bays;i++){
    const x=-vw/2+(i+.5)*span
    vb(x,1.80,.08,span-.08,1.80,.035,0x9ea298)
    vb(x,.89,.015,span-.10,.10,.075,white)
    vb(x,2.68,.015,span-.10,.10,.075,white)
    for(let k=0;k<=5;k++)vb(x-span*.43+k*span*.86/5,1.80,.015,.038,1.76,.045,white)
    for(let k=0;k<=4;k++)vb(x,1.02+k*.38,.015,span-.13,.035,.043,white)
    vb(x-span*.49,1.50,.025,.13,2.81,.14,white)
   }
   for(const side of [-1,1]){
    vb(side*(vw/2-.09),.48,vd/2,.16,.96,vd,ivory)
    for(let k=0;k<=5;k++)vb(side*(vw/2-.09),vh*.53,vd*k/5,.12,vh*.80,.12,white)
   }
  }
 })
}
function northAnnex(scene,record){
 return model(scene,record,'Bilal north forecourt · canal-side low roof',({f,box,add})=>{
  const w=f.width,d=f.depth,h=record.render_height_m??record.height_m
  box(0,h*.45,d/2,w,h*.9,d,0xe0d6bd)
  box(0,.16,d/2,w+.05,.32,d+.04,0x918578)
  box(0,h*.9,d/2,w+.28,.12,d+.29,0x718e9f)
  for(let x=-w/2;x<=w/2;x+=.20)box(x,h*.9+.075,d/2,.065,.085,d+.31,0x9aadb7)
  // Anonymous low service frontage, actual use and door placement unknown.
  box(0,1.33,-.025,1.4,2.28,.06,0x625b4d)
  box(0,2.52,-.042,1.59,.14,.1,0xb9ab91)
  box(-w*.29,1.67,-.042,1.02,.83,.06,0x747a70)
  box(-w*.29,1.67,-.08,.045,.81,.045,0xb1ab97)
  for(let k=0;k<11;k++)box(-w/2+.27+k*(w-.55)/10,.42,-.033,.10,.16,.035,0x9a8a72)
 })
}
export function bilalLandmark(scene,layout){
 if(!layout?.landmarks?.mosque||!layout?.landmarks?.dargah)throw Error('Bilal layout is absent')
 const group=new T.Group();group.name='Khaki Shah Mohalla · Bilal mosque and dargah'
 mosque(group,layout.landmarks.mosque)
 shrine(group,layout.landmarks.dargah,layout.contextFeatures?.screenedVeranda)
 if(layout.contextFeatures?.northAnnex)northAnnex(group,layout.contextFeatures.northAnnex)
 scene.add(group);return group
}
export function bilalCollisions(p,layout,collision){
 if(dist(p,bilalTarget)>300||!layout?.landmarks)return
 for(const b of Object.values(layout.landmarks))collision.outline(b.ring)
 const f=bilalFrame(layout.landmarks.mosque),{left,right,gateHalf}=bilalCourtyard
 for(const [a,b] of [[left,-gateHalf],[gateHalf,right]]){
  const n=Math.ceil((b-a)/1.70)
  for(let i=0;i<n;i++){const u0=a+(b-a)*i/n,u1=a+(b-a)*(i+1)/n,p0=f.local(u0,bilalGateDepth(f,u0)),p1=f.local(u1,bilalGateDepth(f,u1)),[x,z]=[(p0[0]+p1[0])/2,(p0[1]+p1[1])/2],angle=-Math.atan2(p1[1]-p0[1],p1[0]-p0[0]);collision.box(x,grade(x,z)+.53,z,dist(p0,p1),1.06,.38,angle)}
 }
 for(const side of [-1,1]){
  const u=side*gateHalf,d=bilalGateDepth(f,u),[x,z]=f.local(u,d);collision.box(x,grade(x,z)+.83,z,.67,1.66,.67,f.angle)
  const [lx,lz]=f.local(u,d+1.60);collision.box(lx,grade(lx,lz)+.98,lz,.08,1.70,3.0,f.angle)
 }
 for(const u of [left,right]){
  const d=bilalGateDepth(f,u),n=Math.ceil((-d-2)/1.45)
  for(let i=0;i<n;i++){
   const len=(-d-2)/n,z0=d+len*(i+.5),[x,z]=f.local(u,z0)
   collision.box(x,grade(x,z)+.69,z,.26,1.38,len+.03,f.angle)
  }
 }
 const lamp=f.local(5,-14.9);collision.box(lamp[0],grade(...lamp)+.6,lamp[1],.35,1.2,.35,0)
 for(const b of Object.values(layout.contextFeatures||{}))if(b?.ring)collision.outline(b.ring)
}
