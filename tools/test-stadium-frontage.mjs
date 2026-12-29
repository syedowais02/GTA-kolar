import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as T from 'three'
import {stadiumFrontageLot,stadiumContextLot,stadiumContextBuildings} from '../src/stadium-frontage.js'
import {street} from '../src/street.js'
import {districts} from '../src/city.js'
import {prepare,inside} from '../src/places.js'
import {init} from '../src/roads.js'
const read=name=>JSON.parse(fs.readFileSync('public/'+name))
const [roads]=read('kolar.json'),[areas]=read('city.json')
init(roads)
// Run the actual street renderer with a minimal canvas stand-in: its generated
// box callback is the same path that registers dynamic collision shapes.
const context=new Proxy({createLinearGradient:()=>({addColorStop(){}})}, {get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)})
globalThis.document={
 createElement:()=>({getContext:()=>context}),
 getElementById:()=>({checked:true})
}
const scene=new T.Scene(),data=read('places.json'),lines=prepare(data)
const bytes=fs.readFileSync('public/lots.bin'),lots=new Int16Array(bytes.buffer,bytes.byteOffset,bytes.length/2)
const boxes=[]
const draw=street(scene,lots,(...b)=>boxes.push(b),lines,[],districts(scene,areas),()=>false)
for(const p of [[-416,-544],[-352,-480],[-480,-608]])draw(p)
const house=([x,y,z,w,h,l])=>w===9&&l===7&&h>=3.8
const houses=boxes.filter(house)
assert.ok(houses.length>0,'nearby residential blocks should remain')
assert.ok(houses.every(([x,,z])=>!stadiumFrontageLot(x,z)&&!stadiumContextLot(x,z)),'generated house intersects the corrected frontage')
const points=Array.from({length:lots.length/3},(_,i)=>[lots[3*i]/5,lots[3*i+1]/5,lots[3*i],lots[3*i+1]])
const footprint=read('landmarks/stadium-layout.json').boundary
const corrected=points.filter(([x,z,u,v])=>Math.hypot(x,z)>=506&&!inside(x,z,footprint)&&Math.abs(17*u+31*v)%6!==0&&stadiumFrontageLot(x,z))
assert.ok(corrected.length>=8,'expected candidate houses on the verified-facing strips')
assert.ok(houses.some(([x,,z])=>!stadiumContextLot(x,z)),'unrelated generated districts should remain')
assert.ok(!stadiumFrontageLot(-400,-635),'opposite roadside lot retained')
assert.ok(!stadiumFrontageLot(-245,-500),'separate east-side neighborhood retained')
assert.ok(stadiumFrontageLot(-485,-591.2),'north frontage clearance')
assert.ok(stadiumFrontageLot(-297.6,-461.4),'east frontage clearance')
const district=read('landmarks/stadium-context.json'),rendered=stadiumContextBuildings(district)
assert.ok(rendered.length>100,'bounded district must contain real source geometry')
assert.ok(district.review.length>0,'uncertain records must remain available for review')
assert.equal(new Set(rendered.map(b=>b[0])).size,rendered.length)
assert.ok(rendered.every(([id,h,rings])=>id.startsWith('overture:')||id.startsWith('osm:')))
assert.ok(rendered.every(([id,h,rings])=>Number.isFinite(h)&&h>0&&rings[0].length>=4))
assert.ok(district.buildings.every(b=>b.license==='ODbL-1.0'&&b.sources.length&&b.display_status==='render'))
assert.ok(district.review.every(b=>!rendered.some(([id])=>id===b.id)))
assert.ok(stadiumContextLot(-580,-510),'stadium-side rail corridor must not generate houses')
assert.ok(stadiumContextLot(-480,-580),'north frontage must use source geometry only')
assert.ok(!stadiumContextLot(-720,-740),'surrounding neighborhoods remain enabled')
console.log('Source-driven district:', rendered.length,'source footprints,',district.review.length,'review-only; no fallback lots in game.')
console.log('Stadium frontage:',corrected.length,'synthetic house candidates excluded;',houses.length,'other rendered house instances retained.')

// Exercise the actual shared collision layer against the source-based
// district, not just the synthetic lot predicate. The existing mapped
// Antaragange route and railway underpass must remain passable.
const {obstacles,blocked,scenery}=await import('../src/clearance.js')
const {nearby,gap}=await import('../src/roads.js')
obstacles(rendered,[],[])
scenery.clear()
for(const s of nearby([-460,-594],4)){
 if(!['792828022','792828021','795921000','40006691'].includes(s.id))continue
 for(let t=0;t<=s.length;t+=.5){
  const p=s.a.map((v,i)=>v+(s.b[i]-v)*t/s.length)
  assert.ok(!blocked(p,0,true),'Source roof collider blocks Antaragange road '+s.id+' at '+p)
 }
}
console.log('Source roof colliders leave the mapped Antaragange carriageway clear.')
