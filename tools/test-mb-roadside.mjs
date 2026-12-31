import fs from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {init,nearby,gap} from '../src/roads.js'
import {grade} from '../src/antaragange.js'
import {mbRoadsideSurface,mbRoadsideDetails} from '../src/mb-roadside.js'
import {gangammaLandmark,gangammaCollisions,gangammaId,gangammaRoad} from '../src/gangamma-temple.js'
const load=p=>JSON.parse(fs.readFileSync('public/'+p))
init(load('kolar.json')[0])
const data=load('mission1/mb-roadside.json'),temple=load('landmarks/gangamma-temple.json')
assert.ok(data.inventory.length>=60&&data.patches.length>=40)
assert.ok(data.inventory.every(x=>['left','right'].includes(x.side)&&x.building))
let n=0
for(const patch of data.patches)for(const tri of patch.triangles){
 assert.equal(tri.length,3)
 for(const p of tri){assert.ok(nearby(p).every(s=>gap(p,s)>s.w/2+.99),'Roadside overlay overlaps carriageway');n++}
}
const scene=new T.Scene();mbRoadsideSurface(scene,data)
assert.ok(scene.children.length<=7,'one merged mesh per surface kind')
let boxes=0;for(const p of data.pockets)mbRoadsideDetails(p.p,(x,y,z,w,h,d,col,yaw,pitch,solid)=>{assert.ok(!solid);assert.ok([x,y,z,w,h,d].every(Number.isFinite));assert.ok(nearby([x,z]).every(s=>gap([x,z],s)>s.w/2+1));boxes++},data)
assert.ok(boxes>0)
assert.equal(temple.buildingId,gangammaId)
const group=gangammaLandmark(scene,temple)
assert.ok(group.children.length<=48,'Temple material batches must stay bounded')
assert.ok(group.children.every(x=>x.geometry.attributes.position.array.every(Number.isFinite)))
const b=new T.Box3().setFromObject(group)
assert.ok(b.max.y-b.min.y>10&&b.max.y-b.min.y<12.5)
gangammaCollisions(gangammaRoad,{box:(x,y,z,w,h,d,yaw)=>{
 for(const u of [-w/2,w/2])for(const v of [-d/2,d/2]){
 const p=[x+Math.cos(yaw)*u+Math.sin(yaw)*v,z-Math.sin(yaw)*u+Math.cos(yaw)*v]
 assert.ok(nearby(p).every(s=>gap(p,s)>s.w/2+.45),'temple collider overlaps road')
 }
}},temple)
console.log('MB roadside:',data.inventory.length,'left/right source-frontage records,',data.patches.length,'patches,',n,'clear mesh vertices; Gangamma temple finite and road-safe.')
