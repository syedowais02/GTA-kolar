import fs from 'node:fs'
import assert from 'node:assert/strict'
import {init,gap,nearby} from '../src/roads.js'
import {grade} from '../src/antaragange.js'
import {missionStreet,routeDetails} from '../src/mission1.js'
import {motherSchoolId} from '../src/pilot.js'
import {parkInside} from '../src/kuvempu-park.js'
import * as T from 'three'
const load=p=>JSON.parse(fs.readFileSync('public/'+p))
const [roads,,,outer]=load('kolar.json');init(roads)
const d=load('landmarks/antaragange-context.json')
const existing=load('pilot/buildings.json').concat(load('mission1/street.json').buildings,load('mission1/street-detail-roofs.json').buildings,load('landmarks/stadium-context.json').buildings.map(b=>[b.id,b.height_m,b.ring]))
const ids=new Set(existing.map(b=>b[0]))
assert.equal(d.buildings.length,new Set(d.buildings.map(b=>b[0])).size)
assert.ok(d.buildings.length>=25&&d.buildings.every(([id,h])=>!ids.has(id)&&h>0&&d.sources[id].license==='ODbL-1.0'))
assert.ok(d.buildings.some(([id,h])=>id===motherSchoolId&&h===14.5))
assert.ok(d.replaceOuter.every(i=>Number.isInteger(i)&&i>=0&&i<outer.length))
assert.ok(!d.review.some(b=>d.buildings.some(([id])=>id===b.id)))
assert.ok(d.canopy.length>400&&d.canopy.every(([x,z,h,r])=>!parkInside(x,z)&&h>=3&&r>0&&nearby([x,z]).every(s=>gap([x,z],s)>s.w/2)))
assert.ok(d.fronts.length>=80&&d.fronts.every(f=>!d.campusIds.includes(f.building)&&(ids.has(f.building)||d.buildings.some(([id])=>id===f.building))&&f.width>=3.4))
const names=d.fronts.filter(f=>f.name).map(f=>f.name)
assert.equal(names.length,new Set(names).size)
const ctx=new Proxy({}, {get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)})
globalThis.document={createElement:()=>({getContext:()=>ctx})}
const scene=new T.Scene()
const mask=missionStreet(scene,d)
assert.ok(mask(-187,-598)&&mask(-90,-520)&&!mask(-900,900))
assert.ok(scene.children.length>=3)
for(const mesh of scene.children)assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite))
let visible=0
for(const pos of [[80,-480],[-100,-530],[-215,-546],[-380,-580]])routeDetails(pos,(x,y,z,w,h,l,c,r,pitch,solid)=>{
 assert.ok([x,y,z,w,h,l].every(Number.isFinite))
 assert.equal(solid,false,'frontage additions must not introduce road blockers')
 visible++
},{...d,median:[]})
assert.ok(visible>50)
console.log('Antaragange:',d.buildings.length,'new source roofs,',d.fronts.length,'fronts,',d.canopy.length,'historical canopy samples')
