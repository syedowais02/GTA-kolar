import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {grade} from './antaragange.js'
import {dist} from './roads.js'

// Probable Nalla Gangamma temple, based on the narrow orange mesh enclosure
// in the public exterior reference. Original geometry, not traced imagery.
export const gangammaId='overture:c558666f-5311-4593-b419-0776934e1955'
export const gangammaRing=[[729.216,-869.606],[738.139,-871.374],[739.200,-865.981],[730.277,-864.213]]
export const gangammaCenter=gangammaRing.reduce((r,p)=>[r[0]+p[0]/4,r[1]+p[1]/4],[0,0])
export const gangammaRoad=[733.6,-872.4]
const frame=sourceRing=>{
 // Detected roof overhang overlaps the modeled carriageway by ~0.4m.
 // Keep the source ring intact but inset the visual and colliding north
 // elevation 1m, avoiding any lane obstruction.
 const ring=sourceRing.slice(0,4).map((p,i)=>i<2?[p[0]+(sourceRing[3-i][0]-p[0])/dist(p,sourceRing[3-i]),p[1]+(sourceRing[3-i][1]-p[1])/dist(p,sourceRing[3-i])]:p)
 const center=ring.slice(0,4).reduce((r,p)=>[r[0]+p[0]/4,r[1]+p[1]/4],[0,0])
 const w=dist(ring[0],ring[1]),d=dist(ring[1],ring[2])
 // Candidate north facade faces the adjacent mapped SH99 carriageway.
 return {center,w,d,yaw:Math.PI+Math.atan2(ring[0][1]-ring[1][1],ring[1][0]-ring[0][0])}
}
export function gangammaReserved(x,z){const {center,w,d,yaw}=frame(gangammaRing),c=Math.cos(yaw),s=Math.sin(yaw),u=x-center[0],v=z-center[1]; return Math.abs(c*u-s*v)<w/2+5 && Math.abs(s*u+c*v)<d/2+5}
export function gangammaCollisions(p,scenery,layout){const {center,w,d,yaw}=frame(layout.ring);if(dist(p,center)<180)scenery.box(center[0],grade(...center)+1.5,center[1],w,3,d,yaw)}
export function gangammaLandmark(scene,layout){
 const {center,w,d,yaw}=frame(layout.ring),group=new T.Group(),batches=new Map()
 group.position.set(center[0],grade(...center),center[1]);group.rotation.y=yaw;group.name='Shree Gangamma Temple (probable)'
 const add=(g,color)=>{if(!batches.has(color))batches.set(color,[]);batches.get(color).push(g)}
 const cube=(x,y,z,a,h,b,col)=>{const g=new T.BoxGeometry(a,h,b);g.translate(x,y,z);add(g,col)}
 const cyl=(x,y,z,r,h,col)=>{const g=new T.CylinderGeometry(r,r,h,8);g.translate(x,y,z);add(g,col)}
 const sphere=(x,y,z,r,col,sx=1,sy=1,sz=1)=>{const g=new T.SphereGeometry(r,10,6);g.scale(sx,sy,sz);g.translate(x,y,z);add(g,col)}
 const orange=0xc4773d,light=0xe1a25e,green=0x48794d,pink=0xc97771,cream=0xe8c4a0,dark=0x473c33,steel=0x60564a,brown=0x7c4e38,blue=0x45749c
 const bw=w-.25,bd=d-.22,front=bd/2-.04
 cube(0,.13,0,bw,.26,bd,cream)
 // Ground-level entrance, reddish sculpted pilasters, inset doorway.
 cube(0,1.65,-bd/2+.18,bw,3.12,.25,orange)
 for(const j of [-1,1]){
  cube(j*(bw/2-.16),1.65,0,.25,3.12,bd,orange)
  cube(j*(bw-2.15)/4,1.63,front-.15,(bw-2.15)/2,2.98,.29,pink)
  cube(j*1.18,1.62,front-.015,.24,2.86,.14,cream)
  cube(j*1.18,.36,front-.005,.34,.28,.19,pink)
  cube(j*1.18,2.94,front-.005,.34,.22,.19,light)
 }
 cube(0,1.55,front-.53,2.05,2.64,.12,dark)
 cube(0,2.86,front-.16,2.16,.40,.26,pink)
 cube(0,3.15,0,bw,.25,bd,orange)
 cube(0,3.35,0,bw+.05,.16,bd+.05,brown)
 // Upper enclosure is intentionally open grillwork, not a solid tall box.
 const upperY=7.18,upperH=7.4,top=10.92
 cube(0,upperY,-bd/2+.15,bw-.12,upperH,.19,orange)
 for(const j of [-1,1]){
  cube(j*(bw/2-.13),upperY,0,.18,upperH,bd,light)
  cube(j*(bw/2-.21),upperY,front,.28,upperH,.21,orange)
 }
 // Shadowed non-figurative interior, no invented deity likeness.
 cube(0,6.32,-.48,bw*.45,5.35,.33,0x746a58)
 for(let k=0;k<=4;k++)cube(-bw*.44+k*bw*.22,upperY,front,.18,upperH,.14,orange)
 for(let k=0;k<=36;k++)cube(-bw*.46+k*bw*.92/36,upperY,front-.026,.032,upperH,.035,steel)
 for(let k=0;k<=23;k++)cube(0,3.55+k*(upperH-.03)/23,front-.026,bw*.93,.033,.035,steel)
 for(const j of [-1,1]){
  cube(j*bw*.42,upperY,front-.035,.20,upperH,.15,green)
  for(let k=0;k<8;k++)sphere(j*bw*.42,3.9+k*.86,front-.008,.10,cream,1,1.7,.5)
 }
 for(const y of [3.6,6.0,8.48,10.9])cube(0,y,front,bw,.13,.11,light)
 cube(0,top,0,bw+.07,.22,bd+.07,brown)
 cube(0,top+.17,0,bw-.06,.15,bd-.06,light)
 cube(0,top+.31,front-.2,bw-.45,.16,.38,orange)
 for(let k=0;k<5;k++){const x=(k-2)*bw*.165;cyl(x,top+.44,front-.18,.16,.15,cream);sphere(x,top+.62,front-.18,.18,light,1,1.4,.75)}
 // Blue ornamental side panel and compact staircase inside the detected roof.
 cube(bw*.27,1.55,front-.009,bw*.19,1.75,.075,blue)
 for(let k=0;k<11;k++)cube(-bw*.37,.14+k*.12,front-.43-k*.32,1.04,.23,.38,0x91857a)
 for(const [col,geos] of batches){const mesh=new T.Mesh(mergeGeometries(geos),new T.MeshLambertMaterial({color:col}));mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);geos.forEach(g=>g.dispose())}
 group.userData.sourceId=layout.buildingId;scene.add(group);return group
}
