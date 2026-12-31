import fs from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {init,nearby,gap} from '../src/roads.js'
import {gangammaLandmark,gangammaCollisions,gangammaRoad,gangammaId} from '../src/gangamma-temple.js'
import {jamiaLandmark,jamiaCollisions,jamiaRoad,jamiaId} from '../src/jamia-barline.js'
import {gangammaMarketLandmark,gangammaMarketCollisions,barlineMedianLandmark,barlineMedianCollisions} from '../src/gangamma-market.js'
import {barlineStreetLandmark,barlineParkedBikes,barlineInfillCollisions} from '../src/barline-street.js'
import {landmarkStreaming} from '../src/landmark-streaming.js'
const load=p=>JSON.parse(fs.readFileSync('public/'+p))
init(load('kolar.json')[0])
const layout=load('landmarks/gangamma-temple.json');assert.equal(layout.buildingId,gangammaId);assert.equal(layout.jamia.buildingId,jamiaId)
const scene=new T.Scene()
const temple=gangammaLandmark(scene,layout),jamia=jamiaLandmark(scene,layout.jamia),market=gangammaMarketLandmark(scene),median=barlineMedianLandmark(scene),street=barlineStreetLandmark(scene,layout)
let triangles=0,submitted=0,calls=0,glass=0
for(const group of [temple,jamia,market,median,street]){
 const box=new T.Box3().setFromObject(group)
 assert.ok(!box.isEmpty()&&[...box.min,...box.max].every(Number.isFinite))
 group.traverse(o=>{
  if(!o.isMesh)return;calls++
  assert.ok(o.geometry.attributes.position.array.every(Number.isFinite),o.name)
  const n=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;triangles+=n;submitted+=n*(o.isInstancedMesh?o.count:1)
  if(o.material.transparent){assert.equal(o.material.depthWrite,false);glass++}
 })
}
assert.ok(glass>=1,'Temple must have actual translucent glass')
assert.equal(temple.userData.observedSnakeHoods,7)
assert.ok(layout.jamia.rearSections.length>=7)
assert.ok(barlineParkedBikes(layout).length>=8)
assert.ok(triangles<145000&&submitted<185000,'Local mesh budget must remain bounded')
assert.ok(calls<85,'Local draw calls must remain bounded')
const clearance={box(x,y,z,w,h,d,yaw){
 for(let i=0;i<=Math.ceil(w);i++)for(let j=0;j<=Math.ceil(d);j++){
  const u=w*(i/Math.ceil(w)-.5),v=d*(j/Math.ceil(d)-.5)
  const q=[x+Math.cos(yaw)*u+Math.sin(yaw)*v,z-Math.sin(yaw)*u+Math.cos(yaw)*v]
  assert.ok(nearby(q).every(s=>gap(q,s)>s.w/2+.40),'Landmark collider on roadway '+q.join(','))
 }
}}
gangammaCollisions(gangammaRoad,clearance,layout);jamiaCollisions(jamiaRoad,clearance,layout.jamia);gangammaMarketCollisions(gangammaRoad,clearance);barlineMedianCollisions(jamiaRoad,clearance);barlineInfillCollisions(jamiaRoad,clearance)
const streamed=landmarkStreaming(new T.Scene(),load('landmarks/stadium-layout.json'),load('landmarks/ksrtc-layout.json'),{gangamma:layout})
streamed.update([0,0])
const start=streamed.stats().resident
streamed.update(gangammaRoad)
assert.equal(streamed.stats().visible,5,'All nearby Gangamma/Barline models should stream in together')
assert.ok(streamed.stats().builds>=start+5)
streamed.update([0,0]);assert.ok(streamed.stats().evictions>=5)
streamed.dispose()
console.log('Gangamma + Barline:',triangles,'unique triangles,',submitted,'submitted incl. instances,',calls,'meshes,',glass,'transparent glass meshes; road clearances and streaming passed.')
