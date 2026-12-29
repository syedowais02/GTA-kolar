import {fleetSigns} from './fleet.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {grade} from './antaragange.js'
import {dist} from './roads.js'

// MB Road field, based on the six January 2023 views. The first tank
// replaces a roof detection. The second centre and vehicle bays are estimated.
export const tankRoof='overture:a0a34224-bead-45ad-aa37-0459f2b2ac09'
export const showroom='osm:way/808433399'
const tanks=[[152.2,-249.8],[165.8,-249.4]]
const tempos=[[169,-240.3],[163.4,-240.3],[157.8,-240.3],[152.2,-240.3]]
const lorries=[[162,-228.3],[149.5,-228.7],[134,-229.3]]
// Additional covered tempos stationed between the lower road and MB Road.
const parked=[[207,-317],[213,-329],[218,-340]]
// Extra parked goods carriers on the far side of the descending lane.
const yardRow=[[172,-276],[175,-284],[177,-293],[181,-302]]
const front=[196.4,-244.7],yaw=-Math.PI/2-.295
export function yardCanopy([x,z]){
 // The older canopy raster also picked up the roofs and parked vehicles.
 return !(x>144&&x<172&&z> -256&&z< -226)
}
export function yardBuildings(blocks){
 return blocks.filter(([id])=>id!==tankRoof).map(b=>{
  // The corner of this roof touches the centreline of cross street
  // 792920230. Trim the visible mesh and collider together at the kerb.
  if(b[0]==='overture:305b57b1-bbe8-44b4-ba21-f0151a2867cc'){
   return [b[0],b[1],[[[223.2,-302.5],[230.14,-301.61],[229.83,-295.78],[222.87,-296.14]]]]
  }
  if(b[0]!==showroom)return b
  // Set back the frontage parallel to the carriageway. The source corner
  // otherwise extends into the southbound lane.
  return [showroom,b[1],[[[221.11,-249.83],[220.65,-237.52],[194.53,-238.54],[198.27,-250.86]]]]
 })
}
export function yardCollisions(p,scenery){
 if(dist(p,front)>240)return
 for(const [x,z] of tanks)scenery.box(x,.68+grade(x,z),z,11.3,1.36,11.3)
 scenery.box(158,.65+grade(158,-242.8),-242.8,28,1.3,.33)
 for(const [x,z] of tempos)scenery.box(x,1.25+grade(x,z),z,1.82,2.5,4.5,Math.PI/2)
 scenery.box(172,grade(172,-299)+2.12,-299,22,4.35,5,1.12)
 for(const [x,z] of yardRow)scenery.box(x,grade(x,z)+1.25,z,1.82,2.5,4.5,1.12)
 for(const [x,z] of parked)scenery.box(x,grade(x,z)+1.25,z,1.82,2.5,4.5,-.46)
 for(const [x,z] of lorries)scenery.box(x,1.52+grade(x,z),z,2.49,3.04,8.3,1.46)
}
export function tankYard(scene){
 const parts=[],boards=fleetSigns()
 const dark=0x272c30,glass=0x234554,cream=0xf4dfaa,red=0xa04e34,yellow=0xe9ad27
 function put(g,x,y,z,col,r=0){
  const geom=g.index?g.toNonIndexed():g
  geom.deleteAttribute('uv')
  geom.rotateY(r).translate(x,y+grade(x,z),z)
  const tint=new T.Color(col),rgb=new Float32Array(geom.attributes.position.count*3)
  for(let i=0;i<rgb.length;i+=3)tint.toArray(rgb,i)
  geom.setAttribute('color',new T.BufferAttribute(rgb,3))
  parts.push(geom)
 }
 const box=(x,y,z,w,h,l,color,r=0)=>put(new T.BoxGeometry(w,h,l),x,y,z,color,r)
 for(const [i,[x,z]] of tanks.entries()){
  const rise=i?12.3:13.7
  const drum=(y,h,top,bottom,col)=>put(new T.CylinderGeometry(top,bottom,h,32),x,y,z,col)
  box(x,.68,z,11.3,1.36,11.3,0xb39d7c)
  for(const a of [-3.2,0,3.2])for(const b of [-3.2,0,3.2]){
   box(x+a,rise/2,z+b,.46,rise,.46,0xb66042)
  }
  for(const y of [2.2,5.4,8.6,11.8])for(const u of [-3.2,0,3.2]){
   box(x+u,y,z,.38,.39,6.8,red)
   box(x,y,z+u,6.8,.39,.38,red)
  }
  drum(rise,.48,4.75,4.75,0xb26948)
  drum(rise+1.5,2.7,6.18,4.6,0xd5ac70)
  drum(rise+2.85,.24,6.28,6.28,red)
  drum(rise+4.64,3.4,6.15,6.15,cream)
  drum(rise+6.35,.19,6.27,6.27,0x8b4b33)
  drum(rise+6.53,.2,5.8,6.1,0xbd9668)
  for(const side of [-1,1])box(x+side*.35,rise*.51,z+4.15,.065,rise,.065,dark)
  for(let j=0;j<rise/.42;j++)box(x,j*.42,z+4.15,.73,.06,.06,dark)
 }
 // Rough stonework and coping along the tank parcel.
 box(158,1.36,-242.8,28.2,.11,.45,0xb5a689)
 for(let i=0;i<28;i++)for(let j=0;j<4;j++)
  box(144.5+i,.17+j*.33,-242.8,.987,.319,.33,[0xa79981,0x8e8271,0xbcae91][(j+i*2+Math.floor(i/3))%3])
 function frame([x,z],r){
  const c=Math.cos(r),s=Math.sin(r)
  return (u,y,v,w,h,l,col)=>box(x+c*u+s*v,y,z-s*u+c*v,w,h,l,col,r)
 }
 function truck(pt,i,big,angle){
  const r=angle??(big?1.46:Math.PI/2),k=big?1.23:1,w=big?2.46:1.82,l=big?8.3:4.5
  const body=big?[0xb84221,0x1d737b,0xcb7526][i]:i%2?yellow:0xf3ebcf
  const tarp=[0x458053,0x596461,0x336184,0x456355][i]
  const part=frame(pt,r),nose=l/2,bed=l-1.63*k
  boards.shadow(...pt,r,w,l)
  const reg='KA 07 '+(big?'C ':'B ')+(2104+i*71+(angle?2300:0))
  boards.sign(...pt,r,0,.69*k,nose+.115,.513,.135,reg,'#ffbe12','#131b1e')
  boards.sign(...pt,r,0,2.205*k,nose+.124,w*.89,.217,big?'ಕರ್ನಾಟಕ    GOODS CARRIER':'GOODS CARRIER','#244043','#fdedbf')
  boards.sign(...pt,r+Math.PI,0,1.001*k,nose+.058,w*.874,.233,'SOUND   HORN','#ecac28','#802825')
  part(0,.57*k,0,w-.12,.32,l,dark)
  part(0,1.738*k,nose+.032,.044,.687*k,.028,dark)
  part(0,1.01*k,-nose,w,.489*k,.075,body)
  if(big){
   part(0,2.394,-.809*k,w-.092,.155,bed,red)
   part(0,2.697,nose-1.047,2.09,.161,1.47,cream)
  }else{
   part(0,1.86,-nose,.038,1.274,.073,cream)
   part(0,2.57,-.81,w-.035,.128,bed,0x243a3c)
  }
  for(const side of [-1,1]){
   part(side*w*.39,.68,-nose-.051,.254,.154,.049,0xc62e24)
   part(side*w*.35,.294,-nose+.207,.356,.371,.058,dark)
   part(side*w*.487,1.216*k,nose-.98*k,.103,.096,.217,dark)
   part(side*w*.501,1.744*k,nose-.49*k,.037,.666*k,.037,dark)
   part(side*w*.444,.436,nose-1.418*k,.306,.079,.794,0x888e8a)
   part(side*w*.425,1.139*k,nose+.045,.226,.064,.046,yellow)
   for(let j=0;j<3;j++)part(side*w*.394,2.024*k-j*.145,nose+.05,.125,.051,.047,cream)
   if(big){
    part(side*w*.408,.524,.063,.369,.459,1.213,dark)
    for(let j=0;j<3;j++)part(side*w*.408,.524,-.397+j*.483,.385,.473,.068,0x9c9b8c)
   }else{
    for(let j=0;j<5;j++){
     const v=-nose+.34+j*.546
     put(new T.BoxGeometry(.033,1.366,.032).rotateX(j%2?.39:-.39),
      pt[0]+Math.cos(r)*side*w*.508+Math.sin(r)*v,1.904,
      pt[1]-Math.sin(r)*side*w*.508+Math.cos(r)*v,0xc7aa76,r)
    }
   }
  }
  part(0,1.38*k,nose-.78*k,w,1.72*k,1.56*k,body)
  part(0,1.72*k,nose,w-.21,.71*k,.035,glass)
  part(0,.94*k,nose,w*.66,.25,.06,dark)
  for(const y of [.87,.94,1.01])part(0,y*k,nose+.04,w*.62,.023,.04,0x9f9b89)
  part(0,2.13*k,nose+.025,w-.08,.08,.24,body)
  part(0,.49*k,nose+.03,w*.94,.095,.11,dark)
  part(0,1.41*k,nose+.034,w-.29,.038,.04,0x15272b)
  if(!big)part(0,2.63,-.81,w-.28,.13,bed,tarp)
  part(0,.62*k,nose,w+.06,.18,.12,0x8a8980)
  part(0,.69*k,nose+.08,.48,.14,.04,yellow)
  part(0,.93*k,-.81*k,w,.55*k,bed,body)
  if(!big)part(0,1.88,-.81,w-.04,1.5,bed,tarp)
  for(const side of [-1,1]){
   part(side*(w*.5+.08),1.69*k,nose-.19,.12,.24,.11,dark)
   part(side*w*.51,1.78*k,nose-.19,.19,.04,.06,dark)
   part(side*w*.5,1.74*k,nose-.73*k,.035,.68*k,1.04*k,glass)
   part(side*w*.41,.98*k,nose+.03,.24,.19,.05,0xfff0c4)
   part(side*w*.5,.83*k,-.81*k,.04,.105,bed,yellow)
   for(let j=0;j<6;j++)part(side*w*.5,1.82*k,-l/2+.08+j*(bed-.16)/5,.06,1.55*k,.065,big?red:dark)
   if(big)for(let j=0;j<4;j++)part(side*w*.5,1.64+j*.47,-.81*k,.11,.21,bed,0xa24b2b)
   for(const v of big?[-2.99,-1.94,nose-.83*k]:[-l*.32,nose-.83*k])for(const [rad,depth,col] of [[.36,.23,dark],[.214,.25,0x958e7f],[.103,.269,0x444844]]){
    const u=side*(w/2-.09)
    put(new T.CylinderGeometry(rad*k,rad*k,depth,12).rotateZ(Math.PI/2),
     pt[0]+Math.cos(r)*u+Math.sin(r)*v,.36*k,pt[1]-Math.sin(r)*u+Math.cos(r)*v,col,r)
   }
  }
 }
 yardRow.forEach((p,i)=>truck(p,i,false,1.12))
 const shed=frame([172,-299],1.12)
 shed(0,2.12,0,22,4.35,5,0xddd5bf)
 shed(0,4.39,0,22.4,.21,6.4,0x807970)
 for(let j=-2;j<=2;j++){
  shed(j*4.17,1.65,2.52,3.85,3.34,.12,0x504940)
  for(let k=0;k<8;k++)shed(j*4.17,2.37+.115*k,2.6,3.84,.078,.05,0x887e70)
 }
 boards.sign(172,-299,1.12,0,3.83,2.57,10,.87,'ಲಾರಿ ನಿಲ್ದಾಣ   LORRY STAND','#24507a','#fff7df')
 parked.forEach((p,i)=>truck(p,i+1,false,-.46))
 tempos.forEach((p,i)=>truck(p,i,false))
 lorries.forEach((p,i)=>truck(p,i,true))
 // Coconut palms at the entrance.
 for(const [x,z,h] of [[172,-244,11],[169,-256,13],[203,-256,11]]){
  put(new T.CylinderGeometry(.14,.25,h,8),x,h/2,z,0x69543b)
  for(let i=0;i<12;i++){
   const a=i*2.4
   const leaf=new T.IcosahedronGeometry(1,0).scale(.6,.21,2.42).rotateX(.45*Math.cos(i))
   put(leaf,x+Math.sin(a)*1.65,h+.4-.67*Math.cos(i),z+Math.cos(a)*1.65,i%2?0x46612e:0x65803d,a)
  }
 }
 // Green construction mesh and sheet-metal fencing beside the showroom.
 const fence=frame([200.6,-255],yaw)
 for(let i=-6;i<=6;i++)fence(i*.54,1.44,0,.55,2.92,.12,i%2?0x87918a:0x777e7d)
 for(const u of [-3.4,0,3.4])fence(u,2,.07,.09,4.1,.11,0x705c44)
 for(let i=-7;i<=7;i++)fence(i*.46,2.52+.14*Math.cos(i*.77),.14,.47,2.72,.07,i%3?0x2b9c79:0x32936e)
 const part=frame(front,yaw)
 part(0,4.95,.26,12.91,4.22,.43,0xe3a42d)
 part(0,6.58,.51,13,.96,.14,0xc14a2f)
 part(0,1.47,.21,12.9,2.89,.23,glass)
 part(0,2.94,.68,13.2,.17,1.25,0x393e42)
 for(let j=-3;j<=3;j++){
  part(j*2,1.37,.38,.095,2.84,.1,0xaca99d)
  if(j<3&&j!==0){
   part(j*2+1,1.56,.37,1.56,1,.09,dark)
   part(j*2+1,1.56,.43,1.4,.85,.04,j%2?0x3896aa:0x78adbc)
   part(j*2+1,.55,.38,1.27,.91,.19,0xbec5bd)
  }
 }
 const g=mergeGeometries(parts)
 const mesh=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true}))
 mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh)
 boards.finish(scene)
 if(typeof document==='undefined')return
 const c=document.createElement('canvas');c.width=1024;c.height=256
 const ctx=c.getContext('2d')
 ctx.fillStyle='#eba72c';ctx.fillRect(0,0,1024,256)
 ctx.fillStyle='#203368';ctx.textAlign='center';ctx.font='900 112px sans-serif'
 ctx.fillText('ELECTRONICS',512,144,970)
 ctx.font='bold 39px sans-serif';ctx.fillText('TV   •   AUDIO   •   HOME APPLIANCES',512,217)
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
 const sign=new T.Mesh(new T.PlaneGeometry(12.8,3.12),new T.MeshBasicMaterial({map:tex}))
 sign.rotation.y=yaw;sign.position.set(front[0]+.52*Math.sin(yaw),4.51+grade(...front),front[1]+.52*Math.cos(yaw))
 scene.add(sign)
}
