import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as T from 'three'
import {init,nearby,mix} from '../src/roads.js'
import {scenery} from '../src/clearance.js'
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
const {from,to}=group.userData.entrancePassage
for(let t=0;t<=1;t+=.025){
 const p=mix(from,to,t)
 assert.ok(!scenery.blocked(p,0,false),'Concourse center blocked at '+p)
 const d=[to[0]-from[0],to[1]-from[1]],n=Math.hypot(...d)
 for(const width of [-3,-1.5,1.5,3]){
  const q=[p[0]+d[1]*width/n,p[1]-d[0]*width/n]
  assert.ok(!scenery.blocked(q,0,false),'Concourse width obstructed at '+q)
 }
}
for(const road of nearby(busStandCenter,3))for(let t=0;t<=road.length;t+=.5){
 const p=mix(road.a,road.b,t/road.length)
 assert.ok(!scenery.blocked(p,0,true),'Terminal detail blocks mapped street '+road.id)
}
console.log('Station passage clear, mapped streets clear, '+group.userData.stallCount+' scenic stalls, '+group.userData.busCount+' bus props',from,to)
