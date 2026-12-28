import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as T from 'three'
import {init,dist,mix,nearby,gap} from '../src/roads.js'
import {grade,slopeGround,slopeRegions} from '../src/antaragange.js'
import {campusSource,campusOffset,campusRoadZ,campusBounds} from '../src/campus-terrain.js'
import {elevation} from '../src/bridge.js'
import {buildGround,tunnelGround,underpassDepth,tunnelCenter} from '../src/underpass.js'
const [roads]=JSON.parse(fs.readFileSync('public/kolar.json'))
init(roads)
const school=[-187.65,-597.79],college=[-126.86,-622.71],rear=[-189.6,-650]
assert.ok(campusOffset(...school)<-2.5)
assert.ok(campusOffset(...college)<-3.0)
assert.ok(campusOffset(...rear)<-3.6)
assert.ok(campusSource(...school)<campusSource(school[0],campusRoadZ(school[0]))-2.5)
assert.equal(grade(...school),campusOffset(...school))
assert.equal(elevation(school,0),grade(...school),'driver must not hover at old datum')
for(const q of [[-93,-518.48],[-385,-454],[-579,-614],[-204,83],[0,0]]){
 assert.equal(campusOffset(...q),0,'unrelated park, stadium, tunnel, bridge or tower altered')
}
let measured=0,maxSlope=0
// All lanes of the main arterial remain at the original ground, while
// surrounding access roads are continuous and physically supported.
for(const s of nearby([-180,-590],4)){
 if(gap([-180,-590],s)>245)continue
 const n=Math.max(1,Math.ceil(s.length/.8))
 let last=null
 for(let j=0;j<=n;j++){
  const q=mix(s.a,s.b,j/n)
  if(s.name==='Antaragange Road')for(const o of [-s.w/2,0,s.w/2]){
   const p=[q[0]+Math.cos(s.angle)*o,q[1]-Math.sin(s.angle)*o]
   assert.ok(Math.abs(campusOffset(...p))<.02,'arterial travel lane displaced: '+s.id+' '+p)
  }
  const h=campusOffset(...q)
  if(last)maxSlope=Math.max(maxSlope,Math.abs(h-last.h)/dist(q,last.q))
  last={h,q};measured++
 }
}
assert.ok(measured>100&&maxSlope<.25,'campus road gradient discontinuous')
const scene=new T.Scene();slopeGround(scene,new T.MeshLambertMaterial())
assert.equal(scene.children.length,slopeRegions.length)
const g=scene.children[1].geometry.attributes.position
for(let i=0;i<g.count;i+=29){
 const x=g.getX(i),z=g.getZ(i)
 assert.ok(Math.abs(g.getY(i)-grade(x,z)+.045)<.0002)
}
// Ground clipping stays correct when the old western underpass patch is
// visible: no flat land box may fill the new lower campus terrain.
const patch=tunnelGround(new T.Scene())
for(const p of [[-180,-590],[-352,-608],[-576,-608],[96,-432]]){
 const boxes=[]
 buildGround(p,(...args)=>boxes.push(args),patch)
 for(const [x,y,z,w,h,l] of boxes)for(const [a,b,c,d] of slopeRegions){
  const intersects=Math.min(x+w/2,b)-Math.max(x-w/2,a)>1e-5 && Math.min(z+l/2,d)-Math.max(z-l/2,c)>1e-5
  assert.ok(!intersects,'flat slab overlaps a source-ground patch at '+p)
 }
}
assert.equal(underpassDepth(tunnelCenter),-3.25)
const cover=JSON.parse(fs.readFileSync('src/campus-landcover-grid.json'))
assert.equal(cover.classes.length,cover.width*cover.height)
assert.ok(cover.classes.includes(30)&&cover.classes.includes(50))
console.log('Campus: school '+campusOffset(...school).toFixed(2)+'m, Polytechnic '+campusOffset(...college).toFixed(2)+'m, rear '+campusOffset(...rear).toFixed(2)+'m below the existing arterial; '+measured+' sampled road points, max contextual local slope '+(maxSlope*100).toFixed(1)+'%; source-ground clipping, preserved arterial and underpass checked.')
