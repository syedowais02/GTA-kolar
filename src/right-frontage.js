import {forkFronts,forkBoard} from './sharada-fork.js'
import {modelParts} from './model-parts.js'
import {grade} from './antaragange.js'
import {dist,nearby,gap} from './roads.js'

// January 2023 street views, ordered from Clock Tower toward the terminal.
// Chainages follow the opposite SH99 carriageway. Widths and setbacks are
// estimates. Shop descriptions stand in for businesses until sponsored.
const trades={
 mobile:['ಮೊಬೈಲ್','MOBILE',2,2],tea:['ಚಹಾ','TEA & SNACKS',0,0],
 sweets:['ಸಿಹಿ ತಿಂಡಿ','SWEETS',6,0],medical:['ಔಷಧಾಲಯ','MEDICAL',5,2],
 hotel:['ಹೋಟೆಲ್','HOTEL',7,0],paint:['ಬಣ್ಣಗಳು','PAINTS',6,0],
 shutter:['ಅಂಗಡಿ','STORES',3,1],repair:['ದುರಸ್ತಿ','REPAIRS',1,3],
 textiles:['ಬಟ್ಟೆ ಅಂಗಡಿ','TEXTILES',4,2],furniture:['ಪೀಠೋಪಕರಣಗಳು','FURNITURE',6,2],
 finance:['ಹಣಕಾಸು','FINANCE',6,2],health:['ಆರೋಗ್ಯ','HEALTH CARE',8,2],
 atm:['ಬ್ಯಾಂಕ್','BANK • ATM',2,2],cement:['ಸಿಮೆಂಟ್','CEMENT',7,1],
 grocery:['ದಿನಸಿ ಅಂಗಡಿ','PROVISIONS',1,0],hardware:['ಹಾರ್ಡ್ವೇರ್','HARDWARE',7,3],
 pharmacy:['ಔಷಧಾಲಯ','PHARMACY',5,0],courier:['ಅಂಚೆ','COURIER',0,1],
 meals:['ಊಟ','MEALS',3,0],gifts:['ಉಡುಗೊರೆ','GIFTS',4,0],
 bags:['ಚೀಲಗಳು','BAGS',8,0],clinic:['ಚಿಕಿತ್ಸಾಲಯ','CLINIC',1,2],
 bakery:['ಬೇಕರಿ ಮತ್ತು ಸಿಹಿ ತಿಂಡಿ','BAKERY & SWEETS',0,0]
}
function shop(type){
 const [name,label,style,tile]=trades[type]
 return {name,label,style,mode:'market',rightTrade:type,localSign:{tile},awning:!['bakery','furniture','finance','atm','health'].includes(type)}
}
// Keep mapped geometry in place and change just the shop treatment.
const mapped=new Map([
 [41.46,'sweets'],[45.61,'tea'],[49.76,'mobile'],[75.52,'medical'],[79.47,'grocery'],[83.42,'hardware'],[87.38,'tea'],
 [116.78,'mobile'],[120.21,'shutter'],[123.64,'tea'],[127.08,'repair'],[130.51,'textiles'],
 [160.79,'hotel'],[164.69,'repair'],[175.44,'textiles'],[191.86,'furniture'],[192.55,'health'],
 [229.52,'cement'],[229.81,'hardware'],[230.11,'grocery'],[230.4,'mobile'],[240.2,'textiles'],[241.44,'grocery'],[242.67,'bags'],
 [269.87,'pharmacy'],[272.35,'meals'],[273.8,'gifts'],[314.34,'mobile'],[314.65,'bags'],
 [340.44,'textiles'],[341.01,'grocery'],[341.61,'gifts'],[342.22,'meals'],[345.98,'finance']
])
const rows=[
 // start, setback, bay width, total height, plaster, shop sequence
 [9,9.3,5,3.6,0xd8c199,'tea shutter'],
 [34.4,8.1,5,3.8,0xd9c49f,'mobile medical tea mobile grocery'],
 [97,7,4.6,3.6,0xb09b82,'tea mobile'],
 [139,7.6,5,3.8,0xdbc8a5,'repair grocery textiles'],
 [201,8.6,5.6,9.8,0xb99779,'textiles'],
 [207,7.7,6.4,6.7,0xe1c099,'tea mobile'],
 [235,7.5,5,3.6,0xad9579,'grocery tea'],
 [246,8,6,10,0xd8b79e,'gifts finance'],
 [259,7.4,5.2,3.7,0xb49b84,'tea repair grocery'],
 [296,7.2,7,7,0xd56954,'furniture'],
 [330,8.2,6,3.8,0x97a992,'hardware cement'],
 [343,8.4,5.3,6.6,0x92c8d4,'atm'],
 [355,8.6,5.2,3.5,0xaa927d,'repair grocery'],
 [425,7.7,5.5,6.6,0xe7ce9f,'shutter textiles grocery'],
 [442,7.6,5,3.75,0xcfac8f,'repair mobile'],
 [453,8,5.8,9.9,0xffdb76,'hardware'],
 [459,8,5.2,6.7,0xdfbc98,'grocery medical gifts'],
 [484,6.7,4.25,6.6,0xecd2a7,'courier tea'],

 [566,8.4,5.5,6.7,0xffdeac,'tea gifts mobile'],
 [583,7.5,5.4,3.8,0xcdbd9e,'bags textiles'],
 [615,6.5,4.7,3.85,0xca9e80,'grocery tea']
]
function locate(path,m,d){
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i],l=dist(a,b)
  if(m>l){m-=l;continue}
  const c=(b[0]-a[0])/l,s=(a[1]-b[1])/l
  return {p:[a[0]+c*m+s*d,a[1]-s*m+c*d],yaw:Math.atan2(s,c)+Math.PI}
 }
}
export function rightFrontages(fronts,roads){
 const road=roads.find(r=>r[4]==='792443180')
 if(!road)return fronts
 const path=road[1].slice().reverse()
 const result=fronts.map(f=>{
  const type=mapped.get(f.p[0])
  return type&&f.p[1]<0&&f.p[1]>-500?{...f,...shop(type)}:f
 })
 function add(where,width,h,paint,type){
  // Shallow infill backs onto the existing buildings near the terminal.
  const depth=where.p[1]<-395&&where.p[1]>-512?1.55:3.58
  result.push({...where,width,height:type==='bakery'?3.8:3.16,projection_clear:true,infill:{h,paint,depth},...shop(type)})
 }
 for(const [m,d,w,h,col,names] of rows){
  names.split(' ').forEach((type,i)=>add(locate(path,m+(i+.5)*w,d),w-.09,h,col,type))
 }
 // The bakery faces diagonally across the head of Kalamma Road. Leave
 // the narrow lane on its south side and the through road unobstructed.
 add({p:[364,-529.4],yaw:4.97},12.3,7.25,0xe8ca83,'bakery')
 add({p:[362.8,-539.9],yaw:4.78},7.25,3.85,0xddd8bd,'clinic')
 // Short return across Kalamma Road, beside the clinic block.
 add({p:[362.8,-512.5],yaw:3.34},6.1,6.9,0xdfbd7c,'medical')
 add({p:[369.1,-511.3],yaw:3.34},6.1,6.9,0xdfbd7c,'clinic')
 const bakery=result.find(f=>f.rightTrade==='bakery')
 const {p:[x,z],yaw:r}=bakery
 function panel(u,y,v,width,height,kn,en,bg,ink){
  result.push({p:[x+u*Math.cos(r)+v*Math.sin(r),z-u*Math.sin(r)+v*Math.cos(r)],yaw:r,
   width,height,panel:{kn,en,bg,ink,y}})
 }
 panel(1.8,3.64,2.12,8.7,1.03,'ಬೇಕರಿ ಮತ್ತು ಸಿಹಿ ತಿಂಡಿ','BAKERY & SWEETS','#ede4ce','#693734')
 panel(1.8,6.84,1.17,8.7,1.18,'ಹಣಕಾಸು ಸೇವೆಗಳು','FINANCE','#b42229','#fff4db')
 panel(-4.27,3.55,2.36,3.15,.84,'ಕಚೇರಿ','OFFICE','#325452','#fff4db')
 return result.concat(forkFronts())
}

