import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as T from 'three'
import {init,route,dist,mix} from '../src/roads.js'
import {home,station,Driver} from '../src/drive.js'
import {grade,terrainBase,splitLevelOffset,slopeGround,slopeBounds,fork,signalTurn,lowerRoad} from '../src/antaragange.js'
import {sourceElevation} from '../src/mb-terrain.js'
import {elevation} from '../src/bridge.js'
import {busStandLandmark,busStandCenter} from '../src/busstand.js'
init(JSON.parse(fs.readFileSync('public/kolar.json'))[0])
const path=[home,...route(home,station)]
let distance=0,min=0,max=0,highestGrade=0,last=null
for(let i=1;i<path.length;i++){
 const a=path[i-1],b=path[i],len=dist(a,b),steps=Math.ceil(len/1.5)
 for(let j=0;j<=steps;j++){
  const point=mix(a,b,j/steps),h=terrainBase(...point)
  assert.ok(Number.isFinite(h))
  if(point[0]>0)assert.ok(Math.abs(elevation(point,h)-grade(...point))<.0001,'ordinary ride must use contextual grade')
  min=Math.min(min,h);max=Math.max(max,h)
  if(last&&dist(last.point,point)>.001)highestGrade=Math.max(highestGrade,Math.abs(last.h-h)/dist(last.point,point))
  last={point,h}
 }
 distance+=len
}
assert.ok(distance>860&&distance<875)
assert.ok(max>.8&&max<1.5,'gentle source-supported rise absent')
assert.ok(min< -3.8&&min> -4.8,'source-supported station descent absent')
assert.ok(highestGrade<.06,'coarse surface became a steep artificial hump')
assert.equal(terrainBase(0,0),0)
assert.equal(terrainBase(-579,-614),0)
assert.equal(terrainBase(-385,-454),0)
assert.equal(terrainBase(-204,83),0)
for(const p of [fork,signalTurn]){
 assert.equal(splitLevelOffset(...p),0)
 assert.equal(grade(...p),terrainBase(...p))
}
assert.ok(splitLevelOffset(...lowerRoad)<-1.1,'verified split-level offset not preserved')
assert.ok(Math.abs(sourceElevation(246.6,-556.9)-terrainBase(246.6,-556.9))<.001)
const scene=new T.Scene();slopeGround(scene,new T.MeshLambertMaterial())
const g=scene.children[0].geometry.attributes.position
for(let i=0;i<g.count;i+=113){
 const [x,y,z]=[g.getX(i),g.getY(i),g.getZ(i)]
 assert.ok(Number.isFinite(y)&&Math.abs(y-grade(x,z)+.045)<.0001,'ground mesh must follow road grade')
}
const layout=JSON.parse(fs.readFileSync('public/landmarks/ksrtc-layout.json'))
const terminal=busStandLandmark(new T.Scene(),layout)
const apron=terminal.children.find(m=>m.material.color?.getHex()===0xb1ada2)
assert.ok(apron&&apron.geometry.attributes.position.count>1000)
const pos=apron.geometry.attributes.position
for(let i=0;i<pos.count;i+=17){
 assert.ok(Math.abs(pos.getY(i)-grade(pos.getX(i),pos.getZ(i))-.019)<.0002,'station apron is floating/detached')
}
console.log('MB Road grade:',distance.toFixed(1)+'m actual route, from '+min.toFixed(2)+'m to '+max.toFixed(2)+'m relative source context, maximum model road slope '+(highestGrade*100).toFixed(1)+'%; ground, bus yard and existing split-level checked.')
