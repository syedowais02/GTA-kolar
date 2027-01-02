import fs from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {init,dist,mix,gap,route} from '../src/roads.js'
import {tmPaths,tmSpec,tmCustom,tmBridgeIds,tmSegments,tmLift,tmHalf,tmLower,tmService,tmElevation,tmReserved} from '../src/tamaka-plan.js'
import {tmEntries,tmCollisions,tmTraffic} from '../src/tamaka-highway.js'
import {grade} from '../src/antaragange.js'
import {elevation} from '../src/bridge.js'
import {buildRoadSurface} from '../src/road-surface.js'
import {createCollisionIndex} from '../src/clearance.js'
const [roads]=JSON.parse(fs.readFileSync('public/kolar.json'));init(roads)
const source=roads.flatMap(([type,pts,w,source,id,name,oneway])=>pts.slice(1).map((b,i)=>({a:pts[i],b,w,id,type,source,name,oneway,length:dist(pts[i],b)})))
assert.equal(source.filter(tmCustom).length,tmSegments.length)
assert.ok(source.filter(s=>tmBridgeIds.has(s.id)).every(s=>s.w===7&&s.oneway&&tmCustom(s)))
assert.ok(tmPaths.every(p=>p.points.length===p.ids.length+1))
const filtered=buildRoadSurface(source.filter(tmCustom));for(const g of Object.values(filtered))assert.equal(g.attributes.position.count,0)
assert.ok(tmSegments.filter(s=>tmBridgeIds.has(s.id)).every(s=>tmLift(s,mix(s.a,s.b,.5))>5.7))
const layout=JSON.parse(fs.readFileSync('public/landmarks/tamaka-highway.json'));
const index=createCollisionIndex();let samples=0,lowerChecks=0,maxGrade=0
for(const path of tmPaths){
 const own=tmSegments.filter(s=>tmPaths[s.path]===path)
 for(const reverse of [false,true]){
  let prev=null,last=null
  for(const s of reverse?[...own].reverse():own){
   const n=Math.ceil(s.length/.8),normal=[(s.b[1]-s.a[1])/s.length,(s.a[0]-s.b[0])/s.length]
   for(let j=0;j<=n;j++){
    const p=mix(s.a,s.b,(reverse?n-j:j)/n),h=grade(...p)+tmLift(s,p)
    if(last&&dist(last,p)>.01)maxGrade=Math.max(maxGrade,Math.abs(h-prev)/dist(last,p))
    if(prev!==null)assert.ok(Math.abs(h-prev)<.16,'elevation jump '+s.id+' '+p)
    const hh=elevation(p,prev??h)
    assert.ok(Math.abs(hh-h)<.24,'driver layer '+s.id+' '+p+' '+hh+' '+h)
    if(samples%72===0||j===0){index.clear();tmCollisions(p,index)}
    for(const lane of tmHalf(s,p)>4.8?[-3.5,0,3.5]:[-1.55,0,1.55]){
     const q=[p[0]+normal[0]*lane,p[1]+normal[1]*lane]
     assert.ok(!index.blocked(q,h,true),'blocked upper lane '+s.id+' '+q+' '+h);samples++
    }
    last=p;prev=h
   }
  }
 }
}
assert.ok(maxGrade<.065,'grade too steep '+maxGrade)
for(const s of source.filter(s=>tmLower(s)||tmService(s))){
 const p0=mix(s.a,s.b,.5);index.clear();tmCollisions(p0,index)
 for(let i=0,N=Math.ceil(s.length/.9);i<=N;i++){
  const p=mix(s.a,s.b,i/N),h=grade(...p)
  assert.ok(Math.abs(elevation(p,h)-h)<.15,'ground jumps '+s.id+' '+p)
  assert.ok(!index.blocked(p,h,true),'lower route blocked '+s.id+' '+p);lowerChecks++
 }
}
index.clear();tmCollisions([3526,145],index)
// Median midpoint lies between the actual independent mapped bridge ways.
const deckMid=[3528.2,145.3];assert.ok(index.blocked(deckMid,grade(...deckMid)+5.85,true),'physical separator missing on deck')
const from=[3464,121.3],to=[3524.7,139.8],r=route(from,to),D=r.reduce((d,p,i)=>i?d+dist(r[i-1],p):d,0)
assert.ok(D>160,'ground shortcut to upper bridge '+D)
for(const high of [false,true]){
 let tri=0,draw=0
 for(const e of tmEntries({high,layoutData:layout})){const g=e.build();g.traverse(m=>{if(m.isMesh){assert.ok(m.geometry.attributes.position.array.every(Number.isFinite));tri+=m.geometry.attributes.position.count/3;draw++}})}
 assert.ok(tri<250000,'geometry budget '+tri);assert.ok(draw<200,'batch budget '+draw)
 console.log('Tamaka',high?'high':'phone',tri,'whole-corridor triangles,',draw,'batches')
}
const scene=new T.Scene(),update=tmTraffic(scene);update([3526,145],.02);assert.ok(scene.children.some(m=>m.visible))
assert.ok(layout.context.length>=200&&layout.industrial.length>=60&&layout.fields.length>=8&&layout.trees.length>=5&&layout.scrub.length>=60)
for(const [x,z,r] of layout.scrub){const p=[x,z];assert.ok(nearbyScrub(p,r))}
function nearbyScrub(p,r){return source.filter(s=>gap(p,s)<40).every(s=>gap(p,s)>s.w/2+r+.5)}
console.log('Tamaka source graph retained:',tmSegments.length,'custom segments;',samples,'upper lane and',lowerChecks,'lower road clearance checks; max estimated grade',Math.round(maxGrade*1000)/10+'%; source context roofs',layout.context.length)
