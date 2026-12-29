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
import {circle,island,treeIsland} from '../src/circle.js'
const junction=new T.Scene()
circle(junction)
for(const mesh of junction.children){
 assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite))
 mesh.updateMatrixWorld()
}
for(const [base,radius] of [[island,1.68]]){
 assert.ok(nearby(base).every(s=>gap(base,s)>s.w/2+radius))
}
assert.ok(junction.children.every(m=>!(m.position.x===23&&m.position.z===-16.85)&&!(m.position.x===1.6&&m.position.z===4.5)),
 'No unverified electrical or high-light mast at the Clock Tower')
import {lights} from '../src/approach.js'
let lightCount=0
lights((x,y,z,w,h,l,color,yaw,pitch,solid=true)=>{
 assert.ok(Math.hypot(x,z)>65,'No bridge light near the junction')
 assert.ok(w!==.035,'No decorative hanging electrical cables')
 if(h===7.2){
  lightCount++
  assert.ok(nearby([x,z]).every(seg=>gap([x,z],seg)>=seg.w/2+.12),
    'Standalone light pole must be outside the travel lane')
 }else assert.equal(solid,false,'Overhead luminaires must not add vehicle colliders')
})
assert.ok(lightCount>0&&lightCount<10,'Sparse standalone bridge lights')
for(const center of [island,treeIsland]){
const curb=junction.children.find(m=>m.position.x===center[0])
const vertices=curb.geometry.attributes.position
const streets=nearby(center)
for(let i=0;i<vertices.count;i++){
 const v=new T.Vector3().fromBufferAttribute(vertices,i).applyMatrix4(curb.matrixWorld)
 if(v.y>.45)continue
 assert.ok(streets.every(s=>gap([v.x,v.z],s)>=s.w/2),'island crosses road')
}
}

import {obstacles,scenery,blocked} from '../src/clearance.js'
import {mouth,gateway,yaw,localPoint,prayerLane} from '../src/passage.js'
// The same throttle produces identical acceleration on and off pavement.
for(const hz of [30,60]){
 const auto=new Driver()
 auto.p=[100000,100000];auto.height=0;auto.assist=false;auto.r=0
 const lane={a:[100000,101000],b:[100000,99000],length:2000,w:5}
 auto.roads=()=>[lane]
 const run=(seconds,keys={go:true})=>{
  for(let i=0;i<seconds*hz;i++)auto.step(1/hz,keys)
  return auto.speed
 }
 const launch=run(2),cruise=run(18)
 assert.ok(launch>3&&launch<6&&cruise>14&&cruise<18)
 const paved=run(12)
 auto.p[0]+=5
 auto.speed=cruise
 assert.equal(run(12),paved)
 auto.p[0]-=5
 const before=auto.speed,coast=run(1,{})
 assert.ok(coast>0&&coast<before)
 assert.ok(run(1,{back:true})<coast-(before-coast))
 assert.ok(run(5,{back:true})<0)
 assert.equal(Math.abs(run(10,{})),0)
}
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

import {eidgahLandmark,eidgahWalls,eidgahPoint,eidgahRoad,eidgahReserved} from '../src/eidgah.js'
const eidgahScene=new T.Scene(),eidgah=eidgahLandmark(eidgahScene)
assert.ok(eidgah.children.length>=5)
for(const mesh of eidgah.children)assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite))
assert.ok(eidgahReserved(...eidgahPoint))
assert.ok(!eidgahReserved(-155,1),'old misplaced field removed')
assert.ok(Math.hypot(...eidgahPoint)>500)
assert.ok(nearby(eidgahRoad).some(s=>gap(eidgahRoad,s)<s.w/2))
obstacles();scenery.clear()
eidgahWalls(eidgahPoint,(x,y,z,w,h,l,c,r)=>scenery.box(x,y,z,w,h,l,r),scenery.box)
assert.ok(blocked([-478,297],0,false),'prayer wall has collision')
for(const road of nearby(eidgahPoint,3))for(let t=0;t<=road.length;t+=1){
 const p=road.a.map((v,j)=>v+(road.b[j]-v)*t/road.length)
 assert.ok(!blocked(p,0,true),'Eidgah wall blocks road '+road.id)
}
scenery.clear()
const eidCanopy=JSON.parse(fs.readFileSync('public/landmarks/eidgah-canopy.json'))
assert.ok(eidCanopy.length>0&&eidCanopy.every(([x,z,h,r])=>Math.hypot(x,z)>506&&h>=3&&h<255&&r>0&&r<=3.4))

