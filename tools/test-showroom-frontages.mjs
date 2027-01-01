import fs from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {init,nearby,gap} from '../src/roads.js'
import {buildSignatureShowroom} from '../src/market-landmark-enhancements.js'
import {grade} from '../src/antaragange.js'
const load=p=>JSON.parse(fs.readFileSync('public/'+p))
const [roads]=load('kolar.json');init(roads)
const layout=load('landmarks/market-corridor.json')
const riti=layout.fronts.find(f=>f.signature==='riti'),jawa=layout.fronts.find(f=>f.signature==='jawa')
const ritiRoof=layout.buildings.find(b=>b[0]===riti.building),source=layout.sources[riti.building]
assert.ok(source.originalRing&&source.priorRenderRing&&source.front_extension_estimate_m===12)
assert.ok(Math.abs(riti.p[1]+895.58)<.05&&riti.apronDepth===3.1)
const main=nearby(riti.p).filter(r=>r.id==='133159111'),setback=Math.min(...main.map(r=>gap(riti.p,r)-r.w/2))
assert.ok(setback>2&&setback<4.5,'Riti frontage still too remote or intersects road')
assert.ok(jawa.apronDepth===6.8&&layout.showroomFrontageRevision.jawaGatePhotoMonth==='2025-03')
assert.ok(jawa.roofBillboard.heightM>=2&&jawa.roofBillboard.widthFraction>.9)
for(const p of ritiRoof[2][0])assert.ok(nearby(p).every(s=>gap(p,s)>s.w/2+.3))
let vertices=0,min=Infinity
for(const f of [riti,jawa]){
 const g=buildSignatureShowroom(f,layout);g.updateMatrixWorld(true)
 if(f.signature==='jawa'){const sign=g.getObjectByName('Jawa rooftop hoarding · resident-confirmed, approximate artwork');assert.ok(sign?.isMesh);assert.ok(sign.position.y>f.roofHeight+1)}
 g.traverse(o=>{if(!o.isMesh)return;const a=o.geometry.attributes.position,v=new T.Vector3()
  for(let i=0;i<a.count;i++){
   v.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld)
   assert.ok(Number.isFinite(v.x)&&Number.isFinite(v.y)&&Number.isFinite(v.z))
   const p=[v.x,v.z]
   for(const s of nearby(p))min=Math.min(min,gap(p,s)-s.w/2)
   vertices++
  }
 })
}
assert.ok(min>.03,'showroom gate/banner/apron overlaps a mapped lane: '+min)
console.log('Riti/Jawa: shallow frontage setback '+setback.toFixed(2)+'m from mapped lane edge; retained source ring, short gated apron, '+vertices+' mesh vertices, minimum road clearance '+min.toFixed(2)+'m.')
