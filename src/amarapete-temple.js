import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {dist} from './roads.js'
import {grade} from './antaragange.js'

// Kalamma Gudi: separate source-reported building/POI, corroborated by a
// January 2023 frontage view and local reporting. This is an original
// architectural interpretation on the accepted roof polygon, not a survey.
// Use the existing source roof for the footprint, not an ornamental tower
// traced from photographs. No speculative perimeter geometry or deities.
export const amarapeteTempleId='overture:e44e58ed-3b75-4464-8b04-c75fc180b911'
export const amarapeteTempleRing=[[613.37871,-545.3804],[620.64564,-545.14688],[620.24493,-532.55904],[612.978,-532.79256],[613.37871,-545.3804]]
export const amarapeteTempleCenter=amarapeteTempleRing.slice(0,4).reduce((r,p)=>[r[0]+p[0]/4,r[1]+p[1]/4],[0,0])
export const amarapeteTempleRoad=[615,-523.7189]
export function amarapeteTempleFrame(ring=amarapeteTempleRing){
 const center=ring.slice(0,4).reduce((r,p)=>[r[0]+p[0]/4,r[1]+p[1]/4],[0,0])
 const a=ring[3],b=ring[2],w=dist(a,b),d=(dist(ring[0],ring[3])+dist(ring[1],ring[2]))/2
 const yaw=-Math.atan2(b[1]-a[1],b[0]-a[0]),c=Math.cos(yaw),s=Math.sin(yaw)
 const at=(u,v)=>[center[0]+c*u+s*v,center[1]-s*u+c*v]
 const local=(x,z)=>[(x-center[0])*c-(z-center[1])*s,(x-center[0])*s+(z-center[1])*c]
 return {center,w,d,yaw,at,local}
}
export function amarapeteTempleFootprint(id){return id===amarapeteTempleId}
// Procedural houses have a 9 x 7 m footprint. Reserve only where they can
// overlap the source temple roof. Do not remove mapped neighboring houses.
export function amarapeteTempleReserved(x,z,radius=5.8){
 const {w,d,local}=amarapeteTempleFrame(),[u,v]=local(x,z)
 return Math.abs(u)<w/2+radius&&Math.abs(v)<d/2+radius
}
let collisionSpec=null
export function amarapeteTempleLandmark(scene,layout={}){
 const ring=layout.ring||amarapeteTempleRing
 const {center,w,d,yaw,at}=amarapeteTempleFrame(ring),base=grade(...center)
 const group=new T.Group(),batches=new Map()
 group.position.set(center[0],base,center[1]);group.rotation.y=yaw
 const color={
  butter:0xe8d38b,light:0xf3e2a4,stone:0xc6ae72,base:0x707c80,cornice:0x819197,
  red:0xa23b2b,ochre:0xc28a26,gold:0xe4b246,bright:0xf1c55d,
  shade:0xa77321,recess:0x84531b,dark:0x3d3328
 }
 function add(g,col){if(!batches.has(col))batches.set(col,[]);batches.get(col).push(g)}
 function cube(x,y,z,a,h,b,col,r=0){
  const g=new T.BoxGeometry(a,h,b);g.rotateY(r);g.translate(x,y,z);add(g,col)
 }
 function cylinder(x,y,z,rt,rb,h,col,segments=16){
  const g=new T.CylinderGeometry(rt,rb,h,segments);g.translate(x,y,z);add(g,col)
 }
 function sphere(x,y,z,r,col,sx=1,sy=1,sz=1){
  const g=new T.SphereGeometry(r,12,8);g.scale(sx,sy,sz);g.translate(x,y,z);add(g,col)
 }
 // Original sloped square stone band with exactly four corner edges.
 function shoulder(x,y,z,a,b,h,col){
  const g=new T.CylinderGeometry(b/Math.SQRT2,a/Math.SQRT2,h,4,1,false,Math.PI/4)
  g.translate(x,y,z);add(g,col)
 }
 // Compact single-storey pale-yellow shrine. Full geometry stays within
 // detected roof polygon (small panels and inset trims create definition).
 const bw=w-.22,bd=d-.22,wallH=2.95,front=bd/2-.02,opening=1.60
 cube(0,.12,0,bw,.24,bd,color.stone)
 cube(0,.34,0,bw-.05,.19,bd-.05,color.base)
 const wall=(x,y,z,a,h,b,c=color.butter)=>cube(x,y,z,a,h,b,c)
 // Side/back walls and upper front lintel. The central recess is visual,
 // not an invented enterable interior; collisions cover the roof mass.
 wall(0,1.65,-bd/2+.16,bw-.14,2.62,.25)
 for(const j of [-1,1]){
  wall(j*(bw/2-.17),1.65,0,.24,2.62,bd-.26)
  const wing=(bw-opening)/2-.13
  wall(j*(opening/2+wing/2),1.54,front-.12,wing,2.45,.23)
  cube(j*(opening/2+.10),1.40,front-.06,.19,2.27,.10,color.light)
  cube(j*(opening/2+.10),.40,front-.045,.25,.17,.12,color.stone)
  // Low corner pilasters, inset to avoid false neighboring projections.
  for(const z of [-bd/2+.23,bd/2-.4])
   cube(j*(bw/2-.22),1.65,z,.22,2.56,.29,color.light)
 }
 wall(0,2.68,front-.12,bw-.14,.52,.25)
 cube(0,1.36,front-.34,opening-.24,2.18,.10,color.dark)
 cube(0,2.49,front-.07,opening+.3,.17,.12,color.light)
 // Narrow recessed portal and shallow stone threshold within the footprint.
 cube(0,.22,front-.23,opening+.42,.16,.34,color.base)
 for(const j of [-1,1])cube(j*.33,1.33,front-.225,.055,1.75,.055,color.shade)
 // Low roof platform with distinct blue-grey, cream and red course bands.
 cube(0,2.98,0,bw+.08,.22,bd+.08,color.cornice)
 cube(0,3.12,0,bw-.04,.10,bd-.04,color.light)
 cube(0,3.23,0,bw-.12,.15,bd-.12,color.red)
 // The location of the roof tower on the roof is a scenic estimate.
 // Its recognisable feature is a compact layered golden vimana, not
 // an enormous multicoloured gopuram. Interpret its observed mouldings.
 const towerZ=0.90
 cube(0,3.36,towerZ,4.02,.14,4.02,color.ochre)
 cube(0,3.46,towerZ,3.94,.10,3.94,color.bright)
 function radialPart(side,u,y,offset,a,h,b,col){
  const r=side*Math.PI/2,c=Math.cos(r),s=Math.sin(r)
  const x=c*u+s*offset,z=towerZ-s*u+c*offset
  cube(x,y,z,a,h,b,col,r)
 }
 function niche(side,u,y,offset,width,height){
  // Repeated relief arches and blind niches. No deity likeness invented.
  radialPart(side,u,y,offset,width,height,.07,color.shade)
  radialPart(side,u,y+.01,offset+.045,width*.58,height*.72,.045,color.recess)
  for(const j of [-1,1])radialPart(side,u+j*width*.39,y-.035,offset+.06,width*.12,height*.86,.10,color.bright)
  const r=side*Math.PI/2,c=Math.cos(r),s=Math.sin(r)
  const pos=(v,yy,dep)=>[c*v+s*dep,yy,towerZ-s*v+c*dep]
  const [x,yy,z]=pos(u,y+height*.40,offset+.035)
  sphere(x,yy,z,width*.54,color.bright,1,.53,.75)
  radialPart(side,u,y-height*.46,offset+.05,width*1.08,.095,.14,color.gold)
 }
 const tiers=[
  {bottom:3.52,height:.53,width:3.72,count:5},
  {bottom:4.17,height:.45,width:2.98,count:4},
  {bottom:4.74,height:.36,width:2.28,count:3}
 ]
 for(const {bottom,height,width:tw,count} of tiers){
  cube(0,bottom+.065,towerZ,tw+.18,.13,tw+.18,color.bright)
  cube(0,bottom+.13+height*.40,towerZ,tw-.08,height*.8,tw-.08,color.gold)
  const depth=tw/2-.01,spacing=(tw-.46)/count
  for(let side=0;side<4;side++){
   for(let j=0;j<count;j++)niche(side,(j-(count-1)/2)*spacing,bottom+.13+height*.36,depth,Math.min(.43,spacing*.72),height*.63)
   // Clearly separated miniature shrine forms at the corners and shoulders.
   for(const s of [-1,1]){
    radialPart(side,s*(tw/2-.16),bottom+.13+height*.35,depth,.15,height*.76,.19,color.ochre)
    radialPart(side,s*(tw/2-.16),bottom+.14+height*.79,depth,.23,.085,.28,color.bright)
   }
  }
  cube(0,bottom+height-.02,towerZ,tw+.16,.10,tw+.16,color.ochre)
  cube(0,bottom+height+.05,towerZ,tw+.22,.08,tw+.22,color.bright)
  shoulder(0,bottom+height+.11,towerZ,tw+.15,tw-.27,.095,color.gold)
 }
 cube(0,5.15,towerZ,1.79,.13,1.79,color.ochre)
 cube(0,5.24,towerZ,1.62,.07,1.62,color.bright)
 // Fluted rounded gold crown with a low rounded finial, based on the
 // historical view. A radial lathe-like mesh is authored procedurally.
 function flutedCrown(y,z,profile,flutes=12){
  const positions=[],indices=[],segments=72
  for(const [radius,dy] of profile)for(let i=0;i<segments;i++){
   const a=i*2*Math.PI/segments,r=radius*(1+.07*Math.cos(flutes*a))
   positions.push(r*Math.cos(a),y+dy,z+r*Math.sin(a))
  }
  for(let p=0;p<profile.length-1;p++)for(let i=0;i<segments;i++){
   const a=p*segments+i,b=p*segments+(i+1)%segments,c=b+segments,d=a+segments
   indices.push(a,d,b,b,d,c)
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals()
  add(g,color.gold)
 }
 cylinder(0,5.32,towerZ,.71,.77,.09,color.bright,32)
 flutedCrown(5.35,towerZ,[[.69,0],[.74,.12],[.65,.29],[.48,.42],[.29,.52],[.13,.56]])
 cylinder(0,5.96,towerZ,.12,.22,.14,color.bright,24)
 sphere(0,6.07,towerZ,.13,color.bright,1,1.13,1)
 // Use a few merged material meshes; no texture or remote media files.
 for(const [col,list] of batches){
  const normalized=list.map(g=>{
   if(!g.hasAttribute('uv'))g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count*2),2))
   return g.index?g.toNonIndexed():g
  })
  const geo=mergeGeometries(normalized)
  const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({color:col,side:T.DoubleSide}))
  mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh)
  for(const g of new Set([...list,...normalized]))g.dispose()
 }
 collisionSpec={center,base,yaw,w:bw,d:bd}
 group.userData={buildingId:amarapeteTempleId,roofHeightEstimate:layout.heightEstimateM??5.2,modelHeight:6.23,approximate:true}
 scene.add(group);return group
}
export function amarapeteTempleCollisions(p,collision){
 if(!collisionSpec||dist(p,collisionSpec.center)>130)return
 const {center,base,yaw,w,d}=collisionSpec
 collision.box(center[0],base+1.65,center[1],w,3.3,d,yaw)
}
