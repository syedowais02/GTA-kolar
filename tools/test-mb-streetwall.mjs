import fs from 'node:fs'
import assert from 'node:assert/strict'
import {init,nearby,gap,dist} from '../src/roads.js'
import {marketInfillCanopyClear} from '../src/market-street-life.js'
import {activityPlan,marketEdgePlan} from '../src/market-streets.js'
const load=p=>JSON.parse(fs.readFileSync('public/'+p)),layout=load('landmarks/market-corridor.json'),[roads,,,outer]=load('kolar.json')
init(roads)
const plan=layout.streetwallPass,added=new Set(plan.addedIds),approx=new Set(plan.approximateIds)
assert.ok(plan.acceptedSourceIds.length===2&&approx.size>=20&&plan.addedFacadeBays>=30)
const rs=layout.buildings.filter(b=>added.has(b[0]));let checks=0
for(const [id,h,[r]] of rs){
 const s=layout.sources[id]
 assert.ok(s.license&&s.source&&h>=3&&r.length>=3)
 assert.equal(s.source_geometry_class,approx.has(id)?'visual_streetwall_approximation':'accepted')
 assert.ok(!layout.review.some(q=>q.id===id))
 if(approx.has(id)){assert.ok(s.observedSpan&&s.modelChainage[0]>=s.observedSpan[0]&&s.modelChainage[1]<=s.observedSpan[1])
 assert.ok(s.side!==0||s.modelChainage[1]<=250||s.modelChainage[0]>=305,'preserve open west yard')
 assert.ok(s.side!==1||s.modelChainage[1]<=245||s.modelChainage[0]>=276,'preserve east gap')}
 for(let i=0;i<r.length;i++){
  const a=r[i],b=r[(i+1)%r.length],n=Math.ceil(dist(a,b)/.45)
  for(let j=0;j<=n;j++){const t=j/n,p=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];assert.ok(nearby(p).every(s=>gap(p,s)>s.w*.5+.64),id);checks++}
 }
}
const fronts=layout.fronts.filter(f=>f.streetwallNamed)
for(const name of ['REDDY ELECTRONICS & HOME APPLIANCES','SANGEETHA GADGETS','PHONORANGE','SARA MOBILES','APOLLO PHARMACY','ROYAL FURNITURES'])assert.ok(fronts.some(f=>f.name===name))
assert.ok(layout.fronts.some(f=>f.feature==='reddy'&&f.width>11&&f.evidence.includes('January 2026')))
for(const f of layout.fronts.filter(f=>approx.has(f.building)))assert.ok(f.streetwall&&f.unlabelled&&!f.name||f.streetwallNamed&&f.evidence)
assert.ok(plan.coverage.filter(c=>c.depth===12).reduce((n,c)=>n+c.after_m-c.before_m,0)>=150)
const old={...layout,buildings:layout.buildings.filter(b=>!added.has(b[0])),fronts:layout.fronts.filter(f=>!added.has(f.building)),streetwallPass:null}
const all=layout.buildings.concat(load('mission1/street.json').buildings,load('landmarks/amarapete-context.json').buildings)
const activity=activityPlan(layout,all,marketEdgePlan(layout,all))
const original=activityPlan(old,old.buildings,marketEdgePlan(old,old.buildings))
assert.ok(activity.bikes.length>=original.bikes.length)
const clear=marketInfillCanopyClear(layout)
for(const [id,h,[r]] of rs){const c=[r.reduce((v,p)=>v+p[0],0)/r.length,r.reduce((v,p)=>v+p[1],0)/r.length];if(r.length===4)assert.ok(!clear(c),id)}
console.log('Visual frontage:',rs.length,'added envelopes,',plan.addedFacadeBays,'additional bays,',checks,'road clearance samples;',fronts.length,'approximate named storefronts;',activity.bikes.length,'safe parked bikes vs',original.bikes.length,'before.')
