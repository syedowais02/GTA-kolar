import fs from 'node:fs'
import assert from 'node:assert/strict'
import {init,nearby,gap,dist} from '../src/roads.js'
import {marketInfillCanopyClear} from '../src/market-street-life.js'
const load=p=>JSON.parse(fs.readFileSync('public/'+p)),layout=load('landmarks/market-corridor.json'),[roads,,,outer]=load('kolar.json')
const ix=layout.ksrtcRitiInfill;assert.ok(ix)
init(roads)
const ids=new Set(ix.added_source_ids),added=layout.buildings.filter(b=>ids.has(b[0]))
assert.equal(added.length,ids.size);assert.ok(added.length>=13)
const old=[]
for(const p of ['pilot/buildings.json','mission1/street.json','mission1/street-detail-roofs.json','landmarks/antaragange-context.json','landmarks/amarapete-context.json','landmarks/gangamma-temple.json']){
 const v=load(p);old.push(...(Array.isArray(v)?v:v.buildings||v.context))
}
assert.ok(old.every(b=>!ids.has(b[0])),'No duplicate source ID from existing world roof lists')
const bilal=load('landmarks/bilal-layout.json'),stadium=load('landmarks/stadium-context.json')
assert.ok(bilal.buildings.every(b=>!ids.has(b[0]))&&bilal.visuallyCorroborated.every(b=>!ids.has(b.id))&&stadium.buildings.every(b=>!ids.has(b.id)))
assert.ok(ix.confidence_candidate_ids.every(id=>!layout.corroborated.includes(id)))
const canopy=load('mission1/street-detail-canopy.json'),canopyClear=marketInfillCanopyClear({...layout,streetwallPass:null})
const conflicts=canopy.filter(p=>!canopyClear(p))
assert.equal(conflicts.length,3)
assert.ok(conflicts.every(p=>p[0]>380&&p[0]<400&&p[1]>-570&&p[1]<-550))

const fronts=layout.fronts.filter(f=>ids.has(f.building))
assert.ok(fronts.length>20&&fronts.every(f=>f.unlabelled===true&&f.name===''||f.streetwallNamed===true&&f.evidence),'No invented business identity')
for(const [id,h,[r]] of added){
 const s=layout.sources[id];assert.ok(s.source&&s.license)
 assert.ok(h>=2&&r.length>=3&&r.every(p=>nearby(p).every(w=>gap(p,w)>w.w*.5+.33)),'road-border clearance '+id)
 if(s.retained_area_fraction!==undefined)assert.ok(s.originalRing?.length>=3&&s.retained_area_fraction>=.83)
 if(s.source_geometry_class==='confidence_candidate')assert.ok(s.height_model_estimate.valid_in_polygon_pixel_count>=3&&s.height_model_estimate.presence_score_uncalibrated>=.65&&s.review_reasons.every(r=>r.startsWith('confidence_below_')))
}
function inside(p,ring){let hit=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[i],b=ring[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<a[0]+(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1]))hit=!hit}return hit}
function cross(a,b,c){return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])}
function meets(a,b,c,d){return cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0}
function intersects(a,b,r){return inside(a,r)||inside(b,r)||r.some((p,i)=>meets(a,b,p,r[(i+1)%r.length]))}
function linePoint(path,s){for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],l=dist(a,b);if(s<=l||i===path.length-1){const t=Math.max(0,Math.min(1,s/l));return [a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]}s-=l}return path[0]}
function nearest(p,path){let result,d=Infinity;for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],x=b[0]-a[0],z=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*x+(p[1]-a[1])*z)/(x*x+z*z))),q=[a[0]+x*t,a[1]+z*t],l=dist(p,q);if(l<d){d=l;result=q}}return result}
const ranges=[layout.route,layout.opposite],oldRings=old.concat(layout.buildings.filter(b=>!ids.has(b[0])&&!(layout.streetwallPass?.addedIds||[]).includes(b[0]))).map(b=>layout.sources[b[0]]?.priorRenderRing??b[2][0]).filter(r=>r.some(p=>p[0]>260&&p[0]<570&&p[1]>-980&&p[1]<-455)),newRings=added.map(b=>b[2][0])
const coverage=[]
for(const depth of [12,20,30])for(let side=0;side<2;side++){
 let before=0,after=0
 for(let s=1;s<402;s+=2){
  const p=linePoint(ranges[side],s),a=linePoint(ranges[side],s-.4),b=linePoint(ranges[side],s+.4),l=dist(a,b)
  let n=[(b[1]-a[1])/l,(a[0]-b[0])/l];const q=nearest(p,ranges[1-side])
  if((q[0]-p[0])*n[0]+(q[1]-p[1])*n[1]>0)n=n.map(x=>-x)
  const end=[p[0]+n[0]*depth,p[1]+n[1]*depth],prior=oldRings.some(r=>intersects(p,end,r))
  if(prior)before+=2
  if(prior||newRings.some(r=>intersects(p,end,r)))after+=2
 }
 coverage.push({depth,side,before,after})
}
assert.ok(coverage[0].after-coverage[0].before>=75&&coverage[1].after-coverage[1].before>=25)
console.log('KSRTC–Riti source infill:',JSON.stringify({roofs:added.length,frontages:fronts.length,canopyCentersSuppressed:conflicts.length,coverage}))
