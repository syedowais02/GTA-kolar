import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {decodeMountains,mountainHorizon,mountains} from '../src/mountains.js'

const data=JSON.parse(readFileSync(new URL('../public/mountains.json',import.meta.url)))
const grid=decodeMountains(data)
assert.equal(data.valid_cells,data.width*data.height)
assert.equal(data.base_m,844)
assert.equal(grid.sample(-100000,-100000),NaN)
assert.ok(Math.abs(grid.sample(0,0))<3)
const p=data.peak_native
const px=(p.lon-data.origin_lon)*data.x_scale,pz=(data.origin_lat-p.lat)*data.z_scale
assert.ok(Math.abs(grid.sample(px,pz)+grid.base_m-p.elevation_m)<1)
const profile=mountainHorizon(grid,0,0,3)
assert.equal(profile.near.length,720)
assert.equal(profile.far.length,720)
const all=Array.from(profile.near,(v,i)=>Math.max(v,profile.far[i]))
const max=Math.max(...all),angle=max*180/Math.PI,i=all.indexOf(max)
const bearing=(180-i/2+360)%360
assert.ok(angle>5&&angle<7,'Clock Tower horizon is realistic, based on native DEM')
assert.ok(bearing>275&&bearing<320,'peak is toward northwest')
assert.ok(all[180]<0,'east is not populated with invent​ed mountains')
const moved=mountainHorizon(grid,234,-546,3)
assert.ok(moved.far.some((v,i)=>v!==profile.far[i]),'viewpoint changes angular skyline')
const scene=new T.Scene(),cam=new T.PerspectiveCamera(62,1,.1,250)
const update=mountains(scene,data)
cam.position.set(0,3,0)
update(cam)
assert.equal(scene.children.length,2)
for(const mesh of scene.children){
 assert.equal(mesh.castShadow,false)
 assert.equal(mesh.receiveShadow,false)
 assert.equal(mesh.material.fog,false)
 assert.equal(mesh.material.depthTest,false)
 assert.equal(mesh.material.depthWrite,false)
 assert.ok(mesh.renderOrder>-1&&mesh.renderOrder<0)
 assert.ok(mesh.position.equals(cam.position))
 const attr=mesh.geometry.getAttribute('position')
 assert.equal(attr.count,721*3)
 for(let j=0;j<attr.count;j++){
  const r=Math.hypot(attr.getX(j),attr.getY(j),attr.getZ(j))
  assert.ok(Math.abs(r-195)<.001,'vertices stay in safe camera-relative sky radius')
 }
}
const old=scene.children[0].geometry.getAttribute('position').array.slice()
cam.position.set(234,3,-546);update(cam)
assert.ok(scene.children[0].position.equals(cam.position))
assert.ok(scene.children[0].geometry.getAttribute('position').array.some((v,i)=>v!==old[i]))
const empty=new T.Scene()
mountains(empty,null)(cam)
assert.equal(empty.children.length,0)
assert.throws(()=>decodeMountains({...data,heights_base64:'AAAA'}))
console.log('PASS: DEM decode, peak and origin, northwest skyline, viewpoint change, no eastern invented mountains, backdrop/depth/fog/shadow properties, radius and missing/corrupt data.')
console.log('Clock Tower highest skyline:',angle.toFixed(2)+'° elevation, '+bearing.toFixed(1)+'° compass bearing')
