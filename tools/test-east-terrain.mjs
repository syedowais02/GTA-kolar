import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as T from 'three'
import {init,dist,mix,nearby,gap} from '../src/roads.js'
import {grade,visualGround,slopeGround,slopeRegions} from '../src/antaragange.js'

import {eastSource,eastTerrainOffset,gangammaBilalCorrection,gangammaBilalPath,gangammaBilalPoint,gangammaBilalTarget,gangammaBilalLength,ritiDescentPath,ritiEntranceCorrection} from '../src/east-terrain.js'
import {elevation} from '../src/bridge.js'
import {buildGround,tunnelGround,underpassDepth,tunnelCenter} from '../src/underpass.js'
import {station} from '../src/drive.js'
import grid from '../src/east-terrain-grid.json' with { type: 'json' }
import mbgrid from '../src/mb-terrain-grid.json' with { type: 'json' }
const [roads]=JSON.parse(fs.readFileSync('public/kolar.json'));init(roads)
const way=id=>roads.find(r=>r[4]===id)[1]
function trim(id,start,end){const p=way(id),a=p.findIndex(q=>q+''===start+''),b=p.findIndex(q=>q+''===end+'');assert.ok(a>=0&&b>=0);return a<=b?p.slice(a,b+1):p.slice(b,a+1).reverse()}
assert.equal(grid.source_sha256,mbgrid.source_sha256)
assert.equal(grid.datum_m_EGM2008,mbgrid.datum_m_EGM2008)
assert.equal(grid.relative_elevation_m.length,grid.width*grid.height)
const templeBranch=[[551.6,-509.9],[553.3,-573.2],[616.2,-569.2],[662,-568.3],[662.9,-621.7],[692.5,-751.8],[720.3,-869.9],[731.4,-960.2],[742.2,-1040.6],[754.8,-1144]]
const otherBranch=[[506,-502.8],[512.3,-578.4],[534.4,-785.9]]
assert.ok(grade(...templeBranch[0])>1)
assert.ok(grade(...templeBranch.at(-1))<-12)
assert.ok(grade(...otherBranch.at(-1))< -2.5)
for(const p of [station,[277.45,-497.71],[234,-546],[151,-468.6],[0,0],[-180,-600],[-579,-614]])assert.equal(eastTerrainOffset(...p),0,'previous region changed')
let maxSlope=0,points=0
const mappedMain=[[356.9,-571.2],[362.4,-569.2],...trim('792443180',[362.4,-569.2],[351.9,-521.1]).slice(1),...trim('133638065',[351.9,-521.1],[659.2,-530.9]).slice(1)]
const mappedBranch=[[551.6,-509.9],[553.3,-573.2],...trim('133638021',[553.3,-573.2],[662,-568.3]).slice(1),...trim('72102109',[662,-568.3],[754.8,-1144]).slice(1)]
const mappedOther=trim('133639078',[506,-502.8],[534.4,-785.9])
for(const path of [mappedMain,mappedBranch,mappedOther]){
 let last=null
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i],n=Math.ceil(dist(a,b)/1.0)
  for(let j=0;j<=n;j++){
   const p=mix(a,b,j/n),h=grade(...p)
   assert.ok(Number.isFinite(h)&&Math.abs(h-elevation(p,0))<1e-8,'driver differs from grade')
   assert.ok(nearby(p).some(s=>gap(p,s)<8),'route anchor off mapped road: '+p)
   if(last&&dist(last.p,p)>.0001)maxSlope=Math.max(maxSlope,Math.abs(h-last.h)/dist(last.p,p))
   last={p,h};points++
  }
 }
}
assert.ok(maxSlope<.08,'excessive model road grade')
for(const p of [[662.9,-621.7],[692.5,-751.8],[720.3,-869.9],[720,-879],[756,-1153.3]]){
 assert.ok(Math.abs(grade(...p)-eastSource(...p))<.01)
}
// Resident correction: descend on the first half of the 72102109
// drive, then nearly level out; maintain the original source endpoint
// elevations, vehicle/ground consistency, and smooth lateral blending.
assert.deepEqual(gangammaBilalPath,trim('72102109',[720,-879],[756,-1153.3]),'road correction follows exact OSM alignment')
const half=gangammaBilalLength/2
const initial=grade(...gangammaBilalPoint(0)),middle=grade(...gangammaBilalPoint(half)),end=grade(...gangammaBilalPoint(gangammaBilalLength))
assert.ok(initial-middle>5&&middle-end<.8)
assert.ok(Math.abs(initial-eastSource(...gangammaBilalPoint(0)))<.001)
assert.ok(Math.abs(end-eastSource(...gangammaBilalPoint(gangammaBilalLength)))<.001)
let prior=initial,maxFirst=0,maxSecond=0,previousSlope=null,maxStep=0
for(let s=1;s<=gangammaBilalLength;s++){
 const p=gangammaBilalPoint(s),h=grade(...p),slope=prior-h
 assert.ok(Math.abs(h-gangammaBilalTarget(s))<.001)
 assert.ok(Math.abs(h-elevation(p,0))<1e-8)
 assert.ok(slope>=-.001,'unexpected rise along corrected route')
 if(s<half)maxFirst=Math.max(maxFirst,slope);else if(s>half+1)maxSecond=Math.max(maxSecond,slope)
 if(previousSlope!==null)maxStep=Math.max(maxStep,Math.abs(slope-previousSlope))
 previousSlope=slope;prior=h
}
assert.ok(maxFirst<.075&&maxFirst>.07,'initial descent should now be steeper')
const drop=s=>initial-grade(...gangammaBilalPoint(s))
assert.ok(drop(20)>1.0&&drop(40)>2.4,'steepen the first 40m, not the halfway point')
assert.ok(drop(10)>.40,'initial turn must descend sooner')
// Exact continuity with the previous approved midpoint and latter profile.
const sourceEnd=eastSource(...gangammaBilalPoint(gangammaBilalLength))
const sourceMiddle=sourceEnd+.60, length=gangammaBilalLength-half
for(let s=half;s<=gangammaBilalLength;s+=.5){
 const t=(s-half)/length,t2=t*t,t3=t2*t
 const old=(2*t3-3*t2+1)*sourceMiddle+(t3-2*t2+t)*(-.60/length)*length+(-2*t3+3*t2)*sourceEnd+(t3-t2)*length*(-.006)
 assert.ok(Math.abs(grade(...gangammaBilalPoint(s))-old)<.001,'approved second-half profile changed')
}
assert.ok(maxSecond<.01,'second half is not nearly level')
assert.ok(maxStep<.004,'slope change is abrupt')
for(const s of [15,40,90,half,half+25,gangammaBilalLength-10]){
 const p=gangammaBilalPoint(s)
 const near=gangammaBilalPoint(s+.1),dx=near[0]-p[0],dz=near[1]-p[1],l=Math.hypot(dx,dz)
 for(const sign of [-1,1]){
  const at=d=>[p[0]+sign*dz/l*d,p[1]-sign*dx/l*d]
  assert.ok(Math.abs(gangammaBilalCorrection(...at(3))-gangammaBilalCorrection(...p))<.015)
  assert.equal(gangammaBilalCorrection(...at(48)),0)
  let last=grade(...p)
  for(let d=.5;d<=48;d+=.5){const h=grade(...at(d));assert.ok(Math.abs(h-last)<.12,'abrupt side terrain seam');last=h}
 }
}
console.log('Gangamma→Bilal resident profile:',gangammaBilalLength.toFixed(1)+'m, first half drops '+(initial-middle).toFixed(2)+'m (max slope '+(maxFirst*100).toFixed(1)+'%), remaining half '+(middle-end).toFixed(2)+'m (max '+(maxSecond*100).toFixed(2)+'%).')
// The Riti/Jawa turn keeps its old junction and fork height but
// descends earlier. Samples exercise actual vehicle and terrain height.
const [ra,rb]=ritiDescentPath,rl=dist(ra,rb),rp=s=>mix(ra,rb,s/rl)
const rstart=grade(...ra),rfinish=grade(...rb)
assert.ok(Math.abs(rstart+4.850)<.003&&Math.abs(rfinish+6.390)<.003)
assert.ok(rstart-grade(...rp(5))>.24&&rstart-grade(...rp(10))>.65)
let rPrev=rstart,rSlope=0,rPrior=null
for(let s=.25;s<rl;s+=.25){
 const q=rp(s),h=grade(...q),delta=(rPrev-h)*4
 assert.ok(Math.abs(h-elevation(q,0))<1e-8,'driver grade mismatch at Jawa')
 assert.ok(delta>-.005&&delta<.105,'unexpected steep step')
 if(rPrior!==null)assert.ok(Math.abs(delta-rPrior)<.018,'abrupt grade discontinuity at Jawa')
 rSlope=Math.max(rSlope,delta);rPrior=delta;rPrev=h
}
assert.ok(rSlope>.085)
for(const p of ritiDescentPath.slice(1))assert.ok(Math.abs(ritiEntranceCorrection(...p))<1e-9)
console.log('Riti/Jawa entrance: first 10m drops '+(rstart-grade(...rp(10))).toFixed(2)+'m, max slope '+(rSlope*100).toFixed(1)+'%, unchanged V-cross drop '+(rstart-rfinish).toFixed(2)+'m.')

