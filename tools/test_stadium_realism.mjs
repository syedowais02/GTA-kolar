import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as T from 'three'
import {stadiumCenter,stadiumPoint,stadiumYaw,stadiumLandmark,floodlightPositions,onStadiumHardscape,stadiumReviewOnlyBuildings,stadiumCollisions,stadiumEntrance,basketballCourtSpec,basketballCourtCorners} from '../src/stadium.js'
const layout=JSON.parse(fs.readFileSync(new URL('../public/landmarks/stadium-layout.json',import.meta.url)))
const inside=([x,z],ring)=>{
 let result=false
 for(let i=1;i<ring.length;i++){
  const [a,b]=ring[i-1],[c,d]=ring[i]
  if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)result=!result
 }
 return result
}
assert.ok(onStadiumHardscape(stadiumCenter),'no canopy on track infield')
assert.ok(onStadiumHardscape(stadiumPoint(54,24)),'no canopy in paved concourse')
assert.ok(onStadiumHardscape(stadiumPoint(-72,-6)),'no canopy in mapped gallery')
assert.ok(!onStadiumHardscape(stadiumPoint(69,0)),'canopy behind stone seating stays')
const colliders=[],outlines=[]
stadiumCollisions(stadiumCenter,layout,{outline(ring){outlines.push(ring)},box(...args){colliders.push(args)}})
const review=layout.buildings.find(b=>stadiumReviewOnlyBuildings.includes(b.id))
assert.ok(review,'conflicting estimated roof retained in source layout')
assert.ok(!outlines.includes(review.ring),'outdated frontage detection cannot obstruct the gallery')
for(const {u,v,side,height} of floodlightPositions){
 assert.equal(side,Math.sign(u))
 const p=stadiumPoint(u,v)
 for(const dx of [-.65,.65])for(const dz of [-.65,.65]){
  const q=[p[0]+dx,p[1]+dz]
  assert.ok(inside(q,layout.boundary),'inferred light mast base remains inside plot')
  assert.ok(!layout.buildings.some(b=>inside(q,b.ring)),'mast base avoids all mapped footprints')
 }
 assert.ok(Math.abs(u)>49.61&&Math.abs(u)<58.8,'light stands on outside paved area, not track or seating')
 assert.ok(colliders.some(([x,y,z,w,h])=>Math.hypot(x-p[0],z-p[1])<.01&&h===height&&w>=1),'mast physical base exists')
}
const scene=new T.Scene(),stadium=stadiumLandmark(scene,layout)
const toLocal=(x,z)=>[(x-stadiumCenter[0])*Math.cos(stadiumYaw)-(z-stadiumCenter[1])*Math.sin(stadiumYaw),(x-stadiumCenter[0])*Math.sin(stadiumYaw)+(z-stadiumCenter[1])*Math.cos(stadiumYaw)]
// Resident-confirmed court left of the east entrance: placement is
// illustrative, but it must not occupy the track, pitch or buildings.
const entry=stadiumEntrance(layout),court=basketballCourtSpec
const center=stadiumPoint(court.u,court.v),delta=[center[0]-entry.center[0],center[1]-entry.center[1]]
assert.ok(delta[0]*entry.inward[1]-delta[1]*entry.inward[0]>0,'court is left when entering east gate')
for(const [x,z] of basketballCourtCorners(.28)){
 const [u,v]=toLocal(x,z)
 assert.ok(inside([x,z],layout.boundary),'court within stadium plot')
 assert.ok(Math.hypot(u,Math.max(0,Math.abs(v)-42.195))<36.5,'court avoids running track')
 assert.ok(v>51.7,'court separated from football pitch and net')
 assert.ok(!layout.buildings.some(b=>inside([x,z],b.ring)),'court avoids mapped building polygons')
}
for(const side of [-1,1]){
 const [x,z]=stadiumPoint(court.u+side*(court.length/2+.95),court.v)
 assert.ok(colliders.some(box=>Math.hypot(box[0]-x,box[2]-z)<.01&&box[4]===3.5),'basketball post collider')
}
// The tricolor belongs at the upper-deck slab, not the roof silhouette.
const fasciaColors=new Set([0x397b46,0xf2eee5,0xc77142])
const fascia=stadium.children.filter(m=>m.isMesh&&fasciaColors.has(m.material.color.getHex()))
const deckBands=fascia.flatMap(mesh=>{
 const p=mesh.geometry.attributes.position.array,results=[]
 for(let i=0;i<p.length;i+=3){
  const [u,v]=toLocal(p[i],p[i+2])
  if(u>-63.19&&u<-62.98&&v>-27&&v<15&&p[i+1]>=4.35&&p[i+1]<=5.1)results.push(p[i+1])
 }
 return results
})
assert.ok(deckBands.length>=70,'elevated continuous deck bands visible')
assert.ok(new T.Box3().setFromObject(stadium).max.y>=20,'floodlights give correct tall skyline silhouette')
assert.ok(stadium.children.length<65,'batched color meshes and lines limit draw calls')
console.log('Stadium realism: source-aligned raised balcony, floodlights, court clearance, physical bases, canopy exclusion and enclosed plot verified.')
