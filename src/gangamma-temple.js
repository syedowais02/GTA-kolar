import * as T from 'three'
import {buildGangammaShrine} from './gangamma-shrine.js'
import {grade} from './antaragange.js'
import {dist} from './roads.js'

// Nalla Gangamma temple identity corroborated by the adjacent Barline Masjid.
// Detected footprint and exact proportions remain approximate.
export const gangammaId='overture:c558666f-5311-4593-b419-0776934e1955'
export const gangammaRing=[[729.216,-869.606],[738.139,-871.374],[739.200,-865.981],[730.277,-864.213]]
export const gangammaCenter=gangammaRing.reduce((r,p)=>[r[0]+p[0]/4,r[1]+p[1]/4],[0,0])
export const gangammaRoad=[733.6,-872.4]
export const gangammaFrame=sourceRing=>{
 // Detected roof overhang overlaps the modeled carriageway by ~0.4m.
 // Keep the source ring intact but inset the visual and colliding north
 // elevation 1m, avoiding any lane obstruction.
 const ring=sourceRing.slice(0,4).map((p,i)=>i<2?[p[0]+(sourceRing[3-i][0]-p[0])/dist(p,sourceRing[3-i]),p[1]+(sourceRing[3-i][1]-p[1])/dist(p,sourceRing[3-i])]:p)
 const center=ring.slice(0,4).reduce((r,p)=>[r[0]+p[0]/4,r[1]+p[1]/4],[0,0])
 const w=dist(ring[0],ring[1]),d=dist(ring[1],ring[2])
 // Candidate north facade faces the adjacent mapped SH99 carriageway.
 return {center,w,d,yaw:Math.PI+Math.atan2(ring[0][1]-ring[1][1],ring[1][0]-ring[0][0])}
}
export function gangammaReserved(x,z){const {center,w,d,yaw}=gangammaFrame(gangammaRing),c=Math.cos(yaw),s=Math.sin(yaw),u=x-center[0],v=z-center[1]; return Math.abs(c*u-s*v)<w/2+5 && Math.abs(s*u+c*v)<d/2+5}
export function gangammaCollisions(p,scenery,layout){const {center,w,d,yaw}=gangammaFrame(layout.ring);if(dist(p,center)<180)scenery.box(center[0],grade(...center)+1.5,center[1],w,3,d,yaw)}
export function gangammaLandmark(scene,layout){
 const {center,w,d,yaw}=gangammaFrame(layout.ring),group=new T.Group()
 group.position.set(center[0],grade(...center),center[1]);group.rotation.y=yaw;group.name='Shree Gangamma Temple'
 buildGangammaShrine(group,w,d,layout)
 group.userData.sourceId=layout.buildingId;scene.add(group);return group
}
