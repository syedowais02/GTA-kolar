import fs from 'node:fs'
import assert from 'node:assert/strict'
import {heritageLandmark,templeBodyPlan,templeWallSpans,heritageCollisions,heritageReserved,heritageEntries} from '../src/heritage-temples.js'
import {init,nearby,gap} from '../src/roads.js'
import {inGround} from '../src/civic-grounds.js'
import {grade} from '../src/antaragange.js'
import {createCollisionIndex} from '../src/clearance.js'
const read=p=>JSON.parse(fs.readFileSync('public/'+p)),l=read('landmarks/heritage-temples.json'),roads=read('kolar.json')[0],places=read('places.json');init(roads)
assert.equal(l.context.length,34)
assert.ok(l.replaceOuter.includes(144))
assert.deepEqual(l.someshwara.ring,places['496076075'][1].slice(0,-1))
assert.deepEqual(l.kolaramma.ring,places['868202181'][1].slice(0,-1))
for(const key of ['someshwara','kolaramma']){
 const layout=l[key];assert.ok(heritageReserved(...layout.gate,l))
 for(const b of templeBodyPlan(l,key))for(const p of b.ring){assert.ok(inGround(p,layout.ring));assert.ok(nearby(p).every(s=>gap(p,s)>s.w/2+.6))}
 assert.ok(templeWallSpans(l,key).length>90)
 for(const high of [false,true]){
  const g=heritageLandmark(l,key,{high}).children[0].geometry
  const tri=g.attributes.position.count/3
  assert.ok(tri>1000&&tri<(high?140000:65000));assert.ok(g.attributes.position.array.every(Number.isFinite))
  g.dispose();console.log(key,high?'high':'phone',tri,'triangles')
 }
}
assert.equal(heritageEntries(l).length,2)
const c=createCollisionIndex();heritageCollisions([1300,-630],c,l);let n=0
for(const r of roads)for(let i=1;i<r[1].length;i++){
 const [a,b]=[r[1][i-1],r[1][i]],d=Math.hypot(b[0]-a[0],b[1]-a[1]);if(d===0||[a,b].every(p=>Math.hypot(p[0]-1300,p[1]+630)>190))continue
 const s=Math.ceil(d/.5)
 for(let k=0;k<=s;k++)for(const t of [-.24,0,.24]){
  const p=[a[0]+(b[0]-a[0])*k/s-(b[1]-a[1])/d*r[2]*t,a[1]+(b[1]-a[1])*k/s+(b[0]-a[0])/d*r[2]*t]
  assert.ok(!c.blocked(p,grade(...p),true),r[4]+': '+p);n++
 }
}
console.log(n,'mapped-road collision samples clear.')
