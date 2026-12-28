import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as T from 'three'
import {init,nearby,mix,gap,dist} from '../src/roads.js'
import {scenery} from '../src/clearance.js'
import {terminalEdge,terminalBoundarySegments,grade} from '../src/antaragange.js'
import {busStandLandmark,busStandCollisions,busStandCenter,busStandFootprint} from '../src/busstand.js'
init(JSON.parse(fs.readFileSync('public/kolar.json'))[0])
const layout=JSON.parse(fs.readFileSync('public/landmarks/ksrtc-layout.json'))
const group=busStandLandmark(new T.Scene(),layout)
assert.ok(group.userData.stallCount>=6,'Shop units absent')
assert.ok(group.userData.entrancePassage?.approximate,'Entrance metadata absent')
assert.ok(group.userData.busCount>0,'Bus yard is empty')
assert.equal(group.userData.platformCount,3,'Source platform models missing')
assert.equal(group.userData.ancillaryCount,4,'Mapped ancillary building omitted')
assert.ok(group.userData.latticeCount>=6,'Central lattice columns missing')
const annex=layout.buildings.find(b=>b.id==='osm:way/808433331')
assert.ok(annex&&busStandFootprint(annex.ring),'Annex would render twice as an unmodified blank footprint')
const base=JSON.parse(fs.readFileSync('public/kolar.json'))[3]
assert.equal(base.filter(([r])=>busStandFootprint(r)).length,4,'Unexpected mapped footprint suppression')
busStandCollisions(busStandCenter,scenery)
const perimeter=terminalBoundarySegments(layout.boundary)
assert.ok(perimeter.length>300,'Missing station perimeter')
assert.ok(perimeter.some(s=>!s.fence&&s.edge===3),'Rear masonry wall absent')
assert.ok(perimeter.some(s=>!s.fence&&s.edge===11),'Southern masonry wall absent')
assert.ok(perimeter.some(s=>s.fence&&s.edge===7),'Northern fence absent')
terminalEdge(busStandCenter,layout.boundary,(x,y,z,w,h,l,c,r,pitch,solid=true)=>{
 if(solid)scenery.box(x,y,z,w,h,l,r)
})
for(const e of perimeter.filter((e,i)=>i%8===0)){
 assert.ok(scenery.blocked(e.p,grade(...e.p),false),'Boundary collision mismatch: '+e.p)
}
const {from,to}=group.userData.entrancePassage
const approach=[from[0]-to[0],from[1]-to[1]], approachLen=Math.hypot(...approach)
for(let d=0;d<32;d+=.5)for(const offset of [-1.25,0,1.25]){
 const q=[from[0]+(approach[0]*d+approach[1]*offset)/approachLen,from[1]+(approach[1]*d-approach[0]*offset)/approachLen]
 assert.ok(!scenery.blocked(q,grade(...q),false),'Front forecourt route obstructed at '+q)
}

for(let t=0;t<=1;t+=.025){
 const p=mix(from,to,t)
 assert.ok(!scenery.blocked(p,grade(...p),false),'Concourse center blocked at '+p)
 const d=[to[0]-from[0],to[1]-from[1]],n=Math.hypot(...d)
 for(const width of [-3,-1.5,1.5,3]){
  const q=[p[0]+d[1]*width/n,p[1]-d[0]*width/n]
  assert.ok(!scenery.blocked(q,grade(...q),false),'Concourse width obstructed at '+q)
 }
}
for(const road of nearby(busStandCenter,3))for(let t=0;t<=road.length;t+=.5){
 const p=mix(road.a,road.b,t/road.length)
 assert.ok(!scenery.blocked(p,grade(...p),true),'Terminal detail blocks mapped street '+road.id)
}
console.log('Station perimeter '+perimeter.length+' checked sections, front forecourt and mapped streets clear, '+group.userData.stallCount+' scenic stalls, '+group.userData.busCount+' bus props',from,to)
