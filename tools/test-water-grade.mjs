import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as T from 'three'
import {water} from '../src/water.js'
import {grade} from '../src/antaragange.js'

const [, , features]=JSON.parse(fs.readFileSync('public/kolar.json'))
const scene=new T.Scene();const covers=water(scene,features)
const pos=scene.children[0].geometry.attributes.position
let n=0,min=0
for(let i=0;i<pos.count;i++){
 const x=pos.getX(i),z=pos.getZ(i),y=pos.getY(i)
 // All actual water geometry in this region is a mapped stream,
 // formerly rendered as a suspended ribbon at world datum.
 if(x>500&&x<1000&&z>-1400&&z<-890){
  assert.ok(Math.abs(y-grade(x,z)-.012)<.001,'stream above contextual ground')
  n++;min=Math.min(min,y)
 }
}
assert.ok(n>60&&min< -5,'stream was removed or not lowered')
assert.equal(covers(0,0),false)
console.log('Eastern stream: '+n+' source-aligned rendered vertices follow contextual ground; lowest '+min.toFixed(2)+'m; no fictional water level assumed.')
