import * as T from 'three'
import {dist,mix} from './roads.js'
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
 let prev
 for(let i=0;i<470;i+=26){
  const [x,z,r,h]=sample(i),c=Math.cos(r),s=Math.sin(r)
  const u=x-2.64*c,v=z+2.64*s
  box(u,h+3.6,v,.14,7.2,.14,0x485159,r)
  box(u+c,h+7.2,v-s,2.2,.1,.12,0x485159,r)
  box(u+2*c,h+7.14,v-2*s,.66,.15,.35,0xffefba,r)
  if(prev){
   const dx=u-prev[0],dz=v-prev[2],l=Math.hypot(dx,dz)
   for(let j=0;j<4;j++){
    const t=(j+.5)/4,dy=h-prev[1]+2.4*(2*t-1)
    box(prev[0]+dx*t,prev[1]+6.52+(h-prev[1])*t-2.4*t*(1-t),prev[2]+dz*t,.035,.035,Math.hypot(l,dy)/4+.04,0x252733,Math.atan2(dx,dz),-Math.atan2(dy,l))
   }
  }
  prev=[u,h,v]
 }
}
export function activity(scene){
 const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),256)
 mesh.frustumCulled=false;scene.add(mesh)
 const obj=new T.Object3D(),tint=new T.Color()
 let time=0
 return (p,dt)=>{
  time+=dt;mesh.count=0
  function actor(x,z,r,h){
   const c=Math.cos(r),s=Math.sin(r)
   return (u,y,v,w,b,l,color,pitch=0)=>{
    obj.position.set(x+u*c+v*s,h+y,z-u*s+v*c)
    obj.scale.set(w,b,l);obj.rotation.set(pitch,r,0,'YXZ');obj.updateMatrix()
    mesh.setMatrixAt(mesh.count,obj.matrix);mesh.setColorAt(mesh.count++,tint.set(color))
   }
  }
  for(let i=0;i<7;i++){
   const [x,z,r,h]=sample((time*8+i*67)%469)
   if(dist(p,[x,z])>110)continue
   const part=actor(x,z,r,h)
   const bus=i%4===1,w=bus?2.04:1.56,l=bus?6.2:3.4
   part(0,.65,0,w,.85,l,bus?0xb23224:0xe1dfc8)
   part(0,bus?1.7:1.27,0,w-.12,bus?1.3:.55,l-(bus?.2:1.2),0x213c49)
   part(0,bus?2.42:1.58,0,w,.13,l-(bus?0:1.32),0xf9ebca)
   for(const side of [-1,1]){
    part(side*w*.36,.72,l/2,.27,.15,.07,0xffedb7)
    for(const axle of [-1,1])part(side*w*.46,.33,axle*l*.32,.23,.62,.62,0x222226)
    if(bus)for(let j=-2;j<=2;j++)part(side*w*.48,1.73,j,.1,1.26,.08,0xe6d8a8)
   }
  }
  for(let i=0;i<8;i++){
   const phase=time*.23+i*3.7,t=i*8+6*Math.sin(phase)
   const x=-18-t,z=14.8+t*.44
   if(dist(p,[x,z])>75)continue
   const part=actor(x,z,-1.15,0),swing=.46*Math.cos(phase)*Math.sin(phase*25)
   part(0,1.48,0,.27,.31,.27,0x92583b)
   part(0,1.65,0,.29,.12,.29,0x2a2224)
   part(0,1.04,0,.43,.61,.28,[0xe19624,0xa24252,0x1b8989,0xeae5dd][i%4])
   for(const k of [-1,1]){
    part(k*.12,.39,k*swing*.38,.17,.77,.21,0x27354a,k*swing)
    part(k*.26,1,-k*swing*.3,.12,.55,.15,0x91543b,-k*swing)
   }
  }
  mesh.instanceMatrix.needsUpdate=true
  if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
 }
}
