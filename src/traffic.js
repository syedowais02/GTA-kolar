import * as T from 'three'
import {modelParts} from './model-parts.js'
import {grade} from './antaragange.js'
import {rise} from './bridge.js'
import {dist} from './roads.js'

const black=0x191d22,steel=0x899498,glass=0x233844,red=0xbc231d
function wheel(m,x,y,z,r,w){
 const axle=(scale,depth,c)=>m.rod([x-depth/2,y,z],[x+depth/2,y,z],r*scale,c,r*scale,16)
 axle(1,w,black);axle(.64,w+.012,steel);axle(.39,w+.016,0x343d42);axle(.17,w+.02,steel)
}
// Compact five-door hatchback, 3.8 m long, 2.44 m wheelbase. +Z faces forward.
export function hatchback(){
 const m=modelParts(),{box,rod}=m,paint=0xe9e6d9
 box(0,.579,0,1.69,.78,3.78,paint,.185)
 box(0,.265,0,1.64,.145,3.71,black,.059)
 box(0,1.027,-.38,1.561,.417,1.855,glass,.11)
 box(0,1.265,-.372,1.46,.361,1.873,glass,.116)
 box(0,1.458,-.367,1.474,.103,1.872,paint,.052)
 box(0,1.157,.82,1.505,.046,.89,glass,0,.713)
 box(0,1.165,-1.478,1.407,.057,.758,glass,0,-.94)
 box(0,1.461,-1.31,1.466,.05,.28,paint,.02)
 for(const i of [-1,1]){
  for(const z of [-1.22,1.22])wheel(m,i*.789,.302,z,.302,.194)
  for(const [y,z,v] of [[1.44,.511,1.16],[1.426,-1.22,-1.754]]){
   const pane=new T.BufferGeometry()
   pane.setAttribute('position',new T.Float32BufferAttribute([i*.737,y,z,i*.782,.91,z,i*.792,.91,v],3))
   pane.computeVertexNormals();m.add(pane,glass)
  }
  rod([i*.754,1.44,.511],[i*.812,.901,1.16],.05,paint)
  rod([i*.693,1.426,-1.22],[i*.773,.867,-1.754],.093,paint)
  box(i*.758,1.159,-.282,.066,.523,.091,black)
  box(i*.837,.639,-.189,.024,.55,.014,steel)
  for(const z of [-.93,.015])box(i*.853,.839,z,.032,.036,.145,steel,.012)
  box(i*.883,1.041,.812,.214,.103,.137,paint,.043)
  box(i*.583,.759,1.871,.407,.14,.065,0xfff8df,.029)
  box(i*.609,.829,-1.864,.327,.238,.064,red,.031)
  box(i*.617,.42,1.903,.179,.071,.033,black)
 }
 box(0,.61,1.892,.924,.284,.028,black)
 for(let i=0;i<4;i++)box(0,.535+i*.063,1.912,.88,.015,.012,steel)
 for(const side of [-1,1])box(0,.524,side*1.928,.451,.107,.025,0xf5f4e1)
 return m.mesh()
}
export function motorcycle(parked=false){
 const m=modelParts(),{box,oval,rod}=m
 for(const z of [-.65,.65])wheel(m,0,.312,z,.312,.108)
 rod([0,.31,-.65],[0,.405,0],.048,steel)
 box(0,.534,-.066,.372,.411,.416,0x4c5254,.06)
 for(let i=0;i<5;i++)box(0,.492+i*.041,.041,.392,.015,.258,steel)
 box(0,.801,-.382,.356,.121,.832,black,.055)
 oval(0,.821,.174,.202,.199,.312,red)
 oval(0,.953,.543,.149,.143,.126,black)
 oval(0,.953,.602,.117,.11,.106,0xffefbd)
 box(0,.727,-.821,.26,.11,.11,red)
 box(0,.591,-.823,.221,.099,.03,0xf5f0d9)
 rod([.209,.379,.04],[.209,.517,-.889],.056,steel)
 rod([-.359,1.04,.384],[.359,1.04,.384],.021,steel)
 if(parked){
  for(const i of [-1,1]){
   rod([i*.092,.314,.65],[i*.092,1.031,.38],.025,steel)
   rod([i*.31,1.048,.379],[i*.389,1.22,.411],.011,steel)
   oval(i*.39,1.221,.411,.069,.053,.032,black)
  }
  rod([0,.37,-.14],[-.28,.01,-.21],.02,steel)
  box(0,.018,0,.57,.022,1.56,0x66564b)
  return m.mesh()
 }
 // Helmeted rider with bent knees and both hands on the bars.
 rod([0,.916,-.213],[0,1.371,-.044],.163,0x305570,.206)
 oval(0,1.567,.006,.165,.193,.187,black)
 oval(0,1.579,.09,.156,.099,.144,0x506673)
 for(const i of [-1,1]){
  rod([i*.092,.314,.65],[i*.092,1.031,.38],.025,steel)
  rod([i*.19,1.351,-.062],[i*.293,1.113,.128],.068,0x305570,.053)
  rod([i*.293,1.113,.128],[i*.3,1.043,.398],.051,0x995c37,.036)
  rod([i*.142,.939,-.199],[i*.223,.701,.174],.081,0x242736)
  rod([i*.223,.701,.174],[i*.23,.423,-.074],.072,0x242736,.058)
  box(i*.228,.405,-.005,.124,.096,.258,black,.035)
  rod([i*.31,1.048,.379],[i*.389,1.22,.411],.011,steel)
  oval(i*.39,1.221,.411,.069,.053,.032,black)
  box(i*.176,.912,.538,.065,.059,.077,0xf69925)
 }
 return m.mesh()
}

// Follow the opposite carriageway through the circle and onto the bridge.
// One of each model, spaced by half a circuit. Ambient only, no colliders.
export function traffic(scene,roads){
 const way=id=>roads.find(r=>r[4]===id)?.[1]||[]
 const inbound=way('792443180'),circle=way('172959137')
 if(!inbound.length||!circle.length)return ()=>{}
 const pts=[...inbound,...circle.slice(0,5),...way('793000645'),...way('793000644').slice(1)]
 const lengths=[0]
 for(let i=1;i<pts.length;i++)lengths.push(lengths.at(-1)+dist(pts[i],pts[i-1]))
 const length=lengths.at(-1),junction=lengths[inbound.length-1]
 function at(s){
  let i=1
  while(i<pts.length-1&&lengths[i]<s)i++
  const a=pts[i-1],b=pts[i],f=(s-lengths[i-1])/(lengths[i]-lengths[i-1])
  const x=a[0]+(b[0]-a[0])*f,z=a[1]+(b[1]-a[1])*f
  return [x,z,x< -18?rise([x,z]):grade(x,z)]
 }
 const vehicles=[motorcycle(),hatchback()]
 scene.add(...vehicles)
 let distance=junction-71
 return (p,dt)=>{
  distance=(distance+dt*8.4)%length
  for(let i=0;i<2;i++){
   const m=vehicles[i],s=(distance+i*length/2)%length,q=at(s)
   m.visible=dist(p,q)<115
   if(!m.visible)continue
   const a=at(s-1.8),b=at(s+1.8)
   m.position.set(q[0],q[2]+.052,q[1])
   m.rotation.set(-Math.atan2(b[2]-a[2],3.6),Math.atan2(b[0]-a[0],b[1]-a[1]),0,'YXZ')
  }
 }
}
