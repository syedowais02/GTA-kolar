import {cornerFronts,clinicShop} from './antaragange-corner.js'
import {rightRoadside} from './right-frontage.js'
import {ksrtcApproach} from './ksrtc-approach.js'
import {localPoint,yaw} from './passage.js'
import {grade} from './antaragange.js'
import {modelParts} from './model-parts.js'
import {hatchback,motorcycle} from './traffic.js'
import * as T from 'three'

// Looking towards KSRTC. The photos establish the sequence, not surveyed
// widths. Measure along the left carriageway from the end of the arch row.
function station(route,m,d){
 for(let i=8;i<route.length-1;i++){
  const [x,z]=route[i],dx=route[i+1][0]-x,dz=route[i+1][1]-z,L=Math.hypot(dx,dz)
  if(m>L){m-=L;continue}
  return {p:[x+(dx*m+dz*d)/L,z+(dz*m-dx*d)/L],yaw:Math.atan2(-dz,dx)}
 }
}
const trades=[
 ['ಮೊಬೈಲ್','MOBILE',5,2],['ಚಹಾ','TEA & SNACKS',0,0],['ಔಷಧಾಲಯ','MEDICAL',5,1],
 ['ದಿನಸಿ ಅಂಗಡಿ','PROVISIONS',6,0],['ಬಣ್ಣಗಳು','PAINTS',7,0],['ಹೋಟೆಲ್','HOTEL',1,0],
 ['ಬಟ್ಟೆ ಅಂಗಡಿ','LADIES FASHION',6,2],['ಹಾರ್ಡ್ವೇರ್','HARDWARE',2,3],
 ['ವಾಹನ ಸೇವೆ','AUTO SERVICE',8,3],['ಕಾರ್ ಸರ್ವಿಸ್','CAR CARE',2,3],
 ['ಉಪಕರಣಗಳು','TOOLS',3,1],['ಚಿಕಿತ್ಸಾಲಯ','SKIN CLINIC',2,2],['ಔಷಧಾಲಯ','PHARMACY',5,2]
]
function sign(id){
 const [name,label,style,tile]=trades[id]
 return {mode:'market',name,label,style,localSign:{tile,garage:id===8||id===9},awning:id!==6&&id!==9}
}
export function leftFrontages(fronts,route){
 const mapped=new Map([[77.74,3],[81.87,5],[102.41,7],[103.79,4],[149.68,8],[150.59,9],[151.51,9],[152.42,8]])
 const result=fronts.map(f=>{
  const [x,z]=f.p
  if(mapped.has(x)&&z< -60&&z> -165)return {...f,...sign(mapped.get(x))}
  if((x===261.28&&z===-419)||(x===263.3&&z===-423.62))return clinicShop({...f,...sign(x===261.28?12:11)})
  return f
 })
 for(const side of [-1,1])for(let i=0;i<4;i++){
  const p=localPoint(side*(6.4+i*4.45),side<0?4.35-i*.19:6.38+i*.19)
  result.push({p,yaw,width:4.35,height:3.38,gatewayBay:true,...sign((side<0?[0,1,2,3]:[10,1,2,3])[i])})
 }
 // Leave breaks for the side streets before the workshops and the tank lane.
 for(const [m,d,width,id,h,paint] of [
  [21,8.7,5,10,3.7,0xb69774],[26.5,8.7,5.5,4,6.8,0x659f94],[32,8.7,5.35,3,6.8,0xeab583],
  [51.2,7.6,4.45,1,3.5,0xcaaf9b],[56.8,7.6,6.65,6,4.65,0xae2833],
  [77.5,6.9,5.2,7,5.9,0xc7b595],[83,6.9,5.4,4,4.8,0xe5bd52],
  [88.5,6.9,5.4,3,6.7,0xe2873d],[94,6.9,5.4,5,6.7,0xe5c4a4],[99.5,6.9,5.25,1,3.6,0xd4ac68],
  [106,8.7,6.6,8,4,0x96867b],[113,8.7,6.8,9,4.3,0xd5d0bc],[120,8.7,6.8,8,4.3,0x9a938a],
  [144,8.8,6.5,9,4.3,0xd0c9bf],[176,8.5,5.5,1,3.4,0xbfa68a]
 ])result.push({...station(route,m,d),width,height:id===6?4.5:id>=8&&id<=9?3.78:3.15,
   infill:{h,paint},mode:'market',projection_clear:true,...sign(id)})
 return result.concat(cornerFronts())
}

export function facadeDepth(f,part){
 const w=f.width
 if(f.infill){
  const {h,paint,depth=3.58}=f.infill
  part(0,h/2,-depth/2-.01,w,h,depth,paint,0,true)
  part(0,h,.14-depth/2,w,.14,depth+.52,0xa59886)
  if(h>5){
   part(0,4.65,.04,w*.79,1.94,.08,0x353739)
   for(let k=-2;k<=2;k++)part(k*w*.19,4.65,.11,.09,2,.12,0x918573)
   part(0,3.32,.49,w,.18,1.25,0xdac7ac)
   for(let k=0;k<=10;k++)part(w*(k/10-.5),3.81,1,.045,.84,.05,0x574e48)
   part(0,4.23,1,w,.065,.09,0x544842)
   part(0,6,.38,w,.11,.91,paint)
  }
 }
 if(f.localSign.garage){
  part(0,f.height*.79,.72,w,.11,1.55,0x817c74,.08)
  for(const k of [-1,1])part(k*w*.46,1.49,.32,.24,2.98,.66,0xb8b09f)
 }
}