import {stadiumLandmark,stadiumCenter,stadiumRoad,stadiumCollisions,trackRing} from '../src/stadium.js'
import {inside} from '../src/places.js'
const stadiumLayout=JSON.parse(fs.readFileSync('public/landmarks/stadium-layout.json'))
const stadium=stadiumLandmark(new T.Scene(),stadiumLayout)
assert.ok(stadium.children.length>10)
for(const mesh of stadium.children)assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite))
assert.ok(trackRing(49.61).every(([x,z])=>inside(x,z,stadiumLayout.boundary)),'track inside mapped stadium')
assert.ok(nearby(stadiumRoad).some(s=>gap(stadiumRoad,s)<s.w/2))
const stadiumCanopy=JSON.parse(fs.readFileSync('public/landmarks/stadium-canopy.json'))
assert.ok(stadiumCanopy.length>100&&stadiumCanopy.every(([x,z,h,r])=>Math.hypot(x,z)>506&&h>=3&&h<255&&r>0&&r<=3.4))
scenery.clear();stadiumCollisions(stadiumCenter,stadiumLayout,scenery)
for(const road of nearby(stadiumCenter,3))for(let t=0;t<=road.length;t+=1){
 const p=road.a.map((v,j)=>v+(road.b[j]-v)*t/road.length)
 assert.ok(!blocked(p,0,true),'Stadium gallery blocks road '+road.id)
}
assert.ok(stadiumLayout.buildings.filter(b=>b.height.height_m==null).length===2)
assert.ok(blocked(stadiumLayout.buildings[0].ring[0],0,false),'gallery footprint is solid')
scenery.clear()

import {buildUnderpass,underpassDepth,tunnelCenter,tunnelStart,tunnelEnd,buildGround,tunnelGround,isUnderpassSegment,railElevation,railCrossing,railLift,railChainage} from '../src/underpass.js'
import {stadiumBoundarySegments,stadiumGate} from '../src/stadium.js'
assert.equal(underpassDepth(tunnelCenter),-3.25)
assert.equal(underpassDepth(tunnelStart),0)
assert.equal(underpassDepth(tunnelEnd),0)
assert.equal(underpassDepth([0,0]),null)
// The rail alignment remains mapped; this illustrative elevation is localized.
assert.equal(railElevation(railCrossing),railLift)
assert.equal(railLift,1.25)
assert.equal(railElevation([-384.7,-72.6]),0,'SH99 rail unchanged')
const railEnd=[railCrossing[0]+65.6/Math.hypot(65.6,175.6)*243,railCrossing[1]+175.6/Math.hypot(65.6,175.6)*243]
assert.ok(railChainage(railEnd)>240)
assert.equal(railElevation(railEnd),0,'separate residential crossing not raised')
const cutPatch=tunnelGround(new T.Scene())
assert.ok(cutPatch.geometry.attributes.position.array.every(Number.isFinite))
const slabs=[]
buildGround(tunnelCenter,(...args)=>slabs.push(args),cutPatch)
assert.equal(cutPatch.visible,true)
assert.ok(slabs.length>=4,'terrain cutout sides must remain covered, with extra clipping for campus')
obstacles();scenery.clear()
buildUnderpass(tunnelCenter,(x,y,z,w,h,l,c,r,pitch,solid)=>{if(solid!==false)scenery.box(x,y,z,w,h,l,r)})
for(const [start,end] of [[tunnelStart,tunnelEnd],[tunnelEnd,tunnelStart]]){
 const car=new Driver();car.p=start;car.height=0
 car.r=Math.atan2(start[0]-end[0],start[1]-end[1]);car.plan(end)
 let min=0,done=false
 for(let i=0;i<3600&&!done;i++){const y=car.height;done=car.step(1/60,{go:true});min=Math.min(min,car.height);assert.ok(Math.abs(y-car.height)<.6)}
 assert.ok(done&&min<-3.2,'underpass drive failed')
}
assert.ok(nearby(tunnelCenter).some(isUnderpassSegment))
scenery.clear()
stadiumCollisions(stadiumCenter,stadiumLayout,scenery)
assert.ok(stadiumBoundarySegments(stadiumLayout).length===6)
assert.ok(!blocked(stadiumGate,0,false),'gate opening clear')
assert.ok(blocked(stadiumLayout.boundary[0],0,false),'stadium perimeter solid')
for(const road of nearby(stadiumCenter,3))for(let t=0;t<=road.length;t+=1){
 const p=road.a.map((v,j)=>v+(road.b[j]-v)*t/road.length)
 assert.ok(!blocked(p,0,true),'Stadium perimeter blocks mapped road '+road.id)
}
scenery.clear()

