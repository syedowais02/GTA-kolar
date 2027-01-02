import fs from 'node:fs'
import assert from 'node:assert/strict'
import {init,nearby,gap,dist,mix,route} from '../src/roads.js'
import {inGround} from '../src/civic-grounds.js'
import {apmcEntries,apmcCollisions,apmcBuildings,apmcReserved} from '../src/apmc-market.js'
const l=JSON.parse(fs.readFileSync('public/landmarks/apmc-market.json')),roads=JSON.parse(fs.readFileSync('public/kolar.json'))[0]
init(roads)
assert.equal(l.custom.length,44);assert.equal(l.context.length,59)
assert.equal(new Set([...l.custom.map(r=>r.id),...l.context.map(r=>r[0])]).size,103)
const rect=(x,z,w,d,a)=>[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]].map(([u,v])=>[x+Math.cos(a)*u+Math.sin(a)*v,z-Math.sin(a)*u+Math.cos(a)*v])
function checkRing(r,pad=.10){
 for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length],N=Math.ceil(dist(a,b)/.5);for(let j=0;j<=N;j++){
  const p=mix(a,b,j/N)
  for(const s of nearby(p))assert.ok(gap(p,s)>s.w/2+pad,'geometry near mapped lane '+s.id+' '+p)
 }}
}
for(const r of l.custom){const q=rect(...r.rect);checkRing(q);assert.ok(q.filter(p=>inGround(p,r.p)).length>=3)}
for(const [k,x,z,a] of l.props){const [w,d]=k==='truck'?[7.3,2.35]:k==='crates'?[1.92,1.15]:k==='bulk'?[3.5,1.8]:[.55,.45];checkRing(rect(x,z,w,d,a));assert.ok(inGround([x,z],l.ring))}
const nh75=JSON.parse(fs.readFileSync('public/landmarks/nh75-context.json'));const highwayIds=new Set(nh75.context.map(r=>r[0]).concat(nh75.fuelRoof[0]));assert.ok([...l.custom.map(r=>r.id),...l.context.map(r=>r[0])].every(id=>!highwayIds.has(id)))
const collisions=[];apmcCollisions([-1620,972],{box:(x,y,z,w,h,d,a=0)=>collisions.push([x,z,w,d,a])},l)
for(const c of collisions)checkRing(rect(...c),.05)
assert.ok(apmcReserved(-1630,990,l));assert.equal(apmcBuildings(l).length,l.custom.length)
assert.ok(l.wall.length>50&&l.trees.length>=4);for(const [x,z] of l.wear){assert.ok(inGround([x,z],l.ring));assert.ok(nearby([x,z]).some(s=>s.id.startsWith('69632')||['792452690','792478543'].includes(s.id)))}
const start=[-1736.2,893.4],target=[-1592.1,962.5]
assert.ok(route(start,target).length>2)
for(const high of [false,true]){
 const entries=apmcEntries(l,{high});let tr=0;for(const r of entries){const mesh=r.build();assert.ok(mesh.geometry.attributes.position.count>0);assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite));tr+=mesh.geometry.attributes.position.count/3;mesh.geometry.dispose()}
 assert.ok(entries.length<=45);assert.ok(tr<(high?450000:218000))
 console.log('APMC '+(high?'high':'phone')+': '+tr+' triangles / '+entries.length+' batches')
}
console.log('APMC provenance/mesh/road/collider checks passed, '+collisions.length+' colliders.')
