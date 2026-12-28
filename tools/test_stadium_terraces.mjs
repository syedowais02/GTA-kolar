import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as T from 'three'
import {stadiumLandmark,stadiumPoint,terraceSpec,terraceFootprints,onStadiumTerrace,stadiumCollisions} from '../src/stadium.js'
const layout=JSON.parse(fs.readFileSync(new URL('../public/landmarks/stadium-layout.json',import.meta.url)))
const inside=([x,z],ring)=>{
 let result=false
 for(let i=1;i<ring.length;i++){
  const [a,b]=ring[i-1],[c,d]=ring[i]
  if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)result=!result
 }
 return result
}
const pieces=terraceFootprints()
assert.ok(pieces.length>150,'continuous curved terraces wrap the track')
for(const {ring} of pieces)for(const p of ring){
 assert.ok(inside(p,layout.boundary),'all terrace corners remain within mapped plot')
 assert.ok(!layout.buildings.some(b=>inside(p,b.ring)),'terraces avoid mapped building footprints')
}
const {firstRadius,rows,depth,rise}=terraceSpec
assert.ok(onStadiumTerrace(stadiumPoint(firstRadius+1,0)),'opposite straight seating')
assert.ok(onStadiumTerrace(stadiumPoint(0,42.195+firstRadius+1)),'curved end seating')
assert.ok(!onStadiumTerrace(stadiumPoint(-62,0)),'gap leaves covered gallery')
assert.ok(!onStadiumTerrace(stadiumPoint(52,0)),'track concourse stays open')
const collision=[]
stadiumCollisions(stadiumPoint(0,0),layout,{outline(){},box(...args){collision.push(args)}})
const right=stadiumPoint(firstRadius+rows*depth/2,0)
assert.ok(collision.some(([x,y,z,w,h])=>Math.hypot(x-right[0],z-right[1])<2&&h===rise*rows),'right seating collision is registered')
const mesh=stadiumLandmark(new T.Scene(),layout)
assert.ok(mesh.children.length>10)
for(const child of mesh.children)assert.ok(child.geometry.attributes.position.array.every(Number.isFinite),'no NaN in terrace buffers')
console.log('Stadium terraces:',pieces.length,'collision pieces; mapped site containment and open concourse verified.')
