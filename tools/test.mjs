import {init} from '../src/roads.js'
import {Driver,station,home} from '../src/drive.js'
import fs from 'node:fs'
init(JSON.parse(fs.readFileSync('public/kolar.json'))[0])
for(const hz of [30,60]){
const d=new Driver()
for(const stop of [station,home]){
d.plan(stop)
for(let i=0;i<hz*180;i++){
 if(d.step(1/hz,{go:true})){console.log(hz,i/hz,d.p);d.speed=0;break}
 if(i===hz*180-1)throw Error(JSON.stringify([d.p,d.r,d.path.slice(0,3)]))
}
}
}
import assert from 'node:assert/strict'
const d=new Driver()
d.plan(station)
for(let i=0;i<200;i++)d.step(1/60,{go:true})
d.step(1/60,{left:true})
assert.equal(d.assist,false)
for(let i=0;i<300;i++)d.step(1/60,{})
const position=[...d.p],rotation=d.r
d.assist=true
d.plan(station)
assert.deepEqual(d.p,position)
assert.equal(d.r,rotation)
for(let i=0;i<9000;i++){
 if(d.step(1/60,{go:true}))break
 assert.ok(i<8999,'assist did not recover')
}
import {destination,elevation} from '../src/bridge.js'
for(const hz of [30,60]){
 const car=new Driver()
 car.p=[-8.2,3.6];car.height=0
 car.r=Math.atan2(32,-14)
 car.plan(destination)
 let peak=0,done=false
 for(let i=0;i<hz*60&&!done;i++){
  const h=car.height
  done=car.step(1/hz,{go:true})
  assert.ok(Math.abs(car.height-h)<.12)
  peak=Math.max(peak,car.height)
 }
 assert.ok(done&&peak>5.7&&car.height===0)
 assert.equal(elevation([-260,114],0),0)
}
import {sites} from '../src/places.js'
import {gap,nearby} from '../src/roads.js'
for(const [name,point] of sites){
 assert.ok(nearby(point).some(s=>gap(point,s)<s.w/2),name+' starts outside road')
}
const blocks=JSON.parse(fs.readFileSync('public/pilot/buildings.json'))
assert.equal(blocks.length,925)
assert.equal(blocks.filter(([,height])=>height!==null).length,826)
assert.ok(blocks.every(([,height,[ring]])=>(height===null||height>0)&&ring.length>=3&&ring.every(pt=>Math.hypot(...pt)<504)))
assert.equal(new Set(blocks.map(b=>b[0])).size,blocks.length)
import * as T from 'three'
import {circle,island,lamp,mast} from '../src/circle.js'
const junction=new T.Scene()
circle(junction)
for(const mesh of junction.children){
 assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite))
 mesh.updateMatrixWorld()
}
for(const [base,radius] of [[lamp,.38],[mast,1],[island,1.68]]){
 assert.ok(nearby(base).every(s=>gap(base,s)>s.w/2+radius))
}
const curb=junction.children.find(m=>m.position.x===island[0])
const vertices=curb.geometry.attributes.position
const streets=nearby(island)
for(let i=0;i<vertices.count;i++){
 const v=new T.Vector3().fromBufferAttribute(vertices,i).applyMatrix4(curb.matrixWorld)
 if(v.y>.45)continue
 assert.ok(streets.every(s=>gap([v.x,v.z],s)>=s.w/2),'island crosses road')
}

import {obstacles,scenery,blocked} from '../src/clearance.js'
import {mouth,gateway,yaw,localPoint,prayerLane} from '../src/passage.js'
const shoulder=new Driver()
shoulder.p=[100000,100000]
shoulder.assist=false
for(let i=0;i<180;i++)shoulder.step(1/60,{go:true})
assert.ok(shoulder.km>10&&shoulder.speed<=5)
shoulder.step(1e-17,{go:true})
assert.equal(shoulder.speed,5)
scenery.box(100000,1,100000,1,2,1)
assert.ok(blocked([100000,100000],0,false))
scenery.clear()
assert.ok(!blocked([100000,100000],0,false))
const [,,features,buildings]=JSON.parse(fs.readFileSync('public/kolar.json'))
obstacles(blocks,buildings,features)
assert.ok(blocked(localPoint(3.34,3.34),0,true))
for(const hz of [30,60]){
 const car=new Driver()
 car.p=mouth
 car.height=0
 car.r=yaw
 car.plan(prayerLane)
 let closest=Infinity,done=false
 for(let i=0;i<hz*30&&!done;i++){
  done=car.step(1/hz,{go:true})
  closest=Math.min(closest,Math.hypot(car.p[0]-gateway[0],car.p[1]-gateway[1]))
 }
 assert.ok(closest<.25&&done,'blocked on the gumbaz route at '+car.p)
}

const samples=JSON.parse(fs.readFileSync('public/pilot/canopy.json'))
const hidden=JSON.parse(fs.readFileSync('public/pilot/conflicts.json'))
assert.ok(samples.length>hidden.length&&hidden.length>0)
assert.ok(samples.every(([x,z,h,r])=>Math.hypot(x,z)<504&&h>=3&&h<255&&r>0&&r<=3.4))
assert.ok(hidden.every((n,i)=>Number.isInteger(n)&&n>=0&&n<samples.length&&(!i||n>hidden[i-1])))
const ring=[[0,0],[10,0],[10,10],[0,10]]
for(const height of [null,4]){
 obstacles([['example',height,[ring]]])
 assert.equal(blocked([5,0],0,false),height!==null)
}

import {width,height as bodyHeight} from '../src/vehicle.js'
obstacles()
scenery.box(0,1,0,1,2,1)
assert.ok(blocked([.5+width/2-.01,0],0,true))
assert.ok(!blocked([.5+width/2+.01,0],0,true))
scenery.clear()
scenery.box(0,bodyHeight+.11,0,2,.2,2)
assert.ok(!blocked([0,0],0,true))
scenery.clear()

import {divider} from '../src/median.js'
import {districts,project} from '../src/city.js'
const [areas,labels,paths,edits]=JSON.parse(fs.readFileSync('public/city.json'))
const cityScene=new T.Scene()
const at=districts(cityScene,areas)
assert.equal(at(-80,-485),'park')
assert.equal(at(930,-1450),'garages')
assert.ok(paths.length>100&&labels.length>30)
assert.ok(cityScene.children[0].geometry.attributes.position.array.every(Number.isFinite))
divider([32,-32],(x,y,z,w,h,l,color,r,pitch,solid)=>{
 if(solid)scenery.box(x,y,z,w,h,l,r)
})
for(const road of nearby([38,-20],3)){
 assert.ok(edits[road.id])
 if(!['133159111','792443180','1200999112'].includes(road.id))continue
 assert.ok(gap(project([28,-25],road),road)<.001)
 for(let i=0;i<=100;i++){
  const pt=road.a.map((v,j)=>v+(road.b[j]-v)*i/100)
  assert.ok(!blocked(pt,0,true),'SH99 divider obstructs '+road.id)
 }
}
assert.ok(blocked([51,-32.25],0,false))
scenery.clear()
