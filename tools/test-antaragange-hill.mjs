import fs from 'node:fs'
import assert from 'node:assert/strict'
import {grade} from '../src/antaragange.js'
import {hillBounds,hillBase,hillApproachLine,hillOffset,hillSample,hillStepSpecs,hillStepNearest,hillPedestrianOnly,hillPathReplaced,hillViews,hillCourtLevel} from '../src/hill-plan.js'
import {hillEntries,hillCollisions} from '../src/hill-scene.js'
import {init,dist,mix,gap,route} from '../src/roads.js'
import {createCollisionIndex} from '../src/clearance.js'
const roads=JSON.parse(fs.readFileSync('public/kolar.json'))[0],data=JSON.parse(fs.readFileSync('public/landmarks/antaragange-hill.json'));init(roads)
const raw=roads.find(r=>r[4]==='40006691');assert.deepEqual(raw[1],hillApproachLine)
assert.equal(hillOffset(0,0),0)
const [x1,x2,z1,z2]=hillBounds
for(const p of [[x1,-1100],[x2,-1100],[-2800,z1],[-2800,z2]])assert.equal(hillOffset(...p),0)
assert.ok(Math.abs(grade(...hillBase)-hillSample(...hillBase))<2)
assert.ok(hillCourtLevel>95&&hillCourtLevel<120)
let maxGrade=0,checks=0;const index=createCollisionIndex()
for(const [,h,[r]] of data.context)if(h!==null)index.outline(r)
for(let i=1;i<raw[1].length;i++){
 const a=raw[1][i-1],b=raw[1][i],L=dist(a,b),n=Math.ceil(L/.75),normal=[(b[1]-a[1])/L,(a[0]-b[0])/L]
 let prev=a
 for(let j=0;j<=n;j++){
  const p=mix(a,b,j/n),h=grade(...p)
  if(j)maxGrade=Math.max(maxGrade,Math.abs(h-grade(...prev))/dist(prev,p))
  if(p[0]<-1150){
   const local=createCollisionIndex();hillCollisions(p,local,data)
   for(const offset of [-1.55,0,1.55]){
    const q=[p[0]+normal[0]*offset,p[1]+normal[1]*offset]
    assert.ok(!local.blocked(q,grade(...q),true),'hill asset intersects mapped lane '+q)
    assert.ok(!index.blocked(q,grade(...q),true),'source roof intersects mapped lane '+q);checks++
   }
  }
  prev=p
 }
}
assert.ok(maxGrade<.095,'road grade discontinuity '+maxGrade)
let pathChecks=0
for(const s of hillStepSpecs){
 assert.ok(hillPathReplaced(s.a,s.b)&&s.hb>=s.ha)
 for(let i=1,N=Math.ceil(s.length);i<N;i++){
  const p=mix(s.a,s.b,i/N)
  if(p[0]<-2357)assert.ok(hillPedestrianOnly(p))
  assert.ok(Math.abs(hillStepNearest(p).h-grade(...p))<1.3,'step-terrain mismatch '+p)
  pathChecks++
 }
}
assert.equal(hillPedestrianOnly(hillBase),false)
for(const v of Object.values(hillViews)){
 const r=route(hillBase,v.position);assert.ok(r.length>0);assert.ok(dist(r.at(-1),v.position)>35,'vehicle route incorrectly reaches scenic footpath')
}
for(const high of [false,true]){
 let tris=0,draw=0
 for(const e of hillEntries(data,{high})){const g=e.build();g.traverse(o=>{if(o.isMesh){const p=o.geometry.attributes.position;assert.ok(p.array.every(Number.isFinite));tris+=(o.geometry.index?o.geometry.index.count:p.count)/3;draw++}})}
 assert.ok(tris<(high?850000:470000),'whole hill budget '+tris);assert.ok(draw<280,'batch budget '+draw)
 console.log('Antaragange',high?'high':'phone',tris,'whole contextual geometry triangles',draw,'batches')
}
console.log('Antaragange source road and stairs remain separate,',checks,'road lane checks,',pathChecks,'path samples, grade',Math.round(maxGrade*1000)/10+'%', 'source context roofs',data.context.length)
