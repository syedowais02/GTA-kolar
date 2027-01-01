import fs from 'node:fs'
import assert from 'node:assert/strict'
import {init,nearby,gap,dist} from '../src/roads.js'
import {rangaLandmark,rangaBuildings,rangaCollisions,rangaWallPlan,rangaEntries,rangaReserved} from '../src/rangamandira.js'
const layout=JSON.parse(fs.readFileSync('public/landmarks/rangamandira.json')), [roads]=JSON.parse(fs.readFileSync('public/kolar.json'))
init(roads)
assert.equal(rangaBuildings(layout).length,2)
assert(rangaReserved(...layout.actualSiteApprox,layout));assert(!rangaReserved(...layout.listingPin,layout))
assert.equal(rangaEntries(layout).length,1)
const point=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];let checks=0
for(const [a,b] of [...layout.records.flatMap(r=>r.ring.map((a,i)=>[a,r.ring[(i+1)%r.ring.length]])),...rangaWallPlan().map(w=>[w.a,w.b])]){
 for(let j=0;j<=Math.ceil(dist(a,b)*4);j++){const p=point(a,b,j/Math.ceil(dist(a,b)*4));for(const s of nearby(p)){assert(gap(p,s)>s.w/2+.20,'public road overlap');checks++}}
}
const verts=[]
for(const high of [true,false]){
 const g=rangaLandmark(layout,{high});assert.equal(g.children.length,1);const m=g.children[0];assert(m.isMesh);assert(m.geometry.attributes.position.array.every(Number.isFinite));const v=m.geometry.attributes.position.count;assert(v<200000);verts.push(v)
}
let walls=0,outlines=0;rangaCollisions(layout.actualSiteApprox,{outline:()=>outlines++,box:()=>walls++},layout);assert.equal(outlines,2);assert(walls>0)
console.log('Rangamandira:',verts.map(v=>v/3),'triangles high/low, 1 merged draw;',walls,'wall spans;',checks,'road clearances')
