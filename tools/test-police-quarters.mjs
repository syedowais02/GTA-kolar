import fs from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {init,nearby,gap,dist} from '../src/roads.js'
import {quartersLandmark,quartersBoundaryPlan,quartersSceneryPlan,quartersCollisions,quartersBuildings,quartersEntries} from '../src/barline-quarters.js'
import {createCollisionIndex} from '../src/clearance.js'
import {grade} from '../src/antaragange.js'
const [roads]=JSON.parse(fs.readFileSync('public/kolar.json'));init(roads)
const layout=JSON.parse(fs.readFileSync('public/landmarks/police-quarters.json'))
assert.equal(layout.blocks.filter(b=>b.kind==='hall').length,1)
assert.equal(layout.sourceIds.length,26)
assert.ok(layout.blocks.length>=10)
assert.ok(layout.sourceIds.every(id=>layout.sources[id]?.originalRing?.length>=3))
for(const [id,h,[r]] of quartersBuildings(layout)){
 assert.ok(h>=6&&h<11&&r.length>=3,id)
 for(const p of r)assert.ok(nearby(p).every(s=>gap(p,s)>s.w*.5+.32),id+' conflicts with a mapped road')
}
const plan=quartersSceneryPlan(layout)
assert.ok(plan.walls.some(w=>w.rear));assert.ok(plan.walls.length>24&&plan.trees.length>6&&plan.cars.length>0)
let vertices=0,draws=0,lowVertices=0,min=Infinity
for(const high of [true,false]){
 const g=quartersLandmark(layout,{high});g.updateMatrixWorld(true)
 let n=0,d=0
 g.traverse(o=>{if(!o.isMesh)return;d++;const a=o.geometry.attributes.position,v=new T.Vector3()
  for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);assert.ok(Number.isFinite(v.x)&&Number.isFinite(v.y)&&Number.isFinite(v.z));n++}
 })
 if(high){vertices=n;draws=d}else lowVertices=n
 assert.ok(n<180000&&d<=3,'mesh/draw budget exceeded')
}
assert.ok(lowVertices<vertices)
assert.equal(quartersEntries(layout).length,1)
const c=createCollisionIndex();quartersCollisions([900,-876],c,layout)
for(const {a,b} of quartersBoundaryPlan(layout)){
 const p=[(a[0]+b[0])/2,(a[1]+b[1])/2];assert.ok(c.blocked(p,grade(...p),false))
}
let samples=0
for(const s of nearby([910,-903],3)){
 for(let d=0;d<=s.length;d+=.7){
  const f=d/s.length,p=[s.a[0]+(s.b[0]-s.a[0])*f,s.a[1]+(s.b[1]-s.a[1])*f]
  if(dist(p,[900,-875])>160)continue
  assert.ok(!c.blocked(p,grade(...p),true),'new quarter collisions block mapped lane '+s.id+' '+p);samples++
 }
}
assert.ok(samples>200)
console.log('Barline housing + wedding hall:',layout.blocks.length,'exterior groups,',plan.walls.length,'wall spans,',plan.trees.length,'illustrative trees,',plan.cars.length,'parked scenery cars,',vertices,'high /',lowVertices,'low vertices,',draws,'merged mesh draws,',samples,'clear mapped-road checks.')
