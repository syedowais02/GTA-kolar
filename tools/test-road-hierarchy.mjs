import fs from 'node:fs'
import assert from 'node:assert/strict'
import {roadClass,pavedWidth,roadPalette} from '../src/road-hierarchy.js'
import {buildRoadSurface} from '../src/road-surface.js'
import {init,nearby,gap,mix} from '../src/roads.js'
const [data]=JSON.parse(fs.readFileSync('public/kolar.json')),layout=JSON.parse(fs.readFileSync('public/landmarks/market-corridor.json'))
const roads=data.map(([type,pts,w,source,id,name,oneway])=>({type,pts,w,source,id,name,oneway}));const baseline=JSON.stringify(data)
let changed=0,major=0,minor=0
for(const s of roads){
 const w=pavedWidth(s);assert.ok(w>0&&Number.isFinite(w));if(s.source!=='estimate')assert.equal(w,s.w,'source measured width must remain unchanged')
 if(w!==s.w){
  changed++
  if(w>s.w){major++;assert.ok((w-s.w)/2<=.39,'inside the old shoulder envelope')}
  else {minor++;assert.ok(w>=2.65,'inner lane remains driveable')}
 }
}
assert.equal(JSON.stringify(data),baseline,'source road geometry and width must be immutable')
const mb=roads.find(s=>s.id==='133159111'),riti=roads.find(s=>s.id==='792127904'),side=roads.find(s=>s.id==='792526078'),h=roads.find(s=>s.id==='72102109')
assert.equal(roadClass(mb),'arterial');assert.equal(roadClass(h),'collector');assert.equal(roadClass(riti),'local');assert.equal(roadClass(side),'service')
assert.ok(pavedWidth(mb)>mb.w&&pavedWidth(riti)<riti.w&&pavedWidth(side)<side.w)
assert.ok(pavedWidth(mb)*2>pavedWidth(riti)*2.8,'two separate carriageways are visually wider than residential')
assert.ok(roadPalette(mb)[2]<roadPalette(h)[2]&&roadPalette(h)[2]<roadPalette(riti)[2])
// Width must be visible in the actual retained geometry, not merely a map style.
for(const road of [mb,riti,h,side]){
 const seg={...road,a:[100,-100],b:[100,-130],length:30}
 const g=buildRoadSurface([seg]).asphalt,pos=g.attributes.position;let lo=Infinity,hi=-Infinity
 for(let i=0;i<pos.count;i++){lo=Math.min(lo,pos.getX(i));hi=Math.max(hi,pos.getX(i))}
 assert.ok(Math.abs(hi-lo-pavedWidth(seg))<.005,road.id+' actual ribbon width')
}
// Retain separation between the approved market median and the narrowed/
// widened paved ribbons, not just between the original navigation widths.
init(data);let checks=0
for(const [a,b] of layout.medianPieces)for(const p of [a,mix(a,b,.5),b])for(const s of nearby(p)){
 const d=gap(p,s);if(d<12){assert.ok(d>=pavedWidth(s)/2-.025,'road triangle reaches divider center '+s.id);checks++}
}
console.log('Road hierarchy:',changed,'estimated visual widths refined; widened',major,'narrowed',minor,';',checks,'paired-road median samples; source data untouched')
