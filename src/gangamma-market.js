import * as T from 'three'
import {grade} from './antaragange.js'
import {dist} from './roads.js'
import {modelParts} from './model-parts.js'

// Street-facing orange two-storey retail block is visible beside the shrine
// in the Yappe street photo. No licensed roof detection for this small gap:
// bounded provisional volume only, deliberately inside the available verge.
// Names and individual shop widths are illustrative, not tenant inventory.
export const gangammaMarket={center:[726.3,-862.8],yaw:Math.PI+.19,w:4.9,d:7.5}
export const gangammaMarketRing=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>{
 const {center:[x,z],yaw,w,d}=gangammaMarket,u=a*w/2,v=b*d/2
 return [x+Math.cos(yaw)*u+Math.sin(yaw)*v,z-Math.sin(yaw)*u+Math.cos(yaw)*v]
})
export function gangammaMarketReserved(x,z){
 const {center,yaw,w,d}=gangammaMarket,dx=x-center[0],dz=z-center[1],c=Math.cos(yaw),s=Math.sin(yaw)
 return Math.abs(c*dx-s*dz)<w/2+.2&&Math.abs(s*dx+c*dz)<d/2+.2
}
export function gangammaMarketCollisions(p,scenery){
 const {center,w,d,yaw}=gangammaMarket
 if(dist(p,center)<180)scenery.box(center[0],grade(...center)+1.5,center[1],w,3,d,yaw)
}
// Compact original block-letter geometry, works with no browser canvas or texture.
const glyph={F:[31,16,16,30,16,16,16],K:[17,18,20,24,20,18,17],M:[17,27,21,21,17,17,17],O:[14,17,17,17,17,17,14],B:[30,17,17,30,17,17,30],I:[14,4,4,4,4,4,14],L:[16,16,16,16,16,16,31],E:[31,16,16,30,16,16,31],S:[15,16,16,14,1,1,30],R:[30,17,17,30,20,18,17],P:[30,17,17,30,16,16,16],A:[14,17,17,31,17,17,17],C:[14,17,16,16,16,17,14],T:[31,4,4,4,4,4,4],N:[17,25,21,19,17,17,17],G:[14,17,16,23,17,17,14]}
function sign(parts,word,x,y,z,width,color){
 const f=Math.min(.043,width/(word.length*6))
 for(let i=0;i<word.length;i++)for(let row=0;row<7;row++)for(let col=0;col<5;col++){
  if((glyph[word[i]]?.[row]??0)&(1<<(4-col)))parts.box(x+(i*6+col-(word.length*6-2)/2)*f,y+(3-row)*f,z,f*.92,f*.92,.012,color)
 }
}
export function gangammaMarketLandmark(scene){
 const group=new T.Group(),m=modelParts(),{center,w,d,yaw}=gangammaMarket
 group.position.set(center[0],grade(...center),center[1]);group.rotation.y=yaw;group.name='Gangamma market · photo-corroborated shops, approximate footprint'
 const b=m.box,front=d/2-.09,orange=0xb86b38,ochre=0xcb804c,wall=0xe4cdac,steel=0x646969,dark=0x34302c
 // Narrow masonry shop block, open lower shop bay and upper balcony with
 // real depth. Floors and roof parapet broken by shadow lines.
 b(0,.11,0,w-.1,.22,d-.08,0xa99a86)
 b(0,2.9,-d/2+.14,w-.12,5.8,.25,orange)
 for(const j of [-1,1])b(j*(w/2-.15),2.91,0,.24,5.82,d-.21,orange)
 b(0,2.9,front-1.22,w-.34,5.6,.28,ochre)
 b(0,3.04,0,w-.08,.30,d-.12,orange)
 b(0,3.23,front-.11,w-.08,.15,.18,0xe0b182)
 b(0,5.94,0,w-.08,.30,d-.11,orange)
 b(0,6.28,front-.12,w-.07,.45,.20,orange)
 b(0,6.53,front-.10,w-.06,.09,.23,0xe2aa69)
 for(const j of [-1,1]){
  const x=j*1.13
  // Shop entrance recessed beneath the canopy, different signage, shutter.
  b(x,1.45,front-.79,2.06,2.52,.13,dark)
  b(x,2.61,front-.1,2.03,.49,.16,j<0?0x224f86:0x255b48)
  sign(m,j<0?'AFK MOBILE':'GENERAL',x,2.61,front-.011,1.82,0xf5e3bc)
  if(j<0){
   b(x,1.21,front-.56,1.8,2.08,.08,0x375057)
   b(x,1.21,front-.5,.055,2.02,.07,0xd8d4c4)
   b(x,2.24,front-.5,1.8,.07,.07,0xd8d4c4)
   for(let k=0;k<4;k++)for(let l=0;l<3;l++)b(x+(k-1.5)*.38,.63+l*.51,front-.445,.30,.25,.035,[0xc8a565,0x7c8298,0xcad3d0,0x805a64][(k+l)%4])
  }else{
   b(x,1.36,front-.28,1.9,2.34,.14,0x8e8b7e)
   for(let i=0;i<21;i++)b(x,.29+i*.103,front-.19,1.87,.024,.025,steel)
  }
  b(x,3.98,front-1.03,1.87,1.82,.09,dark)
  b(x,4.03,front-.97,1.75,1.7,.10,j<0?0x705c4c:0x485d60)
  b(x,4.84,front-.97,1.85,.08,.10,wall)
  b(x,1.4,front-.04,.10,2.49,.10,wall)
 }
 b(0,1.52,front-.12,.18,2.70,.26,orange)
 b(0,3.83,front-.09,w-.18,.05,.08,steel)
 b(0,4.05,front-.09,w-.18,.06,.09,steel)
 for(let i=0;i<=18;i++)b(-w*.455+i*w*.91/18,3.60,front-.09,.038,.68,.042,steel)
 for(const x of [-w*.43,0,w*.43])b(x,4.75,front-.12,.23,1.95,.24,orange)
 // Opaque anonymous panel, source confirms prominent colourful roadside board.
 b(-1.13,5.10,front-.014,1.65,1.92,.11,0x36586a)
 b(-1.13,5.80,front+.045,1.46,.23,.016,0xcbd7b8)
 b(-1.13,4.43,front+.045,1.46,.22,.016,0xb4c899)
 b(-1.13,5.15,front+.055,.91,.86,.021,0x739a77)
 b(-1.13,5.13,front+.07,.56,.57,.023,0xc1ac73)
 // Dimensional storefront detail: lintels, roll shutter boxes, grilles,
 // sill plates, shadowed balcony railing, and locally visible hanging boards.
 for(const j of [-1,1]){
  const x=j*1.13;
  b(x,2.37,front-.07,2.08,.09,.23,0x3c3934)
  b(x,.19,front-.11,2.04,.13,.20,0x777166)
  b(x,3.32,front-.10,2.08,.06,.10,0xab9374)
  b(x,5.68,front-.08,2.08,.12,.25,0x6f4d31)
  for(let i=0;i<3;i++)b(x+(i-1)*.48,4.1,front-.93,.028,1.55,.027,0x413d33)
 }
 // A narrow cloth/corrugated awning follows the lower sign line.
 const awning=new T.BoxGeometry(w-.25,.055,.47).rotateX(-.13).translate(0,2.40,front-.30)
 m.add(awning,0x686963)
 for(let j=0;j<16;j++)b(-w*.43+j*w*.86/15,2.424,front-.30,.035,.033,.45,0x9e9c88)
 // Painted masonry is not uniformly flat: low-contrast streaks, patching
 // and concrete discoloration, all original geometry, not a copied photo.
 let seed=1887
 const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 for(let i=0;i<37;i++){
  const j=i%2?1:-1,x=j*(w/2-.135),yy=.5+rnd()*5.6,z=-d*.43+rnd()*d*.86
  b(x,yy,z,.013,.09+rnd()*.43,.06+rnd()*.3,i%3?0xa7643a:0xb67942)
 }
 for(let i=0;i<10;i++)b(-w*.46+i*w*.92/9,6.25,front-.017,.018,.23+rnd()*.12,.02,0xb77140)
 // Side/back elevation remains restrained where not surveyed: recessed
 // windows, railings and rainwater pipe, with no fabricated temple detail.
 for(const j of [-1,1]){
  const x=j*1.11
  b(x,4.55,-d/2+.012,1.44,1.24,.055,0x7e5942)
  b(x,4.56,-d/2-.012,1.30,1.10,.035,0x404841)
  for(let i=0;i<5;i++)b(x+(i-2)*.23,4.56,-d/2-.025,.036,1.08,.04,0xa9a79a)
  b(x,3.95,-d/2+.02,1.52,.08,.12,wall)
 }
 m.rod([w/2-.17,.17,-d/2+.14],[w/2-.17,5.8,-d/2+.14],.042,0x6f7775)

 const mesh=m.mesh();mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);scene.add(group);return group
}

