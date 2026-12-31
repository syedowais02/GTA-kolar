import fs from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {init,nearby,gap,dist} from '../src/roads.js'
import {grade} from '../src/antaragange.js'
import {bilalRouteClearance,bilalRouteEntries} from '../src/bilal-route-street.js'
import {bilalApartmentId,bilalApartmentCenter,bilalApartmentRoad,bilalApartmentRing,bilalApartmentLandmark,bilalApartmentCollisions,bilalApartmentReserved} from '../src/bilal-route-apartments.js'
import {gangammaBilalLength,gangammaBilalPoint,gangammaBilalTarget} from '../src/east-terrain.js'
import {landmarkStreaming} from '../src/landmark-streaming.js'
const load=p=>JSON.parse(fs.readFileSync('public/'+p))
const [roads,,,outer]=load('kolar.json');init(roads)
const amara=load('landmarks/amarapete-context.json'),bilal=load('landmarks/bilal-layout.json'),route=amara.bilalRoute,apartment=amara.bilalApartment
assert.ok(route.fronts.length>=25)
assert.ok(route.fronts.some(f=>f.side==='east')&&route.fronts.some(f=>f.side==='west'))
assert.equal(apartment.id,bilalApartmentId)
assert.deepEqual(apartment.ring,bilalApartmentRing)
assert.ok(bilalApartmentReserved(...bilalApartmentCenter))
assert.ok(nearby(bilalApartmentRoad).some(s=>gap(bilalApartmentRoad,s)<s.w/2),'apartment explore point is off road')
const ids=new Set([...amara.buildings,...bilal.buildings].map(b=>b[0]).concat((bilal.visuallyCorroborated||[]).map(b=>b.id)))
for(const [id,h,[ring]] of route.reviewBuildings){
 assert.ok(!ids.has(id),'new review roof duplicates already rendered context')
 ids.add(id);assert.ok(h>0&&ring.length>=3&&route.reviewSources[id])
}
for(const f of route.fronts)assert.ok(ids.has(f.building),'frontage missing a source roof: '+f.building)
const result=bilalRouteClearance(route)
assert.equal(result.violations.length,0);assert.ok(result.tested>1000)
const scene=new T.Scene(),a=bilalApartmentLandmark(scene)
a.updateMatrixWorld(true)
let min=Infinity,verts=0,apartmentTriangles=0
a.traverse(o=>{
 if(!o.isMesh)return
 const pos=o.geometry.attributes.position,p=new T.Vector3()
 assert.ok(pos.array.every(Number.isFinite))
 apartmentTriangles+=(o.geometry.index?.count??pos.count)/3
 for(let i=0;i<pos.count;i++){
  p.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);const q=[p.x,p.z]
  for(const s of nearby(q))min=Math.min(min,gap(q,s)-s.w/2)
  verts++
 }
})
assert.ok(min>1,'apartment or apron intersects road')
assert.ok(apartmentTriangles<60000)
bilalApartmentCollisions(bilalApartmentRoad,{box(x,y,z,w,h,d,r){
 for(const u of [-w/2,w/2])for(const v of [-d/2,d/2]){
  const p=[x+Math.cos(r)*u+Math.sin(r)*v,z-Math.sin(r)*u+Math.cos(r)*v]
  assert.ok(nearby(p).every(s=>gap(p,s)>s.w/2+.5))
 }
}})
let roadTriangles=0,calls=0
for(const entry of bilalRouteEntries(scene,route)){
 const g=entry.build();g.traverse(o=>{if(o.isMesh){
  calls++
  assert.ok(o.geometry.attributes.position.array.every(Number.isFinite))
  roadTriangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1)
 }})
}
assert.ok(calls<=12&&roadTriangles<100000,'route geometry exceeds budget')
const stream=landmarkStreaming(new T.Scene(),load('landmarks/stadium-layout.json'),load('landmarks/ksrtc-layout.json'),{bilalRoute:route,bilalApartment:apartment})
stream.update([0,0]);let start=stream.stats();stream.update(gangammaBilalPoint(gangammaBilalLength/2));let at=stream.stats()
assert.ok(at.visible>=5&&at.builds>=start.builds+5)
stream.update([0,0]);assert.ok(stream.stats().evictions>=5);stream.dispose()
console.log('Gangamma–Bilal roadside:',route.fronts.length,'source fronts,',route.reviewBuildings.length,'review-supported roofs,',result.tested,'clearance samples;',roadTriangles,'roadside triangles,',calls,'mesh calls; apartment',apartmentTriangles,'triangles,',verts,'vertices clear by',min.toFixed(2)+'m.')
