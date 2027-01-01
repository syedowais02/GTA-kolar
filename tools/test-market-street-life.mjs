import fs from 'node:fs'
import assert from 'node:assert/strict'
import {init,gap,nearby,dist} from '../src/roads.js'
import {pavedWidth} from '../src/road-hierarchy.js'
import {marketEdgePlan} from '../src/market-streets.js'
import {marketLifePlan,marketLifeEntries} from '../src/market-street-life.js'
const load=p=>JSON.parse(fs.readFileSync('public/'+p)),layout=load('landmarks/market-corridor.json')
const [roads]=load('kolar.json');init(roads)
// Use the surrounding high-detail source polygon set as well as the
// market's new roofs, not just the subset of roof records in its JSON.
const roofs=load('pilot/buildings.json').concat(layout.buildings,load('mission1/street.json').buildings,load('mission1/street-detail-roofs.json').buildings,load('landmarks/amarapete-context.json').buildings,load('landmarks/antaragange-context.json').buildings,load('landmarks/gangamma-temple.json').context).filter(b=>b?.[2]?.[0]?.some(([x,z])=>x>290&&x<830&&z<-460&&z>-1150))
const edges=marketEdgePlan(layout,roofs),p=marketLifePlan(layout,roofs,edges)
assert.ok(p.surfaces.length>1000&&p.props.length>70&&p.grates.length>20)
let checks=0
const clear=q=>{assert.ok(nearby(q).every(r=>gap(q,r)>Math.max(r.w,pavedWidth(r))/2+.20),JSON.stringify(q));checks++}
function center(a,b){return [(a[0]+b[0])/2,(a[1]+b[1])/2]}
function inside(p,r){let hit=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<a[0]+(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1]))hit=!hit}return hit}
const rings=roofs.map(r=>r[2][0]).concat([layout.theatre.ring,layout.burialGround.ring,...(layout.ksrtcRitiInfill?.reservedRings||[])])
const bounds=rings.map(r=>{const x=r.map(p=>p[0]),z=r.map(p=>p[1]);return [r,Math.min(...x),Math.max(...x),Math.min(...z),Math.max(...z)]})
function verify(q){clear(q);for(const [r,a,b,c,d] of bounds)if(q[0]>=a&&q[0]<=b&&q[1]>=c&&q[1]<=d)assert.ok(!inside(q,r),'source roof/yard intersection '+JSON.stringify(q))}
for(const {ring:r} of p.surfaces)for(const q of [...r,center(r[0],r[1]),center(r[1],r[2]),center(r[2],r[3]),center(r[3],r[0]),center(r[0],r[2])])verify(q)
for(const {p:q,yaw,w,l} of p.props)for(const x of [-.5,0,.5])for(const z of [-.5,0,.5])verify([q[0]+Math.cos(yaw)*w*x+Math.sin(yaw)*l*z,q[1]-Math.sin(yaw)*w*x+Math.cos(yaw)*l*z])
let triangles=0,max=0,meshes=0
for(const e of marketLifeEntries(layout,roofs,edges,{bikes:[],poles:[]})){const root=e.build();let tile=0;root.traverse(o=>{if(!o.isMesh)return;const a=o.geometry.attributes.position;assert.ok(a.array.every(Number.isFinite));tile+=(o.geometry.index?.count??a.count)/3;meshes++});triangles+=tile;max=Math.max(max,tile)}
assert.ok(max<10000&&triangles<60000)
console.log('Market life:',JSON.stringify({sourceRoofs:roofs.length,surfaceCells:p.surfaces.length,props:p.props.length,types:p.props.reduce((s,a)=>(s[a.type]=(s[a.type]||0)+1,s),{}),grates:p.grates.length,clearanceChecks:checks,triangles,max,meshes}))
