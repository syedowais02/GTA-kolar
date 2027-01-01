import * as T from 'three'
import {grade} from './antaragange.js'
import {dist,gap,nearby} from './roads.js'
import {spatialBuckets} from './streaming.js'
import {enhancedFrontages} from './market-frontage-enhancements.js'
import {buildTalkiesEnhanced,buildSignatureShowroom} from './market-landmark-enhancements.js'
import {burialGroundLandmark as burialEnhanced,cemeteryBoundaryPlan} from './market-burial-enhancements.js'
import {marketStreetEntries} from './market-streets.js'
export const burialCenter=[420.36,-1025.89],burialRoad=[404.7,-995.2]
export const talkiesCenter=[647,-916.15],talkiesRoad=[641.6,-883.3]
const roadClear=(p,pad=.35)=>nearby(p).every(s=>gap(p,s)>s.w*.5+pad)
export const talkiesLandmark=buildTalkiesEnhanced
export const burialGroundLandmark=burialEnhanced
export function theatreReserved(x,z){return x>632&&x<658&&z>-933&&z<-891}
export function burialGroundReserved(x,z,record){
 if(!record)return false
 const inside=r=>{let hit=false;for(let i=0,j=r.length-1;i<r.length;j=i++){
  const a=r[i],b=r[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])hit=!hit
 }return hit}
 return inside(record.ring)&&!(record.holes||[]).some(inside)
}
export function marketCollisions(p,layout,collision){
 if(!layout)return
 for(const [a,b] of layout.medianPieces||[]){
  const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2,l=dist(a,b),yaw=Math.atan2(b[0]-a[0],b[1]-a[1])
  if(dist(p,[x,z])<165&&roadClear([x,z],.51))collision.box(x,grade(x,z)+.22,z,.49,.44,l,yaw)
 }
 if(layout.burialGround&&dist(p,layout.burialGround.center)<210){
  for(const [x,z] of layout.burialGround.graves)collision.box(x,grade(x,z)+.18,z,1.12,.36,2.18)
  for(const {a,b,width,height} of cemeteryBoundaryPlan(layout.burialGround)){
   const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2
   collision.box(x,grade(x,z)+height/2,z,width,height,dist(a,b),Math.atan2(b[0]-a[0],b[1]-a[1]))
  }
  const u=layout.burialGround.utilityJunction?.p
  if(u)collision.box(u[0],grade(...u)+.65,u[1],1.15,1.0,.8)
 }
 if(dist(p,talkiesCenter)>150)return
 collision.outline(layout.theatre.ring)
 // Preserve previous source-safe physical fence, no collision through the
 // mapped carriageway. Rebuild matches exact source/preview location.
 const z=-892.7,x=talkiesCenter[0]
 if(roadClear([x,z],1.0))collision.box(x,grade(x,z)+.66,z,24,1.3,.45)
}
export function marketEntries(scene,layout,roofRecords=layout.buildings,{high=true}={}){
 // Roof records include prior source footprints as well as new market data.
 // Restrict each tile's full-height facade ground alignment, apron safety
 // and materials to the nearby real polygon roofs, not the whole city.
 const roofs=roofRecords.filter(b=>b?.[2]?.[0]?.some(([x,z])=>x>290&&x<830&&z<-460&&z>-1150))
 const e=[{key:'venkateshwara-talkies',bounds:[632,658,-934,-890],build:()=>talkiesLandmark(scene,layout.theatre)}]
 if(layout.burialGround){const xs=layout.burialGround.ring.map(p=>p[0]),zs=layout.burialGround.ring.map(p=>p[1]);e.push({key:'riti-burial-ground',bounds:[Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs)],build:()=>burialGroundLandmark(scene,layout.burialGround)})}
 for(const bucket of spatialBuckets(layout.fronts.filter(f=>!f.signature),f=>f.p,96)){
  const [a,b,c,d]=bucket.bounds
  const near=roofs.filter(([,,[r]])=>r.some(([x,z])=>x>a-24&&x<b+24&&z>c-24&&z<d+24))
  e.push({...bucket,key:'market-relief-'+bucket.key,loadRadius:high?180:150,keepRadius:high?285:245,build:()=>enhancedFrontages(bucket.items,near,{high})})
 }
 for(const f of layout.fronts.filter(f=>f.signature)){
  e.push({key:'market-signature-'+f.signature,bounds:[f.p[0]-12,f.p[0]+12,f.p[1]-9,f.p[1]+20],loadRadius:210,keepRadius:320,build:()=>buildSignatureShowroom(f,{...layout,buildings:roofs})})
 }
 e.push(...marketStreetEntries(layout,roofs))
 return e
}
