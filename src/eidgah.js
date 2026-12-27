import * as T from 'three'
import {dist,gap,mix} from './roads.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Source-reported point: Overture Places 2026-12-16.0 (CDLA-Permissive-2.0).
// The compound outline is a provisional scenic interpretation, NOT a surveyed
// boundary. It follows the open area visible in 10m Sentinel-2C imagery and
// stays away from mapped streets. See docs/landmarks.md.
export const eidgahPoint=[-458.45,288.14]
export const eidgahRoad=[-456.1,223.1]
export const eidgahOutline=[[-492,259],[-467,246],[-436,228],[-411,216],[-404,239],[-399,285],[-400,323],[-426,343],[-469,332],[-492,320],[-492,259]]
function inside(x,z,ring){
 let yes=false
 for(let i=1;i<ring.length;i++){const [a,b]=ring[i-1],[c,d]=ring[i];if((b>z)!==(d>z)&&x<a+(c-a)*(z-b)/(d-b))yes=!yes}
 return yes
}
export function eidgahReserved(x,z){
 const p=[x,z]
 return inside(x,z,eidgahOutline)||eidgahOutline.slice(1).some((b,i)=>{
  const a=eidgahOutline[i];return gap(p,{a,b,length:dist(a,b)})<7
 })
}
const wallCenter=[-478,297],yaw=-Math.PI*.1
// Wall follows the approximate qibla axis; its dimensions are illustrative.
function at(u,v){return [wallCenter[0]+Math.cos(yaw)*v+Math.sin(yaw)*u,wallCenter[1]-Math.sin(yaw)*v+Math.cos(yaw)*u]}
function floor(ring,y,color){
 const verts=ring.map(([x,z])=>new T.Vector2(x,-z))
 const geometry=new T.ShapeGeometry(new T.Shape(verts));geometry.rotateX(-Math.PI/2)
 geometry.translate(0,y,0)
 const mesh=new T.Mesh(geometry,new T.MeshLambertMaterial({color,side:T.DoubleSide}))
 mesh.receiveShadow=true;return mesh
}
const cream=0xe4caa5,trim=0xf3dfbb,green=0x236d4d,dark=0x184c39
export function eidgahLandmark(scene){
 const group=new T.Group(),pieces=new Map()
 group.add(floor(eidgahOutline.slice(0,-1),-.008,0xb9ac79))
 group.add(floor([at(-26,1),at(26,1),at(26,28),at(-26,28)],.009,0xd8c9ae))
 // Fine pale paving joints; purely visual, no collision.
 function add(g,x,y,z,color,angle=0){
  g.rotateY(angle);g.translate(x,y,z)
  if(!pieces.has(color))pieces.set(color,[])
  pieces.get(color).push(g)
 }
 function block(u,y,v,w,h,l,color){const [x,z]=at(u,v);add(new T.BoxGeometry(w,h,l),x,y,z,color,yaw)}
 function round(u,y,v,rt,rb,h,color,n=16){const [x,z]=at(u,v);add(new T.CylinderGeometry(rt,rb,h,n),x,y,z,color,yaw)}
 function dome(u,y,v,r,h,color){
  const [x,z]=at(u,v)
  const profile=[[0,0],[.77,0],[.95,.22],[1,.48],[.81,.75],[.44,.91],[.12,1],[0,1.02]].map(([a,b])=>new T.Vector2(a*r,b*h))
  add(new T.LatheGeometry(profile,20),x,y,z,color,yaw)
 }
 for(let u=-25;u<=25;u+=2)block(u,.017,14,.018,.005,26,0xbcae95)
 for(let v=2;v<28;v+=2)block(0,.017,v,52,.005,.018,0xbcae95)
 // Cream masonry, deep green pointed niches, roof cornices, crenellations
 // and bulbous green finials observed in the 2019 public video thumbnail.
 block(0,2.8,0,1.15,5.6,49,cream)
 for(const h of [.26,.53,4.97,5.48])block(0,h,.04,1.36,.17,49.3,trim)
 for(let u=-23.5;u<=23.5;u+=.8){
  block(u,5.86,0,.82,.56,.40,trim)
 }
 for(let i=-4;i<=4;i++){
  const u=i*5.35
  const shape=new T.Shape()
  shape.moveTo(-1.03,0);shape.lineTo(1.03,0);shape.lineTo(1.03,2.4)
  shape.quadraticCurveTo(1,3.2,0,3.94);shape.quadraticCurveTo(-1,3.2,-1.03,2.4);shape.closePath()
  const geom=new T.ShapeGeometry(shape);geom.rotateY(Math.PI/2)
  const [x,z]=at(u,.581);add(geom,x,.36,z,green,yaw)
  const inset=new T.Shape()
  inset.moveTo(-.78,0);inset.lineTo(.78,0);inset.lineTo(.78,2.27)
  inset.quadraticCurveTo(.74,2.93,0,3.58);inset.quadraticCurveTo(-.74,2.93,-.78,2.27);inset.closePath()
  const g=new T.ShapeGeometry(inset);g.rotateY(Math.PI/2)
  const [a,b]=at(u,.594);add(g,a,.37,b,dark,yaw)
 }
 for(const u of [-25.3,25.3]){
  round(u,.42,0,1.28,1.55,.84,trim)
  round(u,3.75,0,.9,1.16,6.1,cream)
  for(const y of [2,4.5,6.7])round(u,y,0,1.17,1.17,.18,trim)
  round(u,7.02,0,1.04,1.16,.38,trim)
  dome(u,7.2,0,1.22,1.55,green)
  round(u,8.95,0,.075,.13,.45,0xb49c61)
  dome(u,9.12,0,.19,.32,dark)
 }
 for(const u of [-16,-8,0,8,16]){
  round(u,5.92,0,.32,.43,.72,cream)
  dome(u,6.28,0,.46,.54,green)
 }
 for(const [color,geoms] of pieces){
  // All attributes are compatible after converting indexed geometry.
  const converted=geoms.map(g=>g.index?g.toNonIndexed():g)
  const mesh=new T.Mesh(mergeGeometries(converted),new T.MeshLambertMaterial({color,side:T.DoubleSide}))
  mesh.castShadow=mesh.receiveShadow=true;group.add(mesh)
  for(const g of new Set([...geoms,...converted]))g.dispose()
 }
 scene.add(group);return group
}
export function eidgahWalls(p,box,collider=()=>{}){
 if(dist(p,eidgahPoint)>300)return
 const [x,z]=wallCenter
 // Collision matches visible masonry, drawn once in eidgahLandmark.
 collider(x,2.8,z,1.15,5.6,49,yaw)
 for(const u of [-25.3,25.3]){
  const [a,b]=at(u,0); collider(a,3.7,b,2.5,7.4,2.5,yaw)
 }
 for(let i=1;i<eidgahOutline.length;i++){
  const a=eidgahOutline[i-1],b=eidgahOutline[i],l=dist(a,b),r=Math.atan2(b[0]-a[0],b[1]-a[1])
  const segment=(from,to)=>{
   const [u,v]=mix(a,b,(from+to)/(2*l)),length=to-from
   box(u,.64,v,.38,1.28,length,0xd9c6a8,r)
   box(u,1.31,v,.51,.12,length+.02,0xe8dcc6,r)
  }
  // An illustrative entrance gap preserves pedestrian access from the road.
  if(i===2){segment(0,l/2-3);segment(l/2+3,l)}else segment(0,l)
  for(let t=0;t<l;t+=8){
   if(i===2&&Math.abs(t-l/2)<3.7)continue
   const [u,v]=mix(a,b,t/l);box(u,.77,v,.66,1.54,.66,trim,r)
  }
 }
}
