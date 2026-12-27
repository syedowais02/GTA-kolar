// Approximate local references, independent of OSM. Positions are metres
// east and south of Clock Tower, pending field confirmation.
export const stop=[-21,15.8]
export const field=[-155,1]
export const fieldAngle=.39
export function reserved(x,z){
 if(x>-64&&x< -12&&z> -61&&z<12)return true
 const dx=x-field[0],dz=z-field[1],c=Math.cos(fieldAngle),s=Math.sin(fieldAngle)
 return Math.hypot(x+365,z-160)<39||Math.hypot(x,z)<36||x< -105&&x> -200&&z< -x*.42&&z> -30||Math.abs(dx*c-dz*s)<48&&Math.abs(dx*s+dz*c)<33
}
export function junction(p,box){
 if(Math.hypot(...p)>590)return
 function frame([x,z],r){
  const c=Math.cos(r),s=Math.sin(r)
  return (u,y,v,w,h,l,color)=>box(x+c*u+s*v,y,z-s*u+c*v,w,h,l,color,r)
 }
 if(Math.hypot(p[0]+40,p[1]+12)<170){
  // A small entrance court outside the mapped tomb compound.
  const court=frame([-57,-1],.39)
  court(0,.005,0,10,.025,16,0xbcab8d)
  for(const k of [-1,1]){
   court(3*k,2.65,3,1.05,5.3,1.4,0xf9efdd)
   court(3*k,5.4,3,1.32,.36,1.65,0x387561)
   court(3*k,5.94,3,.6,.8,.65,0xe3c281)
   for(let j=0;j<6;j++)court((2.4-j*.19)*k,3+j*.22,3,.58,.32,1.12,0xede1c6)
  }
  court(0,4.68,3,6.2,.94,1.16,0x34816c)
  court(0,5.21,3,6.42,.16,1.27,0xecc685)
  // Anonymous prayer site within OSM way 868202183.
  const hall=frame([-52,-92],0)
  // Illustrative entrances on the east side of the worship compound.
  for(const z of [-79,-96]){
   box(-32,5.5,z,2.8,1.1,8,0x27796b)
   box(-31.5,6.24,z,3,.28,8.5,0xe6c585)
   for(const side of [-1,1]){
    box(-31,2.6,z+side*3,.74,5.2,.74,0xffefd6)
    box(-31,5,z+side*3,1,.48,1,0x34816c)
   }
   box(-31.59,2,z,.24,4,3.6,0x604033)
  }
  hall(0,6.55,0,40,.4,47,0xece2cb)
  for(const k of [-1,1]){
   hall(k*13,7.6,19,1.7,15.2,1.7,0xf1e9d2)
   for(const y of [10,13,15])hall(k*13,y,19,2.3,.48,2.3,0x3b806f)
   hall(k*13,16,19,.35,1.8,.35,0xc8a666)
  }
 }
 // Street props are illustrative and kept outside the travel lanes.
 const curb=frame([-33,2.25],.496)
 for(let i=0;i<5;i++){
  const x=i*1.92-4.1
  const color=[0xb34d31,0x315462,0x345175,0x375146,0xc8b294][i]
  for(const k of [-1,1])curb(x,.26,k*.58,.18,.51,.47,0x252529)
  curb(x,.53,0,.41,.33,1.14,color)
  curb(x,.72,-.18,.45,.13,.88,0x212322)
  curb(x,.87,.54,.32,.57,.21,color)
  curb(x,1.12,.51,.76,.065,.13,0x222729)
  curb(x,1,.66,.23,.16,.055,0xffedbd)
 }
 const shelter=frame(stop,.49)
 shelter(0,.003,1,25,.032,15,0x716e6a)
 shelter(0,.095,0,8.6,.19,2.7,0xb9b1a6)
 for(const k of [-3.7,0,3.7])shelter(k,1.61,.94,.15,3,.16,0x22475a)
 shelter(0,3,0,8.6,.19,2.85,0x236e86)
 shelter(0,2.83,-1.33,8.6,.31,.14,0x134461)
 shelter(0,2.64,-1.33,8.6,.08,.14,0xfbb23b)
 shelter(0,.69,.45,6.8,.15,.68,0x72868a)
 for(const t of [-3,-1,1,3])shelter(t,.42,.48,.15,.53,.53,0x354b54)
 shelter(4.7,1.4,-.6,.09,2.8,.09,0x32434c)
 shelter(4.7,2.56,-.6,1.15,1.05,.12,0x154c87)
 shelter(4.7,2.61,-.68,.78,.59,.04,0xf5f7eb)
 shelter(4.7,2.71,-.71,.63,.23,.03,0x164278)
 for(const k of [-.25,.25])shelter(4.7+k,2.28,-.71,.13,.16,.04,0x11273e)
 const bus=frame([-22,22],.48)
 bus(0,1.04,0,10.85,1.42,2.45,0xf5e6c8)
 bus(0,2.4,0,10.7,1.36,2.41,0x1b3541)
 bus(0,3.14,0,10.94,.19,2.54,0xf6f6dc)
 for(const k of [-1,1]){
  bus(0,.86,k*1.24,10.75,.44,.04,0x209e64)
  bus(0,1.57,k*1.24,10.75,.11,.04,0x168453)
  for(let j=-4;j<=4;j++)bus(j*1.12,2.37,k*1.21,.066,1.36,.055,0xe5d8b6)
  for(const a of [-3.35,3.35])bus(a,.47,k*1.16,.94,.94,.29,0x202529)
  bus(k*5.44,.93,0,.09,.31,2.37,0x24693b)
  for(const side of [-1,1])bus(k*5.49,1.14,side*.91,.08,.25,.34,0xffc651)
 }
 const stand=frame([-363,174],.48)
 for(let i=-2;i<=2;i++){
  const u=i*4
  stand(u,.67,0,2.5,.8,1.48,i%2?0x147c48:0xe0a22d)
  stand(u,1.45,0,2.27,.87,1.46,0x263133)
  stand(u,1.96,0,2.5,.27,1.55,0xf5b921)
  for(const k of [-1,1])stand(u+k*.82,.27,0,.5,.53,1.45,0x20282a)
 }
 for(const t of [-6,5]){
  stand(t,1,5.1,5,1.92,2.25,0x995b37)
  stand(t,2.99,5.1,6.1,.21,4.06,t<0?0xa93421:0x248b91)
  for(const k of [-1,1])stand(t+k*2.36,2,4.24,.12,2,.12,0x684a32)
  for(let j=-2;j<=2;j++)stand(t+j,2.17,4.4,.8,.48,.9,j%2?0xe19434:0x87af54)
 }
 const local=frame(field,fieldAngle)
 function site(u,y,v,w,h,l,c){local(u*.69,y,v*.65,w*.69,h,l*.65,c)}
 site(0,.004,0,82,.03,52,0xc38855)
 for(const k of [-1,1]){
  site(k*41,.6,0,.38,1.2,52,0xe6ddc9)
  site(k*23,.6,k*26,36,1.2,.36,0xe6ddc9)
  site(-k*23,.6,k*26,36,1.2,.36,0xe6ddc9)
 }
 site(-39,2.45,0,.78,4.9,29,0xeee8d6)
 site(-39,4.89,0,1,.27,30,0x277967)
 for(let i=-3;i<=3;i++){
  site(-38.55,1.77,i*4,.16,3.54,2.51,0x8caa96)
  for(let j=0;j<6;j++)site(-38.55,3.5+j*.115,i*4,.16,.12,2.51-.34*j,0x8caa96)
 }
 for(const k of [-14,14]){
  site(-39,3.7,k,1.3,7.4,1.3,0xf5efd9)
  site(-39,6.3,k,1.8,.42,1.8,0x267363)
  site(-39,7.7,k,1,.59,1,0x267363)
 }
}
