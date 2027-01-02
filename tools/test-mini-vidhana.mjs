import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as T from 'three'
import {init,nearby,dist,gap} from '../src/roads.js'
import {miniVidhanaLandmark,miniVidhanaEntries,miniVidhanaReserved,miniVidhanaBuildings,miniVidhanaCollisions} from '../src/mini-vidhana.js'
const [roads]=JSON.parse(fs.readFileSync('public/kolar.json'));init(roads)
const d=JSON.parse(fs.readFileSync('public/landmarks/mini-vidhana.json'))
assert.equal(d.ring.length,4);assert.equal(d.sourceId,d.sourceIds[0]);assert.ok(d.source.height_m)
assert.equal(miniVidhanaBuildings(d)[0][2][0],d.ring)
assert.ok(miniVidhanaReserved(...d.pin,d))
let lo=0,hi=0,checks=0
for(const high of [true,false]){
 const g=miniVidhanaLandmark(d,{high});g.updateMatrixWorld(true)
 let n=0,draws=0
 g.traverse(o=>{if(!o.isMesh)return;draws++;const p=o.geometry.attributes.position,v=new T.Vector3()
 for(let i=0;i<p.count;i++){
  v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld)
  assert.ok(Number.isFinite(v.x)&&Number.isFinite(v.y)&&Number.isFinite(v.z))
  assert.ok(nearby([v.x,v.z]).every(s=>gap([v.x,v.z],s)>s.w/2+.5),'geometry overlaps mapped road');checks++;n++
 }
 })
 assert.equal(draws,2);assert.ok(n<(high?95000:48000), 'mobile mesh budget')
 if(high)hi=n;else lo=n
}
assert.ok(hi>lo)
assert.equal(miniVidhanaEntries(d).length,1);assert.ok(d.grounds.surfaces.length>=5);assert.ok(d.grounds.fallbackClear.every(p=>miniVidhanaReserved(...p,d)))
const got=[];miniVidhanaCollisions(d.pin,{outline:r=>got.push(r)},d)
assert.deepEqual(got,[d.exteriorOutline])
let laneChecks=0
for(const s of nearby(d.pin,3)){
 for(let i=0;i<=s.length;i+=.5){const t=i/s.length,p=s.a.map((a,k)=>a+(s.b[k]-a)*t)
  if(dist(p,d.pin)>100)continue
  assert.ok(!miniVidhanaReserved(...p,d));laneChecks++
 }
}
assert.ok(laneChecks>100)
console.log('Mini Vidhana Soudha',hi,'high /',lo,'phone vertices;',checks,'mesh/road clearance checks;',laneChecks,'clear public-road points; two merged draws each.')