// The Jan 2023 street-view framing near Barline shows a painted divider.
// Model only the short straight stretch between the mapped carriageways,
// outside their asphalt widths and away from the junction.
export const barlineMedianLine=[[760,-881.03],[792,-888.40]]
function barlineMedianSegments(){
 const [a,b]=barlineMedianLine,dx=b[0]-a[0],dz=b[1]-a[1],n=Math.ceil(Math.hypot(dx,dz)/1.4),yaw=Math.atan2(dx,dz)
 return Array.from({length:n},(_,i)=>({p:[a[0]+dx*(i+.5)/n,a[1]+dz*(i+.5)/n],len:Math.hypot(dx,dz)/n,yaw,i}))
}
export function barlineMedianCollisions(p,scenery){
 if(dist(p,[776,-884.7])>=180)return
 for(const {p:[x,z],len,yaw} of barlineMedianSegments())scenery.box(x,grade(x,z)+.23,z,.61,.46,len,yaw)
}
export function barlineMedianLandmark(scene){
 const group=new T.Group(),parts=modelParts()
 for(const {p:[x,z],len,yaw,i} of barlineMedianSegments()){
  let g=new T.BoxGeometry(.64,.42,len+.012)
  g.rotateY(yaw).translate(x,grade(x,z)+.21,z);parts.add(g,i%2?0x333332:0xcf9f35)
  g=new T.BoxGeometry(.68,.052,len+.012);g.rotateY(yaw).translate(x,grade(x,z)+.447,z);parts.add(g,0xa29b88)
 }
 const mesh=parts.mesh();mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);scene.add(group);group.name='Barline road divider';return group
}