export function rightDetails(f,part){
 const w=f.width,t=f.rightTrade
 if(t==='bakery'){
  const ivory=0xece1c8,steel=0x625c56
  part(0,6.96,.36,w+.25,.88,1.05,0xe2b345)
  part(0,7.46,.32,w+.4,.16,1.2,ivory)
  part(1.86,3.91,1,w-3.55,.19,2.19,ivory)
  part(1.86,3.58,2,w-3.55,1.01,.22,ivory)
  for(let k=0;k<21;k++)part(-2.25+k*.41,3.01,2.09,.41,.17,.28,k%2?ivory:0xa44133)
  for(let k=0;k<4;k++)part(1.85,4.12+k*.18,2.02,8.46,.048,.06,steel)
  for(const u of [-2.36,.53,3.24,5.93])part(u,4.33,2.02,.13,.87,.16,ivory)
  for(const u of [-2.37,1.88,5.96])part(u,5.3,.58,.22,2.93,.22,ivory)
  part(-4.33,2.67,2.18,3.55,.13,1.34,0x5289a0,.22)
  part(-4.33,1.21,1.85,3.44,2.42,.11,0x3c7590)
  part(-4.5,4.04,1.1,3.15,.18,2.37,ivory)
  for(const u of [-2.37,1.92,5.96])part(u,1.92,1.77,.21,3.85,.21,0xa6614a)
  for(let k=0;k<14;k++){
   const y=(k+1)*.27
   part(-5.65+k*.24,y/2,1.47,.25,y,1.64,0xb5aa96)
   part(-5.65+k*.24,y+.39,2.27,.045,.8,.045,steel)
  }
  for(const side of [-1,1])part(-5.8,1.96,1.47+side*.8,.15,3.92,.15,steel)

  // Baked goods behind a glass counter.
  part(2.1,.67,.9,5.8,1.19,.81,0x354649)
  for(let k=0;k<3;k++){
   part(2.1,.36+k*.31,1.33,5.76,.035,.06,ivory)
   for(let j=0;j<10;j++)part(-.4+j*.55,.52+k*.31,1.33,.44,.2,.08,[0xe8a957,0xffe6ac,0xa55c39][(k+j)%3])
  }
 }else if(t==='pharmacy'&&f.p[1]<-380){
  part(0,5.34,.3,w*.94,4.34,.25,0x208353)
  part(0,6.96,.44,w*.83,.28,.09,0x60c486)
  for(const side of [-1,1])part(side*w*.47,5.34,.46,.14,4.4,.19,0x12533f)
 }else if(f.infill?.h>9){
  part(0,7.69,.05,w*.82,1.95,.1,0x35464b)
  for(const k of [-1,0,1])part(k*w*.29,7.69,.14,.12,2,.12,0xbaac96)
  part(0,6.65,.48,w,.17,1.08,0xe1c7a6)
  part(0,8.94,.48,w,.12,1.05,0xc1af98)
 }else if(t==='furniture'){
  for(const k of [-1,1])part(k*w*.46,1.62,.21,.21,3.24,.38,0xb63a39)
 }
}
export function rightRoadside(fronts,bays,prop){
 // Local overhead runs terminate at the bakery corner and showroom.
 for(const line of [[[344,-508],[355.8,-516],[360.4,-523.1],[359,-542]],[[184,-208],[190,-228],[198,-253],[205,-276]]]){
  const m=modelParts()
  let previous
  for(const [x,z] of line){
   if(nearby([x,z]).some(r=>gap([x,z],r)<r.w/2+.5))continue
   const y=grade(x,z)
   m.rod([x,y,z],[x,y+8,z],.12,0x8e877b,.075,6)
   for(const h of [6.6,7.52])m.box(x,y+h,z,1.44,.09,.1,0x443c35)
   const tips=[]
   for(let j=0;j<4;j++){
    const a=[x+(j%2-.5)*1.21,y+6.72+Math.floor(j/2)*.92,z]
    tips.push(a)
    m.box(...a,.105,.19,.105,0x383638)
    if(previous){
     const b=previous[j],mid=[(a[0]+b[0])/2,(a[1]+b[1])/2-.45,(a[2]+b[2])/2]
     m.rod(a,mid,.019,0x302c29,.019,4);m.rod(mid,b,.019,0x302c29,.019,4)
    }
   }
   previous=tips
  }
  if(previous)prop(m.mesh(),...line[1])
 }
 let i=0
 const ordered=fronts.filter(f=>f.rightTrade).sort((a,b)=>b.p[1]-a.p[1])
 for(const f of ordered){
  if(i++%3===1&&f.rightTrade!=='bakery')continue
  const r=f.yaw,c=Math.cos(r),s=Math.sin(r)
  for(const u of (f.rightTrade==='bakery'?[0,1.5,3,4.5]:[-.73,.73])){
   const d=f.rightTrade==='bakery'?3.78:2.48
   const p=[f.p[0]+c*u+s*d,f.p[1]-s*u+c*d]
   if(nearby(p).every(seg=>gap(p,seg)>seg.w/2+1.2))bays.push({p,yaw:r})
  }
 }
}

export function roofSigns(fronts){
 const signs=[forkBoard]
 for(const f of fronts){
  if(!f.rightTrade||!f.infill)continue
  const bakery=f.rightTrade==='bakery'
  if(!bakery&&!(f.rightTrade==='textiles'&&f.p[1]>-150))continue
  const {p:[x,z],yaw:r}=f
  signs.push({p:[x-Math.sin(r),z-Math.cos(r)],yaw:r+(bakery ? .19 : 0),height:f.infill.h,width:bakery?9.4:6.2,boardHeight:bakery?4.8:4.1})
 }
 return signs
}
