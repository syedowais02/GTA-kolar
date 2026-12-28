import fs from 'node:fs'
import assert from 'node:assert/strict'
import {init,gap,nearby,dist} from '../src/roads.js'
import {grade} from '../src/antaragange.js'
import {missionStreet,routeDetails} from '../src/mission1.js'
import {bilalLandmarkIds} from '../src/bilal.js'
import {amarapeteTempleId} from '../src/amarapete-temple.js'
import {blocked,scenery,obstacles} from '../src/clearance.js'
import * as T from 'three'
const load=p=>JSON.parse(fs.readFileSync('public/'+p))
const [roads,,,outer]=load('kolar.json');init(roads)
const d=load('landmarks/amarapete-context.json'),bilal=load('landmarks/bilal-layout.json'),antar=load('landmarks/antaragange-context.json')
const existing=load('pilot/buildings.json').concat(load('mission1/street.json').buildings,load('mission1/street-detail-roofs.json').buildings,load('landmarks/stadium-context.json').buildings.map(b=>[b.id,b.height_m,b.ring]),antar.buildings,bilal.buildings,(bilal.visuallyCorroborated||[]).map(b=>[b.id,b.render_height_m,[b.ring]]))
const ids=new Set(existing.map(b=>b[0])),custom=new Set([...bilalLandmarkIds,amarapeteTempleId])
assert.equal(d.buildings.length,new Set(d.buildings.map(b=>b[0])).size)
assert.ok(d.buildings.length>=150&&d.buildings.every(([id,h])=>!ids.has(id)&&!custom.has(id)&&h>0&&d.sources[id].license==='ODbL-1.0'))
assert.ok(d.review.every(b=>!d.buildings.some(([id])=>id===b.id)))
assert.ok(d.replaceOuter.every(i=>Number.isInteger(i)&&i>=0&&i<outer.length))
assert.ok(d.canopy.length>1000&&d.canopy.every(([x,z,h,r])=>h>=3&&r>0&&nearby([x,z]).every(s=>gap([x,z],s)>s.w/2)))
assert.ok(d.fronts.length>=200&&d.fronts.every(f=>!custom.has(f.building)&&(ids.has(f.building)||d.buildings.some(([id])=>id===f.building))&&f.width>=2.6))
assert.ok(d.fronts.filter(f=>f.mode==='wood').length>=10,'timber frontage art missing')
const names=d.fronts.filter(f=>f.name).map(f=>f.name);assert.equal(names.length,new Set(names).size)
assert.ok(d.route.every(p=>nearby(p).some(s=>gap(p,s)<s.w*.5)),'route must use mapped road')
const ctx=new Proxy({}, {get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)})
globalThis.document={createElement:()=>({getContext:()=>ctx})}
const scene=new T.Scene()
const mask=missionStreet(scene,{...d,tileScale:.5})
assert.ok(mask(550,-510)&&mask(750,-1144)&&!mask(-900,900))
assert.ok(scene.children.length>=4)
for(const mesh of scene.children)assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite))
let visible=0
const provisional=(bilal.visuallyCorroborated||[]).map(b=>[b.id,b.render_height_m,[b.ring]])
assert.ok(provisional.length===1&&bilal.review.some(b=>b.id===provisional[0][0]),'Single explicitly corroborated review roof; source retained')
obstacles(d.buildings.concat(bilal.buildings,provisional));scenery.clear()
for(const pos of [[410,-510],[551.6,-509.9],[640,-570],[690,-750],[742,-1040],[754.8,-1144]])routeDetails(pos,(x,y,z,w,h,l,c,r,pitch,solid)=>{
 assert.ok([x,y,z,w,h,l].every(Number.isFinite));assert.equal(solid,false,'frontage must not add vehicle obstacles');visible++
},{...d,median:[],pavedAprons:true})
assert.ok(visible>400)
let count=0
for(let i=1;i<d.route.length;i++){
 const a=d.route[i-1],b=d.route[i],n=Math.ceil(dist(a,b)/2)
 for(let j=0;j<=n;j++){
  const p=a.map((v,k)=>v+(b[k]-v)*j/n)
  if(!nearby(p).some(s=>gap(p,s)<s.w*.5))continue
  assert.ok(!blocked(p,grade(...p),true),'source roof obstructs mapped route at '+p)
  count++
 }
}
assert.ok(count>300)
console.log('Amarapete:',d.buildings.length,'new accepted roofs,',d.fronts.length,'frontages,',names.length,'fictional names,',d.canopy.length,'historical canopy samples,',count,'drivable centreline checks')
