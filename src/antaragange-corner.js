import * as T from 'three'
import {modelParts} from './model-parts.js'
import {grade} from './antaragange.js'
import {dist} from './roads.js'

// The two rear vertices meet the existing clinic footprint. The chamfer
// and the side facing the descent are estimates from the junction view.
export const cornerRing=[[264.31,-425.93],[268.5,-434.45],[267.5,-437.25],
 [261.45,-438.45],[257.03,-430.43],[262.15,-427.29],[264.31,-425.93]]
export const signalBase=[270.25,-435.42]
// A level shop arcade spans the height difference between MB Road
// and the service lane. Terrain conceals the uphill half of the lower bays.
const lowerFloor=grade(259,-435)+.06
const floor=lowerFloor+2.96
const cream=0xe9dac0,ochre=0xd5ab4c,rail=0x574c43,glass=0x37434a

// The same local axes position the shop atlas, balcony and collision edges.
function face(i){
 const a=i===4?[260.27,-416.69]:cornerRing[i],b=i===4?cornerRing[0]:cornerRing[i+1],w=dist(a,b)
 const c=(b[0]-a[0])/w,s=(a[1]-b[1])/w
 const at=(u,v)=>[a[0]+c*u+s*v,a[1]-s*u+c*v]
 return {w,at,yaw:Math.atan2(s,c)}
}
export function cornerFronts(){
 const fronts=[]
 for(const [i,shops] of [
  [0,[['ಕ್ಲಿನಿಕ್','CLINIC',2],['ಔಷಧಾಲಯ','MEDICAL',5]]],
  [1,[['ಪರೀಕ್ಷಾ ಕೇಂದ್ರ','LAB',6]]],
  [2,[['ಚಹಾ','TEA',0],['ಹಣ್ಣಿನ ರಸ','JUICE',1]]],
  [3,[['ದಿನಸಿ','STORES',3],['ಅಂಗಡಿ','SHOP',2]]]
 ]){
  const {w,at,yaw}=face(i),width=w/shops.length
  for(const [j,[name,label,style]] of shops.entries()){
   const p=at(width*(j+.5),0)
   fronts.push({p,width:width-.13,height:3.04,yaw,style,name,label,mode:'market',corner:true,
    baseY:floor,localSign:{tile:i===3?1:i===2?0:2}})
  }
 }
 for(const [i,y,v,kn,en,bg] of [
  [4,3.23,1.08,'ವಿದ್ಯುತ್ ಉಪಕರಣಗಳು','POWER & BATTERIES','#334475'],
  [4,7.04,1.16,'ವಾಣಿಜ್ಯ ಸಂಕೀರ್ಣ','COMMERCIAL COMPLEX','#d6ad46'],
  [0,7.04,1.16,'ಕೋಲಾರ','KOLAR','#d6ad46'],
  [0,3.23,1.08,'ಚರ್ಮ ಚಿಕಿತ್ಸಾಲಯ','SKIN CLINIC','#283b72'],
  [1,3.23,1.08,'ಕ್ಲಿನಿಕ್','CLINIC','#812e32'],
  [2,3.23,1.08,'ಔಷಧಾಲಯ','MEDICAL STORE','#206758'],
  [2,8.62,.12,'ಆರೋಗ್ಯ ಸೇವೆಗಳು','HEALTH CENTRE','#483b4c']
 ]){
  const {at,w,yaw}=face(i),p=at(w/2,v)
  fronts.push({p,yaw,width:w,height:y>8?2.48:y>6?.67:.91,baseY:floor,panel:{y,kn,en,bg,ink:y===7.04?'#374636':'#fff4d7'}})
 }
 return fronts
}
export function clinicShop(f){
 return {...f,corner:true,baseY:floor,awning:false}
}
export function clinicCorner(){
 const m=modelParts()
 const shape=new T.Shape(cornerRing.slice(0,-1).map(([x,z])=>new T.Vector2(x,-z)))
 const block=(y,h,col)=>m.add(new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false}).rotateX(-Math.PI/2).translate(0,floor+y,0),col)
 block(-3.5,3.5,0xb28b68)
 block(0,6.8,0xcda185)
 block(6.8,.66,ochre)
 for(let i=0;i<5;i++){
  const {w,at,yaw}=face(i)
  function box(u,y,v,width,h,d,col){
   const [x,z]=at(u,v)
   m.add(new T.BoxGeometry(width,h,d).rotateY(yaw).translate(x,floor+y,z),col)
  }
  if(i===4){
   box(w/2,5.06,.018,w,3.98,.064,0xcda185)
   box(w/2,6.6,-3.1,w,.33,6.3,cream)
   box(w/2,-1.5,.01,w,3,.08,0xb28b68)
  }
  const n=i===1?1:i===0||i===4?3:2
  for(let j=0;j<n;j++){
   const u=w*(j+.5)/n
   box(u,5,.05,w/n-.31,1.94,.11,glass)
   box(u,5,.13,.065,1.95,.06,cream)
   box(u,5.52,.13,w/n-.3,.064,.06,cream)
   box(u,4.08,.41,w/n-.12,.47,.84,0xc1aa96)
  }
  for(let j=0;j<=n;j++){
   box(j*w/n,5.13,.84,.18,3.13,.21,cream)
   box(j*w/n,1.44,.33,.21,3.04,.68,0xcaaf90)
  }
  box(w/2,3.58,.52,w+.22,.23,1.12,cream)
  box(w/2,3.2,.97,w,.92,.22,rail)
  box(w/2,6.69,.56,w+.4,.22,1.34,cream)
  box(w/2,7.04,.88,w+.39,.61,.54,ochre)
  box(w/2,7.4,.88,w+.4,.1,.58,cream)
  for(let j=0;j<3;j++)box(w/2,4.1+j*.21,.94,w,.044,.055,rail)
  // Shuttered lower storey with masonry piers and a continuous landing.
  const bays=i===1?1:i===2?2:3
  box(w/2,-.11,.35,w,.22,.96,cream)
  for(let j=0;j<bays;j++){
   const u=(j+.5)*w/bays,bw=w/bays-.32
   box(u,-1.57,.095,bw,2.65,.085,0x483831)
   box(u,-1.61,.15,bw-.12,2.49,.051,j%2?0x755547:0x996936)
   for(let k=0;k<12;k++)box(u,-.46-k*.202,.185,bw-.12,.027,.026,0x503c30)
   box(u,-.29,.2,bw+.12,.16,.24,rail)
  }
  for(let j=0;j<=bays;j++)box(w*j/bays,-1.52,.21,.2,2.91,.5,0xd5b896)
  // Leave the back entrances exposed. Narrow stairs connect the upper
  // shops to the two pavements without covering the basement windows.
  const stairs=i===0||i===4||i===2
  const opening=stairs?1.82:0
  for(const side of [-1,1]){
   const span=(w-opening)/2,u=w/2+side*(opening+span)/2
   for(let j=0;j<3;j++)box(u,.31+j*.25,.77,span,.042,.05,cream)
   for(let j=-4;j<=4;j++)box(u+j*span/8,.41,.77,.034,.81,.04,rail)
  }
  if(stairs){
   const run=i===2?2.5:1.48
   const rise=floor-grade(...at(w/2,run))
   const count=Math.ceil(rise/.19)
   for(let j=0;j<count;j++){
    const top=-j*rise/count
    box(w/2,(top-3.5)/2,(j+.5)*run/count,opening,top+3.5,run/count+.006,j%2?0xb5997c:0xc3a788)
   }
   for(const side of [-1,1]){
    const u=w/2+side*opening/2
    const pt=(v,h)=>{const [x,z]=at(u,v);return [x,floor+h,z]}
    m.rod(pt(.05,.83),pt(run,.83-rise),.035,rail)
    for(const t of [0,.5,1])box(u,.37-rise*t,.05+t*(run-.05),.045,.92,.045,rail)
   }
  }
  if(i===2){
   box(w/2,8.63,.01,w,2.55,.14,0x383636)
   for(const u of [.2,w-.2])box(u,8.55,-.13,.12,3.2,.13,rail)
  }
 }
 m.box(258.6,floor+7.29,-423.2,3.2,1.97,3.5,0xcbaa87)
 m.box(259.3,floor+8.32,-423.2,5,.16,3.84,0x786c62)
 // Open steel frame on the MB Road roof, visible beside the solid sign.
 for(const x of [261,263])m.box(x,floor+8.91,-428.7,.09,3.85,.1,rail)
 for(let j=0;j<4;j++){
  const y=floor+7.64+j*1.03
  m.box(262,y,-428.7,2.06,.07,.09,rail)
  if(j<3)m.rod([261,y,-428.7],[263,y+1.03,-428.7],.035,rail)
 }
 const mesh=m.mesh()
 mesh.name='Antaragange corner clinic'
 mesh.castShadow=mesh.receiveShadow=true
 return mesh
}
export function clinicCollisions(collision){
 for(let i=0;i<4;i++){
  const {at,w,yaw}=face(i),[x,z]=at(w/2,0)
  collision.box(x,floor+1.9,z,w,9.4,.18,yaw)
 }
}
