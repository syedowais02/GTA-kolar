import fs from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {init,nearby,gap,dist} from '../src/roads.js'
import {grade} from '../src/antaragange.js'
import {marketEntries,burialGroundReserved} from '../src/market-corridor.js'
import {createCollisionIndex} from '../src/clearance.js'
const load=p=>JSON.parse(fs.readFileSync('public/'+p))
const layout=load('landmarks/market-corridor.json'),[roads]=load('kolar.json')
const rear=layout.jawaRearContext,jawa=layout.fronts.find(f=>f.signature==='jawa')
assert.equal(rear.frontBuilding,jawa.building)
assert.ok(rear.status.includes('NOT surveyed')&&rear.sections.length===2&&rear.depthBehindSourceM>30)
assert.equal(jawa.apronDepth,6.8);assert.ok(jawa.roofBillboard?.heightM>2)
const ids=new Set(rear.sections.map(s=>s.id)),records=layout.buildings.filter(b=>ids.has(b[0]))
assert.equal(records.length,2)
assert.ok(records.every(b=>layout.sources[b[0]].height_status==='illustrative'&&b[0].startsWith('provisional:')))
assert.ok(layout.fronts.every(f=>!ids.has(f.building))&&layout.named.every(f=>!ids.has(f.building)))
init(roads)
const minClear=p=>Math.min(...nearby(p).map(s=>gap(p,s)-s.w/2))
const c=createCollisionIndex();let checked=0
for(const [id,h,[ring]] of records){
 c.outline(ring)
 for(let j=0;j<ring.length;j++){
  const a=ring[j],b=ring[(j+1)%ring.length],steps=Math.ceil(dist(a,b)*3)
  for(let i=0;i<=steps;i++){
   const t=i/steps,p=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
   assert.ok(minClear(p)>1.5,id+' road edge conflict')
   assert.ok(!burialGroundReserved(...p,layout.burialGround),id+' cemetery conflict');checked++
  }
 }
}
const rb=records[0][2][0],old=layout.buildings.find(b=>b[0]===jawa.building)[2][0]
assert.equal(rb.filter(a=>old.some(b=>dist(a,b)<.01)).length,2,'extension detached from front')
assert.ok(c.blocked([465.2,-951.35],grade(465.2,-951.35),false),'rear body has no contact geometry')
for(const road of roads.filter(r=>['792127904','792526078','792185986'].includes(r[4])))for(let j=1;j<road[1].length;j++){
 const [a,b]=[road[1][j-1],road[1][j]],steps=Math.ceil(dist(a,b)/.5)
 for(let i=0;i<=steps;i++){
  const t=i/steps,p=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
  assert.ok(!c.blocked(p,grade(...p),true),'rear outline blocks mapped road')
 }
}
const e=marketEntries(new T.Scene(),layout).find(e=>e.key==='market-signature-jawa')
const scene=e.build(),g=scene.getObjectByName('Approximate rear roof context · ownership unverified')
assert.ok(g?.isGroup);assert.ok(scene.getObjectByName('Jawa rooftop hoarding · resident-confirmed, approximate artwork')?.isMesh)
scene.updateMatrixWorld(true)
let vertices=0,minimum=Infinity
g.traverse(o=>{
 if(!o.isMesh)return
 const a=o.geometry.attributes.position,p=new T.Vector3()
 for(let j=0;j<a.count;j++){
  p.fromBufferAttribute(a,j).applyMatrix4(o.matrixWorld)
  assert.ok(p.toArray().every(Number.isFinite));minimum=Math.min(minimum,minClear([p.x,p.z]));vertices++
 }
})
assert.ok(vertices>100&&vertices<1300&&minimum>1.5)
console.log('Jawa rear context: two provisional rear roofs; '+checked+' perimeter samples, '+vertices+' vertices, min mesh road clearance '+minimum.toFixed(2)+'m; gate/billboard and named frontage retained.')
