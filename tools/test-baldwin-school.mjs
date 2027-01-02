import fs from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {init,nearby,gap,dist} from '../src/roads.js'
import {grade} from '../src/antaragange.js'
import {createCollisionIndex} from '../src/clearance.js'
import {baldwinBuildings,baldwinReserved,baldwinCanopyClear,baldwinLandmark,baldwinEntries,baldwinCollisions} from '../src/baldwin-school.js'
const [roads]=JSON.parse(fs.readFileSync('public/kolar.json'));init(roads)
const l=JSON.parse(fs.readFileSync('public/landmarks/baldwin-school.json'))
assert.equal(l.blocks.length,3);assert.equal(l.blocks.filter(b=>l.sources[b.id].sourceClass==='accepted source roof').length,2)
assert.equal(l.blocks.filter(b=>l.sources[b.id].sourceClass.startsWith('review')).length,1)
const center=r=>r.reduce((a,p)=>a.map((v,i)=>v+p[i]/r.length),[0,0])
assert.ok(baldwinReserved(...center(l.dryGround),l))
assert.ok(!baldwinCanopyClear(l)(center(l.dryGround)))
let edgeChecks=0
for(const [id,h,[ring]] of baldwinBuildings(l).concat(l.context)){
 assert.ok(h>3&&h<8&&l.sources[id],id)
 for(let i=0;i<ring.length;i++){
  const p=ring[i],q=ring[(i+1)%ring.length],n=Math.ceil(dist(p,q)/.5)
  for(let j=0;j<=n;j++){
   const t=j/n,r=p.map((v,k)=>v+(q[k]-v)*t)
   assert.ok(nearby(r).every(s=>gap(r,s)>s.w/2+.40),id+' conflicts with mapped road '+r);edgeChecks++
  }
 }
}
assert.equal(baldwinEntries(l).length,1);assert.ok(l.grounds.borders.length>=5);assert.ok(l.grounds.fallbackClear.every(p=>baldwinReserved(...p,l)));assert.ok(baldwinEntries(l,{high:false})[0].loadRadius>=250)
let hi=0,lo=0
for(const high of [true,false]){
 const g=baldwinLandmark(l,{high});g.updateMatrixWorld(true)
 let n=0,d=0
 g.traverse(o=>{if(!o.isMesh)return;d++;const a=o.geometry.attributes.position,v=new T.Vector3()
 for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);assert.ok([v.x,v.y,v.z].every(Number.isFinite))
 assert.ok(nearby([v.x,v.z]).every(s=>gap([v.x,v.z],s)>s.w/2-.10),'mesh overlaps lane');n++}
 })
 assert.ok(n<80000&&d<=2)
 if(high)hi=n;else lo=n
}
assert.ok(lo<hi)
const c=createCollisionIndex();baldwinCollisions(l.pin,c,l)
let checked=0
for(const s of nearby(l.pin,3))for(let d=0;d<=s.length;d+=.7){
 const f=d/s.length,p=s.a.map((v,i)=>v+(s.b[i]-v)*f)
 if(dist(p,l.pin)>130)continue
 assert.ok(!c.blocked(p,grade(...p),true),'new school collisions block mapped lane');checked++
}
console.log('Baldwin exterior:',l.blocks.length,'roof groups,',l.context.length,'context roofs,',l.trees.length,'representative trees,',edgeChecks,'roof samples,',checked,'public lane checks,',hi,'high /',lo,'low vertices.')
