import fs from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {init,dist,mix,gap,route} from '../src/roads.js'
import {bpPaths,bpSpec,bpCustom,bpBridgeIds,bpSegments,bpLift,bpHalf,bpLower,bpService,bpRail,bpElevation,bpReserved} from '../src/bangarpet-plan.js'
import {bpEntries,bpCollisions,bpTraffic} from '../src/bangarpet-highway.js'
import {grade} from '../src/antaragange.js'
import {elevation} from '../src/bridge.js'
import {buildRoadSurface} from '../src/road-surface.js'
import {createCollisionIndex} from '../src/clearance.js'
const [roads]=JSON.parse(fs.readFileSync('public/kolar.json'));init(roads)
const source=roads.flatMap(([type,pts,w,source,id,name,oneway])=>pts.slice(1).map((b,i)=>({a:pts[i],b,w,id,type,source,name,oneway,length:dist(pts[i],b)})))
assert.equal(source.filter(bpCustom).length,bpSegments.length)
assert.ok(source.filter(s=>bpBridgeIds.has(s.id)).every(s=>s.w===10.5&&s.oneway&&bpCustom(s)))
assert.ok(bpPaths.every(p=>p.points.length===p.ids.length+1))
const filtered=buildRoadSurface(source.filter(bpCustom));for(const g of Object.values(filtered))assert.equal(g.attributes.position.count,0)
assert.ok(bpSegments.filter(s=>bpBridgeIds.has(s.id)).every(s=>bpLift(s,mix(s.a,s.b,.5))>6.9))
const layout=JSON.parse(fs.readFileSync('public/landmarks/bangarpet-highway.json'));
const index=createCollisionIndex();let samples=0,lowerChecks=0,maxGrade=0
for(const path of bpPaths){
 const own=bpSegments.filter(s=>bpPaths[s.path]===path)
 for(const reverse of [false,true]){
  let prev=null,last=null
  for(const s of reverse?[...own].reverse():own){
   const n=Math.ceil(s.length/.8),normal=[(s.b[1]-s.a[1])/s.length,(s.a[0]-s.b[0])/s.length]
   for(let j=0;j<=n;j++){
    const p=mix(s.a,s.b,(reverse?n-j:j)/n),h=grade(...p)+bpLift(s,p)
    if(last&&dist(last,p)>.01)maxGrade=Math.max(maxGrade,Math.abs(h-prev)/dist(last,p))
    if(prev!==null)assert.ok(Math.abs(h-prev)<.16,'elevation jump '+s.id+' '+p)
    const hh=elevation(p,prev??h)
    assert.ok(Math.abs(hh-h)<.24,'driver layer '+s.id+' '+p+' '+hh+' '+h)
    if(samples%72===0||j===0){index.clear();bpCollisions(p,index)}
    for(const lane of bpHalf(s,p)>4.8?[-3.5,0,3.5]:[-1.55,0,1.55]){
     const q=[p[0]+normal[0]*lane,p[1]+normal[1]*lane]
     assert.ok(!index.blocked(q,h,true),'blocked upper lane '+s.id+' '+q+' '+h);samples++
    }
    last=p;prev=h
   }
  }
 }
}
assert.ok(maxGrade<.065,'grade too steep '+maxGrade)
for(const s of source.filter(s=>bpLower(s)||bpService(s))){
 const p0=mix(s.a,s.b,.5);index.clear();bpCollisions(p0,index)
 for(let i=0,N=Math.ceil(s.length/.9);i<=N;i++){
  const p=mix(s.a,s.b,i/N),h=grade(...p)
  assert.ok(Math.abs(elevation(p,h)-h)<.15,'ground jumps '+s.id+' '+p)
  assert.ok(!index.blocked(p,h,true),'lower route blocked '+s.id+' '+p);lowerChecks++
 }
}
const railCross=bpRail.find(s=>gap([1220,1888],s)<5)
assert.ok(railCross&&bpRail.length>=4)
index.clear();bpCollisions([1221,1891],index)
let railChecks=0
for(const s of bpRail)for(let i=0,N=Math.ceil(s.length);i<=N;i++){
 const p=mix(s.a,s.b,i/N)
 if(p[0]<1160||p[0]>1285||p[1]<1870||p[1]>1930)continue
 assert.ok(!index.blocked(p,grade(...p),true),'pier obstructs mapped rail '+p);railChecks++
}
assert.ok(railChecks>20)
const bridgeMedian=[1222,1895];assert.ok(index.blocked(bridgeMedian,grade(...bridgeMedian)+7.1,true),'physical separator missing on deck')
const from=[1196.6,1838.5],to=[1215.9,1889.9],r=route(from,to),D=r.reduce((d,p,i)=>i?d+dist(r[i-1],p):d,0)
assert.ok(D>150,'ground shortcut to upper bridge '+D)
for(const high of [false,true]){
 let tri=0,draw=0
 for(const e of bpEntries({high,layoutData:layout})){const g=e.build();g.traverse(m=>{if(m.isMesh){assert.ok(m.geometry.attributes.position.array.every(Number.isFinite));tri+=m.geometry.attributes.position.count/3;draw++}})}
 assert.ok(tri<170000,'geometry budget '+tri);assert.ok(draw<120,'batch budget '+draw)
 console.log('Bangarpet',high?'high':'phone',tri,'whole-corridor triangles,',draw,'batches')
}
const scene=new T.Scene(),update=bpTraffic(scene);update([1220,1890],.02);assert.ok(scene.children.some(m=>m.visible))
assert.ok(layout.context.length>=20&&layout.trees.length>=5&&layout.scrub.length>=60)
for(const [x,z,r] of layout.scrub){const p=[x,z];assert.ok(nearbyScrub(p,r))}
function nearbyScrub(p,r){return source.filter(s=>gap(p,s)<40).every(s=>gap(p,s)>s.w/2+r+.5)&&bpRail.every(s=>gap(p,s)>r+4)}
console.log('Bangarpet source graph retained:',bpSegments.length,'custom segments;',samples,'upper lane and',lowerChecks,'lower road clearance checks; max estimated grade',Math.round(maxGrade*1000)/10+'%; source context roofs',layout.context.length)
