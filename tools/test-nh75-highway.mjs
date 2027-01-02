import fs from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {init,nearby,dist,mix,gap,route} from '../src/roads.js'
import {nh75Main,nh75Paths,nh75Segments,nh75Lift,nh75Service,nh75Lower,nh75Elevation,nh75Viaduct,nh75Reserved} from '../src/nh75-plan.js'
import {nh75Entries,nh75Collisions,nh75Traffic} from '../src/nh75-highway.js'
import {grade} from '../src/antaragange.js'
import {elevation} from '../src/bridge.js'
import {buildRoadSurface} from '../src/road-surface.js'
import {createCollisionIndex} from '../src/clearance.js'
import {pavedWidth} from '../src/road-hierarchy.js'
const roads=JSON.parse(fs.readFileSync('public/kolar.json'))[0]
init(roads)
const source=roads.flatMap(([type,pts,w,source,id,name,oneway])=>pts.slice(1).map((b,i)=>({a:pts[i],b,w,id,type,source,name,oneway,length:dist(pts[i],b)})))
assert.equal(source.filter(nh75Main).length,34)
assert.equal(source.filter(nh75Main).filter(nh75Viaduct).length,2)
assert.equal(source.filter(nh75Main).every(s=>s.w===7&&s.oneway),true)
const filtered=buildRoadSurface(source.filter(nh75Main));for(const g of Object.values(filtered))assert.equal(g.attributes.position.count,0)
const service=source.filter(nh75Service);assert.ok(service.length>15);assert.ok(service.every(s=>pavedWidth(s)>=6.4))
for(const p of [[-1736.2,893.4],[-1725,904],[-1410.3,735.7],[-1426.3,700.95]])assert.ok(nh75Reserved(...p))
assert.ok(buildRoadSurface(service).serviceAsphalt.attributes.position.count>100)
assert.equal(nh75Reserved(-30,0),false)
const clear=createCollisionIndex();let samples=0,maxGrade=0
// Check paired road edges, continuous drive grade, and both lanes on each
// carriageway in both directions (main graph vertices unchanged).
for(const path0 of nh75Paths)for(const path of [path0,[...path0].reverse()]){
 let previous=grade(...path[0])+nh75Lift(path[0][0])
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i],L=dist(a,b),n=Math.ceil(L/.75),normal=[(b[1]-a[1])/L,(a[0]-b[0])/L]
  for(let j=0;j<=n;j++){
   const p=mix(a,b,j/n),h=grade(...p)+nh75Lift(p[0]),slope=Math.abs(h-previous)/(L/n)
   if(j)maxGrade=Math.max(maxGrade,slope)
   assert.ok(Math.abs(h-previous)<.20,'grade jump '+p)
   assert.ok(Math.abs(elevation(p,previous)-h)<.0001,'deck height '+p)
   previous=h
   if(j%24===0){clear.clear();nh75Collisions(p,clear)}
   for(const lane of [-1.75,0,1.75]){
    const q=[p[0]+normal[0]*lane,p[1]+normal[1]*lane]
    assert.ok(!clear.blocked(q,h,true),'blocked highway lane '+q)
    samples++
   }
  }
 }
}
assert.ok(maxGrade<.06,'drive grade exceeds 6%')
const lower=source.filter(nh75Lower)
assert.ok(lower.length>=6)
for(const s of lower){
 const m=mix(s.a,s.b,.5);clear.clear();nh75Collisions(m,clear)
 for(let i=0;i<=Math.ceil(s.length/.5);i++){
  const p=mix(s.a,s.b,i/Math.ceil(s.length/.5)),h=grade(...p)
  assert.ok(Math.abs(elevation(p,h)-h)<1e-6,'lower path jumps to bridge '+p)
  assert.ok(!clear.blocked(p,h,true),'lower source road blocked '+p)
  samples++
 }
}
let total=0
for(const high of [false,true]){
 let tr=0,draw=0;for(const e of nh75Entries({high})){const g=e.build();g.traverse(m=>{if(m.isMesh){assert.ok(m.geometry.attributes.position.array.every(Number.isFinite));tr+=m.geometry.attributes.position.count/3;draw++}})}
 assert.ok(tr<125000);assert.ok(draw<45);console.log('NH75',high?'high':'phone',tr,'triangles,',draw,'whole-corridor batches')
}
const scene=new T.Scene(),update=nh75Traffic(scene);update([-1647,841],.016)
assert.ok(scene.children.some(o=>o.visible));for(const o of scene.children.filter(o=>o.visible)){assert.ok(o.position.toArray().every(Number.isFinite))}
assert.ok(route(nh75Paths[0][0],nh75Paths[0].at(-1)).length>=6)
for(const [a,b] of [[[-1410,724.9],[-1463.2,720]],[[-1427.2,690],[-1389.4,681.9]]]){const path=route(a,b);assert.ok(path.reduce((d,q,i)=>i?d+dist(path[i-1],q):0,0)>1000,'unmapped road shortcut between grade levels')}
console.log('NH75 exact source ways preserved, no duplicate road ribbons, '+samples+' lane/grade/collision checks; max estimated grade',Math.round(maxGrade*1000)/10+'%')
