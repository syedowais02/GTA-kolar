import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as T from 'three'
import {rickshaw} from '../src/rickshaw.js'
import {width,height,length,wheelRadius,wheelbase} from '../src/vehicle.js'
import {activity} from '../src/approach.js'

const ctx=new Proxy({createRadialGradient:()=>({addColorStop(){}})}, {get:(o,k)=>o[k]??(()=>{})})
globalThis.document={createElement:()=>({getContext:()=>ctx})}
const auto=new T.Group(),scene=new T.Scene()
const {wheels}=rickshaw(auto,scene)
const size=new T.Box3().setFromObject(auto,true).getSize(new T.Vector3())
const close=(a,b)=>assert.ok(Math.abs(a-b)<.001,[a,b])
close(size.y,height);close(size.z,length)
assert.equal(wheels.length,3)
close(wheels[0].position.z-wheels[1].position.z,wheelbase)
close(wheels[2].position.z,wheels[0].position.z)
for(const w of wheels)close(w.position.y,wheelRadius)
// Exclude the stalks and mirrors above the waist from body width.
const pos=auto.getObjectByName('Chacha and passenger cabin').geometry.attributes.position
let half=0
for(let i=0;i<pos.count;i++)if(pos.getY(i)<.95)half=Math.max(half,Math.abs(pos.getX(i)))
close(2*half,width)
const city=new T.Scene()
const tick=activity(city,JSON.parse(fs.readFileSync('public/kolar.json'))[0])
const people=city.children.find(m=>m.isInstancedMesh)
for(const p of [[0,0],[270,-500],[325,-510]]){
 tick(p,.1)
 assert.ok(people.count>0&&people.count<=4*14)
}
let passes=0,seen=false
for(let i=0;i<2400;i++){
 tick([0,0],.1)
 const cars=city.children.filter(m=>!m.isInstancedMesh&&m.visible)
 assert.ok(cars.length<=1)
 if(cars.length&&!seen)passes++
 seen=!!cars.length
}
assert.ok(passes>1&&passes<=4)
tick([3000,3000],.1)
assert.ok(city.children.every(m=>!m.visible))
console.log('Rickshaw dimensions, sparse ambient traffic and walker culling passed')
