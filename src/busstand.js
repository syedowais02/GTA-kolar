import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {dist,gap,nearby,mix} from './roads.js'

// The Doddapet terminal (not the maintenance depot or KGF), OSM
// premises 496076059. The exact modern bay count/roof layout is unverified;
// geometry is an original, reference-informed model on mapped footprints.
export const busStandCenter=[234,-546]
const mainEntrance=[319.4,-538.7]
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
  function part(u,y,v,a,h,c,col,solid=false,pitch=0,roll=0){const [x,z]=at(u,v);wb(x,y,z,a,h,c,col,yaw,solid,pitch,roll)}
  // Pale concrete raised platform and dark dado. Long blue metal
  // corrugated roof over the open boarding bays with exposed black truss.
  part(0,.075,0,w,.15,l,0xd5d3c9)
  part(-f*(w/2-.21),1.63,0,.42,3.26,l,cream,true)
  part(-f*(w/2-.45),.5,0,.09,.85,l,grey)
  for(let v=-l/2+2;v<l/2-1;v+=4.5){
   part(-f*(w/2-.46),1.65,v,.06,1.2,2.55,0x607c7c)
   part(-f*(w/2-.40),1.65,v,.065,1.1,.095,0xc0bdb0)
   part(-f*(w/2-.44),.99,v,.08,.11,2.7,white())
  }
  for(let v=-l/2+.7;v<l/2;v+=5.1){
   for(const k of [-1,1]){
    const u=k*(w/2-.35)
    part(u,roofH/2,v,.24,roofH,.24,steel,true)
    part(u,.48,v,.37,.96,.37,0x659249)
    part(u,.95,v,.38,.18,.38,0xe6c24d)
   }
   part(0,roofH-.15,v,w,.16,.2,steel)
   for(const k of [-1,1]){
    part(k*w/4,roofH+.27,v,w/2,.12,.14,steel,false,0,k*.22)
   }
  }
  for(const k of [-1,1]){
   part(k*w/4,roofH+.49,0,w/2+.45,.20,l+.8,blue,false,0,-k*.115)
   part(k*(w/2+.2),roofH+.26,0,.12,.36,l+.85,0x135773)
   // Thin ribs suggest corrugated steel without image textures.
   for(let v=-l/2;v<l/2;v+=1.8)part(k*w/4,roofH+.61,v,w/2+.48,.04,.08,0x398bab,false,0,-k*.115)
  }
  part(0,roofH+.97,0,.3,.15,l+.85,0x1c6d8f)
  // Simple boarding strips and benches. Placement and count are scenic.
  for(let v=-l/2+3;v<l/2-2;v+=7){
   part(f*(w/2-.05),.16,v,.14,.035,5.5,0xe8c451)
   part(-f*w*.22,.48,v,.55,.16,2.5,0x6e7472)
   for(const k of [-1,1])part(-f*w*.22,.25,v+k*.95,.12,.5,.12,steel)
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
 // Street-facing orange and cream entrance fascia based on the Feb 2025
 // local video. Position on the verified SH99 access spur is approximate.
 const entranceAngle=Math.atan2(345.9-284.4,-523.8+558.3)
 function gate(u,y,v,w,h,l,col,solid=false){const x=mainEntrance[0]+Math.cos(entranceAngle)*u+Math.sin(entranceAngle)*v,z=mainEntrance[1]-Math.sin(entranceAngle)*u+Math.cos(entranceAngle)*v;wb(x,y,z,w,h,l,col,entranceAngle,solid)}
 for(const k of [-1,1]){
  gate(k*5.85,2.05,0,.6,4.1,.75,steel,true)
  gate(k*5.85,.35,0,.75,.7,.8,grey)
 }
 gate(0,4.15,0,13.1,.52,2.0,cream)
 gate(0,4.78,0,13.1,.75,.42,0xd7683b)
 gate(0,4.22,.27,13.08,.42,.12,white())
 // Original lettering, not a downloaded sign or trademark image.
 if(typeof document!=='undefined'){
  const canvas=document.createElement('canvas');canvas.width=1536;canvas.height=192
  const g=canvas.getContext('2d');g.fillStyle='#ce6337';g.fillRect(0,0,1536,109);g.fillStyle='#e6dfcd';g.fillRect(0,109,1536,83)
  g.textAlign='center';g.textBaseline='middle';g.fillStyle='#234d79';g.font='bold 64px "Noto Sans Kannada", sans-serif';g.fillText('ಕರ್ನಾಟಕ ರಾಜ್ಯ ರಸ್ತೆ ಸಾರಿಗೆ ನಿಗಮ',768,55,1280)
  g.font='bold 46px "Noto Sans Kannada", sans-serif';g.fillStyle='#6c777a';g.fillText('ಬಸ್ ನಿಲ್ದಾಣ – ಕೋಲಾರ  ·  KOLAR KSRTC',768,150,1390)
  for(const x of [70,1466]){g.beginPath();g.arc(x,55,37,0,2*Math.PI);g.strokeStyle='#234d79';g.lineWidth=5;g.stroke();g.font='bold 21px sans-serif';g.fillStyle='#234d79';g.fillText('KSRTC',x,55)}
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace
  const panel=new T.Mesh(new T.PlaneGeometry(13.05,1.14),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}))
  panel.position.set(mainEntrance[0]+Math.sin(entranceAngle)*.4,4.53,mainEntrance[1]+Math.cos(entranceAngle)*.4);panel.rotation.y=entranceAngle;group.add(panel)
 }
 // Low railing outside the vehicular opening, preserving existing access.
 function white(){return 0xf0eee5}
 function coach(x,z,yaw){
  const c=Math.cos(yaw),s=Math.sin(yaw),len=10.6
  const at=(u,v)=>[x+c*u+s*v,z-s*u+c*v]
  function p(u,y,v,w,h,l,col){const [a,b]=at(u,v);wb(a,y,b,w,h,l,col,yaw)}
  p(0,.64,0,2.52,.65,len,red)
  p(0,1.37,0,2.52,.82,len,0xb7bcbd)
  p(0,2.55,0,2.46,1.43,len-.15,0x233941)
  p(0,3.34,0,2.57,.28,len+.02,red)
  for(const side of [-1,1]){
   p(side*1.27,1.63,0,.047,.13,len,red)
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
  group.userData.busCount=placed.length;scene.add(group);return group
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
