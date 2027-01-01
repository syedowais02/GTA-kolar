import fs from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {init,nearby,gap,dist,route,isVehicleRoad} from '../src/roads.js'
import {grade} from '../src/antaragange.js'
import {marketEntries,burialGroundReserved,marketCollisions,burialGroundLandmark} from '../src/market-corridor.js'
import {createCollisionIndex} from '../src/clearance.js'
import {cemeteryBoundaryPlan,cemeteryBoundaryHeights as H} from '../src/market-burial-enhancements.js'
const load=p=>JSON.parse(fs.readFileSync('public/'+p))
const roads=load('kolar.json')[0],layout=load('landmarks/market-corridor.json'),r=layout.burialGround
init(roads)
assert.ok(r.source.area_m2>12500&&Math.max(...r.ring.map(q=>q[1]))>-930,'cemetery must start at the V-shaped fork')
assert.ok(r.gates.length===3&&r.wallSegments.length>200&&r.utilityJunction)
assert.ok(r.walkway.sourceWayId==='792961353'&&r.walkway.width===1.8)
const sourceSpur=roads.find(a=>a[4]===r.walkway.sourceWayId);assert.deepEqual(r.walkway.sourcePoints,sourceSpur[1]);assert.ok(!isVehicleRoad(sourceSpur));assert.ok(!nearby(r.walkway.points.at(-1),2).some(s=>s.id===sourceSpur[4]));
const routeToPath=route([451.1,-914.1],r.walkway.points.at(-1));assert.ok(!routeToPath.some(p=>p.join()===r.walkway.points.at(-1).join()),'vehicle routing targets internal pedestrian path')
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
let tri=0,n=0,edges=0,maxWallHeight=0,maxGateHeight=0
for(const o of obj.children){
 const p=o.geometry.attributes.position;tri+=p.count/3
 if(o.name.includes('perimeter wall'))edges+=p.count/3
 for(let i=0;i<p.count;i++){
  const q=[p.getX(i),p.getZ(i)]
  assert.ok([...q,p.getY(i)].every(Number.isFinite)&&clear(q,-.01),o.name)
  if(o.name.includes('perimeter wall'))maxWallHeight=Math.max(maxWallHeight,p.getY(i)-grade(...q))
  if(o.name.includes('metal access gates'))maxGateHeight=Math.max(maxGateHeight,p.getY(i)-grade(...q))
  n++
 }
}
assert.ok(tri<35000&&edges>1000,'cemetery mesh budget '+tri)
assert.ok(Math.abs(maxWallHeight-H.pier)<.005&&Math.abs(maxGateHeight-H.gate)<.005,'actual raised wall and access gate geometry')
const plan=cemeteryBoundaryPlan(r),wallPlan=plan.filter(s=>s.kind==='wall')
assert.equal(wallPlan.length,r.wallSegments.length,'preserve every prior boundary segment')
assert.deepEqual(wallPlan.map(({a,b})=>[a,b]),r.wallSegments,'wall centerlines stay unchanged')
assert.ok(wallPlan.every(s=>s.height===2.05&&s.width>=.25),'full-height resident-informed wall')
assert.equal(plan.filter(s=>s.kind==='pier').length,6,'two tall piers per existing entrance')
assert.equal(plan.filter(s=>s.kind==='gate').length,6,'two taller leaves per existing entrance')
const pointLineDistance=(p,a,b)=>{
 const dx=b[0]-a[0],dz=b[1]-a[1],d=dx*dx+dz*dz,t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/d))
 return Math.hypot(p[0]-a[0]-dx*t,p[1]-a[1]-dz*t)
}
for(const gate of r.gates){
 const m=[(gate.a[0]+gate.b[0])/2,(gate.a[1]+gate.b[1])/2]
 assert.ok(plan.every(s=>pointLineDistance(m,s.a,s.b)-s.width/2>=.43),'pedestrian gap remains unobstructed')
}
const wallCollision=createCollisionIndex()
marketCollisions(r.center,layout,wallCollision)
for(const {a,b} of wallPlan){
 const m=[(a[0]+b[0])/2,(a[1]+b[1])/2]
 assert.ok(wallCollision.blocked(m,grade(...m),false),'raised visual wall has matching collision')
}
const c=createCollisionIndex();let checks=0
for(const road of roads.filter(r=>['792185986','792127904','792127905'].includes(r[4]))){
 for(let i=0;i<road[1].length-1;i++){const a=road[1][i],b=road[1][i+1],count=Math.ceil(dist(a,b)/.65)
  for(let j=0;j<=count;j++){const q=[a[0]+(b[0]-a[0])*j/count,a[1]+(b[1]-a[1])*j/count];if(dist(q,r.center)>160)continue
   c.clear();marketCollisions(q,layout,c);assert.ok(!c.blocked(q,grade(...q),true),JSON.stringify(q));checks++
  }
 }
}
for(const gate of r.gates){assert.ok(clear(gate.a,.4)&&clear(gate.b,.4));assert.ok(burialGroundReserved(...gate.center,r))}
assert.ok(burialGroundReserved(...r.utilityJunction.p,r))
const g=r.gates.find(g=>g.id==='walking-path');const m=[(g.a[0]+g.b[0])*.5,(g.a[1]+g.b[1])*.5];c.clear();marketCollisions(m,layout,c);assert.ok(c.blocked(m,grade(...m),false),'pedestrian gate must not admit a vehicle')
console.log('Burial scene:',r.source.area_m2,'m² illustrative source-clear extent,',r.canopy.length,'historic canopy samples,',r.graves.length,'representative grave surrounds,',r.edgeSegments.length,'edge segments;',r.gates.length,'estimated pedestrian gates;',wallPlan.length,'raised wall segments at',H.wall,'m;',tri,'triangles,',n,'finite positions and',checks,'lane clearance samples')
