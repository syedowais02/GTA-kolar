import {sharadaFork,forkCollisions} from './sharada-fork.js'
import {clinicCorner,clinicCollisions,signalBase} from './antaragange-corner.js'
import {fleetSigns} from './fleet.js'
import {grade} from './antaragange.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {dist,gap,nearby,mix} from './roads.js'

// The Doddapet terminal (not the maintenance depot or KGF), OSM
// premises 496076059. The exact modern bay count/roof layout is unverified;
// geometry is an original, reference-informed model on mapped footprints.
export const busStandCenter=[234,-546]
const blue=0x2986ad,cream=0xe7e4d9,grey=0x696c69,steel=0x35434a,red=0xbd3234
const mappedFirst=[[161,-576.4],[170.3,-558.6],[206.5,-506.6],[207.7,-512.4],[240.8,-484.4],[253.9,-478.5],[259.8,-463.4],[269.9,-483.9]]
export function busStandFootprint(ring){
 return ring.length>=4&&ring.every(([x,z])=>x>150&&x<288&&z>-586&&z<-454)&&mappedFirst.some(p=>ring.some(q=>dist(p,q)<.3))
}
function shape(ring){return new T.Shape(ring.map(([x,z])=>new T.Vector2(x,-z)))}
function frame(ring){
 let longest=0,a,b
 for(let i=1;i<ring.length;i++){const q=ring[i-1],p=ring[i],d=dist(p,q);if(d>longest){longest=d;a=q;b=p}}
 const center=ring.slice(0,-1).reduce((p,q)=>[p[0]+q[0]/(ring.length-1),p[1]+q[1]/(ring.length-1)],[0,0])
 const yaw=Math.atan2(b[0]-a[0],b[1]-a[1]),c=Math.cos(yaw),s=Math.sin(yaw)
 const width=Math.max(...ring.map(([x,z])=>Math.abs((x-center[0])*c-(z-center[1])*s)))*2
 const front=Math.sign((busStandCenter[0]-center[0])*c-(busStandCenter[1]-center[1])*s)||1
 const at=(u,v)=>[center[0]+c*u+s*v,center[1]-s*u+c*v]
 return {center,yaw,width,length:longest,front,at}
}
const collisionSpecs=[]
export function busStandLandmark(scene,layout){
 const group=new T.Group(),pieces=new Map()
 collisionSpecs.length=0
 const add=(g,color,cast=true)=>{
  // Retain all the existing architecture and horizontal coordinates.
  // Conform it to the same coarse site grade used by the road and ground.
  // This is a continuous game surface, not surveyed finished platform levels.
  const p=g.attributes.position
  for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)+grade(p.getX(i),p.getZ(i)))
  g.computeVertexNormals()
  const k=color+':'+Number(cast);if(!pieces.has(k))pieces.set(k,{color,cast,list:[]});pieces.get(k).list.push(g)
 }
 function surface(ring,y,color,subdivide=false){
  let g=new T.ShapeGeometry(shape(ring))
  if(subdivide){
   const old=g.toNonIndexed(),pos=old.attributes.position,points=[]
   const vertex=i=>[pos.getX(i),pos.getY(i)]
   const split=(a,b,c,n)=>{
    if(!n){for(const q of [a,b,c])points.push(q[0],q[1],0);return}
    const u=mix(a,b,.5),v=mix(b,c,.5),w=mix(c,a,.5)
    split(a,u,w,n-1);split(u,b,v,n-1);split(w,v,c,n-1);split(u,v,w,n-1)
   }
   // Approx. 3m triangles at worst, smaller inside; material and
   // boundary are unchanged. Uniform subdivision avoids T-junction seams.
   for(let i=0;i<pos.count;i+=3)split(vertex(i),vertex(i+1),vertex(i+2),6)
   g.dispose();old.dispose()
   g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3))
   g.computeVertexNormals()
  }
  g.rotateX(-Math.PI/2);g.translate(0,y,0);add(g,color,false)
 }
 function wb(x,y,z,w,h,l,color,r=0,solid=false,pitch=0,roll=0){
  const g=new T.BoxGeometry(w,h,l,Math.max(1,Math.ceil(w/8)),1,Math.max(1,Math.ceil(l/8)));g.rotateX(pitch);g.rotateZ(roll);g.rotateY(r);g.translate(x,y,z);add(g,color,h>.055)
  if(solid)collisionSpecs.push([x,y,z,w,h,l,r])
 }
 function pole(x,y,z,radius,h,color,yaw=0){
  const g=new T.CylinderGeometry(radius,radius,h,10);g.rotateY(yaw);g.translate(x,y,z);add(g,color)
 }
 surface(layout.boundary.slice(0,-1),.019,0xb1ada2,true)
 const boards=fleetSigns()
 const placed=[]
 let entrance=null,stallCount=0,ancillaryCount=0,platformCount=0,latticeCount=0
 for(const b of layout.buildings){
  const platform=['osm:way/496076057','osm:way/496076058','overture:d27f8653-4674-4507-9f1a-ef22d7eae51e'].includes(b.id)
  if(!platform){
   if(b.height_m===null)continue
   const g=new T.ExtrudeGeometry(shape(b.ring.slice(0,-1)),{depth:b.height_m,bevelEnabled:false});g.rotateX(-Math.PI/2);add(g,cream)
   surface(b.ring.slice(0,-1),b.height_m+.08,0xacb0ad)
   ancillaryCount++
   // Keep the source outline and model-estimated height. Finish a neutral
   // single-block volume with material bands, not an invented business.
   for(let i=1;i<b.ring.length;i++){
    const a=b.ring[i-1],q=b.ring[i],[x,z]=mix(a,q,.5),length=dist(a,q),r=Math.atan2(q[0]-a[0],q[1]-a[1])
    wb(x,.23,z,.19,.46,length+.04,0x96948a,r)
    wb(x,b.height_m-.09,z,.21,.22,length+.06,0xc1bfb4,r)
    wb(x,b.height_m+.08,z,.25,.13,length+.10,0xa7aaa5,r)
   }
   // Solid mapped ancillary buildings only.
   for(let i=1;i<b.ring.length;i++){
    const a=b.ring[i-1],q=b.ring[i],[x,z]=mix(a,q,.5)
    collisionSpecs.push([x,b.height_m/2,z,.35,b.height_m,dist(a,q),Math.atan2(q[0]-a[0],q[1]-a[1])])
   }
   continue
  }
  const {yaw,width:w,length:l,front:f,at,center}=frame(b.ring)
  // Model-estimated height is not an eaves survey. Reference photos show
  // a modest-height lattice frame, not a two-storey open shed.
  const roofH=b.id==='osm:way/496076058'?5.15:Math.max(4.2,Math.min(5.3,b.height_m-.6))
  platformCount++
  // The road-facing mapped east shelter is the anchor for the entrance
  // block. Its attachment and basic arrangement follow the user's photos
  // and firsthand correction; all component dimensions are scenic estimates.
  const east=b.id==='osm:way/496076058'
  const opening=10
  if(east)entrance={yaw,w,l,f,at,roofH}
  function part(u,y,v,a,h,c,col,solid=false,pitch=0,roll=0){const [x,z]=at(u,v);wb(x,y,z,a,h,c,col,yaw,solid,pitch,roll)}
  // Pale concrete raised platform and dark dado. Long blue metal
  // corrugated roof over the open boarding bays with exposed black truss.
  part(0,.105,0,w,.21,l,east?0x848784:0xb5b6ad)
  // Floor joints and darker curb edge, modeled rather than photographed.
  for(let v=-l/2+3;v<l/2;v+=3.4)part(0,.212,v,w,.006,.025,0x6e736e)
  if(east){
   part(0,.213,0,.028,.008,l,0x69716f)
   part(f*(w/2-.06),.12,0,.12,.24,l,0x777d77)
  }
  if(east){
   // Continuous white shop rear wall broken by the entrance concourse.
   for(const k of [-1,1]){
    const span=(l-opening)/2,v=k*(l/2+opening/2)/2
    part(-f*(w/2-.21),2.25,v,.42,4.5,span,cream,true)
    part(-f*(w/2-.45),.52,v,.09,.68,span,grey)
    part(-f*(w/2-.48),4.48,v,.10,.18,span,0xd1d2c8)
   }
   for(let v=-l/2+3;v<l/2-2;v+=4.5){
    if(Math.abs(v)<opening/2+2.2)continue
    stall(part,-f*(w/2-1.45),v,2.45,3.75,f,stallCount++)
   }
  }else{
   part(-f*(w/2-.21),1.63,0,.42,3.26,l,cream,true)
   part(-f*(w/2-.45),.5,0,.09,.85,l,grey)
   for(let v=-l/2+2;v<l/2-1;v+=4.5){
    part(-f*(w/2-.46),1.65,v,.06,1.2,2.55,0x607c7c)
    part(-f*(w/2-.40),1.65,v,.065,1.1,.095,0xc0bdb0)
    part(-f*(w/2-.44),.99,v,.08,.11,2.7,white())
   }
  }
  // Continuous blue longitudinal spine with repeated braced steel frames:
  // the central column row and yellow-green bases are visible in the photos.
  const trussColor=east?0x765748:steel, slope=.13, eave=roofH+.10
  const bottom=roofH-.29, chordY=u=>eave+(w/2-Math.abs(u))*Math.tan(slope)
  const innerV=l/2-.65
  function link(a,y1,v1,b,y2,v2,col,thickness=.075){
   const p=at(a,v1),q=at(b,v2),pa=new T.Vector3(p[0],y1,p[1]),pb=new T.Vector3(q[0],y2,q[1])
   const g=new T.BoxGeometry(thickness,pa.distanceTo(pb),thickness)
   g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),pb.clone().sub(pa).normalize()))
   const center=pa.add(pb).multiplyScalar(.5);g.translate(center.x,center.y,center.z);add(g,col)
  }
  const rows=Math.round((l-1.3)/5.5)
  for(let i=0;i<=rows;i++){
   const v=-innerV+2*innerV*i/rows
   for(const k of east?[-1,0,1]:[-1,1]){
    if(east&&k===0&&Math.abs(v)<opening/2+.8)continue
    if(east&&k===-f&&Math.abs(v)<opening/2+.8)continue
    const u=k*(w/2-.52)
    if(east&&k===0){
     latticeCount++
     // Four dark-blue angle uprights, diagonal lacing in both directions,
     // and a full square footing. The outer edge posts remain narrower.
     const c0=0x203b56,base=.82,top=bottom-.05,half=.23
     for(let j=0;j<3;j++)part(u,.21+.15+(j+.5)*.22,v,base,.22,base,j===1?0x25704c:0xe3bb39)
     for(const a of [-1,1])for(const b of [-1,1])part(u+a*half,(.99+top)/2,v+b*half,.075,top-.99,.075,c0)
     const panels=Math.ceil((top-.99)/.82),dy=(top-.99)/panels
     for(let j=0;j<=panels;j++){
      const y=.99+j*dy
      for(const b of [-1,1]){
       part(u,y,v+b*half,2*half,.07,.07,c0)
       part(u+b*half,y,v,.07,.07,2*half,c0)
       if(j<panels){
        const a=j%2?1:-1
        link(u+a*half,y,v+b*half,u-a*half,y+dy,v+b*half,c0,.057)
        link(u+b*half,y,v+a*half,u+b*half,y+dy,v-a*half,c0,.057)
       }
      }
     }
     // Collision only, preserving the open appearance of the steel lattice.
     const [x,z]=at(u,v);collisionSpecs.push([x,.53,z,base,1.06,base,yaw],[x,(top+.99)/2,z,.55,top-.99,.55,yaw])
     part(u,top-.12,v,.94,.19,.94,0xc69c3c)
    }else{
     part(u,bottom/2,v,.21,bottom,.21,east?0x294350:steel,true)
     part(u,.45,v,.43,.48,.43,0x757c75)
    }
   }
   // Full triangulated cross section, lower chords and tie beams;
   // upper points never penetrate the corrugated roof.
   part(0,bottom,v,w-.45,.14,.13,trussColor)
   const cells=Math.ceil(w/1.85)
   for(let j=0;j<cells;j++){
    const a=-w/2+w*j/cells,b=-w/2+w*(j+1)/cells
    link(a,chordY(a),v,b,chordY(b),v,trussColor,.09)
    link(a,bottom,v,a,chordY(a),v,trussColor,.065)
    link(a,j%2?bottom:chordY(a),v,b,j%2?chordY(b):bottom,v,trussColor,.065)
   }
   if(east&&i<rows){
    const next=v+2*innerV/rows
    for(const k of [-1,1])link(k*(w/2-.52),bottom,v,0,bottom,next,steel,.07)
   }
  }
  // Longitudinal painted spine and secondary purlins under the metal.
  part(0,bottom+.12,0,.25,.47,l,east?0x1f4e76:steel)
  for(let j=-4;j<=4;j++){
   const u=j*w/10
   part(u,chordY(u)+.06,0,.075,.09,l+.65,trussColor)
  }
  // Actual roof is light-grey corrugated sheet seen from underneath and
  // blue/cyan at the perimeter. Model both sides rather than a blue slab.
  for(const k of [-1,1]){
   const u=k*w/4, y=chordY(u)+.19
   part(u,y,0,(w/2+.42)/Math.cos(slope),.13,l+.9,0x9fa8a8,false,0,-k*slope)
   // Blue painted outside skin above the light metal underside. The
   // exact top-surface paint is not visible in the reference photographs.
   part(u,y+.081,0,(w/2+.42)/Math.cos(slope),.025,l+.9,0x367f9f,false,0,-k*slope)
   // Folded metal fascia; vertical ribs establish the recognizable blue rim.
   part(k*(w/2+.26),eave+.06,0,.15,.68,l+.94,blue)
   part(k*(w/2+.33),eave-.24,0,.14,.08,l+.96,0x175a77)
   for(let v=-l/2;v<l/2+.2;v+=.44){
    part(u,y+.115,v,(w/2+.44)/Math.cos(slope),.038,.052,0x5095ad,false,0,-k*slope)
    part(u,y-.076,v,(w/2+.43)/Math.cos(slope),.027,.047,0x818a89,false,0,-k*slope)
    part(k*(w/2+.35),eave+.07,v,.035,.61,.055,0x408eb0)
   }
   for(const end of [-1,1])part(u,y,end*(l/2+.4),(w/2+.45)/Math.cos(slope),.34,.13,blue,false,0,-k*slope)
  }
  part(0,chordY(0)+.25,0,.34,.19,l+.94,0x31708c)
  // The platform is an open public hall with a continuous shop wall on
  // one side, seats on the centre row, and the bus loading edge opposite.
  for(let v=-l/2+3;v<l/2-2;v+=7){
   part(f*(w/2-.15),.225,v,.11,.02,5.5,0xe0c152)
   if(east&&Math.abs(v)<opening/2+1)continue
   const benchU=east?f*.8:-f*w*.22
   part(benchU,.56,v,.52,.095,2.55,0x3d4648)
   part(benchU-f*.23,.84,v,.09,.35,2.55,0x535b5b)
   for(const k of [-1,1]){
    part(benchU,.37,v+k*.95,.09,.4,.09,steel)
    part(benchU,.78,v+k*1.28,.42,.075,.075,steel)
   }
   if(east){
    // Hanging fluorescent-style strips under the roof, seen in videos.
    part(-f*w*.23,bottom-.15,v,1.33,.09,.12,0xe8eadf)
    part(-f*w*.23,bottom-.06,v,1.37,.08,.16,0x5e6159)
   }
  }
  // Red/silver bus livery and open apron, from public visual references.
  // Only place vehicles if footprints stay clear of mapped traffic lanes.
  for(let v=-l/2+4.8;v<l/2-3;v+=8.25){
   const [x,z]=at(f*(w/2+5.8),v)
   const by=yaw+f*Math.PI/2
   if(dist([x,z],busStandCenter)<8||placed.some(p=>dist([x,z],p)<9))continue
   const samples=Array.from({length:9},(_,i)=>[x+Math.sin(by)*(i-4)*1.23,z+Math.cos(by)*(i-4)*1.23])
   if(samples.some(p=>nearby(p).some(s=>gap(p,s)<s.w/2+1.7)))continue
   if(samples.some(([x,z])=>!inCompound(x,z,layout.boundary)))continue
   placed.push([x,z]);coach(x,z,by)
  }
 }
 // Original procedural shop fronts; names, merchandise and quantities are
 // illustrative, not identified businesses. Solid backs/counters, visible
 // open fronts. Merchandise never extends into the through concourse.
 function stall(part,u,v,depth,width,face,index){
  const palette=[0xb75831,0x39785c,0xd9a33b,0x286d88,0x9d453d]
  const wall=0xd6d4cb,front=u+face*depth*.46
  part(u,2.96,v,depth,.16,width,wall)
  part(u-face*depth*.44,1.49,v,.16,2.98,width,wall,true)
  // The white roller-shutter/shop frames are recessed from the hall.
  for(const k of [-1,1]){
   part(u,1.49,v+k*(width/2-.09),depth,2.98,.18,wall,true)
   part(front,1.50,v+k*(width/2-.16),.14,2.97,.10,0x414f50)
  }
  part(front,2.79,v,.17,.45,width-.24,palette[index%5])
  part(front,2.52,v,.16,.09,width-.3,0x575951)
  // Keep a mix of open shops and ordinary closed shutters, as in the
  // public walkthrough. No sign identifies a real merchant.
  if(index%5===4){
   part(front,1.24,v,.12,2.45,width-.35,0x969c99,true)
   for(let j=0;j<17;j++)part(front+face*.071,.15+j*.14,v,.023,.018,width-.41,0x626c6b)
   return
  }
  part(u+face*depth*.13,.59,v,.66,.96,width-.38,0x84796b,true)
  part(u+face*depth*.13,1.11,v,.8,.12,width-.29,0xd3d3c7)
  // Shelving and different-size unbranded packets, hung snack strings,
  // drink bottles; keep all objects behind the outer shop front.
  for(let k=0;k<3;k++){
   part(u-face*depth*.26,1.34+k*.39,v,.44,.075,width-.36,0x767b75)
   for(let j=0;j<9;j++){
    const vv=v-width*.39+j*width*.097
    const color=palette[(index+j+k)%5],h=.15+(j%3)*.07
    part(u-face*depth*.21,1.39+k*.39+h/2,vv,.22,h,.23,color)
    if(j%3===0)part(u-face*depth*.078,1.42+k*.39,vv,.012,.075,.18,0xe1d9bd)
   }
  }
  for(let j=0;j<3;j++){
   const vv=v-width*.33+j*.26
   part(front-face*.21,2.23,vv,.032,.62,.035,0x5b5749)
   for(let k=0;k<4;k++)part(front-face*.18,2.45-k*.16,vv,.15,.12,.21,palette[(index+j+k+1)%5])
  }
 }
 // Main entrance is now a connected building, not a freestanding gate over
 // the vehicle access spur. Place the pedestrian passage at the mapped
 // road-facing shelter's rear wall and extend it into the station forecourt.
 if(entrance){
  const {yaw,w,f,at,roofH}=entrance
  const outer=-f*(w/2+10.4),inner=-f*(w/2-.32),mid=(outer+inner)/2
  const depth=Math.abs(outer-inner),span=32
  const frontU=outer-f*.4
  function part(u,y,v,a,h,c,col,solid=false){const [x,z]=at(u,v);wb(x,y,z,a,h,c,col,yaw,solid)}
  // The entrance does not terminate at a sign: a flat slab-roofed
  // pedestrian hall runs continuously into the covered boarding platform.
  // Dimensions and relative position remain approximate, photo-informed.
  part(mid,.105,0,depth,.21,span,0xb0aca0)
  part(outer-f*1.5,.065,0,3,.13,span,0xc9c2ae)
  part(mid,3.95,0,depth+.7,.34,span+.5,cream)
  part(mid,4.18,0,depth+.71,.14,span+.56,0xca623c)
  part(mid,4.31,0,depth+.48,.13,span+.34,0xc5c5b9)
  // Concrete slab forecourt. A threshold and short shallow step, not an
  // obstruction to the through passage; bollards bound the pedestrian side.
  part(outer-f*3.4,.037,0,3.8,.074,span+.8,0xb9b0a0)
  for(let v=-span/2+2;v<span/2;v+=3.6)
   part(outer-f*3.4,.076,v,3.8,.006,.023,0x9e9a8e)
  part(outer-f*.19,.106,0,.65,.21,10.3,0x7f8179)
  // A shallow detailed front with segmented cream facade, dark masonry
  // plinth, recessed glass and the broad dark open passage.
  for(const k of [-1,1]){
   const wingV=k*10.5
   part(outer,.55,wingV,.42,.94,11,cream,true)
   part(outer,3.20,wingV,.42,1.42,11,cream,true)
   part(outer,4.01,wingV,.62,.19,11,0xe5e2d8)
   for(let j=0;j<4;j++){
    const v=k*(5.2+j*3.46)
    part(outer,1.93,v,.43,1.84,.63,cream,true)
   }
   for(let j=0;j<3;j++){
    const v=k*(6.95+j*3.46)
    part(outer+f*.10,1.93,v,.085,1.57,2.7,0x28383a)
    part(outer-f*.12,1.04,v,.29,.16,2.82,0x8b8f86)
    for(let t=-2;t<=2;t++)part(outer-f*.14,1.93,v+t*.49,.038,1.54,.045,0x536267)
   }
   part(mid,1.99,k*15.85,depth,3.98,.3,cream,true)
   part(mid,.51,k*15.67,depth,.65,.07,0x777c77)
   // A row of actual recessed shop/service fronts facing into the clear
   // entrance passage, not an exterior shop counter behind a wall.
   for(let j=0;j<2;j++){
    const localU=outer+f*(2.75+j*4.65)
    const alongHall=(u,y,v,a,h,c,col,solid=false)=>part(localU+v,y,u,c,h,a,col,solid)
    stall(alongHall,k*7.2,0,3.6,4.47,-k,stallCount++)
   }
   // Align the shop-side walls at the outer corridor edges; the near
   // fascia has black stone-clad piers with open metal grilles set inside.
   part(outer+f*.23,2.02,k*5.28,.78,4.04,.82,0x323738,true)
   part(outer+f*.21,.29,k*5.28,.92,.58,.94,0x595d58)
   part(inner-f*.45,1.99,k*5.28,.59,3.98,.66,cream,true)
   // Recessed panel gates held open alongside the passage, no center rail.
   const gateU=outer+f*.83
   for(let j=0;j<11;j++)part(gateU,1.36,k*(5.36+j*.14),.06,2.16,.055,0x30393b)
   for(const y of [.3,1.18,2.42])part(gateU,y,k*6.04,.1,.085,1.51,0x30393b)
   // Deep hall ceiling beams on the real walk-through sightline.
   for(let j=0;j<3;j++){
    const u=outer+f*(1.9+j*3.45)
    part(u,3.68,k*2.65,.36,.25,5.3,cream)
    part(u,3.51,k*2.65,.16,.08,1.26,0xe7e5d8)
   }
  }
  // Wide projecting flat entrance portico. Left/right below follow the
  // actual viewer-facing entrance photo (local v negative is screen-left).
  part(outer-f*.9,3.91,0,2.65,.37,13.35,cream)
  part(outer-f*2.13,4.46,0,.44,.66,13.35,0xd36336)
  part(outer-f*2.13,3.98,0,.46,.32,13.35,white())
  part(outer-f*2.13,3.8,0,.55,.095,13.39,0xb9b9af)
  for(const k of [-1,1]){
   part(outer-f*.03,2.02,k*6.18,.63,3.99,.66,cream,true)
   part(outer-f*.03,.45,k*6.18,.73,.9,.76,0x94948a)
  }
  // Raised square orange head and dark inset above the left-hand wing.
  part(outer+f*1.0,4.81,-10.8,2.65,1.20,4.5,0xd36336)
  part(outer-f*.34,4.90,-10.8,.14,.65,2.4,0x283b42)
  // Black bollards follow just one side of the forecourt.
  for(let j=0;j<6;j++){
   part(outer-f*(2.86+j*.78),.48,-6.35,.15,.96,.15,0x252d2f,true)
   part(outer-f*(2.86+j*.78),.98,-6.35,.18,.065,.18,0x444a47)
  }
  // Generic ATM recess and cream right-side return; no borrowed signage.
  part(frontU-f*.08,1.24,12.6,.10,2.4,1.35,0x283a3b)
  part(frontU-f*.15,1.68,12.6,.12,.48,.80,0x575e5b)
  part(frontU-f*.16,2.87,12.6,.14,.42,2.6,0x494269)
  // Original typesetting, not source logos, photos or commercial signs.
  if(typeof document!=='undefined'){
   const canvas=document.createElement('canvas');canvas.width=1536;canvas.height=192
   const g=canvas.getContext('2d');g.fillStyle='#ce6337';g.fillRect(0,0,1536,109);g.fillStyle='#e6dfcd';g.fillRect(0,109,1536,83)
   g.textAlign='center';g.textBaseline='middle';g.fillStyle='#234d79';g.font='bold 64px "Noto Sans Kannada", sans-serif';g.fillText('ಕರ್ನಾಟಕ ರಾಜ್ಯ ರಸ್ತೆ ಸಾರಿಗೆ ನಿಗಮ',768,55,1420)
   g.font='bold 46px "Noto Sans Kannada", sans-serif';g.fillStyle='#903f38';g.fillText('ಬಸ್ ನಿಲ್ದಾಣ – ಕೋಲಾರ',768,150,1390)
   const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace
   const panel=new T.Mesh(new T.PlaneGeometry(13.05,.97),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}))
   const [px,pz]=at(outer-f*2.37,0);panel.position.set(px,4.28+grade(px,pz),pz);panel.rotation.y=yaw-f*Math.PI/2;group.add(panel)
   // The photo shows Platform 1: provide a single original, directional
   // sign at the approach, with count/other platform assignments unknown.
   const pc=document.createElement('canvas');pc.width=640;pc.height=320
   const ctx=pc.getContext('2d')
   ctx.fillStyle='#f4ece0';ctx.fillRect(0,0,640,320)
   ctx.fillStyle='#b5272b';ctx.fillRect(0,0,640,232)
   ctx.fillStyle='#f4ece0';ctx.font='bold 180px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('1',120,126)
   ctx.font='bold 46px sans-serif';ctx.fillText('PLATFORM',430,112)
   ctx.font='bold 38px "Noto Sans Kannada", sans-serif';ctx.fillText('ಪ್ಲಾಟ್‌ಫಾರಂ',430,172)
   const pt=new T.CanvasTexture(pc);pt.colorSpace=T.SRGBColorSpace
   function hanging(map,u,v,y,width,height){
    const material=new T.MeshBasicMaterial({map})
    part(u,y,v,width+.08,height+.08,.10,0x3a464c)
    for(const k of [-1,1]){
     const pm=new T.Mesh(new T.PlaneGeometry(width,height),material)
     const [sx,sz]=at(u,v+k*.056)
     pm.position.set(sx,y+grade(sx,sz),sz);pm.rotation.y=yaw+(k===1?0:Math.PI);group.add(pm)
    }
    part(u,y+height/2+.17,v,.10,.4,.10,steel)
   }
   hanging(pt,f*1.65,-8.9,roofH-1.22,2.4,1.2)
   // The preview walkthrough also shows dark suspended information
   // displays with red/yellow headers. Keep screen text non-specific.
   const bc=document.createElement('canvas');bc.width=512;bc.height=192
   const board=bc.getContext('2d');board.fillStyle='#272b2d';board.fillRect(0,0,512,192)
   board.fillStyle='#bf3030';board.fillRect(0,0,512,36)
   board.fillStyle='#e8b93c';board.fillRect(0,36,512,7)
   board.fillStyle='#fff0b8';board.textAlign='center';board.font='bold 23px sans-serif';board.fillText('DEPARTURES',256,26)
   for(let row=0;row<3;row++){
    board.fillStyle='#718078';board.fillRect(18,53+row*43,476,2)
    board.fillStyle='#e0d6c4'
    for(const [x,w] of [[24,136],[260,105],[425,56]])board.fillRect(x,65+row*43,w,5)
   }
   const bt=new T.CanvasTexture(bc);bt.colorSpace=T.SRGBColorSpace
   hanging(bt,f*1.65,9.4,roofH-1.18,3,1.12)
  }
  group.userData.entrancePassage={from:at(outer-f*3.0,0),to:at(0,0),approximate:true,width:8.7}
  group.userData.eastFrame={width:w,roofEaves:roofH,at,front:f}
  // The station forecourt has a clear concrete walking approach between
  // the attached entry hall and public roadside. It is inside the mapped
  // plot, distinct from the vehicle lanes. Floor joints are illustrative.
  for(let d=6;d<=43;d+=2.5){
   const q=at(outer-f*d,0)
   if(nearby(q).some(s=>gap(q,s)<s.w/2+.2))break
   // Blend to the roadside shoulder without painting over the carriageway.
   // A small visual rendering offset separates this shallow concrete
   // finish from the underlying apron; no new ramp or collider.
   const y=.062
   part(outer-f*d,y,0,2.52,.018,10.2,0xb7ada0)
   part(outer-f*d+f*1.22,y+.011,0,.028,.004,10.2,0x9d9586)
  }
 }
 // Mission 1 views 7–8. The shelter and signal are visual estimates from
 // the Feb 2025 previews. Keep both service roads and the through lane open.
 const frontage=Math.atan2(49.9,43.1)
 function streetFrame(x,z,r){
  const c=Math.cos(r),s=Math.sin(r)
  return (u,y,v,w,h,l,color,solid=false,pitch=0)=>wb(x+c*u+s*v,y,z-s*u+c*v,w,h,l,color,r,solid,pitch)
 }
 // Keep the pedestrian entrance approach open; the waiting shelter is a
 // separate roadside feature, not a barrier across the front hall. Its
 // precise position is approximate and not digitized from a photo.
 const shelterCenter=[310+Math.cos(frontage)*22,-493-Math.sin(frontage)*22]
 const shelter=streetFrame(...shelterCenter,frontage)
 shelter(0,.09,0,25,.18,4.3,grey)
 for(let j=-4;j<=4;j++){
  const angle=j*.185
  shelter(0,2.26+2.65*Math.cos(angle),2.65*Math.sin(angle),24,.12,.51,0x80293c,false,angle)
 }
 for(let j=-3;j<=3;j++){
  for(const v of [-1.54,1.54])shelter(j*3.8,2.26,v,.12,4.24,.12,steel,true)
  shelter(j*3.8,4.28,0,.13,.14,3.45,cream)
  shelter(j*3.8,.54,2.05,.17,.98,.17,steel,true)
  shelter(j*3.8,.86,2.05,.18,.11,.18,cream)
 }
 for(let j=-2;j<=2;j++){
  shelter(4*j,.63,-.89,3,.13,.54,steel)
  for(const k of [-1,1])shelter(4*j+k,.4,-.89,.12,.5,.42,steel,true)
 }
 // Three parked autos face parallel to the road.
 for(const u of [-7,-3.5,0]){
  const yellow=0xf0aa25,green=0x147c48,dark=0x282d30
  const part=(a,y,v,w,h,l,col,solid=false)=>shelter(u+a,y,3.66+v,w,h,l,col,solid)
  function wheel(a,v){
   for(const [r,depth,col] of [[.235,.15,dark],[.115,.16,grey]]){
    const g=new T.CylinderGeometry(r,r,depth,12)
    g.rotateX(Math.PI/2).rotateY(frontage)
    g.translate(shelterCenter[0]+Math.cos(frontage)*(u+a)+Math.sin(frontage)*(3.66+v),.237,
     shelterCenter[1]-Math.sin(frontage)*(u+a)+Math.cos(frontage)*(3.66+v))
    add(g,col)
   }
  }
  part(0,.46,0,2.36,.32,1.25,green,true)
  part(-.76,.79,0,.9,.45,1.28,green)
  part(-1.15,1.28,0,.12,.65,1.25,yellow)
  part(-1.22,1.26,0,.04,.34,.87,dark)
  part(-1.24,.66,0,.04,.16,.43,yellow)
  part(-1.21,.36,0,.14,.1,1.31,dark)
  part(-.67,1.04,0,.17,.46,1.14,dark)
  part(.22,.85,0,.12,.54,.55,dark)
  part(.95,.81,0,.42,.54,1.16,green)
  part(1,1.26,0,.09,.52,1.13,0x233941)
  part(0,1.63,0,2.39,.23,1.32,yellow)
  part(0,1.76,0,2.2,.07,1.16,yellow)
  for(const side of [-1,1]){
   part(1,1.27,side*.59,.09,.61,.07,yellow)
   part(-1.23,.74,side*.5,.06,.21,.12,red)
   part(-.77,1.27,side*.6,.71,.54,.06,yellow)
   part(-.8,1.27,side*.64,.45,.33,.04,0x233941)
   part(.05,.35,side*.66,1.27,.07,.13,dark)
   wheel(-.76,side*.61)
  }
  wheel(1.09,0)
  part(1.16,.72,0,.05,.14,.4,cream)
 }
 // Produce carts beside the shelter, based on the street approach previews.
 for(const u of [5.1,8.2]){
  shelter(u,.79,3.38,2.05,.43,1.03,0x925733,true)
  for(const side of [-1,1]){
   shelter(u+side*.72,.36,3.78,.55,.55,.16,0x282d30)
   shelter(u+side*.92,1.65,3,.06,1.7,.06,steel)
  }
  for(let j=-3;j<=3;j++){
   shelter(u+j*.32,2.52,3.38,.32,.11,1.63,j%2?cream:0x80293c)
   for(let k=0;k<3;k++)shelter(u+j*.27,1.07,3.08+k*.3,.25,.18,.26,[0x659249,0xe6c24d,red][(j+3+k)%3])
  }
 }
 // Waiting passengers, kept on the shelter side of the parked autos.
 for(const [u,v,shirt,skirt] of [[-8,1,cream,false],[-6,.7,blue,true],[-1,1,red,false],[2,1.2,0xe6c24d,true],[4,.4,cream,false],[7,.82,0x287351,true]]){
  const skin=0x935c3f
  if(skirt)shelter(u,.59,v,.45,.8,.32,shirt)
  else for(const side of [-1,1])shelter(u+side*.1,.56,v,.15,.77,.19,steel)
  shelter(u,1.23,v,.4,.6,.27,shirt)
  shelter(u,1.69,v,.25,.31,.25,skin)
  shelter(u,1.83,v-.02,.27,.13,.28,0x282d30)
  for(const side of [-1,1])shelter(u+side*.246,1.2,v,.095,.54,.14,skin)
  shelter(u+.29,.73,v,.21,.49,.39,steel)
 }
 // Five hooded lenses. No verified operating phases or gameplay stop rule.
 const signalYaw=-Math.atan2(35.9,70.6)
 const [sx,sz]=signalBase
 const signal=streetFrame(sx,sz,signalYaw)
 signal(0,3.26,0,.22,6.52,.22,grey,true)
 signal(3.2,6.32,0,6.6,.19,.19,grey)
 signal(4.5,5.89,0,3.27,.72,.26,0x282d30)
 for(let i=-2;i<=2;i++){
  const u=4.5+i*.61
  signal(u,6.13,.29,.5,.07,.38,steel)
  const lens=new T.CylinderGeometry(.205,.205,.09,12)
  lens.rotateX(Math.PI/2).rotateY(signalYaw)
  lens.translate(sx+Math.cos(signalYaw)*u+.17*Math.sin(signalYaw),5.88,sz-Math.sin(signalYaw)*u+.17*Math.cos(signalYaw))
  add(lens,[0x80293c,0x80293c,0x906942,0x205448,0x205448][i+2],false)
 }

 function white(){return 0xf0eee5}
 function coach(x,z,yaw){
  // Original bus geometry; visual livery, not a certified vehicle model.
  const body=placed.length===2?0x3280a1:red
  const c=Math.cos(yaw),s=Math.sin(yaw),len=10.6
  const at=(u,v)=>[x+c*u+s*v,z-s*u+c*v]
  function p(u,y,v,w,h,l,col){const [a,b]=at(u,v);wb(a,y,b,w,h,l,col,yaw)}
  boards.shadow(x,z,yaw,2.52,len)
  const route=['ಕೋಲಾರ   KOLAR','ಬೆಂಗಳೂರು   BENGALURU','ಕೆಜಿಎಫ್   KGF','ಮುಳಬಾಗಿಲು   MULBAGAL'][placed.length%4]
  const registration='KA 07 F  '+(1800+placed.length*13)
  for(const k of [-1,1]){
   const a=yaw+(k<0?Math.PI:0)
   boards.sign(x,z,a,0,2.92,5.386,1.776,.274,route,'#141c1e','#ffbc36')
   boards.sign(x,z,a,0,.768,5.446,.641,.164,registration,'#ffbf21','#211f20')
   boards.sign(x,z,a,0,1.519,5.435,1.05,.182,'K S R T C','#b52f2e','#fffbde')
   boards.sign(x,z,yaw+k*Math.PI/2,0,1.307,1.306,2.76,.29,'ಕರ್ನಾಟಕ ಸಾರಿಗೆ    KSRTC','#e4e1d2','#9c2429')
  }
  const pane=0x263c45,rubber=0x262c2e,silver=0xbcc2c0
  // More recognizable multi-part bus silhouette: body bands, shaped front
  // and rear glazing, narrow pillars, dark wheel wells and proper bumpers.
  p(0,.66,0,2.52,.72,len-.16,body)
  p(0,1.37,0,2.52,.81,len-.09,silver)
  p(0,2.26,0,2.48,1.04,len-.13,pane)
  p(0,2.88,0,2.51,.23,len-.04,silver)
  p(0,3.10,0,2.57,.26,len-.1,body)
  p(0,3.25,0,2.38,.14,len-.25,body)
  for(const v of [-2.18,1.51]){
   p(0,3.35,v,1.087,.095,1.04,rubber)
   p(0,3.414,v,.98,.053,.93,silver)
  }
  for(const i of [-1,1]){
   p(i*1.283,2.519,0,.026,.035,len-.28,silver)
   p(i*1.284,1.797,0,.034,.038,len-.23,rubber)
   p(i*1.274,1.036,0,.042,.067,len-.12,body)
   for(const v of [-2,-.66,.66,2]){
    p(i*1.266,.71,v,.02,.478,.026,rubber)
    p(i*1.281,.897,v,.023,.045,.163,silver)
   }
   for(const v of [-4.54,0,4.63])p(i*1.301,.551,v,.023,.066,.191,0xd2a13e)
   // Twin windshield wipers, bumper guards and rear ventilation.
   const [wx,wz]=at(i*.51,5.392)
   wb(wx,2.123,wz,.036,.767,.026,rubber,yaw,false,0,-.59)
   const [bx,bz]=at(i*.51+.208,5.403)
   wb(bx,2.427,bz,.721,.037,.028,rubber,yaw,false,0,.09)
   p(i*.96,1.218,-5.386,.128,.671,.039,rubber)
   for(const [j,t] of [red,0xd2a13e,silver].entries())p(i*.96,1.04+j*.175,-5.413,.094,.122,.029,t)
   p(i*.925,3.111,5.27,.161,.061,.05,0xd2a13e)
  }
  for(let j=0;j<4;j++)for(const k of [-1,1])p(0,1.025+j*.078,k*5.361,1.061,.021,.023,silver)
  for(const side of [-1,1]){
   p(side*1.265,1.62,0,.05,.14,len-.06,body)
   p(side*1.265,.45,0,.05,.14,len-.3,0x8e292b)
   for(let j=-4;j<=4;j++){
    const v=j*1.07
    p(side*1.25,2.26,v,.048,1.05,.12,silver)
    p(side*1.279,2.28,v+.51,.025,.68,.055,0x41535a)
   }
   // Wheel wells & steel hub caps. Bodies no longer look like wheels
   // glued to a box: dark recess, rubber tyre, rim, small centre.
   for(const v of [-3.35,3.20]){
    const [a,b]=at(side*1.245,v)
    for(const [r,d,col,offset] of [[.57,.07,rubber,-.025],[.50,.30,0x23282a,0],[.28,.32,0x949892,.012],[.10,.34,0x5d6769,.019]]){
     const g=new T.CylinderGeometry(r,r,d,18);g.rotateZ(Math.PI/2);g.rotateY(yaw)
     g.translate(a+c*side*offset,.51,b-s*side*offset);add(g,col)
    }
   }
   // Folding passenger door and step recess, shown on left side only.
   if(side===-1){
    p(-1.271,1.64,4.03,.045,2.21,1.11,0x354449)
    for(const v of [3.79,4.27]){
     p(-1.294,2.05,v,.038,.88,.42,0x53676a)
     p(-1.30,1.27,v,.035,.48,.42,silver)
    }
    p(-1.32,.57,4.03,.24,.09,.98,0x333c3e)
   }
   p(side*1.31,2.66,4.88,.18,.09,.48,0x4d5350)
   p(side*1.47,2.52,4.86,.10,.30,.22,0x30393a)
  }
  for(const k of [-1,1]){
   const v=k*len/2
   p(0,2.33,v,2.3,1.33,.105,0x344950)
   p(0,2.34,v+k*.067,.045,1.26,.035,0xb1b6b2)
   p(0,.56,v,2.54,.22,.14,rubber)
   p(0,1.15,v,1.17,.34,.095,0x444b4b)
   p(0,2.92,v+k*.04,1.76,.22,.065,0x202c31)
   for(const side of [-1,1]){
    p(side*.82,.94,v+k*.07,.38,.25,.075,k===1?0xe5e5c9:0xac3231)
    p(side*1.05,.88,v+k*.09,.13,.16,.075,0xd2a13e)
   }
   if(k===1){
    p(0,.79,v+.08,.88,.27,.08,0xa6a49a)
    p(0,1.52,v+.09,.90,.075,.045,body)
   }
  }
 }
 for(const {color,cast,list} of pieces.values()){
  const converted=list.map(g=>g.index?g.toNonIndexed():g)
  const mesh=new T.Mesh(mergeGeometries(converted),new T.MeshLambertMaterial({color,side:T.DoubleSide}));mesh.castShadow=cast;mesh.receiveShadow=true;group.add(mesh)
  for(const g of new Set([...list,...converted]))g.dispose()
 }
 group.add(clinicCorner(),sharadaFork())
 boards.finish(group)
  group.userData.busCount=placed.length;group.userData.stallCount=stallCount;group.userData.ancillaryCount=ancillaryCount;group.userData.platformCount=platformCount;group.userData.latticeCount=latticeCount;scene.add(group);return group
}
function inCompound(x,z,ring){
 let yes=false
 for(let i=1;i<ring.length;i++){const [a,b]=ring[i-1],[c,d]=ring[i];if((b>z)!==(d>z)&&x<a+(c-a)*(z-b)/(d-b))yes=!yes}
 return yes
}
export function busStandInteriorRoad(s,layout){
 return ['496076055','792931087','792931088','795921001'].includes(s.id)&&inCompound(...s.a,layout.boundary)&&inCompound(...s.b,layout.boundary)
}
export function busStandCollisions(p,collision){
 if(dist(p,busStandCenter)>260)return
 clinicCollisions(collision)
 forkCollisions(collision)
 for(const [x,y,z,...args] of collisionSpecs)collision.box(x,y+grade(x,z),z,...args)
}
