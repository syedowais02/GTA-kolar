import fs from 'node:fs'
import assert from 'node:assert/strict'
import {init,dist,nearby,gap} from '../src/roads.js'
import {missionStreet,routeDetails} from '../src/mission1.js'
import {obstacles,scenery,blocked} from '../src/clearance.js'
import {grade} from '../src/antaragange.js'
import {yardBuildings} from '../src/tankyard.js'
import * as T from 'three'
const load=p=>JSON.parse(fs.readFileSync('public/'+p))
const [roads]=load('kolar.json');init(roads)
const base=load('mission1/street.json'),extra=load('mission1/street-detail-roofs.json'),detail=load('mission1/street-detail-fronts.json')
const canopy=load('mission1/street-detail-canopy.json')
const existing=load('pilot/buildings.json').concat(base.buildings)
const buildings=yardBuildings(existing.concat(extra.buildings))
assert.equal(new Set(buildings.map(b=>b[0])).size,buildings.length,'no duplicate source models')
assert.ok(detail.fronts.length>=100)
assert.ok(detail.associations.length>=10)
assert.ok(detail.fronts.filter(f=>f.mode!=='house').length>=40)
assert.ok(detail.fronts.filter(f=>f.mode==='house').length>40)
assert.equal(new Set(detail.fronts.filter(f=>f.name).map(f=>f.name)).size,detail.fronts.filter(f=>f.name).length)
assert.ok(detail.fronts.every(f=>buildings.some(([id])=>id===f.building)&&f.width>3&&f.height>2.7&&Number.isFinite(f.yaw)))
assert.ok(extra.buildings.every(([id,h])=>h>0&&extra.sources[id]?.license==='ODbL-1.0'))
assert.ok(extra.review.every(b=>!extra.buildings.some(([id])=>id===b.id)))
assert.ok(canopy.length>100&&canopy.every(([x,z,h,r])=>Math.hypot(x,z)>506&&h>=3&&r>0))
assert.ok(detail.poles.length>=20&&detail.poles.every(({p})=>nearby(p).every(s=>gap(p,s)>s.w/2+1.2)))
const portal=[277.4514,-497.7105],axis=[18.7514,8.5645],unit=Math.hypot(...axis)
assert.ok(detail.poles.every(({p})=>{
 const x=p[0]-portal[0],z=p[1]-portal[1],along=(x*axis[0]+z*axis[1])/unit,across=Math.abs(x*axis[1]-z*axis[0])/unit
 return along<=-7||along>=65||across>=13
}),'No utility posts in station forecourt')
const ctx=new Proxy({}, {get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)})
globalThis.document={createElement:()=>({getContext:()=>ctx})}
const scene=new T.Scene()
const mission={...base,...detail,buildings:base.buildings.concat(extra.buildings)}
const suppress=missionStreet(scene,mission)
assert.ok(detail.route.every(p=>suppress(...p)),'source corridor disables synthetic houses and trees')
assert.ok(!suppress(-900,900),'unrelated districts retain generated lots')
assert.ok(scene.children.length>=5&&scene.children.every(m=>m.geometry.attributes.position.array.every(Number.isFinite)))
obstacles(buildings);scenery.clear()
for(const p of detail.route.filter((p,i)=>i%5===0))routeDetails(p,(x,y,z,w,h,l,c,r,pitch,solid=true)=>{
 assert.ok([x,y,z,w,h,l].every(Number.isFinite))
 if(solid)scenery.box(x,y,z,w,h,l,r)
},mission)
for(const p of detail.route)assert.ok(!blocked(p,grade(...p),true),'Detail geometry blocks mapped road '+p)
console.log('MB Road source district: '+detail.fronts.length+' facade bays, '+detail.associations.length+' candidate shop categories, '+detail.poles.length+' original utility props, '+canopy.length+' historic canopy samples')