// Mesh patches are disjoint, and flat surrounding terrain never overlaps.
const scene=new T.Scene();slopeGround(scene,new T.MeshLambertMaterial())
assert.equal(scene.children.length,slopeRegions.length)
for(let i=0;i<slopeRegions.length;i++){
 const [a,b,c,d]=slopeRegions[i],g=scene.children[i].geometry.attributes.position
 for(let j=i+1;j<slopeRegions.length;j++){
  const [e,f,k,l]=slopeRegions[j]
  assert.ok(Math.min(b,f)<=Math.max(a,e)||Math.min(d,l)<=Math.max(c,k),'terrain region overlap')
 }
 for(let j=0;j<g.count;j+=43){
  assert.ok(Math.abs(g.getY(j)-visualGround(g.getX(j),g.getZ(j))+.045)<.0002,'ground surface not shared grade')
 }
}
const patch=tunnelGround(new T.Scene())
for(const p of [[234,-546],[450,-520],[660,-570],[755,-1144],[1060,-1400],[-579,-614]]){
 const boxes=[];buildGround(p,(...args)=>boxes.push(args),patch)
 for(const [x,y,z,w,h,l] of boxes)for(const [a,b,c,d] of slopeRegions){
  assert.ok(!(Math.min(x+w/2,b)-Math.max(x-w/2,a)>1e-5&&Math.min(z+l/2,d)-Math.max(z-l/2,c)>1e-5))
 }
}
assert.equal(underpassDepth(tunnelCenter),-3.25)
console.log('Eastern road grade: '+points+' actual corridor samples, model max '+(maxSlope*100).toFixed(1)+'% road slope, '+grade(...templeBranch[0]).toFixed(2)+'m → '+grade(...templeBranch.at(-1)).toFixed(2)+'m relative Clock Tower; old station and tunnel unchanged; disjoint clipped terrain checked.')

// The camera may cull whole tiles but must never lose a strip of terrain.
const tiled=new T.Scene()
const stream=slopeGround(tiled,new T.MeshLambertMaterial(),{streamed:true})
stream.update([0,0])
const indexCount=group=>group.children.reduce((sum,m)=>sum+m.geometry.index.count,0)
assert.ok(indexCount(tiled)>0&&indexCount(tiled)<indexCount(scene))
for(const {geometry:g} of tiled.children){
 g.computeBoundingSphere()
 assert.ok(g.boundingSphere.radius<90)
 assert.ok(g.index.count<=48*48*6)
}
