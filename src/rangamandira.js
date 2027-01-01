import * as T from 'three'
import {grade} from './antaragange.js'
import {dist,nearby,gap} from './roads.js'
import {modelParts} from './model-parts.js'
// Public-facing artwork only. Corrected location from signed Jan 2023
// panorama, not the inaccurate public place pin on market stalls.
const center=[1030.654,-723.05],t=[-.1182,.99299],n=[.99299,.1182],yaw=Math.atan2(-t[1],t[0])
const at=(u,v)=>[center[0]+u*t[0]+v*n[0],center[1]+u*t[1]+v*n[1]]
const local=([x,z])=>[(x-center[0])*t[0]+(z-center[1])*t[1],(x-center[0])*n[0]+(z-center[1])*n[1]]
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
const C={yellow:0xd8c27d,trim:0xb96e61,roof:0xbe6250,gray:0xa7a8a0,plinth:0xaca9a4,brick:0xb77951,mortar:0xd5d2c5,window:0x4c5559,sign:0xe0dfd5}
const inside=([x,z],r)=>{let hit=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])hit=!hit}return hit}
const clear=(p,pad=.5)=>nearby(p).every(s=>gap(p,s)>s.w/2+pad)
export const rangaBuildings=layout=>layout?layout.records.map(b=>[b.id,b.heightM,[b.ring]]):[]
export function rangaReserved(x,z,layout){if(!layout)return false;const [u,v]=local([x,z]);return layout.records.some(b=>inside([x,z],b.ring))||(u>=-15&&u<=17&&v>=-2&&v<=12.7)}
export function rangaCanopyClear(layout){return p=>!layout||!layout.records.some(b=>inside(p,b.ring))}
export function rangaWallPlan(){
 const spans=[]
 for(let u=-15.8;u<17.9;u+=2.65){const a=at(u,10.85),b=at(Math.min(u+2.65,17.9),10.85);if([a,b,mix(a,b,.5)].every(p=>clear(p,1)))spans.push({a,b})}
 return spans
}
const trees=[-13.9,-9.9,-5.8,-1.9,4.6,8.9,13.2,16].map(u=>at(u,11.9)).filter(p=>clear(p,1))
function ext(m,r,y,h,col){
 const shape=new T.Shape(r.map(([x,z])=>new T.Vector2(x,-z)))
 m.add(new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false}).rotateX(-Math.PI/2).translate(0,y,0),col)
}
export function rangaLandmark(layout,{high=true}={}){
 const m=modelParts(),root=new T.Group();root.name='T. Channaiah Rangamandira'
 const base=grade(...at(0,-6))
 const pos=(u,h,v)=>{const p=at(u,v);return [p[0],base+h,p[1]]}
 const box=(u,h,v,w,hh,d,c)=>m.add(new T.BoxGeometry(w,hh,d).rotateY(yaw).translate(...pos(u,h,v)),c)
 const rod=(a,b,r,c,tip=r,s=6)=>m.rod(pos(...a),pos(...b),r,c,tip,s)
 const face=(p,c)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p.flatMap(q=>pos(...q)),3));g.computeVertexNormals();m.add(g,c)}
 const quad=(a,b,c,d,col)=>face([a,b,c,a,c,d],col)
 const [hall,front]=layout.records
 ext(m,hall.ring,base-.24,.82,C.plinth);ext(m,hall.ring,base+.58,9.30,C.yellow)
 ext(m,front.ring,base-.24,.82,C.plinth);ext(m,front.ring,base+.58,7.30,C.yellow)
 // Hall roof red shallow pitch, long axis follows source roof rectangle.
 const hr=hall.ring.map(local),xmin=Math.min(...hr.map(p=>p[0])),xmax=Math.max(...hr.map(p=>p[0])),vmin=Math.min(...hr.map(p=>p[1])),vmax=Math.max(...hr.map(p=>p[1]))
 const a=-10.1,b=10.1, ridge=(xmin+xmax)/2
 quad([xmin,9.85,vmin],[ridge,11.05,vmin],[ridge,11.05,vmax],[xmin,9.85,vmax],C.roof)
 quad([ridge,11.05,vmin],[xmax,9.85,vmin],[xmax,9.85,vmax],[ridge,11.05,vmax],0xc26d56)
 face([[xmin,9.85,vmin],[xmax,9.85,vmin],[ridge,11.05,vmin]],C.trim)
 face([[xmin,9.85,vmax],[xmax,9.85,vmax],[ridge,11.05,vmax]],C.trim)
 if(high)for(let v=vmin;v<=vmax;v+=.68){rod([xmin,9.87,v],[ridge,11.07,v],.025,0xb85d4d);rod([ridge,11.07,v],[xmax,9.87,v],.025,0xb85d4d)}
 ext(m,front.ring,base+7.88,.20,0xc6bdb0)
 // Central elevated front composition visible in August 2022 and Jan 2023:
 // recessed lower entrance, projecting canopy with Kannada name, tall
 // lemon wall bays framed with narrow faded coral strips and clerestory.
 const W=12.1
 box(0,5.64,.30,W,5.20,.58,C.yellow)
 box(0,8.34,.14,W+.55,.52,.62,C.gray)
 box(0,8.62,.13,W+.6,.075,.68,0xb3b3a8)
 for(let u=-5.8;u<=5.8;u+=2.32){
  box(u,5.68,.645,.19,4.92,.20,C.trim)
 }
 for(let u=-4.6;u<=4.6;u+=2.3){
  box(u,7.16,.667,1.66,.95,.045,C.window)
  box(u,7.16,.70,.06,.94,.025,0xaca29b)
 }
 // Entrance facade and deep flat sunshade: opaque dark door representation.
 box(0,1.82,.39,8.6,2.72,.11,0x4d4b41)
 for(let u=-3.75;u<=3.75;u+=1.50){box(u,1.84,.49,.07,2.55,.10,0x7e7867);box(u,1.84,.52,1.30,2.42,.025,0x474d4a)}
 for(const u of [-5.05,5.05]){box(u,1.86,1.45,.48,3.1,.48,C.yellow);box(u,.37,1.45,.68,.52,.65,C.plinth)}
 box(0,3.63,1.64,11.15,.55,3.25,C.gray)
 box(0,3.94,1.64,11.25,.10,3.40,0xc2c0b6)
 box(0,3.65,3.286,10.9,.52,.075,C.sign)
 // Kannada name rendered as original font-based geometry, not a photo/logo.
 const S=layout.sign,ky=.43/S.height,kx=8.9/S.width
 for(const [x,y,w] of S.runs){
  const u=-(x+w*.5-S.width*.5)*kx
  const p=pos(u,3.66+(S.height/2-y-.5)*ky,3.334)
  m.add(new T.PlaneGeometry(w*kx,ky*.94).rotateY(yaw+Math.PI).translate(...p),0x443c33)
 }
 for(const u of [-9.8,-7.6,7.6,9.8,11.7]){
  box(u,4.32,.18,.18,7.2,.18,C.trim)
  box(u,5.86,.22,1.12,.95,.10,C.window)
 }
 // Flanking older wall surfaces, no interior openings. Stair/apron is
 // scenic and approximate; does not prescribe venue entrances.
 for(let j=0;j<4;j++)box(0,.095+j*.095,3.35-j*.42,9.7,.19+j*.19,1.9-j*.32,C.plinth)
 const paved=[at(-14,-.2),at(17,-.2),at(17,10.7),at(-14,10.7)]
 ext(m,paved,grade(...at(0,5))-.08,.12,0xb6b3a7)
 // Brick frontage with white-gray piers, mortar and coping. Roadside
 // narrow tall trees are a key visual feature of the signed facade.
 for(const {a,b} of rangaWallPlan()){
  const L=dist(a,b),p=mix(a,b,.5),Y=grade(...p),r=Math.atan2(a[1]-b[1],b[0]-a[0])
  const add=(x,y,z,w,h,d,col)=>m.add(new T.BoxGeometry(w,h,d).rotateY(r).translate(x,y,z),col)
  add(p[0],Y+.76,p[1],L+.01,1.52,.28,C.brick)
  add(p[0],Y+.12,p[1],L+.01,.25,.33,C.plinth)
  add(p[0],Y+1.53,p[1],L+.01,.11,.35,0xd5d2ca)
  add(a[0],grade(...a)+.79,a[1],.24,1.61,.38,C.plinth)
  for(let i=0;i<7;i++){
   const H=.31+i*.17,pa=[a[0]+n[0]*.15,grade(...a)+H,a[1]+n[1]*.15],pb=[b[0]+n[0]*.15,grade(...b)+H,b[1]+n[1]*.15]
   if(high)m.rod(pa,pb,.009,C.mortar,.009,4)
   else m.add(new T.PlaneGeometry(L,.018).rotateY(r).translate((pa[0]+pb[0])/2,(pa[1]+pb[1])/2,(pa[2]+pb[2])/2),C.mortar)
   for(let j=(i%2)*.22+.22;j<L-.09;j+=.44){const a1=pa.map((x,k)=>x+(pb[k]-x)*j/L);if(high)m.rod(a1,[a1[0],a1[1]-.165,a1[2]],.008,C.mortar,.008,4);else m.add(new T.PlaneGeometry(.014,.165).rotateY(r).translate(a1[0],a1[1]-.0825,a1[2]),C.mortar)}
  }
  // sidewalk and curb following frontage, no new routing connection.
  const q=[p[0]+n[0]*1.1,p[1]+n[1]*1.1];if(clear(q,1.4))add(q[0],grade(...q)+.09,q[1],L,.18,1.75,0xbcb9b0)
 }
 for(let i=0;i<trees.length;i++){
  const p=trees[i],Y=grade(...p),h=7.6+(i%3)*.8;
  m.rod([p[0],Y,p[1]],[p[0]+.18,Y+h,p[1]],.17,0x827060,.07,7)
  for(let j=0;j<5;j++){
   const h0=h-2.5+j*.66,sz=1.13-j*.115
   const mesh=new T.IcosahedronGeometry(1,high?1:0).scale(sz,1.2,sz*.86).translate(p[0]+Math.sin(j*2.4)*.35,Y+h0,p[1]+Math.cos(j*2.4)*.29)
   m.add(mesh,j%2?0x516d43:0x3e5c39)
  }
 }
 root.add(m.mesh());return root
}
export function rangaEntries(layout,{high=true}={}){return layout?[{key:'rangamandira',bounds:[983,1047,-739,-704],loadRadius:high?250:210,keepRadius:350,build:()=>rangaLandmark(layout,{high})}]:[]}
export function rangaCollisions(p,scenery,layout){if(!layout||dist(p,center)>100)return;for(const b of layout.records)scenery.outline(b.ring);for(const {a,b} of rangaWallPlan()){const q=mix(a,b,.5);scenery.box(q[0],grade(...q)+.8,q[1],dist(a,b),1.6,.38,Math.atan2(a[1]-b[1],b[0]-a[0]))}}
