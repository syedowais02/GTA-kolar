import fs from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {init,nearby,gap,dist} from '../src/roads.js'
import {bmsLandmark,bmsBuildings,bmsReserved,bmsCanopyClear,bmsEntries,bmsCollisions} from '../src/bms-school.js'
import {createCollisionIndex} from '../src/clearance.js'
import {grade} from '../src/antaragange.js'
const [roads]=JSON.parse(fs.readFileSync('public/kolar.json'));init(roads)
const l=JSON.parse(fs.readFileSync('public/landmarks/bms-school.json'))
assert.deepEqual(l.blocks.map(b=>[b.kind,b.floors]),[['old',2],['new',4]])
const roofs=bmsBuildings(l).concat(l.context)
assert.equal(new Set(roofs.map(b=>b[0])).size,roofs.length)
assert.ok(l.context.length>=9)
let edgeChecks=0
for(const [id,h,[ring]] of roofs){
 assert.ok(l.sources[id]?.sourceClass==='accepted'&&l.sources[id].retainedFraction>=.80)
 assert.ok(h>=2.5&&h<=15)
 for(let i=0;i<ring.length;i++){
  const p=ring[i],q=ring[(i+1)%ring.length],n=Math.ceil(dist(p,q)/.5)
  for(let j=0;j<=n;j++){const t=j/n,r=p.map((v,k)=>v+(q[k]-v)*t)
   assert.ok(nearby(r).every(s=>gap(r,s)>s.w/2+.45),id+' lane conflict '+r);edgeChecks++
  }
 }
}
const center=r=>r.reduce((a,p)=>a.map((v,i)=>v+p[i]/r.length),[0,0])
assert.ok(bmsReserved(...center(l.ground),l))
assert.ok(!bmsCanopyClear(l)(center(l.ground)))
for(const r of l.verges)for(const p of r)assert.ok(nearby(p).every(s=>gap(p,s)>s.w/2+.10),'verge overlaps lane')
assert.equal(bmsEntries(l).length,1)
const c=createCollisionIndex();bmsCollisions(l.pin,c,l)
let checks=0
for(const s of nearby(l.pin,3))for(let d=0;d<=s.length;d+=.7){
 const f=d/s.length,p=s.a.map((v,i)=>v+(s.b[i]-v)*f)
 if(dist(p,l.pin)>90)continue
 assert.ok(!c.blocked(p,grade(...p),true),'school collides with road '+s.id);checks++
}
assert.ok(checks>100)
let hi=0,lo=0
for(const high of [true,false]){
 const g=bmsLandmark(l,{high});let vertices=0,draws=0;g.updateMatrixWorld(true)
 g.traverse(o=>{if(!o.isMesh)return;draws++;const a=o.geometry.attributes.position
 for(let i=0;i<a.count;i++)assert.ok([a.getX(i),a.getY(i),a.getZ(i)].every(Number.isFinite))
 vertices+=a.count})
 assert.ok(vertices<60000&&draws<=3)
 if(high)hi=vertices;else lo=vertices
}
assert.ok(lo<hi)
console.log('BMS:',roofs.length,'source roofs,',l.verges.length,'off-road verge patches,',edgeChecks,'roof clearance checks,',checks,'clear public-road samples,',hi,'high /',lo,'low vertices.')
