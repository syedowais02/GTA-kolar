import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as T from 'three'
import {bilalFrame,bilalLandmark,bilalCollisions,bilalRoad,bilalTarget,bilalMask,bilalLandmarkIds,bilalCourtyard,bilalGateDepth,bilalCourtRing,bilalContextRoofs,bilalNorthAnnexId} from '../src/bilal.js'
import {dist,gap,init,nearby} from '../src/roads.js'
import {grade} from '../src/antaragange.js'
import {drainCenter,drainWidths,drainGroundOffset,drainPlanRing,bridgePlanRing} from '../src/bilal-drain-plan.js'
import {scenery,blocked,obstacles} from '../src/clearance.js'
const layout=JSON.parse(fs.readFileSync(new URL('../public/landmarks/bilal-layout.json',import.meta.url)))
const [roads]=JSON.parse(fs.readFileSync(new URL('../public/kolar.json',import.meta.url)))
init(roads)
const pointIn=([x,y],ring)=>{
 let odd=false
 for(let i=0;i<ring.length;i++){
  const [a,b]=ring[i],[c,d]=ring[(i+1)%ring.length]
  if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)odd=!odd
 }
 return odd
}
assert.equal(layout.stats.custom_landmark,2)
assert.ok(layout.buildings.length>=30&&layout.review.length>0&&layout.canopy.length>0)
assert.deepEqual(new Set(Object.values(layout.landmarks).map(b=>b.id)),bilalLandmarkIds)
for(const b of layout.buildings)assert.ok(!bilalLandmarkIds.has(b[0]),'custom landmark not duplicated in generic context')
const ma=bilalFrame(layout.landmarks.mosque),da=bilalFrame(layout.landmarks.dargah)
assert.ok(ma.front[1]<da.front[1]&&ma.width>da.width)
assert.ok(ma.width>23&&ma.width<24.5&&ma.depth>28&&ma.depth<29.5)
assert.ok(da.width>15&&da.width<15.6&&da.depth>10&&da.depth<11)
assert.ok(bilalMask(...bilalTarget)&&!bilalMask(0,0))
assert.ok(nearby(bilalRoad).some(r=>gap(bilalRoad,r)<.1),'viewpoint lies on mapped east road')
const scene=new T.Scene(),g=bilalLandmark(scene,layout)
assert.equal(g.children.length,3)
assert.equal(layout.contextFeatures.northAnnex.id,bilalNorthAnnexId)
assert.ok(!bilalContextRoofs(layout).some(b=>b[0]===bilalNorthAnnexId))
assert.deepEqual(layout.contextFeatures.northAnnex.ring,layout.buildings.find(b=>b[0]===bilalNorthAnnexId)[2][0])
for(const child of g.children){
 let vertices=0
 for(const mesh of child.children){
  const a=mesh.geometry.attributes.position.array
  assert.ok(a.every(Number.isFinite),'finite geometry')
  vertices+=a.length/3
 }
 assert.ok(vertices>(child.name.includes('canal-side low roof')?300:10000)&&child.children.length<32,'high detail with merged materials')
}
const mbox=new T.Box3().setFromObject(g.children[0]),dbox=new T.Box3().setFromObject(g.children[1])
assert.ok(mbox.max.y-mbox.min.y>=15&&dbox.max.y-dbox.min.y>=9,'distinct dome and minaret silhouettes')
assert.ok(mbox.max.x<752&&dbox.max.x<752,'landmarks and courtyard stay west of main road')
obstacles(layout.buildings,[],[]);scenery.clear();bilalCollisions(bilalTarget,layout,scenery)
const court=bilalCourtyard
for(let d=bilalGateDepth(ma,0)-.5;d<-1;d+=.5){
 const p=ma.local(0,d)
 assert.ok(!blocked(p,grade(...p),false),'open door-axis forecourt passable')
}
for(const u of [court.left+.9,court.right-.8,-court.gateHalf,court.gateHalf]){
 const p=ma.local(u,bilalGateDepth(ma,u))
 assert.ok(blocked(p,grade(...p),false),'courtyard walls/piers physical')
}
for(const p of layout.canopy)for(const b of Object.values(layout.landmarks))assert.ok(!pointIn(p,b.ring),'canopy never grows through landmark roof')
let count=0
const seen=new Set()
for(const x of [640,705,780])for(const z of [-1220,-1150,-1070])for(const r of nearby([x,z],2)){
 if(seen.has(r))continue;seen.add(r)
 for(let t=0;t<=r.length;t+=1){
  const p=r.a.map((a,i)=>a+(r.b[i]-a)*t/r.length)
  if(!bilalMask(...p))continue
  assert.ok(!blocked(p,grade(...p),true),'public road stays unobstructed: '+r.id)
  count++
 }
}
assert.ok(count>100)
const ring=bilalCourtRing(layout.landmarks.mosque)
for(const p of ring)for(const r of nearby(p,2))assert.ok(gap(p,r)>r.w/2+.25,'courtyard plan overlaps mapped road')
for(const p of layout.landmarks.mosque.ring)assert.ok(p.every(Number.isFinite))
assert.ok(Math.abs(bilalGateDepth(ma,-10.9)-bilalGateDepth(ma,0))>1,'road-shaped court was flattened')
const [a,b]=layout.landmarks.mosque.ring.slice(1,3)
for(let i=0;i<=28;i++){
 const x=a[0]+(b[0]-a[0])*i/28,z=a[1]+(b[1]-a[1])*i/28
 assert.ok(Math.abs(z-drainCenter(x)-drainWidths(x).south-1.65)<.02,'drain bank not aligned to source roof')
 assert.ok(Math.abs(drainGroundOffset(x,z))<.01,'excavation under mosque')
}
assert.ok(drainPlanRing('bank').length>120&&bridgePlanRing.length===4,'map does not use rendered drainage plan')
console.log('Bilal Masjid & adjacent dargah:',layout.buildings.length,'context roofs,',layout.review.length,'review-only,',layout.canopy.length,'historical canopy samples;',count,'mapped-road clearance checks passed.')
