import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as T from 'three'
import {init,nearby,gap,mix} from '../src/roads.js'
import {scenery} from '../src/clearance.js'
import {grade} from '../src/antaragange.js'
import {amarapeteTempleLandmark,amarapeteTempleCollisions,amarapeteTempleFrame,amarapeteTempleId,amarapeteTempleReserved,amarapeteTempleRoad} from '../src/amarapete-temple.js'
const [roads]=JSON.parse(fs.readFileSync('public/kolar.json'))
init(roads)
const layout=JSON.parse(fs.readFileSync('public/landmarks/amarapete-temple.json'))
const scene=new T.Scene(),group=amarapeteTempleLandmark(scene,layout)
assert.equal(group.userData.buildingId,amarapeteTempleId)
assert.ok(group.children.length>=9,'Detailed relief material groups missing')
const f=amarapeteTempleFrame(layout.ring)
group.updateMatrixWorld(true)
for(const child of group.children){
 const positions=child.geometry.attributes.position
 for(let i=0;i<positions.count;i++){
  const p=new T.Vector3().fromBufferAttribute(positions,i).applyMatrix4(child.matrixWorld),[u,v]=f.local(p.x,p.z)
  assert.ok(Math.abs(u)<=f.w/2+.08&&Math.abs(v)<=f.d/2+.08,'Geometry outside the mapped roof envelope')
 }
}
assert.ok(amarapeteTempleReserved(...f.center))
assert.ok(!amarapeteTempleReserved(f.center[0]-30,f.center[1]))
scenery.clear()
amarapeteTempleCollisions(f.center,scenery)
assert.ok(scenery.blocked(f.center,grade(...f.center),false),'Temple body collision missing')
const street=nearby(amarapeteTempleRoad).filter(r=>gap(amarapeteTempleRoad,r)<.8)
assert.ok(street.some(s=>s.id==='133638065'),'Named road anchor off mapped street')
for(const road of nearby(f.center,1).filter(s=>gap(f.center,s)<30)){
 for(let t=0;t<road.length;t+=.5){
  const p=mix(road.a,road.b,t/road.length)
  assert.ok(!scenery.blocked(p,grade(...p),true),'Temple obstructs mapped road '+road.id)
 }
}
console.log('Kalamma temple: detailed meshes on source roof, body collision present, mapped road clear')
