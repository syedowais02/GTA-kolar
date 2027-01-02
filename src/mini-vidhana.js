import * as T from 'three'
import {grade} from './antaragange.js'
import {modelParts} from './model-parts.js'
import {dist} from './roads.js'
import {grounds,inGround,clearFallback,groundsCollisions} from './civic-grounds.js'

// Original exterior-only artistic reconstruction. Source roof and orientation
// are retained; the columned, hipped-roof frontage is a photo-based estimate.
const C={wall:0xe4ded0,white:0xf3eee0,shade:0xd3cbbc,plinth:0xc1b9ab,stone:0xc5c0b5,roof:0xc77a57,ridge:0xa55f44,glass:0x24638b,darkGlass:0x204661,mullion:0x648ba6}
const bounds=ring=>[Math.min(...ring.map(p=>p[0])),Math.max(...ring.map(p=>p[0])),Math.min(...ring.map(p=>p[1])),Math.max(...ring.map(p=>p[1]))]
function inside([x,z],r){let b=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],c=r[j];if((a[1]>z)!==(c[1]>z)&&x<(c[0]-a[0])*(z-a[1])/(c[1]-a[1])+a[0])b=!b}return b}
function hip(m,x,z,w,d,y,rise){
 const x1=x-w/2,x2=x+w/2,z1=z-d/2,z2=z+d/2,l=Math.max(0,(w-d)/2),k=Math.max(0,(d-w)/2)
 const a=[x1,y,z1],b=[x2,y,z1],c=[x2,y,z2],e=[x1,y,z2],r=[x-l,y+rise,z-k],s=[x+l,y+rise,z+k]
 const tris=w>=d?[[a,b,s],[a,s,r],[b,c,s],[c,e,r],[c,r,s],[e,a,r]]:[[a,b,r],[b,c,s],[b,s,r],[c,e,s],[e,a,r],[e,r,s]]
 for(let i=0;i<tris.length;i++){const points=tris[i].flat(),g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.computeVertexNormals();m.add(g,[C.roof,0xc28262,0xb36d4e][i%3])}
}
function cornice(m,x,z,w,d,y){m.box(x,y,z,w+.5,.18,d+.5,C.shade);m.box(x,y+.20,z,w+.83,.17,d+.83,C.white);m.box(x,y+.35,z,w+.63,.15,d+.63,C.wall)}
function pilaster(m,x,z,y,h,r,high){
 m.box(x,y+.12,z,r*2.6,.26,r*2.6,C.shade);m.box(x,y+.36,z,r*2.28,.20,r*2.28,C.white)
 m.rod([x,y+.48,z],[x,y+h-.40,z],r,C.white,r*.89,high?12:7)
 m.box(x,y+h-.24,z,r*2.35,.25,r*2.35,C.white);m.box(x,y+h-.07,z,r*2.7,.16,r*2.7,C.shade)
 if(high){m.rod([x,y+.55,z],[x,y+.60,z],r*1.09,C.shade,r*1.09,12);m.rod([x,y+h-.49,z],[x,y+h-.44,z],r*1.04,C.shade,r*1.04,12)}
}
function rectWindow(m,x,y,z,w,h,high){
 m.box(x,y,z,w+.23,h+.22,.10,C.white);m.box(x,y,z-.063,w,h,.04,C.darkGlass)
 m.box(x,y-h/2-.11,z-.10,w+.34,.12,.22,C.shade)
 if(high){for(let u of [-.25,0,.25])m.box(x+u*w,y,z-.09,.032,h,.028,C.mullion);m.box(x,y,z-.10,w,.037,.027,C.mullion)}
 else m.box(x,y,z-.09,.036,h,.027,C.mullion)
}
function archWindow(m,x,z,y,w,h,high){
 const arch=(ww,hh,yy,z0,color)=>{
  const r=ww/2,s=new T.Shape();s.moveTo(-r,0);s.lineTo(r,0);s.lineTo(r,hh-r)
  s.absarc(0,hh-r,r,0,Math.PI,false);s.lineTo(-r,0)
  m.add(new T.ShapeGeometry(s,high?16:8).translate(x,yy,z0),color)
 }
 arch(w+.34,h+.26,y-.15,z-.045,C.white);arch(w,h,y,z-.082,C.glass)
 const r=w/2,arc=h-r,cols=high?[-.25,0,.25]:[0],rows=high?4:2
 for(const p of cols){const a=p*w,hh=arc+Math.sqrt(r*r-a*a);m.box(x+a,y+hh/2,z-.10,.045,hh,.026,C.mullion)}
 for(let i=1;i<=rows;i++){const k=arc*i/(rows+1);m.box(x,y+k,z-.10,w,.043,.03,C.mullion)}
 m.box(x,y-.12,z-.10,w+.44,.15,.20,C.shade)
}
function rail(m,x,z,w,y,high){
 m.box(x,y,z,w,.15,.22,C.shade);m.box(x,y+.86,z,w,.15,.24,C.white)
 for(let u=-w/2+.25;u<w/2;u+=high?.43:.82){
  m.rod([x+u,y+.08,z],[x+u,y+.80,z],high?.072:.095,C.white,.068,high?7:5)
 }
}
export function miniVidhanaLandmark(d,{high=true}={}){
 const root=new T.Group();root.name=d.name
 const {origin,yaw,length:L}=d.frame
 const building=new T.Group();building.position.set(origin[0],grade(...d.pin),origin[1]);building.rotation.y=yaw;root.add(building)
 const m=modelParts(),width=L,xc=width/2,front=-14,rear=11.63,dep=rear-front,zm=(front+rear)/2
 // Readable three-level civic mass with lower plinth and upper engaged columns.
 m.box(0,-.16,zm,width,.34,dep,C.plinth)
 m.box(0,1.48,zm,width,3.15,dep,C.wall)
 m.box(0,3.1,zm,width+.15,.26,dep+.15,C.white)
 m.box(0,6.70,zm,width,6.9,dep,C.wall)
 cornice(m,0,zm,width,dep,10.12);hip(m,0,zm,width+.65,dep+.65,10.55,1.45)
 // Two tall outer blue-arched bays visibly project from the main front.
 for(const side of [-1,1]){
  const x=side*(xc-4.5)
  m.box(x,1.49,-7.5,9,3.0,17,C.wall)
  m.box(x,6.75,-7.5,9,7.20,17,C.wall)
  cornice(m,x,-7.5,9,17,10.40);hip(m,x,-7.5,9.65,17.65,10.82,1.65)
  archWindow(m,x,-16,3.50,4.10,6.35,high)
  for(const off of [-3.65,-3.02,3.02,3.65])pilaster(m,x+off,-16.24,3.24,7.07,.27,high)
  for(const off of [-2.08,2.08])rectWindow(m,x+off,1.60,-16,1.65,1.52,high)
  m.box(x,3.19,-7.5,9.25,.29,17.25,C.white)
 }
 // Tall centre blue arch sits beneath the projecting portico, flanked by
 // two pairs of smaller windows and pilasters as visible in dated photos.
 archWindow(m,0,front,3.53,4.70,6.1,high)
 for(const s of [-1,1]){
  for(const u of [s*5.25,s*10.2]){
   for(const y of [1.48,4.90,8.06])rectWindow(m,u,y,front,2.10,1.42,high)
  }
  for(const u of [s*3.15,s*7.75,s*12.1])pilaster(m,u,front-.24,3.24,6.82,.25,high)
 }
 // Solid decorative porch base, columns, roof and balusters; intentionally
 // not a model of the real entrance opening, internal access, or circulation.
 m.box(0,1.45,-19,13,3.03,10,C.wall)
 m.box(0,3.04,-19,13.25,.22,10.25,C.white)
 // Opaque decorative shadow panels and four piers evoke the undercroft
 // visible in the public photograph without creating any usable entrances.
 for(const x of [-4,0,4])m.box(x,1.47,-24.025,3.20,2.35,.055,C.darkGlass)
 for(const x of [-6,-2,2,6])m.box(x,1.48,-24.075,.44,2.96,.16,C.white)
 for(const s of [-1,1]){
  for(const z of [-23.65,-14.65])pilaster(m,s*6.05,z,3.17,7.08,.34,high)
  if(high){pilaster(m,s*5.30,-23.64,3.17,7.08,.31,high)}
  for(let z=-22.7;z<-15.0;z+=high?.53:1.05)m.rod([s*6.35,3.22,z],[s*6.35,4.0,z],.07,C.white,.07,high?7:5)
  m.box(s*6.35,4.04,-19,.25,.18,9.1,C.white)
 }
 rail(m,0,-23.8,12.65,3.22,high)
 cornice(m,0,-19,13,10,10.34);hip(m,0,-19,13.65,10.65,10.75,1.58)
 // Rear/side exterior textures are interpretive, not surveyed. Lightweight
 // inset shapes give readable scale without reconstructing a floor plan.
 for(let x=-xc+2.4;x<xc-1;x+=4.1)for(const y of [1.48,4.84,8.03]){
  m.box(x,y,rear,2.12,1.50,.13,C.white);m.box(x,y,rear+.075,1.91,1.31,.04,C.darkGlass)
  if(high)m.box(x,y,rear+.10,.043,1.31,.025,C.mullion)
 }
 for(const s of [-1,1])for(let z=-11.7;z<rear-1;z+=3.8){
  for(const y of [1.48,4.91,8.02]){
   m.box(s*xc,y,z,.12,1.54,2.05,C.white);m.box(s*(xc+.075),y,z,.04,1.31,1.84,C.darkGlass)
   if(high)m.box(s*(xc+.10),y,z,.02,1.31,.04,C.mullion)
  }
 }
 const mesh=m.mesh();mesh.castShadow=mesh.receiveShadow=true;building.add(mesh)
 const landscaping=modelParts();grounds(landscaping,d.grounds,{high});if(landscaping.count()){const g=landscaping.mesh();g.castShadow=g.receiveShadow=true;root.add(g)}
 return root
}
export const miniVidhanaBuildings=d=>d?[[d.sourceId,d.heightM,[d.ring]]]:[]
export const miniVidhanaReserved=(x,z,d)=>!!d&&(clearFallback([x,z],d.grounds)||inside([x,z],d.visualReserve)||inGround([x,z],d.grounds?.reserve||[]))
export const miniVidhanaCanopyClear=d=>p=>!d||!miniVidhanaReserved(p[0],p[1],d)
export const miniVidhanaEntries=(d,{high=true}={})=>d?[{key:'mini-vidhana',bounds:bounds(d.visualReserve.concat(d.grounds?.reserve||[])),loadRadius:high?300:230,keepRadius:high?430:350,build:()=>miniVidhanaLandmark(d,{high})}]:[]
export function miniVidhanaCollisions(p,c,d){if(d&&dist(p,d.pin)<220){c.outline(d.exteriorOutline);groundsCollisions(c,d.grounds)}}
