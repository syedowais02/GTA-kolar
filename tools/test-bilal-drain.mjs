import fs from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {init,dist,mix,gap,nearby} from '../src/roads.js'
import {bilalDrainEntries,bilalDrainCollisions,drainWaterY} from '../src/bilal-drain.js'
import {drainSource,drainCenter,drainLimits,drainWidths,drainGroundOffset,bridgeCenter,bridgePoint,onDrainBridge,bridgeSpan,replacedStreamPieces} from '../src/bilal-drain-plan.js'
import {grade,visualGround,slopeGround} from '../src/antaragange.js'
import {eastSource} from '../src/east-terrain.js'
import {elevation} from '../src/bridge.js'
import {createCollisionIndex} from '../src/clearance.js'
import {createStreamer} from '../src/streaming.js'
const [roads,,features]=JSON.parse(fs.readFileSync('public/kolar.json'));init(roads)
const source=features.find(([k,pts])=>k==='stream'&&pts.some(p=>p+''===drainSource[1]+''))[1]
for(const p of drainSource)assert.ok(source.some(q=>p+''===q+''),'waterway centreline changed')
const way=roads.find(r=>r[4]==='792116342');assert.ok(gap(bridgeCenter,{a:way[1][0],b:way[1][1],length:dist(...way[1])})<1e-7)
assert.ok(Math.abs(bridgeCenter[1]-drainCenter(bridgeCenter[0]))<1e-7)
assert.ok(replacedStreamPieces([694,-1170.6],[775.3,-1184.5]).length===0)
assert.ok(replacedStreamPieces([0,0],[30,0]).length===1)
assert.equal(drainGroundOffset(0,0),0)
assert.ok(drainWaterY(bridgeCenter[0])<grade(...bridgeCenter)-1.6)
assert.ok(visualGround(...bridgeCenter)<drainWaterY(bridgeCenter[0])-.8)
const index=createCollisionIndex();bilalDrainCollisions(bridgeCenter,index)
let checked=0
for(const p of nearby(bridgeCenter,2)){
 if(gap(bridgeCenter,p)>130)continue
 const {a,b,length,w}=p,dx=(b[0]-a[0])/length,dz=(b[1]-a[1])/length
 for(let i=0,N=Math.ceil(length/.7);i<=N;i++)for(const off of [-Math.min(1.15,w/2-.8),0,Math.min(1.15,w/2-.8)]){
  const q=mix(a,b,i/N);q[0]+=dz*off;q[1]-=dx*off
  assert.ok(!index.blocked(q,grade(...q),true),'bridge/drain collides with mapped travel lane '+p.id+' '+q)
  if(!onDrainBridge(...q,.8))assert.ok(Math.abs(drainGroundOffset(...q))<.13,'adjacent travel lane unexpectedly excavated')
  checked++
 }
}
let solidAtBank=0;for(let x=660;x<840;x+=1.8){const z=drainCenter(x)-drainWidths(x).north*.71;if(!onDrainBridge(x,z,1.5)&&index.blocked([x,z],grade(x,z),false))solidAtBank++}
assert.ok(solidAtBank>40,'exposed canal has no off-road contacts')
const north=[[749.8,-1188],[749.8,-1191.8],[740.8,-1203.2],[738.1,-1218.4],[738.5,-1227.1],[742.6,-1240],[749.4,-1251.7],[761.6,-1277.9],[766.3,-1298.3]]
let last=null,peak=0
for(let i=1;i<north.length;i++)for(let j=0,n=Math.ceil(dist(north[i-1],north[i]));j<=n;j++){
 const p=mix(north[i-1],north[i],j/n),h=grade(...p)
 assert.ok(Math.abs(h-eastSource(...p))<.04,'raw DSM descent lost to artificial feathering')
 assert.ok(Math.abs(elevation(p,0)-h)<1e-7)
 if(last&&dist(last.p,p)>1e-5){const slope=(last.h-h)/dist(last.p,p);assert.ok(slope>=-.004,'unexpected uphill after crossing');peak=Math.max(peak,slope)}last={p,h}
}
assert.ok(grade(...north[0])-grade(...north.at(-1))>1.8&&peak<.065)
const scene=new T.Scene(),entries=bilalDrainEntries(scene),stream=createStreamer(scene,entries,{loadRadius:320,keepRadius:540});stream.update([0,0]);assert.equal(scene.children.length,0);stream.update(bridgeCenter);assert.equal(scene.children.length,3)
let triangles=0,surfaces=0,deck=false
for(const group of scene.children)group.traverse(o=>{if(!o.geometry)return;const g=o.geometry,p=g.attributes.position;triangles+=g.index?g.index.count/3:p.count/3;for(const v of p.array)assert.ok(Number.isFinite(v));if(o.userData.bilalWater){surfaces++;for(let i=0;i<p.count;i+=6){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);assert.ok(Math.abs(y-drainWaterY(x))<.001);if(Math.abs(x-bridgeCenter[0])<3)assert.ok(y<grade(x,z)-1.3)}}if(o.name.includes('Bridge deck'))deck=true})
assert.equal(surfaces,3);assert.ok(deck);assert.ok(triangles<85000,'local channel geometry budget exceeded')
stream.update([0,0]);assert.equal(scene.children.length,0)
console.log('Bilal drainage:',checked,'lane samples clear, bridge crossing',bridgeCenter.map(x=>x.toFixed(2)).join(', '),'after bridge slope',((grade(...north[0])-grade(...north.at(-1)))).toFixed(2)+'m down, peak '+(peak*100).toFixed(2)+'%; '+triangles+' triangles across three streamed drainage tiles.')
