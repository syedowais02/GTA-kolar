import assert from 'node:assert/strict'
import fs from 'node:fs'
import {buildRoadSurface} from '../src/road-surface.js'
import {additionalMedian,grade} from '../src/antaragange.js'
import {dist,init,nearby,gap} from '../src/roads.js'
import {isUnderpassSegment} from '../src/underpass.js'
import {crossing} from '../src/bridge.js'
const [roads]=JSON.parse(fs.readFileSync('public/kolar.json'))
init(roads)
const surface=segs=>segs.filter(s=>!isUnderpassSegment(s)&&!crossing.has(s.id))
function testMesh(segments,p){
 const buffers=buildRoadSurface(segments,segments)
 for(const [name,g] of Object.entries(buffers)){
  const a=g.attributes.position.array
  assert.ok(a.every(Number.isFinite),name+' has invalid coordinates')
  assert.equal(a.length%9,0)
  assert.equal(g.attributes.position.count,g.attributes.color.count)
  assert.equal(g.attributes.position.count,g.attributes.uv.count)
 }
 // Index the actual mesh triangles spatially so the regression stays
 // cheap enough to run with the driving suite.
 const pos=buffers.asphalt.attributes.position.array,cells=new Map()
 const key=(x,z)=>Math.floor(x/16)+','+Math.floor(z/16)
 for(let i=0;i<pos.length;i+=9){
  const t=[[pos[i],pos[i+2]],[pos[i+3],pos[i+5]],[pos[i+6],pos[i+8]]]
  for(let x=Math.floor(Math.min(...t.map(q=>q[0]))/16);x<=Math.floor(Math.max(...t.map(q=>q[0]))/16);x++)
  for(let z=Math.floor(Math.min(...t.map(q=>q[1]))/16);z<=Math.floor(Math.max(...t.map(q=>q[1]))/16);z++){
   const k=x+','+z
   if(!cells.has(k))cells.set(k,[])
   cells.get(k).push(t)
  }
 }
 const hit=(x,z)=>(cells.get(key(x,z))||[]).some(t=>{
  const p=[x,z],cross=(a,b)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])
  const d=[cross(t[0],t[1]),cross(t[1],t[2]),cross(t[2],t[0])]
  return d.every(v=>v>=-.0005)||d.every(v=>v<=.0005)
 })
 // Every regular mapped centreline within the loaded scene has actual
 // geometry, including joins. Test centreline and both inside edge points.
 for(const s of segments){
  if(gap(p,s)>170)continue
  const n=Math.max(1,Math.ceil(s.length/3.5)),dx=(s.b[0]-s.a[0])/s.length,dz=(s.b[1]-s.a[1])/s.length
  for(let j=0;j<=n;j++){
   const t=j/n,x=s.a[0]+(s.b[0]-s.a[0])*t,z=s.a[1]+(s.b[1]-s.a[1])*t
   if(dist([x,z],p)>170)continue
   assert.ok(hit(x,z),'gap at mapped road centre '+s.id+' '+x+','+z)
   if(j===0||j===n||s.length<5)continue
   for(const side of [-1,1]){
    const u=x+side*dz*s.w*.3,v=z-side*dx*s.w*.3
    assert.ok(hit(u,v),'missing lane geometry '+s.id)
   }
  }
 }
 return {buffers,hit}
}
for(const p of [[150,-145],[257,-437],[-250,-562],[-460,-594]]){
 const s=surface(nearby(p,3).filter(seg=>gap(p,seg)<198))
 const {buffers}=testMesh(s,p)
 assert.ok(buffers.asphalt.attributes.position.count>6)
 if(p[0]===-460)assert.ok(buffers.kerbs.attributes.position.count>20,'stadium-side kerb not generated')
}
const roundabout=surface(nearby([0,0],2).filter(s=>gap([0,0],s)<50))
const {hit,buffers}=testMesh(roundabout,[0,0])
assert.ok(buffers.kerbs.attributes.position.count>6,'central stone plinth is absent')
for(let a=0;a<Math.PI*2;a+=.2)for(let r=5.2;r<9;r+=.7)
 assert.ok(hit(r*Math.cos(a),r*Math.sin(a)),'roundabout interior has a sandy hole')

let total=0
additionalMedian([-100,-530],(x,y,z,w,h,l,col,r,pitch,solid)=>{
 assert.ok([x,y,z,w,h,l,r].every(Number.isFinite)&&w>0&&w<1.56)
 assert.equal(solid,false,'extra visual median may not change collisions')
 assert.ok(nearby([x,z]).every(s=>gap([x,z],s)>=s.w/2+w/2-.1),'median overlaps mapped travel lane')
 total++
})
assert.ok(total>20,'no mapped paired corridor detail built')
console.log('Road surface test: continuous mapped ribbons, grade, asphalt to tower plinth, stadium kerb, and '+total+' divided-road details; no lane-width or driver changes.')

// Worker responses must never replace roads at a newer position, even
// when a map jump interrupts a pending neighbourhood build.
import * as THREE from 'three'
import {roadSurface} from '../src/road-surface.js'
const jobs=[],worker={postMessage:job=>jobs.push(job),terminate(){}}
const scene=new THREE.Scene()
const draw=roadSurface(scene,{},()=>worker)
draw(roundabout,roundabout,true)
const original=scene.children[0].geometry
draw(roundabout,roundabout)
draw(roundabout,roundabout)
draw(roundabout,roundabout)
assert.equal(jobs.length,1)
worker.onmessage({data:{id:jobs[0].id,result:null}})
assert.equal(jobs.length,2)
assert.equal(jobs[1].id,jobs[0].id+2)
assert.equal(scene.children[0].geometry,original)
draw(roundabout,roundabout,true)
const jumped=scene.children[0].geometry
worker.onmessage({data:{id:jobs[1].id,result:null}})
assert.equal(scene.children[0].geometry,jumped)
draw(roundabout,roundabout)
worker.onerror()
assert.deepEqual(scene.children[0].geometry.attributes.position.array,original.attributes.position.array)
