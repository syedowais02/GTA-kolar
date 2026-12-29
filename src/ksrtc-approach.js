import * as T from 'three'
import {modelParts} from './model-parts.js'
import {grade} from './antaragange.js'
import {gap,nearby} from './roads.js'

// Approximate offsets in the left verge of the two SH99 segments.
// The stall order follows the local reference sequence. Keep the forecourt
// opening between the market and the umbrella carts free.
const terminalYaw=Math.atan2(49.9,43.1)
export function terminalPoint(u,d){
 const c=Math.cos(terminalYaw),s=Math.sin(terminalYaw)
 return [290.5+c*u-s*d,-455.9-s*u-c*d]
}
export const marketSpots=[[-2,7],[2,7.4],[6,7.8],[10,8.2],[14,8.6],[46,9],[50,9],[54,9],[77,9],[81,9]]
export function ksrtcApproach(prop,trees,bays,cart){
 const steel=0x414446,cream=0xf1e4c5
 function mount(parts,[x,z],r){
  const mesh=parts.mesh()
  mesh.position.set(x,grade(x,z),z);mesh.rotation.y=r
  prop(mesh,x,z)
 }
 // Shade at the goods yard, flowering trees on the bank approach and
 // two breaks in the terminal canopy for the passenger entrance.
 trees.push([176,-247,10,5],[172,-257,11,5],[184,-268,9,4],
  [195,-287,9,4],[201,-301,8,3],[220,-347,9,4],[224,-353,10,4],
  [235,-378,8,4],[250,-411,11,5],[255,-415,9,4],[247,-405,9,4],
  [...terminalPoint(11,11),11,5],[...terminalPoint(48,12),12,5],[...terminalPoint(79,12),10,4])
 for(const p of [[176,-243],[177,-245],[179,-248],[181,-250],[223,-348],[224,-350],[226,-353],[235,-374],[236,-376]]){
  if(nearby(p).every(r=>gap(p,r)>r.w/2+1.2))bays.push({p,yaw:1.1})
 }
 for(const u of [0,1.3,3,4.5,6,7.5,9,10.5,12,13.5,45,46.5,48,49.5,51,52.5,54,55.5,76,78,80]){
  const p=terminalPoint(u,4.6)
  if(nearby(p).every(r=>gap(p,r)>r.w/2+1.2))bays.push({p,yaw:terminalYaw})
 }
 // Corrugated lean-tos and the small mint-coloured roadside shrine.
 for(const [idx,p] of [[-1,[243.8,-391]],[0,[246,-395.35]],[1,[248.2,-399.7]],[2,[251.9,-407]]]){
  const m=modelParts(),{box,rod}=m
  const shrine=idx===2
  box(0,.5,-.8,4.8,4.4,1.6,shrine?0x83b79d:0x8c7160)
  box(0,1.09,.015,1.45,2.19,.065,shrine?0x426685:0x382f28)
  for(const a of [-1,1]){
   box(a*1.5,1.42,.05,.97,1.04,.08,0x343536)
   for(let k=-2;k<=2;k++)box(a*1.5+k*.16,1.42,.1,.033,1.04,.04,steel)
   if(!shrine)box(a*2.25,1.32,1.38,.07,2.64,.07,steel)
  }
  box(0,2.73,0,5,.17,3.5,shrine?cream:0x938677,0,.08)
  if(shrine){
   box(0,1.05,.07,.035,2.1,.065,0x264a61)
   box(0,2.64,1.69,5,.44,.12,0xcac2aa)
   box(0,.08,.53,1.92,.16,1.1,0xa69a8c)
   box(0,3.22,-.51,1.47,.92,1.4,0xaf714b)
   box(0,3.21,.203,.61,.73,.04,0x432d26)
   m.add(new T.ConeGeometry(1,.9,4).rotateY(.785).translate(0,4.11,-.5),0xde9947)
   rod([0,4.5,-.5],[0,4.98,-.5],.055,0xf5b744)
   for(let j=-12;j<=12;j++)box(j*.185,2.35+.14*Math.cos(j*.8),1.76,.17,.14,.11,j%2?0xeeb032:0x973c24)
  }else{
   for(let j=-11;j<=11;j++)box(j*.21,2.83,0,.044,.04,3.5,0xb1a697,0,.08)
   box(0,2.28,1.72,4.52,.39,.06,idx?0x942d26:0xdd9935)
   if(idx<=0){
    box(0,1.14,.14,4.33,2.26,.06,idx?0xba853e:0x836657)
    for(let j=0;j<16;j++)box(0,.1+j*.14,.18,4.3,.025,.028,0x584837)
   }else{
    box(0,.53,.58,2.32,1.06,.84,0x66412f)
    for(let k=-5;k<=5;k++)box(k*.19,1.21,.63,.15,.26,.16,k%2?0xd2a248:0xa14229)
   }
  }
  mount(m,p,1.1)
 }
 // White compound panels with red posts on either side of the temple.
 const wall=modelParts()
 for(const [a,b] of [[[249.3,-401.85],[250.82,-404.86]],[[252.98,-409.14],[257.95,-417.8]]]){
  const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),n=Math.ceil(len/1.35)
  for(let i=0;i<n;i++){
   const t=(i+.5)/n,x=a[0]+dx*t,z=a[1]+dz*t,y=grade(x,z)
   wall.add(new T.BoxGeometry(len/n+.01,2.72,.16).rotateY(Math.atan2(-dz,dx)).translate(x,y+.9,z),0xd8cabb)
   wall.box(x-dx/(2*n),y+1,z-dz/(2*n),.13,2.65,.13,0x994d40)
  }
 }
 prop(wall.mesh(),254,-408)
 // Flowering shrubs along the top of the slope, with openings at the steps.
 const beds=modelParts()
 for(const [x,z] of [[215,-335],[220,-344],[224,-352],[236,-376],[237,-378],[239,-382]]){
  const y=grade(x,z)
  for(let j=0;j<9;j++){
   const a=j*2.41,px=x+Math.cos(a)*1.08,pz=z+Math.sin(a)*1.08
   beds.add(new T.IcosahedronGeometry(.93,0).scale(1.1,.9,1).translate(px,y+.68+j*.078,pz),[0x4a5b32,0x596f3c,0x718541][j%3])
   for(let k=0;k<4;k++)beds.add(new T.IcosahedronGeometry(.14).translate(px+.38*Math.sin(j+k),y+1.46+j*.078,pz+.38*Math.cos(j+k)),k%2?0xc95126:0xf38534)
  }
 }
 prop(beds.mesh(),228,-360)
 // Empty steel advertising frame visible behind the bank.
 const frame=modelParts()
 for(let i=-3;i<=3;i++){
  const x=i*2.4
  frame.box(x,9,0,.083,8,.083,steel)
  if(i<3)for(const y of [8.5,11.5])frame.rod([x,y-1.5,0],[x+2.4,y+1.5,0],.036,steel)
 }
 for(const y of [7,10,13])frame.box(0,y,0,14.55,.084,.09,steel)
 mount(frame,[218,-381],1.28)
 // One shared cart mesh, with alternating market tarps and umbrellas.
 const carts=new T.InstancedMesh(cart.geometry,cart.material,marketSpots.length),o=new T.Object3D()
 const shade=modelParts()
 for(const [i,[u,d]] of marketSpots.entries()){
  const [x,z]=terminalPoint(u,d),y=grade(x,z)
  o.position.set(x,y,z);o.rotation.y=terminalYaw;o.updateMatrix();carts.setMatrixAt(i,o.matrix)
  const paint=[0xd95149,0xe5b127,0x218161,0xa34865,0x575999][i%5]
  const local=(a,h,b)=>[x+a*Math.cos(terminalYaw)+b*Math.sin(terminalYaw),y+h,z-a*Math.sin(terminalYaw)+b*Math.cos(terminalYaw)]
  if(i<5){
   for(const a of [-1.85,1.85])shade.rod(local(a,0,-.94),local(a,2.83,-.94),.044,steel)
   for(let k=-4;k<=4;k++)shade.add(new T.BoxGeometry(.46,.068,3.6).rotateX(.13).rotateY(terminalYaw).translate(...local(k*.45,2.74,0)),k%3?paint:cream)
   for(let j=0;j<9;j++)shade.box(...local(j*.22-.9,2.19+.15*Math.sin(j),1),.135,.48,.11,[0xedaf26,0x4f904d,0xcb3838][j%3])
  }else{
   shade.rod(local(0,0,-.31),local(0,2.95,-.31),.038,steel)
   for(let j=0;j<10;j++)shade.add(new T.ConeGeometry(1.69,.63,2,1,true,j*Math.PI/5,Math.PI/5).translate(...local(0,2.6,-.31)),j%2?paint:cream)
  }
 }
 // Karnataka flag at the junction and two hoardings on the station side.
 const flag=terminalPoint(-3.5,9)
 const pole=modelParts()
 pole.rod([0,0,0],[0,12,0],.097,steel,.054)
 for(const k of [0,1])for(let j=0;j<8;j++){
  pole.box(.17+j*.33,11.53-k*.76-.09*Math.sin(j*.85),.17*Math.sin(j*.85),.36,.79,.14,k?0xbd3024:0xf5bd24)
 }
 mount(pole,flag,terminalYaw)
 for(const u of [1,10]){
  const sign=modelParts()
  for(const x of [-2.3,2.3])sign.box(x,3.5,0,.13,7,.13,steel)
  sign.box(0,5.99,0,8,3.42,.18,cream)
  sign.box(0,4.57,.11,8,.53,.05,0xa82e2c)
  for(let i=-3;i<=3;i++)sign.box(i,5.92,.11,.85,1.26,.055,[0xc57b4d,0x477d84,0xdab45b][(i+3)%3])
  mount(sign,terminalPoint(u,10.2),terminalYaw)
 }
 prop(carts,310,-490);prop(shade.mesh(),310,-490)
}
