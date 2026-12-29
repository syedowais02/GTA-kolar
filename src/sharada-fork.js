import * as T from 'three'
import {grade} from './antaragange.js'
import {modelParts} from './model-parts.js'

// Approximate January 2023 frontage. The narrow end sits between the
// SH99 and 495851105 centrelines. Positive local Z faces the street.
const steel=0x484444,cream=0xf1dfc1,blue=0x253d59
const west=-Math.PI/2,mb=west-.486
// x, z, yaw, width, depth, height, plaster, Kannada, English, style
const bays=[
 [290.8,-433.15,west,5.35,5,6.7,0x2a9063,'ಮೊಬೈಲ್','MOBILE',5],
 [290.8,-427.65,west,5.55,5,6.6,0x973950,'ಬೇಕರಿ','BAKERY & SWEETS',0],
 [290.8,-422.25,west,5.12,5,6.3,0xceac86,'ಚಹಾ','TEA & SNACKS',3],
 [290.8,-417.3,west,4.65,5,8.25,0xb1352f,'ಬಟ್ಟೆ ಅಂಗಡಿ','TEXTILES',6],
 [290.8,-410.75,west,8.2,6,13.1,0xe2dcd0,'ಆಸ್ಪತ್ರೆ','HOSPITAL',2],
 [290.8,-403.15,west,6.8,6,9.8,0xdaae94,'ಔಷಧಾಲಯ','MEDICAL',1],
 [280.48,-425.72,mb,3.15,2.07,3.15,0x396573,'ಚಹಾ','TEA',7],
 [278.69,-422.33,mb,4.35,3.15,6.32,0xc58e73,'ಉಪಹಾರ','SNACKS',0],
 [276.67,-418.52,mb,4.1,3.12,8.95,0x327869,'ಮೊಬೈಲ್','MOBILE',5]
]
const point=([x,z,r],u,v)=>[x+Math.cos(r)*u+Math.sin(r)*v,z-Math.sin(r)*u+Math.cos(r)*v]
const approach=Math.PI+.486
const booth=[282.64,-429.83,approach]
const notices=[
 [281.48,-428.39,approach,1.76,1.82,2.27,'ಕೋಲಾರ','KOLAR','#83394b'],
 [283.53,-427.37,approach,1.97,1.14,3.05,'ನಗರ ವಾರ್ತೆ','CITY NEWS','#29745b']
]
export function forkFronts(){
 const out=[]
 for(const b of bays){
  const [x,z,yaw,width,,,paint,name,label,style]=b
  out.push({p:[x,z],yaw,width,height:3.04,corner:true,mode:'market',name,label,style,localSign:{tile:[5,2,6].includes(style)?2:0}})
  if(b[5]<4||b[5]>10)continue
  out.push({p:point(b,0,.27),width:width-.3,height:1.28,yaw,baseY:grade(x,z),
   panel:{y:4.08,kn:name,en:label,bg:'#'+paint.toString(16),ink:'#fff1d4'}})
 }
 for(const [x,z,yaw,width,height,y,kn,en,bg] of notices){
  out.push({p:[x,z],width,height,yaw,panel:{y,kn,en,bg,ink:'#fff2cc'}})
 }
 return out
}
export const forkBoard={p:[278.3,-418.1],yaw:mb-.24,height:9,width:6.4,boardHeight:3.7,lift:.58}
export function forkCollisions(collision){
 for(const b of bays){
  const [,,,w,d,h]=b,[x,z]=point(b,0,-d/2)
  collision.box(x,grade(b[0],b[1])+h/2-.35,z,w,h+.7,d,b[2])
 }
 collision.box(booth[0],grade(...booth)+1,booth[1],1.28,2,1.22,booth[2])
}
export function sharadaFork(){
 const m=modelParts()
 function frame(site){
  const base=grade(site[0],site[1])
  return (u,y,v,w,h,d,col,pitch=0)=>{
   const [x,z]=point(site,u,v)
   m.add(new T.BoxGeometry(w,h,d).rotateX(pitch).rotateY(site[2]).translate(x,base+y,z),col)
  }
 }
 for(const b of bays){
  const [,,,w,d,h,paint,,,style]=b,box=frame(b)
  box(0,h/2-.4,-d/2,w,h+.8,d,paint)
  box(0,h,-d*.43,w+.12,.15,d+.7,cream)
  box(0,.08,.27,w,.17,.58,0xa28b76)
  for(const k of [-1,1])box(k*(w/2-.09),1.5,.12,.19,3,.27,cream)
  for(let level=5.3;level<h;level+=3.05){
   box(0,level,.05,w*.84,1.51,.12,blue)
   for(let j=-2;j<=2;j++)box(w*j*.207,level,.14,.075,1.58,.08,steel)
   box(0,level-.83,.14,w*.9,.13,.29,cream)
  }
  const tarp=b===bays[6]
  for(let j=0;j<10;j++)box((j-4.5)*w/10,2.25,.63,w/10+.015,.07,1.39,tarp?0xf1bd27:j%2?cream:0xb36a51,.23)
  if(tarp||b===bays[7]){
   box(0,.54,.58,w*.74,1.04,.64,0x807e72)
   for(const side of [-1,1])box(side*(w/2-.15),1.07,1.1,.04,2.14,.04,steel)
   for(let j=-4;j<=4;j++)box(j*.22,1.19,.65,.13,.25,.14,j%2?0xde9433:0x8aad85)
  }
  if(b===bays[6])box(0,2.35,.98,w+.15,.08,1.87,0xfdd136,.18)
  if(b===bays[3]){
   for(const u of [-1.72,1.72])box(u,4.65,.49,.064,8.9,.08,steel)
   for(let k=0;k<4;k++){
    const y=1+k*2
    box(0,y,.49,3.54,.06,.08,steel)
    for(const side of [-1,1]){
     const a=point(b,side*1.72,.49),c=point(b,-side*1.72,.49),base=grade(b[0],b[1])
     m.rod([a[0],base+y,a[1]],[c[0],base+y+2,c[1]],.029,steel)
    }
   }
  }
  if(style===2){
   box(0,h+.72,-1.12,3.25,1.44,2.1,cream)
   box(0,h+2.22,-.35,.19,1.4,.19,0x92232c)
   box(0,h+2.22,-.35,1.4,.19,.19,0x92232c)
   m.add(new T.TorusGeometry(.76,.045,5,20).rotateY(west).translate(b[0]+.35,grade(b[0],b[1])+h+2.22,b[1]),0x92232c)
  }
 }
 const box=frame(booth)
 box(0,.22,0,1.52,.46,1.47,0x877262)
 box(0,.81,0,1.28,.78,1.22,0xd6c096)
 box(0,1.63,0,1.19,.9,1.12,0x42545b)
 for(const u of [-.61,.61])for(const v of [-.58,.58])box(u,1.64,v,.072,1,.072,cream)
 box(0,2.16,0,1.69,.18,1.63,cream)
 box(0,2.5,0,1.26,.59,1.24,0xb29169)
 box(0,2.96,0,1.41,.12,1.4,blue,.31)
 for(const site of notices){
  const [, , ,w,h,y]=site,stand=frame(site)
  stand(0,y,0,w,h,.09,steel)
  for(const side of [-1,1])stand(side*w*.37,y/2,-.07,.056,y,.06,steel)
 }
 const mast=[281.78,-428.46,approach]
 const signal=frame(mast)
 signal(0,2.94,0,.13,5.88,.13,steel)
 signal(2.12,5.75,0,4.32,.13,.14,steel)
 signal(4,5.43,0,3,.66,.32,0x242628)
 for(let i=0;i<5;i++){
  const u=2.86+i*.57,[x,z]=point(mast,u,.19)
  signal(u,5.69,.27,.46,.055,.4,steel)
  m.add(new T.CylinderGeometry(.19,.19,.08,12).rotateX(Math.PI/2).rotateY(approach).translate(x,grade(...mast)+5.42,z),[0x96362c,0x76332b,0xb98936,0x225b42,0x195742][i])
 }
 const poles=[[283.32,-429],[283.13,-420],[282,-412],[280,-402]]
 for(const [i,[x,z]] of poles.entries()){
  const y=grade(x,z)
  m.rod([x,y,z],[x,y+8,z],.112,0x74665b,.078)
  m.box(x,y+7.45,z,1.74,.1,.11,steel)
  for(const j of [-1,0,1]){
   m.box(x+j*.7,y+7.59,z,.1,.22,.1,steel)
   if(!i)continue
   const [px,pz]=poles[i-1],mid=[(px+x)/2+j*.7,y+7.31,(pz+z)/2]
   m.rod([x+j*.7,y+7.67,z],mid,.017,steel,.017,4)
   m.rod(mid,[px+j*.7,grade(px,pz)+7.67,pz],.017,steel,.017,4)
  }
 }
 const mesh=m.mesh()
 mesh.name='Sharada Talkies Road fork'
 mesh.castShadow=mesh.receiveShadow=true
 return mesh
}
