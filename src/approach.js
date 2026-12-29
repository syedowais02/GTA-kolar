import {traffic} from './traffic.js'
import {grade} from './antaragange.js'
import * as T from 'three'
import {dist,mix,gap,nearby} from './roads.js'
import {rise} from './bridge.js'

// Ambient activity on the mapped inbound carriageway. Local distances are metres.
const inbound=[[-456,216],[-397,178],[-345,146],[-317.3,133.1],[-290.2,121.2],[-250.7,103],[-204.8,83.4],[-188,75.4],[-159.2,62.7],[-92.5,35.3],[-79.2,31],[-66.5,25.9],[-29.6,9.1],[-10.1,-2.8]]
function sample(distance){
 for(let i=1;i<inbound.length;i++){
  const a=inbound[i-1],b=inbound[i],l=dist(a,b)
  if(distance<=l){
   const p=mix(a,b,distance/l)
   return [...p,Math.atan2(b[0]-a[0],b[1]-a[1]),rise(p)]
  }
  distance-=l
 }
}
export function lights(box){
 // Keep only sparse standalone streetlights on the bridge approach.
 // No decorative inter-pole cables or electrical gantries.
 for(let i=0;i<420;i+=52){
  const [x,z,r,h]=sample(i),c=Math.cos(r),s=Math.sin(r)
  const u=x-2.64*c,v=z+2.64*s
  if(Math.hypot(u,v)<70||nearby([u,v]).some(seg=>gap([u,v],seg)<seg.w/2+.12))continue
  box(u,h+3.6,v,.14,7.2,.14,0x485159,r)
  box(u+c,h+7.2,v-s,2.2,.1,.12,0x485159,r,0,false)
  box(u+2*c,h+7.14,v-2*s,.66,.15,.35,0xffefba,r,0,false)
 }
}
// A few short walks along the shops, shelter and station forecourt.
// All walkers share a single draw. Motion is purely ambient.
export function activity(scene,roads=[]){
 const drive=traffic(scene,roads)
 const mesh=new T.InstancedMesh(new T.IcosahedronGeometry(.5,0),new T.MeshLambertMaterial({flatShading:true}),128)
 mesh.frustumCulled=false;scene.add(mesh)
 const obj=new T.Object3D(),tint=new T.Color(),walks=[]
 function path(x,z,yaw,start,end,offset,base,shirt,pace){
  walks.push({x,z,yaw,start,end,offset,base,shirt,pace})
 }
 const r=Math.atan2(49.9,43.1)
 path(-21,15.8,.49,-3.7,3.4,-.56,.19,0x367ca1,1.08)
 path(-32,.46,.49,-3.1,4.1,.46,.1,0xd98c28,.95)
 path(-19,-6.35,.456,-4.4,3.5,1.65,.06,0xb5483c,.83)
 path(310,-493,r,11,24,-.08,.18,0x41806a,1.07)
 path(310,-493,r,24,32,.16,.18,0xefab44,.91)
 const front=Math.atan2(31.07,17.6)
 path(258.7,-506.27,front,2,16,1.2,.08,0xefdfc1,1.16)
 path(258.7,-506.27,front,9,31,-1.6,.08,0xab3961,.98)
 let time=0
 return (p,dt)=>{
  time+=dt;drive(p,dt);mesh.count=0
  for(const [i,w] of walks.entries()){
   if(Math.abs(w.x-p[0])>95||Math.abs(w.z-p[1])>95)continue
   const span=w.end-w.start,t=(time*w.pace+i*4.5)%(span*2)
   const u=w.start+Math.min(t,2*span-t),c=Math.cos(w.yaw),s=Math.sin(w.yaw)
   const x=w.x+c*u+s*w.offset,z=w.z-s*u+c*w.offset
   if((p[0]-x)**2+(p[1]-z)**2>58**2)continue
   const a=w.yaw+(t<span?Math.PI/2:-Math.PI/2),cs=Math.cos(a),sn=Math.sin(a)
   const gait=Math.sin(time*w.pace*5+i),h=grade(x,z)+w.base+.025*Math.abs(gait)
   function part(dx,y,dz,width,height,depth,col,pitch=0){
    obj.position.set(x+cs*dx+sn*dz,h+y,z-sn*dx+cs*dz)
    obj.scale.set(width,height,depth);obj.rotation.set(pitch,a,0,'YXZ');obj.updateMatrix()
    mesh.setMatrixAt(mesh.count,obj.matrix);mesh.setColorAt(mesh.count++,tint.set(col))
   }
   const skin=0x9c6243,dark=0x23232a
   part(0,1.115,0,.54,.774,.365,w.shirt)
   part(0,1.54,.025,.286,.365,.291,skin)
   part(0,1.656,-.005,.296,.192,.31,dark)
   part(.26,.855,.023,.177,.39,.324,0x623824)
   for(const k of [-1,1]){
    const step=k*gait
    part(k*.106,.64,step*.106,.202,.566,.235,0x293248,step*.42)
    part(k*.106,.252,step*.187,.16,.501,.172,0x293248,-step*.1)
    part(k*.106,.055,step*.187+.04,.155,.142,.27,dark)
    part(k*.211,1.21,-step*.061,.157,.394,.169,w.shirt,-step*.32)
    part(k*.246,.925,-step*.118,.117,.345,.135,skin,-step*.1)
   }
  }
  mesh.visible=mesh.count>0
  if(mesh.visible)for(const attr of [mesh.instanceMatrix,mesh.instanceColor]){
   attr.clearUpdateRanges();attr.addUpdateRange(0,mesh.count*attr.itemSize);attr.needsUpdate=true
  }
 }
}