export function leftRoadside(scene,route,fronts){
 const trees=[],props=[]
 function place(mesh,x,z,angle){
  mesh.position.set(x,grade(x,z),z);mesh.rotation.y=angle
  mesh.updateMatrix()
 }
 function prop(mesh,x,z){
  scene.add(mesh)
  props.push({mesh,x,z})
 }
 for(const m of [3,10,16,183,192,201,211,232,238]){
  const {p}=station(route,m,10.8)
  trees.push([...p,9+m%3,4+m%2])
 }
 const put=(mesh,m,d,angle=0)=>{
  const {p:[x,z],yaw}=station(route,m,d)
  place(mesh,x,z,yaw+angle)
 }
 for(const [from,to,d] of [[2,17,6.7],[182,215,7.8],[231,240,8.8]]){
  const a=modelParts(),l=to-from
  a.box(0,.78,0,l,1.56,.26,0x928779)
  a.box(0,1.56,0,l,.12,.39,0xc4b6a1)
  a.box(0,.17,.16,l,.34,.1,0x635f52)
  a.box(0,.025,.6,l,.045,.69,0x50493c)
  for(let u=.5;u<l;u++){
   if(u%3===.5)a.box(u-l/2,.86,.13,.24,1.72,.24,0xafa38d)
   if(u%5!==.5)a.box(u-l/2,.075,.6,.97,.1,.8,0xb6a58e)
  }
  const wall=a.mesh();put(wall,(from+to)/2,d);prop(wall,wall.position.x,wall.position.z)
 }
 const cart=modelParts()
 cart.box(0,.91,0,2.1,.16,1,0x24629d)
 for(const x of [-.72,.72])for(const z of [-.43,.43]){
  cart.add(new T.TorusGeometry(.4,.04,5,16).translate(x,.43,z),0x252626)
  for(let i=0;i<4;i++)cart.add(new T.BoxGeometry(.78,.016,.016).rotateZ(i*.785).translate(x,.43,z),0x878479)
 }
 for(let i=0;i<12;i++)for(let j=0;j<5;j++)cart.add(new T.IcosahedronGeometry(.097).translate(i*.17-.93,1.045+Math.sin(i)*.03,j*.18-.36),i<5?0xeaa625:j<3?0xed7413:0x83983b)
 const stand=cart.mesh();put(stand,235,6.7);prop(stand,stand.position.x,stand.position.z)
 const car=hatchback(),parked=new T.InstancedMesh(car.geometry,car.material,3)
 for(const [i,m] of [109,119,145].entries()){
  put(car,m,6.4,i===1?1.25:-1.27);parked.setMatrixAt(i,car.matrix)
 }
 prop(parked,135,-123)
 const bike=motorcycle(true)
 const bays=[
  ...[-17,-15,-9,10,12,16,18].map(u=>({p:localPoint(u,u<0?6.2:9.2),yaw})),
  ...[24,26,36,38,42,49,52,56,59,78,85,91,94,98,114,150,154,159,173].map(m=>station(route,m,m<48?5.6:m<102?4.65:m<149?5.1:3.52))
 ]
 ksrtcApproach(prop,trees,bays,stand)
 rightRoadside(fronts,bays,prop)
 trees.push([250,-436,10,4.8],[243,-439,9,4.3],[51,-6,10,3.6],[158,-119,7,3.2],[185,-205,7,3.2],[212,-269,9,4.2],[216,-281,8,3.6])
 for(let i=0;i<bays.length;i+=7){
  const group=bays.slice(i,i+7),bikes=new T.InstancedMesh(bike.geometry,bike.material,group.length)
  group.forEach(({p:[x,z],yaw},k)=>{
   place(bike,x,z,yaw+Math.PI+.53*Math.cos(k*7.6))
   bikes.setMatrixAt(k,bike.matrix)
   bikes.setColorAt(k,new T.Color([0xffffff,0x523744,0x353440,0xbbd4ee][(i+k)%4]))
  })
  prop(bikes,...group[Math.floor(group.length/2)].p)
 }
 // A single mesh for the concrete poles, cross arms and slack spans.
 const lines=modelParts()
 let prev
 for(const m of [6,35,61,86,111,141,170,199,229]){
  const {p:[x,z],yaw:r}=station(route,m,3.46),y=grade(x,z)
  lines.rod([x,y,z],[x,y+7.5,z],.112,0x9c9384,.076,6)
  const ends=[]
  for(const j of [-1,0,1]){
   const a=[x+.58*j*Math.sin(r),y+7.16,z+.58*j*Math.cos(r)]
   ends.push(a)
   if(prev){
    const b=prev[j+1],mid=[(a[0]+b[0])/2,(a[1]+b[1])/2-.57+j*.08,(a[2]+b[2])/2]
    lines.rod(a,mid,.019,0x312d27,.019,4)
    lines.rod(mid,b,.019,0x312d27,.019,4)
   }
  }
  lines.rod(ends[0],ends[2],.053,0x544a41)
  prev=ends
 }
 scene.add(lines.mesh())
 return {trees,update([x,z]){
  for(const item of props)item.mesh.visible=(x-item.x)**2+(z-item.z)**2<125**2
 }}
}
