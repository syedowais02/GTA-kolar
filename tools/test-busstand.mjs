import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as T from 'three'
import {init,nearby,mix} from '../src/roads.js'
import {scenery} from '../src/clearance.js'
import {busStandLandmark,busStandCollisions,busStandCenter} from '../src/busstand.js'
init(JSON.parse(fs.readFileSync('public/kolar.json'))[0])
const layout=JSON.parse(fs.readFileSync('public/landmarks/ksrtc-layout.json'))
const group=busStandLandmark(new T.Scene(),layout)
assert.ok(group.userData.stallCount>=6,'Shop units absent')
assert.ok(group.userData.entrancePassage?.approximate,'Entrance metadata absent')
assert.ok(group.userData.busCount>0,'Bus yard is empty')
busStandCollisions(busStandCenter,scenery)
const {from,to}=group.userData.entrancePassage
for(let t=0;t<=1;t+=.025){
 const p=mix(from,to,t)
 assert.ok(!scenery.blocked(p,0,false),'Concourse center blocked at '+p)
}
for(const road of nearby(busStandCenter,3))for(let t=0;t<=road.length;t+=.5){
 const p=mix(road.a,road.b,t/road.length)
 assert.ok(!scenery.blocked(p,0,true),'Terminal detail blocks mapped street '+road.id)
}
console.log('Station passage clear, mapped streets clear, '+group.userData.stallCount+' scenic stalls, '+group.userData.busCount+' bus props',from,to)