import {busStandLandmark,busStandCollisions,busStandCenter,busStandFootprint} from '../src/busstand.js'
const busLayout=JSON.parse(fs.readFileSync('public/landmarks/ksrtc-layout.json'))
const terminal=busStandLandmark(new T.Scene(),busLayout)
assert.ok(terminal.userData.busCount>0)
assert.ok(terminal.children.length>10)
for(const mesh of terminal.children)assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite))
assert.equal(buildings.filter(([r])=>busStandFootprint(r)).length,4)
obstacles();scenery.clear();busStandCollisions(busStandCenter,scenery)
for(const road of nearby(busStandCenter,3))for(let t=0;t<=road.length;t+=1){
 const p=road.a.map((v,j)=>v+(road.b[j]-v)*t/road.length)
 assert.ok(!blocked(p,elevation(p),true),'Terminal model blocks mapped street '+road.id)
}
const terminalDriver=new Driver()
for(const goal of [station,home]){
 terminalDriver.plan(goal)
 let done=false
 for(let i=0;i<60*180&&!done;i++)done=terminalDriver.step(1/60,{go:true})
 assert.ok(done,'terminal round trip failed');terminalDriver.speed=0
}
scenery.clear()

import {worshipOutline,pinNotes} from '../src/passage.js'
import {shrine} from '../src/shrine.js'
const unresolved=blocks.find(([id])=>id===worshipOutline)
assert.ok(unresolved)
scenery.clear()
// The visible dargah overlaps one corner. The original outline must not
// introduce any additional contacts beyond the modelled structures.
obstacles()
const contacts=()=>unresolved[2][0].map(pt=>blocked(pt,0,false))
const modelContacts=contacts()
assert.ok(modelContacts.includes(false))
obstacles([unresolved])
assert.deepEqual(contacts(),modelContacts,'unresolved outline added an invisible wall')
const sourcePins=JSON.parse(fs.readFileSync('public/pilot/pins.json'))
assert.equal(sourcePins.filter(pin=>pinNotes[pin[3]]).length,3)
const guide=fs.readFileSync('public/pilot/gumbaz-route.csv','utf8').trim().split(/\r?\n/).slice(1)
for(const [index,point] of [[0,mouth],[5,prayerLane]]){
 const [,lon,lat]=guide[index].split(',')
 assert.ok(Math.hypot((lon-78.12648)*108300-point[0],(13.1322-lat)*111200-point[1])<.1)
}
const facadeStudy=shrine()
assert.ok(facadeStudy.geometry.attributes.position.array.every(Number.isFinite))

import {dargah,masjid,frontagePoint} from '../src/passage.js'
for(const site of [dargah,masjid]){
 assert.ok(blocked(frontagePoint(site,0,-1),0,false))
 assert.ok(!blocked(frontagePoint(site,0,2),0,false))
 for(const side of [-1,1])for(const v of [0,-site.depth]){
  const pt=frontagePoint(site,side*site.width/2,v)
  assert.ok(nearby(pt).every(s=>gap(pt,s)>s.w/2),'frontage on lane')
 }
}

import {fieldEdge,campusBlocks,schoolGround} from '../src/alameen.js'
assert.deepEqual(frontagePoint(dargah,dargah.width/2,0).map(Math.round),frontagePoint(masjid,-masjid.width/2,0).map(Math.round))
assert.equal(blocks.filter(([id])=>campusBlocks.has(id)).length,5)
const school=areas.find(([id])=>id==='496076060')[3][0]
assert.ok(fieldEdge.every(([x,z])=>inside(x,z,school)))
scenery.clear()
schoolGround([-180,20],(x,y,z,w,h,l,c,r,pitch,solid=true)=>{
 if(solid)scenery.box(x,y,z,w,h,l,r)
})
for(const s of nearby([-180,20],3))for(let i=0;i<=s.length;i++){
 assert.ok(!scenery.blocked(s.a.map((v,j)=>v+(s.b[j]-v)*i/s.length),0,true),'campus blocked a road')
}
scenery.clear()

