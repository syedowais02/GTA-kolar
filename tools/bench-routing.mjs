import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {performance} from 'node:perf_hooks'
import assert from 'node:assert/strict'
import * as current from '../src/roads.js'
const baselineRef=process.argv[2]||'f356f66fcd5eefc88699651ebe2758baa0134036'
const original=execFileSync('git',['show',baselineRef+':src/roads.js'])
const baseline=await import('data:text/javascript;base64,'+original.toString('base64'))
const [roads]=JSON.parse(fs.readFileSync('public/kolar.json'));baseline.init(roads);current.init(roads)
const points=[[-29.6,9.1],[234,-546],[-305,-466],[754.8,-1144],[4083.7,86.1],[1439.4,-1005.6],[-2341.3,-1036.7],[699.8,-782.6]]
let oldMs=0,newMs=0,count=0
for(const p of points)for(const q of points){
 const a0=performance.now(),a=baseline.route(p,q);oldMs+=performance.now()-a0
 const b0=performance.now(),b=current.route(p,q);newMs+=performance.now()-b0
 assert.deepEqual(a,b,`Path changed from ${p} to ${q}`);count++
}
console.log(JSON.stringify({routes:count,baselineMs:Math.round(oldMs),heapMs:Math.round(newMs),speedup:+(oldMs/newMs).toFixed(2)},null,2))
