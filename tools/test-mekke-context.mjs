import fs from 'node:fs'
import assert from 'node:assert/strict'
import {init,nearby,gap,dist} from '../src/roads.js'
import {pavedWidth} from '../src/road-hierarchy.js'
import {mekkeLandmark,mekkePlan,mekkeBuildings,mekkeEntries,mekkeCollisions,mekkeReserved} from '../src/mekke-context.js'
import {createCollisionIndex} from '../src/clearance.js'
import {grade} from '../src/antaragange.js'
const [r]=JSON.parse(fs.readFileSync('public/kolar.json'));init(r)
const l=JSON.parse(fs.readFileSync('public/landmarks/mekke-context.json')),plan=mekkePlan(l)
assert.equal(l.blocks.length,33);assert.ok(plan.frontages.length>10)
assert.equal(new Set(l.sourceIds).size,l.sourceIds.length);assert.ok(l.blocks.every(b=>l.sources[b.id].retainedFraction>=.79))
let checks=0
const onLane=(p,pad=0)=>nearby(p).some(s=>gap(p,s)<Math.max(s.w,pavedWidth(s))/2+pad)
for(const ring of [...l.blocks.map(b=>b.ring),l.island,l.sideIsland])for(const [i,a] of ring.entries()){
 const b=ring[(i+1)%ring.length],n=Math.max(1,Math.ceil(dist(a,b)/.25))
 for(let k=0;k<=n;k++){const p=a.map((x,j)=>x+(b[j]-x)*k/n);assert.ok(!onLane(p,.15),'roof/island road overlap '+p);checks++}
}
for(const [p,pad] of [[plan.booth,1.45],[plan.tree,.55],[plan.signalP,.20]]){assert.ok(mekkeReserved(...p,l));assert.ok(!onLane(p,pad),'roadside prop overlaps '+p)}
const c=createCollisionIndex();mekkeCollisions([1078,-942],c,l)
let lane=0
for(const s of nearby([1078,-942],3)){
 for(let d=0;d<=s.length;d+=.6){const p=s.a.map((v,i)=>v+(s.b[i]-v)*d/s.length);if(dist(p,[1078,-942])>100)continue
 assert.ok(!c.blocked(p,grade(...p),true),'island collision in public lane '+p);lane++}
}
assert.ok(lane>150);assert.ok(l.contextTrees.length>=8);assert.equal(mekkeEntries(l).length,1)
let vs=[]
for(const high of [true,false]){const g=mekkeLandmark(l,{high});let verts=0,draws=0;g.traverse(o=>{if(!o.isMesh)return;draws++;const a=o.geometry.attributes.position;assert.ok(a.array.every(Number.isFinite));verts+=a.count})
 assert.ok(verts<160000&&draws<15);vs.push(verts)}
assert.ok(vs[1]<vs[0])
console.log('Mekke: ',l.blocks.length,'restored roofs,',plan.frontages.length,'anonymous shop fasciae,',l.verges.length,'verges,',checks,'polygon-road checks,',lane,'collision-free lane samples; geometry',vs)
