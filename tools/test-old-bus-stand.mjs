import fs from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {init,nearby,gap,dist,mix} from '../src/roads.js'
import {grade} from '../src/antaragange.js'
import {oldStandLandmark,oldStandCollisions,oldStandEntries,oldStandCanopyClear,oldStandReserved,oldStandBuildings} from '../src/old-bus-stand.js'
import {createCollisionIndex} from '../src/clearance.js'
const roads=JSON.parse(fs.readFileSync('public/kolar.json'))[0],d=JSON.parse(fs.readFileSync('public/landmarks/old-bus-stand.json'));init(roads)
assert.ok(dist(d.pin,[1022.6,-822.86])<.05&&d.pin[0]>900)
assert.deepEqual(d.roadIds,['792421584','792519533','792519534'])
assert.equal(d.slots.filter(x=>x.kind==='bus').length,7)
assert.equal(d.slots.filter(x=>x.kind==='stall').length,15)
assert.ok(d.context.length===13&&d.shelter.source.evidence==='AI_detected')
assert.ok(oldStandReserved(...d.pin,d)&&!oldStandCanopyClear(d)(d.pin))
assert.equal(oldStandBuildings(d)[0][0],d.shelter.sourceId)
assert.ok(!oldStandReserved(1074,-820,d)&&oldStandCanopyClear(d)([1074,-820]))
const safe=(p,pad=.03)=>nearby(p).every(s=>gap(p,s)>s.w/2+pad)
for(const [id,h,[r]] of d.context)assert.ok(r.every(p=>safe(p,.15)),id)
function tris(high){
 const g=oldStandLandmark(d,{high});let n=0,vertices=0,draws=0
 g.traverse(o=>{if(!o.isMesh)return;draws++;const p=o.geometry.attributes.position
  n+=(o.geometry.index?.count??p.count)/3
  for(let i=0;i<p.count;i++){const q=[p.getX(i),p.getZ(i)];assert.ok(q.every(Number.isFinite)&&Number.isFinite(p.getY(i))&&safe(q),o.name+' '+q);vertices++}
 })
 return {n,vertices,draws}
}
const high=tris(true),phone=tris(false);assert.ok(high.n<86000&&phone.n<45000&&phone.n<high.n&&high.draws<=5,JSON.stringify({high,phone}))
const ci=createCollisionIndex();oldStandCollisions(d.pin,ci,d)
for(const s of d.slots){
 assert.ok(s.ring.every(p=>safe(p,.20)&&oldStandReserved(...p,d)))
 assert.ok(ci.blocked(s.p,grade(...s.p),false),'slot collision follows rendered scenery')
}
let lanes=0
for(const r of roads.filter(r=>d.roadIds.includes(r[4]))){
 for(let i=1;i<r[1].length;i++){
  const a=r[1][i-1],b=r[1][i],count=Math.ceil(dist(a,b)/.5)
  for(let j=0;j<=count;j++){const q=mix(a,b,j/count);if(dist(d.pin,q)>134)continue;assert.ok(!ci.blocked(q,grade(...q),true),'road obstruction '+q);lanes++}
 }
}
// Central representative bus manoeuvring apron remains clear between
// stationary private vehicles and stalls. It is not a claimed transit route.
for(let x=994;x<=1064;x+=.5){const p=[x,-807.1];assert.ok(!ci.blocked(p,grade(...p),false),'internal aisle blocked '+p)}
const e=oldStandEntries(d,{high:false});assert.ok(e[0].bounds.every(Number.isFinite)&&e[0].loadRadius===180)
console.log('Old bus stand:',d.context.length,'accepted context roof records;',d.slots.length,'scenery slots;',high.n,'triangles high /',phone.n,'phone,',high.draws,'draws,',lanes,'public lane checks and clear internal apron')
