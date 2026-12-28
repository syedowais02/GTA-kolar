import assert from 'node:assert/strict'
import fs from 'node:fs'
import {stadiumEntrance,stadiumBoundarySegments,stadiumCollisions,stadiumCenter,stadiumGate,stadiumRoad,onStadiumHardscape} from '../src/stadium.js'
import {dist} from '../src/roads.js'
import {scenery,blocked} from '../src/clearance.js'
const layout=JSON.parse(fs.readFileSync(new URL('../public/landmarks/stadium-layout.json',import.meta.url)))
const [roads]=JSON.parse(fs.readFileSync(new URL('../public/kolar.json',import.meta.url)))
const entry=stadiumEntrance(layout)
const approach=roads.find(r=>r[4]==='792927295')
assert.ok(approach,'mapped east-side residential road is present')
assert.ok([approach[1][0],approach[1].at(-1)].some(p=>dist(p,stadiumRoad)<.001),'entrance aligned to actual OSM road terminus')
assert.ok(dist(entry.center,stadiumGate)<.001,'constant agrees with modeled boundary opening')
const distance=dist(stadiumRoad,entry.center)
assert.ok(distance>7.5&&distance<7.7,'only the short mapped-endpoint to boundary gap remains')
assert.ok(dist(entry.point(0,-distance),stadiumRoad)<.001,'approach is perpendicular to east boundary')
assert.ok(Math.abs(dist(entry.left,entry.right)-7)<1e-6,'approximate gate width retained')
assert.equal(stadiumBoundarySegments(layout).length,6)
assert.ok(dist(entry.point(0,4),stadiumCenter)<dist(entry.point(0,-4),stadiumCenter),'gate leaves open inward')
assert.ok(entry.center[0]>stadiumCenter[0],'entrance is on east side, facing west gallery')
assert.ok(onStadiumHardscape(stadiumRoad),'old canopy cannot cover entry apron')
scenery.clear();stadiumCollisions(stadiumCenter,layout,scenery)
for(let t=-distance;t<=18;t+=.25)assert.ok(!blocked(entry.point(0,t),0,false),'road through the gate and seating gap to the concourse remains unobstructed')
for(const {hinge,end} of entry.leaves)assert.ok(blocked(hinge.map((p,i)=>(p+end[i])/2),0,false),'open leaf has collision')
for(const pier of [entry.left,entry.right])assert.ok(blocked(pier,0,false),'pier has collision')
assert.ok(blocked(entry.point(9,0),0,false),'adjacent boundary remains solid')
assert.ok(blocked([-480,-588.06],0,false),'incorrect former north entrance is closed with continuous wall')
console.log('Stadium entrance: east approach aligned to mapped way 792927295; north wall restored, physical piers and clear threshold verified.')
