import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as T from 'three'
import {parkLandmark,parkCollisions,parkBoundary,parkInside,parkRoadView,schoolPoint,schoolRoadView,schoolContextIds,parkBenches} from '../src/kuvempu-park.js'
import {sites} from '../src/places.js'
import {dist,gap,mix,init,nearby} from '../src/roads.js'
const read=name=>JSON.parse(fs.readFileSync('public/'+name))
const [areas]=read('city.json')
assert.deepEqual(parkBoundary,areas.find(r=>r[0]==='485554988')[3][0],'park outline must stay exact')
const samples=read('landmarks/kuvempu-canopy.json')
assert.ok(samples.length>0)
assert.equal(samples.length,new Set(samples.map(s=>s.slice(0,2).join(','))).size)
for(const [x,z,h,r] of samples){
 assert.ok(parkInside(x,z),'canopy centre outside source park polygon')
 assert.ok(Math.hypot(x,z)>505.9,'new canopy duplicates pilot extent')
 assert.ok(h>=3&&h<255&&r>0&&r<4)
}
let [roads]=read('kolar.json');init(roads)
for(const view of [parkRoadView,schoolRoadView]){
 assert.ok(nearby(view).some(s=>s.name==='Antaragange Road'&&gap(view,s)<.24),'view must stay on actual road')
 assert.ok(sites.some(s=>s[1]===view))
}
assert.ok(schoolContextIds.size===3)
assert.ok(!parkInside(...schoolPoint),'school point distinct from the park')
assert.ok(parkBenches.length>0)
const scene=new T.Scene(),group=parkLandmark(scene)
assert.ok(scene.children.includes(group))
assert.ok(group.children.length>=6)
for(const m of group.children){
 assert.ok(m.geometry.attributes.position.count>0)
 const arr=m.geometry.attributes.position.array
 assert.ok(arr.every(Number.isFinite))
}
// Static model objects all remain in/at the mapped park, and colliders for
// the visual benches are registered. The public road remains free of these.
const calls=[]
parkCollisions(parkRoadView,{box:(...b)=>calls.push(b)})
assert.equal(calls.length,parkBenches.length)
for(const [x,,z,w,,l,r] of calls){
 assert.ok(parkInside(x,z))
 assert.ok(nearby([x,z]).every(s=>gap([x,z],s)>s.w/2+Math.hypot(w,l)/2))
}
console.log('Kuvempu Park:',samples.length,'non-overlapping historical canopy samples;',group.children.length,'merged meshes;',calls.length,'approximate path-side stone benches; mapped public road viewpoints OK.')
