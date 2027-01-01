import fs from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {init,nearby,gap,dist} from '../src/roads.js'
import {grade} from '../src/antaragange.js'
import {marketEntries,burialGroundReserved,marketCollisions,burialGroundLandmark} from '../src/market-corridor.js'
import {createCollisionIndex} from '../src/clearance.js'
const load=p=>JSON.parse(fs.readFileSync('public/'+p))
const roads=load('kolar.json')[0],layout=load('landmarks/market-corridor.json'),r=layout.burialGround
init(roads)
assert.ok(r.source.area_m2>10000)
assert.equal(r.holes.length,1)
assert.ok(r.canopy.length>100&&r.graves.length>200&&r.edgeSegments.length>50)
assert.ok(burialGroundReserved(...r.center,r))
const center=r.holes[0].reduce((p,q)=>[p[0]+q[0]/r.holes[0].length,p[1]+q[1]/r.holes[0].length],[0,0])
assert.ok(!burialGroundReserved(...center,r),'roof exclusion preserved')
const clear=(q,pad=0)=>nearby(q).every(s=>gap(q,s)>=s.w/2+pad)
for(const p of r.graves){assert.ok(clear(p,1.6));assert.ok(burialGroundReserved(...p,r))}
const entries=marketEntries(new T.Scene(),layout),entry=entries.find(e=>e.key==='riti-burial-ground')
for(const p of r.ring){assert.ok(p[0]>=entry.bounds[0]&&p[0]<=entry.bounds[1]&&p[1]>=entry.bounds[2]&&p[1]<=entry.bounds[3])}
const obj=burialGroundLandmark(new T.Scene(),r)
let tri=0,n=0,edges=0
for(const o of obj.children){
 const p=o.geometry.attributes.position;tri+=p.count/3
 if(o.name.includes('shoulder'))edges+=p.count/3
 for(let i=0;i<p.count;i++){
  const q=[p.getX(i),p.getZ(i)]
  assert.ok([...q,p.getY(i)].every(Number.isFinite)&&clear(q,-.01),o.name)
  n++
 }
}
assert.ok(tri<35000&&edges>1000)
const c=createCollisionIndex();let checks=0
for(const road of roads.filter(r=>['792185986','792127904','792127905','792961353'].includes(r[4]))){
 for(let i=0;i<road[1].length-1;i++){const a=road[1][i],b=road[1][i+1],count=Math.ceil(dist(a,b)/.65)
  for(let j=0;j<=count;j++){const q=[a[0]+(b[0]-a[0])*j/count,a[1]+(b[1]-a[1])*j/count];if(dist(q,r.center)>160)continue
   c.clear();marketCollisions(q,layout,c);assert.ok(!c.blocked(q,grade(...q),true),JSON.stringify(q));checks++
  }
 }
}
console.log('Burial scene:',r.source.area_m2,'m² illustrative source-clear extent,',r.canopy.length,'historic canopy samples,',r.graves.length,'representative grave surrounds,',r.edgeSegments.length,'edge segments;',tri,'triangles,',n,'finite positions and',checks,'lane clearance samples')