import {routeDetails} from '../src/mission1.js'
const mission=JSON.parse(fs.readFileSync('public/mission1/street.json'))
const corridor=[...blocks,...mission.buildings]
assert.equal(new Set(corridor.map(b=>b[0])).size,corridor.length)
for(const f of mission.fronts){
 assert.ok(corridor.some(b=>b[0]===f.building))
 assert.ok(f.width>3&&Number.isFinite(f.yaw))
}
obstacles(corridor)
busStandCollisions(busStandCenter,scenery)
for(const [a,b] of mission.median){
 for(const pt of [a,b])assert.ok(nearby(pt).every(s=>gap(pt,s)>s.w/2+.3),'median intersects lane')
}
for(const pos of [[131,-145],[215,-320],[310,-500]])routeDetails(pos,(x,y,z,w,h,l,c,r,pitch,solid=true)=>{
 if(solid)scenery.box(x,y,z,w,h,l,r)
},mission)
const ride=new Driver()
for(const target of [station,home]){
 ride.plan(target)
 let arrived=false
 for(let frame=0;frame<60*110&&!arrived;frame++)arrived=ride.step(1/60,{go:true})
 assert.ok(arrived,'Chapter 1 route blocked')
 ride.speed=0
}
scenery.clear()

import {fork,signalTurn,lowerJoin,planDescent,grade,terrainBase,dividerTrees,plantedMedian,terminalEdge} from '../src/antaragange.js'
const junctionBox=(x,y,z,w,h,l,c,r,pitch,solid=true)=>{if(solid)scenery.box(x,y,z,w,h,l,r)}
plantedMedian(lowerJoin,junctionBox)
terminalEdge(lowerJoin,busLayout.boundary,junctionBox)
busStandCollisions(busStandCenter,scenery)
for(const pt of dividerTrees){
 assert.ok(nearby(pt).every(s=>gap(pt,s)>s.w/2+.98),'tree outside divider')
}
for(const road of nearby(lowerJoin,4))for(let i=0;i<=road.length;i++){
 const p=road.a.map((v,j)=>v+(road.b[j]-v)*i/road.length)
 assert.ok(!scenery.blocked(p,grade(...p),true),'KSRTC edging obstructs '+road.id)
}
for(const start of [fork,signalTurn]){
 const auto=new Driver()
 auto.p=start;auto.height=elevation(start);planDescent(auto)
 assert.equal(auto.height,terrainBase(...start))
 if(start===fork)assert.ok(auto.path.some(p=>p[0]===204.4))
 let arrived=false
 for(let frame=0;frame<60*45&&!arrived;frame++){
  const old=auto.height
  arrived=auto.step(1/60,{go:true})
  assert.ok(Math.abs(old-auto.height)<.055,'abrupt descent')
 }
 assert.ok(arrived&&auto.height-terrainBase(...auto.p)< -1.1,'left descent failed')
}
scenery.clear()

import {yardBuildings,tankRoof,tankYard,yardCollisions} from '../src/tankyard.js'
const tankScene=new T.Scene()
tankYard(tankScene)
assert.ok(tankScene.children[0].geometry.attributes.position.array.every(Number.isFinite))
const updated=yardBuildings(corridor)
assert.ok(!updated.some(([id])=>id===tankRoof))
obstacles(updated)
yardCollisions([165,-235],scenery)
assert.ok(blocked([169,-240.3],grade(169,-240.3),false))
for(const road of nearby([165,-235]))for(let i=0;i<=road.length;i+=.5){
 const pt=road.a.map((v,j)=>v+(road.b[j]-v)*i/road.length)
 if(pt[0]<125||pt[0]>239||pt[1]<-345||pt[1]>-214)continue
 assert.ok(!blocked(pt,elevation(pt),true),'Tank yard blocks road '+road.id+' at '+pt)
}
const yardRide=new Driver()
for(const target of [station,home]){
 yardRide.plan(target)
 let done=false
 for(let frame=0;frame<6600&&!done;frame++)done=yardRide.step(1/60,{go:true})
 assert.ok(done,'showroom drive failed')
 yardRide.speed=0
}
scenery.clear()

import {bankStreet,bankFace,underBank} from '../src/bank.js'
bankStreet(bankFace,junctionBox)
assert.ok(!blocked(underBank,grade(...underBank),true))
for(const road of nearby(bankFace))for(let i=0;i<road.length;i+=.5){
 const pt=road.a.map((v,j)=>v+(road.b[j]-v)*i/road.length)
 assert.ok(!scenery.blocked(pt,elevation(pt),true),'Bank obstructs '+road.id+' at '+pt)
}
const serviceRide=new Driver()
serviceRide.p=fork;serviceRide.height=elevation(fork)
planDescent(serviceRide)
let joined=false
for(let i=0;i<3000&&!joined;i++)joined=serviceRide.step(1/60,{go:true})
assert.ok(joined,'Auto failed to pass under bank entrance')
scenery.clear()
