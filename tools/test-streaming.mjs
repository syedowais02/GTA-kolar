import assert from 'node:assert/strict'
import fs from 'node:fs'
import {performance} from 'node:perf_hooks'
import * as T from 'three'
import {createStreamer,spatialBuckets,distanceToBounds} from '../src/streaming.js'
import {graphicsSettings,makeGraphicsPolicy} from '../src/graphics.js'
import {landmarkStreaming} from '../src/landmark-streaming.js'
import {busStandCollisions,busStandCenter,busStandLandmark} from '../src/busstand.js'
import {stadiumLandmark} from '../src/stadium.js'
import {parkLandmark} from '../src/kuvempu-park.js'
import {eidgahLandmark} from '../src/eidgah.js'
import {bilalLandmark,bilalRoad} from '../src/bilal.js'
import {amarapeteTempleCenter,amarapeteTempleLandmark,amarapeteTempleCollisions} from '../src/amarapete-temple.js'
import {slopeGround,grade,visualGround} from '../src/antaragange.js'
import {missionStreet} from '../src/mission1.js'
import {footprints} from '../src/street.js'
import {init,route} from '../src/roads.js'
const load=p=>JSON.parse(fs.readFileSync('public/'+p))
const ctx=new Proxy({}, {get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)})
globalThis.document={createElement:()=>({getContext:()=>ctx})}
const [roads,,,outer]=load('kolar.json');init(roads)
const stadium=load('landmarks/stadium-layout.json'),bus=load('landmarks/ksrtc-layout.json')
const mission={bilal:load('landmarks/bilal-layout.json'),temple:load('landmarks/amarapete-temple.json')}
const fronts=load('mission1/street-detail-fronts.json'),m={...load('mission1/street.json'),...fronts};m.buildings=load('mission1/street.json').buildings
const antar={...load('landmarks/antaragange-context.json'),tileScale:.5},amara={...load('landmarks/amarapete-context.json'),tileScale:.5}
const data=[m,antar,amara]
function stats(scene){
 const geom=new Set(),tex=new Set()
 scene.traverse(o=>{if(o.geometry)geom.add(o.geometry);for(const mat of o.material?(Array.isArray(o.material)?o.material:[o.material]):[])for(const v of Object.values(mat))if(v?.isTexture)tex.add(v)})
 let bytes=0,vertices=0,textureBytes=0
 for(const g of geom){vertices+=g.attributes.position?.count??0;for(const a of Object.values(g.attributes))bytes+=a.array.byteLength;bytes+=g.index?.array.byteLength??0}
 for(const t of tex)if(t.image?.width&&t.image?.height)textureBytes+=t.image.width*t.image.height*4
 return {geometries:geom.size,vertices,geometryBytes:bytes,textures:tex.size,textureBytes}
}
const eager=new T.Scene(),mat=new T.MeshLambertMaterial(),t0=performance.now()
eidgahLandmark(eager);stadiumLandmark(eager,stadium);parkLandmark(eager);busStandLandmark(eager,bus);bilalLandmark(eager,mission.bilal);amarapeteTempleLandmark(eager,mission.temple)
slopeGround(eager,mat);footprints(eager,outer)
for(const d of data)missionStreet(eager,d)
const eagerMs=performance.now()-t0,baseline=stats(eager)
const scene=new T.Scene(),t1=performance.now()
const lm=landmarkStreaming(scene,stadium,bus,mission),terrain=slopeGround(scene,mat,{streamed:true}),buildings=footprints(scene,outer,{streamed:true}),streets=data.map(d=>missionStreet(scene,d,{streamed:true}))
const update=p=>{lm.update(p);terrain.update(p);buildings.update(p);streets.forEach(s=>s.stream.update(p))}
assert.equal(scene.children.length,0)
update([-32,32])
const firstMs=performance.now()-t1,first=stats(scene)
assert.ok(lm.stats().resident<lm.stats().total,'far landmarks were eagerly generated')
assert.ok(first.geometryBytes<baseline.geometryBytes*.60)
assert.ok(first.textureBytes<baseline.textureBytes*.60)
assert.ok(terrain.stats().resident<terrain.stats().total)
assert.equal(streets[2].stream.stats().resident,0,'Amarapete textures are not needed near Clock Tower')
let solid=0
update(busStandCenter);busStandCollisions(busStandCenter,{box:()=>solid++})
assert.ok(solid>100,'lazy bus stand failed to initialize colliders')
update(amarapeteTempleCenter);const prior=solid;amarapeteTempleCollisions(amarapeteTempleCenter,{box:()=>solid++})
assert.ok(solid>prior)
update(bilalRoad)
assert.ok(streets[2].stream.stats().visible>0,'Amarapete textures must be available near Bilal')
assert.ok(scene.children.some(o=>o.name.includes('Bilal mosque')),'Bilal landmark is absent after arrival')
assert.ok(lm.stats().evictions>0)
for(const o of scene.children)if(o.isMesh&&o.material===mat&&o.visible){
 const a=o.geometry.attributes.position
 for(let i=0;i<a.count;i+=Math.max(1,Math.floor(a.count/100)))assert.ok(Math.abs(a.getY(i)-visualGround(a.getX(i),a.getZ(i))+.045)<1e-4)
}
update([-32,32]);assert.equal(streets[2].stream.stats().resident,0,'distant textures should be evicted')
assert.ok(!scene.children.some(o=>o.name.includes('Bilal mosque')),'distant landmark was retained after teleport')
let disposed=0,built=0
const testScene=new T.Scene(),stream=createStreamer(testScene,[{key:'a',bounds:[0,1,0,1],build(){built++;const g=new T.Group(),mesh=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial());mesh.geometry.addEventListener('dispose',()=>disposed++);g.add(mesh);return g}}],{loadRadius:10,keepRadius:20})
stream.update([0,0]);stream.update([15,0]);assert.equal(built,1);assert.equal(stream.stats().visible,0);stream.update([0,0]);assert.equal(built,1);stream.update([40,0]);assert.equal(disposed,1)
assert.equal(distanceToBounds([0,0],[3,4,4,5]),5)
assert.equal(spatialBuckets([[-1,0],[0,0],[128,0]],p=>p).length,3)
assert.equal(graphicsSettings('auto',{memory:4,cores:4,mobile:false}).shadows,false)
const policy=makeGraphicsPolicy('auto',{memory:8,cores:8});for(let i=0;i<200;i++)policy.sample(50);assert.ok(policy.scale<1)
policy.change('pc');assert.equal(policy.scale,1);assert.deepEqual(policy.size(2000,1000),[1440,720])
policy.change('phone');assert.equal(policy.shadows,false)
const path=route([-29.6,9.1],[234,-546]);assert.ok(path.length>5);assert.ok(Math.hypot(path.at(-1)[0]-234,path.at(-1)[1]+546)<30)
console.log('Eager static subset:',baseline,Math.round(eagerMs)+' ms CPU')
console.log('Streamed initial subset:',first,Math.round(firstMs)+' ms CPU')
console.log('Streaming, eviction, graphics policy, route & landmark collider tests passed.')
