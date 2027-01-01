import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as T from 'three'
import {init,nearby,gap,dist} from '../src/roads.js'
import {grade} from '../src/antaragange.js'
import {ritiDescentPath} from '../src/east-terrain.js'
import {marketCollisions,marketEntries,talkiesLandmark,talkiesRoad,talkiesCenter} from '../src/market-corridor.js'
import {marketEdgePlan,marketMedianPlan} from '../src/market-streets.js'
import {createCollisionIndex} from '../src/clearance.js'
const load=p=>JSON.parse(fs.readFileSync('public/'+p)),layout=load('landmarks/market-corridor.json'),[roads]=load('kolar.json')
init(roads)
assert.ok(layout.buildings.length>=35&&layout.fronts.length>=70)
assert.equal(new Set(layout.buildings.map(b=>b[0])).size,layout.buildings.length)
assert.ok(layout.named.some(f=>f.name==='CITY MEHFIL'))
assert.ok(layout.theatre.ring.length>=8&&dist(layout.theatre.center,talkiesCenter)<1)
const clear=(p,pad=0)=>nearby(p).every(s=>gap(p,s)>s.w/2+pad)
for(const [id,h,[ring]] of layout.buildings){assert.ok(h>=2&&ring.length>=3);assert.ok(ring.every(p=>clear(p,-.3)),id)}
for(const f of layout.fronts){
 assert.ok(f.width>2&&Number.isFinite(f.yaw)&&f.height>2)
 if(f.projection_clear){const s=Math.sin(f.yaw),c=Math.cos(f.yaw);for(const u of [-f.width*.45,0,f.width*.45])assert.ok(clear([f.p[0]+u*c+s*.8,f.p[1]-u*s+c*.8],.1))}
}
for(const [a,b] of layout.medianPieces)for(const p of [a,b,[(a[0]+b[0])/2,(a[1]+b[1])/2]])assert.ok(clear(p,.2))
const scene=new T.Scene(),theatre=talkiesLandmark(scene,layout.theatre)
assert.ok(theatre.children.length>0)
let triangles=0,largest=0
for(const {build} of marketEntries(scene,layout)){
 let tile=0
 const obj=build();obj.traverse(o=>{if(o.isMesh){const p=o.geometry.attributes.position;assert.ok(p.array.every(Number.isFinite));tile+=(o.geometry.index?.count??p.count)/3}})
 triangles+=tile;largest=Math.max(largest,tile)
}
// Extra detail is streamed, not all resident at once: budget for the
// independently capped 42k street-life meshes and expanded burial scene.
assert.ok(triangles<235000&&largest<35000,`market geometry budget: ${triangles} / ${largest}`)
const edges=marketEdgePlan(layout,layout.buildings)
assert.ok(edges.length>550&&marketMedianPlan(layout.medianPieces).filter(p=>p.light).length>12)
for(const f of edges)for(const p of [f.a,f.b]){
 const last=[p[0]+f.n[0]*(f.offset+.16+f.width),p[1]+f.n[1]*(f.offset+.16+f.width)]
 assert.ok(clear(last,.2))
}
assert.ok(layout.fronts.some(f=>f.signature==='riti')&&layout.fronts.some(f=>f.signature==='jawa'))
assert.ok(layout.burialGround.graves.length>25)
assert.ok(layout.burialGround.graves.every(p=>clear(p,1.6)))
const descent=grade(...ritiDescentPath[0])-grade(...ritiDescentPath[1]);assert.ok(descent>1&&descent<2.1)
for(let i=1;i<=3;i++)assert.ok(grade(...ritiDescentPath[i])<grade(...ritiDescentPath[i-1]))
assert.ok(Math.abs(grade(...ritiDescentPath[5])-grade(...ritiDescentPath[4]))<.5,'no artificial uphill wall beyond cemetery')
const c=createCollisionIndex(),laneIds=['133159111','792443180','792185986','792127904','792526078'];let checks=0
for(const r of roads.filter(r=>laneIds.includes(r[4])))for(let j=1;j<r[1].length;j++){
 const [a,b]=[r[1][j-1],r[1][j]],len=dist(a,b)
 if(![a,b].some(p=>p[0]>320&&p[0]<770&&p[1]<-500&&p[1]>-1090))continue
 for(let i=0;i<=Math.ceil(len/.8);i++){
  const t=i/Math.ceil(len/.8),x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t
  c.clear();marketCollisions([x,z],layout,c)
  assert.ok(!c.blocked([x,z],grade(x,z),true),JSON.stringify([x,z]));checks++
 }
}
console.log('Market corridor:',layout.buildings.length,'source roofs,',layout.fronts.length,'facade bays,',layout.named.length,'approximate business labels,',layout.medianPieces.length,'median pieces,',triangles,'triangles across tiles; largest',largest,'triangles,',checks,'centerline clearance checks')
