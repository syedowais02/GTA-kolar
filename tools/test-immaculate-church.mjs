import fs from 'node:fs'
import assert from 'node:assert/strict'
import {init,nearby,gap,dist} from '../src/roads.js'
import {immaculateLandmark,immaculateBuildings,immaculateCollisions,immaculateWallPlan,immaculateEntries,immaculateReserved} from '../src/immaculate-church.js'
const layout=JSON.parse(fs.readFileSync('public/landmarks/immaculate-church.json')), [roads]=JSON.parse(fs.readFileSync('public/kolar.json'))
init(roads)
assert.equal(layout.sourceId,'overture:c240521b-e3bf-4bbc-b28f-1b3a0baa77e1')
assert.equal(immaculateBuildings(layout).length,1)
assert(immaculateReserved(...layout.pin,layout))
assert.equal(immaculateEntries(layout).length,1)
const point=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
let checks=0
for(const [a,b] of [...layout.ring.map((a,i)=>[a,layout.ring[(i+1)%layout.ring.length]]),...immaculateWallPlan().map(w=>[w.a,w.b])]){
 for(let j=0;j<=Math.ceil(dist(a,b)*6);j++){const p=point(a,b,j/Math.ceil(dist(a,b)*6));for(const s of nearby(p)){assert(gap(p,s)>s.w/2+.20,'public road overlap');checks++}}
}
const verts=[]
for(const high of [true,false]){
 const g=immaculateLandmark(layout,{high})
 assert.equal(g.children.length,1,'merged draw')
 const m=g.children[0];assert(m.isMesh);assert(m.geometry.attributes.position.array.every(Number.isFinite))
 const v=m.geometry.attributes.position.count;assert(v<55000);verts.push(v)
}
let walls=0,outlines=0
immaculateCollisions(layout.pin,{outline:()=>outlines++,box:()=>walls++},layout)
assert.equal(outlines,1);assert(walls>0)
console.log('Church:',verts.map(v=>v/3),'triangles high/low, 1 merged draw;',walls,'wall spans;',checks,'road clearances')
