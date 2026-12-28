import {grade} from './antaragange.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {dist,gap,nearby,mix} from './roads.js'

// The Doddapet terminal (not the maintenance depot or KGF), OSM
// premises 496076059. The exact modern bay count/roof layout is unverified;
// geometry is an original, reference-informed model on mapped footprints.
export const busStandCenter=[234,-546]
const blue=0x247ea4,cream=0xe8dcc5,grey=0x7c7a75,steel=0x394346,red=0xbd3234
const mappedFirst=[[161,-576.4],[170.3,-558.6],[206.5,-506.6],[207.7,-512.4],[240.8,-484.4],[253.9,-478.5]]
export function busStandFootprint(ring){
 return ring.length>=4&&ring.every(([x,z])=>x>150&&x<278&&z>-586&&z<-470)&&mappedFirst.some(p=>ring.some(q=>dist(p,q)<.3))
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
 const add=(g,color,cast=true)=>{const k=color+':'+Number(cast);if(!pieces.has(k))pieces.set(k,{color,cast,list:[]});pieces.get(k).list.push(g)}
 function surface(ring,y,color){
  const g=new T.ShapeGeometry(shape(ring));g.rotateX(-Math.PI/2);g.translate(0,y,0);add(g,color,false)
 }
 function wb(x,y,z,w,h,l,color,r=0,solid=false,pitch=0,roll=0){
  const g=new T.BoxGeometry(w,h,l);g.rotateX(pitch);g.rotateZ(roll);g.rotateY(r);g.translate(x,y,z);add(g,color)
  if(solid)collisionSpecs.push([x,y,z,w,h,l,r])
 }
 function pole(x,y,z,radius,h,color,yaw=0){
  const g=new T.CylinderGeometry(radius,radius,h,10);g.rotateY(yaw);g.translate(x,y,z);add(g,color)
 }
 surface(layout.boundary.slice(0,-1),.019,0xb3b0a8)
 const placed=[]
 let entrance=null,stallCount=0
 for(const b of layout.buildings){
  const platform=['osm:way/496076057','osm:way/496076058','overture:d27f8653-4674-4507-9f1a-ef22d7eae51e'].includes(b.id)
  if(!platform){
   if(b.height_m===null)continue
   const g=new T.ExtrudeGeometry(shape(b.ring.slice(0,-1)),{depth:b.height_m,bevelEnabled:false});g.rotateX(-Math.PI/2);add(g,cream)
   surface(b.ring.slice(0,-1),b.height_m+.08,0xacb0ad)
   // Solid mapped ancillary buildings only.
   for(let i=1;i<b.ring.length;i++){
    const a=b.ring[i-1],q=b.ring[i],[x,z]=mix(a,q,.5)
    collisionSpecs.push([x,b.height_m/2,z,.35,b.height_m,dist(a,q),Math.atan2(q[0]-a[0],q[1]-a[1])])
   }
   continue
  }
  const {yaw,width:w,length:l,front:f,at,center}=frame(b.ring)
  const roofH=Math.max(4.4,Math.min(7.4,b.height_m-.55))
  // The road-facing mapped east shelter is the anchor for the entrance
  // block. Its attachment and basic arrangement follow the user's photos
  // and firsthand correction; all component dimensions are scenic estimates.
  const east=b.id==='osm:way/496076058'
  const opening=10
  if(east)entrance={yaw,w,l,f,at,roofH}
  function part(u,y,v,a,h,c,col,solid=false,pitch=0,roll=0){const [x,z]=at(u,v);wb(x,y,z,a,h,c,col,yaw,solid,pitch,roll)}
  // Pale concrete raised platform and dark dado. Long blue metal
  // corrugated roof over the open boarding bays with exposed black truss.
  part(0,.075,0,w,.15,l,0xd5d3c9)
  if(east){
   // Continuous white shop rear wall broken by the entrance concourse.
   for(const k of [-1,1]){
    const span=(l-opening)/2,v=k*(l/2+opening/2)/2
    part(-f*(w/2-.21),1.63,v,.42,3.26,span,cream,true)
    part(-f*(w/2-.45),.5,v,.09,.85,span,grey)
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
  for(let v=-l/2+.7;v<l/2;v+=5.1){
   for(const k of east?[-1,0,1]:[-1,1]){
    if(east&&k===0&&Math.abs(v)<opening/2)continue
    if(east&&k===-f&&Math.abs(v)<opening/2)continue
    const u=k*(w/2-.35)
    part(u,roofH/2,v,.24,roofH,.24,east?0x254457:steel,true)
    // Square yellow/green/yellow painted footings from the user's photo.
    for(let j=0;j<3;j++)part(u,.29+j*.28,v,.68,.28,.68,j===1?0x287351:0xe6c24d)
    for(const side of [-1,1])part(u+side*.19,(roofH+1.5)/2,v,.08,roofH-1.5,.1,steel)
    const steps=Math.ceil((roofH-1.5)/.6),step=(roofH-1.5)/steps
    for(let j=0;j<steps;j++)part(u,1.5+(j+.5)*step,v,.06,Math.hypot(step,.38),.08,steel,false,0,(j%2?1:-1)*Math.atan2(.38,step))
   }
   // Keep every top chord below and parallel to the sheet roof. A
   // steeper opposite roll used to leave steel spikes above the canopy.
   const trussColor=east?0x815b4c:steel
   part(0,roofH-.15,v,w,.13,.17,trussColor)
   const chordY=u=>roofH+.235+(w/4-Math.abs(u))*Math.tan(.115)
   for(const k of [-1,1]){
    part(k*w/4,roofH+.235,v,(w/2)/Math.cos(.115),.10,.14,trussColor,false,0,-k*.115)
    if(east){
     // Open triangular braces beneath the sheet, not above it.
     const n=Math.ceil((w/2)/1.9)
     for(let j=0;j<n;j++){
      const a=k*(w/2)*j/n,b=k*(w/2)*(j+1)/n
      const h1=j%2?roofH-.14:chordY(a),h2=j%2?chordY(b):roofH-.14
      part((a+b)/2,(h1+h2)/2,v,Math.hypot(b-a,h2-h1),.065,.085,trussColor,false,0,Math.atan2(h2-h1,b-a))
     }
    }
   }
  }
  for(const k of [-1,1]){
   part(k*w/4,roofH+.49,0,w/2+.45,.20,l+.8,blue,false,0,-k*.115)
   if(east)part(k*w/4,roofH+.365,0,w/2+.42,.05,l+.77,0xaaa9a3,false,0,-k*.115)
   part(k*(w/2+.2),roofH+.26,0,.12,.36,l+.85,0x135773)
   // Thin ribs suggest corrugated steel without image textures.
   for(let v=-l/2;v<l/2;v+=1.8)part(k*w/4,roofH+.61,v,w/2+.48,.04,.08,0x398bab,false,0,-k*.115)
  }
  part(0,roofH+.97,0,.3,.15,l+.85,0x1c6d8f)
  // Simple boarding strips and benches. Placement and count are scenic.
  for(let v=-l/2+3;v<l/2-2;v+=7){
   part(f*(w/2-.05),.16,v,.14,.035,5.5,0xe8c451)
   if(east&&Math.abs(v)<opening/2+1)continue
   const benchU=east?f*.9:-f*w*.22
   part(benchU,.48,v,.55,.16,2.5,0x6e7472)
   for(const k of [-1,1])part(benchU,.25,v+k*.95,.12,.5,.12,steel)
   if(east&&Math.abs(v)<l/3&&Math.abs(v)>opening/2+2){
    part(0,roofH-1.05,v,.18,1.16,.10,steel)
    part(0,roofH-1.48,v,.11,.58,2.5,0xe7e5d9)
    part(f*.07,roofH-1.48,v-.77,.025,.24,.65,0xbd3234)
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
  const palette=[0xb94a35,0x36825d,0xd9a33b,0x337991]
  part(u,2.86,v,depth,.12,width,0xe6dcc8)
  part(u-face*depth*.44,1.4,v,.18,2.8,width,cream,true)
  for(const k of [-1,1])part(u,1.38,v+k*(width/2-.07),depth,2.76,.14,cream,true)
  part(u+face*.3,.62,v,.65,.93,width-.35,0x9b8977,true)
  part(u+face*.3,1.12,v,.78,.12,width-.25,0xd0c5b2)
  part(u,2.65,v,depth,.28,width,palette[index%4])
  for(let j=0;j<5;j++){
   const vv=v-width*.36+j*width*.18
   for(let k=0;k<3;k++){
    part(u-face*.48,1.35+k*.38,vv,.38,.08,.48,grey)
    part(u-face*.39,1.49+k*.38,vv,.23,.2,.35,palette[(index+j+k)%4])
   }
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
  part(mid,.075,0,depth,.15,span,0xd5d3c9)
  part(mid,4.3,0,depth+.7,.32,span+.6,cream)
  part(mid,4.55,0,depth+.72,.19,span+.64,0xc56a3b)
  // Cream side wing walls and dark recessed windows on either side of the
  // central passage; the passage continues directly into the blue canopy.
  for(const k of [-1,1]){
   const wingV=k*10.5
   part(outer,2.08,wingV,.36,4.16,11,cream,true)
   for(let j=0;j<3;j++){
    const v=k*(7.2+j*3.25)
    part(frontU,1.93,v,.10,1.58,2.2,0x354449)
    part(frontU-f*.065,1.93,v,.035,1.54,.055,cream)
   }
   part(mid,2.05,k*15.85,depth,4.1,.3,cream,true)
   // Two anonymous shop units either side of the pedestrian corridor.
   for(const off of [7.25,12.05]){
    stall(part,mid,k*off,Math.min(3.6,depth-1),4.42,-f,stallCount++)
   }
   // Cream square gate columns, open grille leaves alongside the passage.
   part(outer,2.06,k*5.15,.72,4.12,.72,cream,true)
   part(outer-f*.12,.26,k*5.15,.9,.52,.9,grey)
   for(let j=0;j<12;j++)part(inner-f*.6,.99,k*(5.1+j*.16),.065,1.78,.065,steel)
   part(inner-f*.6,1.96,k*5.98,.10,.10,1.98,steel)
  }
  // Projecting flat slab portico, orange upper fascia, white lower fascia.
  part(outer-f*.95,4.15,0,2.6,.55,13.2,cream)
  part(outer-f*2.12,4.81,0,.44,.76,13.2,0xd7683b)
  part(outer-f*2.12,4.24,0,.46,.40,13.2,white())
  // Raised square orange section above left wing and a recessed dark inset.
  part(outer+f*1.08,5.15,10.8,2.6,1.12,4.5,0xd7683b)
  part(outer-f*.29,5.18,10.8,.14,.61,2.35,0x33434a)
  // A side line of individual dark bollards (open central walkway).
  for(let j=0;j<6;j++)
   part(outer-f*(3.0+j*.9),.45,6.35,.16,.90,.16,steel,true)
  // A generic separate ATM recess on the frontage; not a copied logo.
  part(frontU-f*.08,1.24,-12.6,.10,2.4,1.35,0x283a3b)
  part(frontU-f*.15,1.68,-12.6,.12,.48,.80,0x575e5b)
  // Original typesetting, not source logos, photos or commercial signs.
  if(typeof document!=='undefined'){
   const canvas=document.createElement('canvas');canvas.width=1536;canvas.height=192
   const g=canvas.getContext('2d');g.fillStyle='#ce6337';g.fillRect(0,0,1536,109);g.fillStyle='#e6dfcd';g.fillRect(0,109,1536,83)
   g.textAlign='center';g.textBaseline='middle';g.fillStyle='#234d79';g.font='bold 64px "Noto Sans Kannada", sans-serif';g.fillText('ಕರ್ನಾಟಕ ರಾಜ್ಯ ರಸ್ತೆ ಸಾರಿಗೆ ನಿಗಮ',768,55,1420)
   g.font='bold 46px "Noto Sans Kannada", sans-serif';g.fillStyle='#6c777a';g.fillText('ಬಸ್ ನಿಲ್ದಾಣ – ಕೋಲಾರ',768,150,1390)
   const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace
   const panel=new T.Mesh(new T.PlaneGeometry(13.05,1.14),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}))
   const [px,pz]=at(outer-f*2.37,0);panel.position.set(px,4.53,pz);panel.rotation.y=yaw-f*Math.PI/2;group.add(panel)
   // The photo shows Platform 1: provide a single original, directional
   // sign at the approach, with count/other platform assignments unknown.
   const pc=document.createElement('canvas');pc.width=512;pc.height=128
   const ctx=pc.getContext('2d');ctx.fillStyle='#f4ece0';ctx.fillRect(0,0,512,128);ctx.fillStyle='#a6332c';ctx.font='bold 58px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('PLATFORM 1',256,64)
   const pt=new T.CanvasTexture(pc);pt.colorSpace=T.SRGBColorSpace
   const pm=new T.Mesh(new T.PlaneGeometry(3.3,.825),new T.MeshBasicMaterial({map:pt,side:T.DoubleSide}))
   const [sx,sz]=at(f*1.8,7.2);pm.position.set(sx,roofH-1.53,sz);pm.rotation.y=yaw;group.add(pm)
   part(f*1.8,roofH-.59,7.2,.10,1.17,.10,steel)
  }
  group.userData.entrancePassage={from:at(outer-f*2.8,0),to:at(0,0),approximate:true}
 }
 // Mission 1 views 7–8. The shelter and signal are visual estimates from
 // the Feb 2025 previews. Keep both service roads and the through lane open.
 const frontage=Math.atan2(49.9,43.1)
 function streetFrame(x,z,r){
  const c=Math.cos(r),s=Math.sin(r)
  return (u,y,v,w,h,l,color,solid=false,pitch=0)=>wb(x+c*u+s*v,y,z-s*u+c*v,w,h,l,color,r,solid,pitch)
 }
 const shelter=streetFrame(310,-493,frontage)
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
    g.translate(310+Math.cos(frontage)*(u+a)+Math.sin(frontage)*(3.66+v),.237,
     -493-Math.sin(frontage)*(u+a)+Math.cos(frontage)*(3.66+v))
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
 const signal=streetFrame(268,-434,signalYaw)
 signal(0,3.26+grade(268,-434)/2,0,.22,6.52-grade(268,-434),.22,grey,true)
 signal(3.2,6.32,0,6.6,.19,.19,grey)
 signal(4.5,5.89,0,3.27,.72,.26,0x282d30)
 for(let i=-2;i<=2;i++){
  const u=4.5+i*.61
  signal(u,6.13,.29,.5,.07,.38,steel)
  const lens=new T.CylinderGeometry(.205,.205,.09,12)
  lens.rotateX(Math.PI/2).rotateY(signalYaw)
  lens.translate(268+Math.cos(signalYaw)*u+.17*Math.sin(signalYaw),5.88,-434-Math.sin(signalYaw)*u+.17*Math.cos(signalYaw))
  add(lens,[0x80293c,0x80293c,0x906942,0x205448,0x205448][i+2],false)
 }

 function white(){return 0xf0eee5}
 function coach(x,z,yaw){
  const body=placed.length===2?blue:red
  const c=Math.cos(yaw),s=Math.sin(yaw),len=10.6
  const at=(u,v)=>[x+c*u+s*v,z-s*u+c*v]
  function p(u,y,v,w,h,l,col){const [a,b]=at(u,v);wb(a,y,b,w,h,l,col,yaw)}
  p(0,.64,0,2.52,.65,len,body)
  p(0,1.37,0,2.52,.82,len,0xb7bcbd)
  p(0,2.55,0,2.46,1.43,len-.15,0x233941)
  p(0,3.34,0,2.57,.28,len+.02,body)
  for(const side of [-1,1]){
   p(side*1.27,1.63,0,.047,.13,len,body)
   for(let j=-4;j<=4;j++)p(side*1.24,2.54,j*1.08,.045,1.2,.12,0xbcc3c0)
   for(const v of [-3.35,3.2]){
    const [a,b]=at(side*1.18,v);const g=new T.CylinderGeometry(.5,.5,.29,16);g.rotateZ(Math.PI/2);g.rotateY(yaw);g.translate(a,.48,b);add(g,0x282d30)
   }
  }
  p(0,2.65,len/2,.12+2.31,1.15,.055,0x37545d)
  p(0,3.13,len/2+.03,1.55,.2,.07,0x1b292c)
  for(const side of [-1,1])p(side*.82,.82,len/2+.02,.36,.24,.08,0xffeed3)
 }
 for(const {color,cast,list} of pieces.values()){
  const converted=list.map(g=>g.index?g.toNonIndexed():g)
  const mesh=new T.Mesh(mergeGeometries(converted),new T.MeshLambertMaterial({color,side:T.DoubleSide}));mesh.castShadow=cast;mesh.receiveShadow=true;group.add(mesh)
  for(const g of new Set([...list,...converted]))g.dispose()
 }
  group.userData.busCount=placed.length;group.userData.stallCount=stallCount;scene.add(group);return group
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
 for(const args of collisionSpecs)collision.box(...args)
}
