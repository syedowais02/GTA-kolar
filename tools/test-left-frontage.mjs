import assert from 'node:assert/strict'
import fs from 'node:fs'
import {leftFrontages,facadeDepth} from '../src/left-frontage.js'
import {init,nearby,gap} from '../src/roads.js'

const load=file=>JSON.parse(fs.readFileSync('public/'+file))
const [roads]=load('kolar.json')
init(roads)
const {fronts,route}=load('mission1/street-detail-fronts.json')
const rows=leftFrontages(fronts,route)
assert.equal(rows.filter(f=>f.gatewayBay).length,8)
assert.equal(rows.filter(f=>f.localSign&&!f.gatewayBay&&!f.corner&&!f.infill).length,8)
import {rightFrontages,roofSigns} from '../src/right-frontage.js'
const both=rightFrontages(rows,roads)
const bakery=both.find(f=>f.rightTrade==='bakery')
assert.ok(bakery&&Math.sin(bakery.yaw)<-.9&&Math.cos(bakery.yaw)>.15)
assert.equal(both.filter(f=>f.rightTrade&&f.infill).length,50)
assert.ok(roofSigns(both).some(b=>b.p[1]<-520))
let shells=0
for(const f of both.filter(f=>f.infill)){
 const [x,z]=f.p,s=Math.sin(f.yaw),c=Math.cos(f.yaw)
 facadeDepth(f,(u,y,v,w,h,d,paint,pitch,solid)=>{
  if(!solid)return
  shells++
  for(let i=0;i<=12;i++)for(let j=0;j<=8;j++){
   const a=u+w*(i/12-.5),b=v+d*(j/8-.5)
   const q=[x+c*a+s*b,z-s*a+c*b]
   for(const road of nearby(q))assert.ok(gap(q,road)>road.w/2+.3,`${f.label} encroaches on ${road.id}`)
  }
 })
}
assert.equal(shells,65)
console.log('Both sides from Clock Tower to the bakery clear of mapped roads')

import {marketSpots,terminalPoint} from '../src/ksrtc-approach.js'
import {fork,lowerJoin,grade,splitLevelOffset} from '../src/antaragange.js'
import {route as directions,dist,mix} from '../src/roads.js'
import {yardCollisions} from '../src/tankyard.js'
import {createCollisionIndex} from '../src/clearance.js'
for(const [u,d] of marketSpots){
 const p=terminalPoint(u,d)
 assert.ok(u<=14||u>=46)
 assert.ok(nearby(p).every(s=>gap(p,s)>s.w/2+2))
}
const path=directions(fork,lowerJoin),yard=createCollisionIndex()
yardCollisions(fork,yard)
assert.ok(path.some(p=>p[0]===184.2&&p[1]===-292))
assert.ok(splitLevelOffset(222.9,-364)<-2.5)
for(let i=1;i<path.length;i++){
 const a=path[i-1],b=path[i],n=Math.ceil(dist(a,b)*2)
 for(let k=0;k<n;k++){
  const p=mix(a,b,k/n),q=mix(a,b,(k+1)/n)
  assert.ok(!yard.blocked(p,grade(...p),true))
  assert.ok(Math.abs(grade(...p)-grade(...q))<dist(p,q)*.16)
 }
}
console.log('Tank fork, deep lane, yard clearance and KSRTC market setbacks passed')
