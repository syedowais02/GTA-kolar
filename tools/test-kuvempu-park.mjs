import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as T from 'three'
import {parkLandmark,parkCollisions,parkBoundary,parkInside,parkRoadView,schoolPoint,schoolRoadView,schoolContextIds,parkBenches,parkFencePanels} from '../src/kuvempu-park.js'
import {sites} from '../src/places.js'
import {dist,gap,mix,init,nearby} from '../src/roads.js'
import {grade} from '../src/antaragange.js'
import {scenery,blocked} from '../src/clearance.js'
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
assert.ok(group.children.length>=10)
for(const m of group.children){
 assert.ok(m.geometry.attributes.position.count>0)
 const arr=m.geometry.attributes.position.array
 assert.ok(arr.every(Number.isFinite))
}
// Static model objects all remain in/at the mapped park, and colliders for
// the visual benches are registered. The public road remains free of these.
const calls=[]
parkCollisions(parkRoadView,{box:(...b)=>calls.push(b)})
const panels=parkFencePanels()
assert.equal(calls.length,parkBenches.length+panels.length)
assert.ok(panels.reduce((a,b)=>a+b.l,0)>420,'substantial low wall/fence coverage')
assert.ok(panels.filter(p=>p.edge===1).reduce((a,b)=>a+b.l,0)>155,'main road frontage visibly enclosed')
for(const {a,b,l} of panels){
 assert.ok(l<=2.3)
 for(let k=0;k<=8;k++){
  const p=mix(a,b,k/8)
  assert.ok(nearby(p).every(r=>gap(p,r)>r.w/2+1.25),'park fence crosses driveable road')
 }
}
// Preserve the two existing pedestrian connections at plot boundary.
for(const p of [[-140.5104,-521.7602],[7.35,-471.3636]])
 assert.ok(panels.every(q=>gap(p,{a:q.a,b:q.b,length:q.l})>1.0),'boundary fence closes mapped footpath')
const ground=group.children.find(m=>m.name==='Kuvempu Park ground').geometry.attributes.position
for(let i=0;i<ground.count;i++)assert.ok(Math.abs(ground.getY(i)-grade(ground.getX(i),ground.getZ(i))+.006)<1e-4)

for(const [x,,z,w,,l,r] of calls){
 assert.ok(parkInside(x,z))
 assert.ok(nearby([x,z]).every(s=>gap([x,z],s)>s.w/2+Math.hypot(w,l)/2))
}
// Register the real game's collision boxes; test public roads at the centre
// and both outer lane positions throughout the park-adjacent area.
scenery.clear();parkCollisions(parkRoadView,scenery)
let roadChecks=0
for(const s of nearby(parkViewPoint(),4)){
 const n=Math.ceil(s.length/.6)
 for(let j=0;j<=n;j++){
  const p=mix(s.a,s.b,j/n)
  if(p[0]<-170||p[0]>45||p[1]<-550||p[1]>-405)continue
  for(const d of [0,-s.w/2+.65,s.w/2-.65]){
   const q=[p[0]+Math.cos(s.angle)*d,p[1]-Math.sin(s.angle)*d]
   assert.ok(!blocked(q,grade(...q),true),'park collider blocks mapped public lane '+s.id)
   roadChecks++
  }
 }
}
function parkViewPoint(){return [-91,-480]}
assert.ok(roadChecks>100)
console.log('Kuvempu Park:',samples.length,'non-overlapping historical canopy samples;',group.children.length,'merged meshes;',panels.length,'fence panels;',parkBenches.length,'bench colliders;',roadChecks,'mapped public-lane collision checks passed.')
