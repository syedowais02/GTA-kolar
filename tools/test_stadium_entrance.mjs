import assert from 'node:assert/strict'
import fs from 'node:fs'
import {stadiumEntrance,stadiumBoundarySegments,stadiumCollisions,stadiumCenter} from '../src/stadium.js'
import {dist} from '../src/roads.js'
import {scenery,blocked} from '../src/clearance.js'
const layout=JSON.parse(fs.readFileSync(new URL('../public/landmarks/stadium-layout.json',import.meta.url)))
const entry=stadiumEntrance(layout)
assert.ok(Math.abs(dist(entry.left,entry.right)-7)<1e-6,'original approximate gate opening retained')
assert.ok(stadiumBoundarySegments(layout).length===6)
assert.ok(dist(entry.point(0,4),stadiumCenter)<dist(entry.point(0,-4),stadiumCenter),'gate leaves open inward')
scenery.clear();stadiumCollisions(stadiumCenter,layout,scenery)
for(let t=-5;t<10;t+=.25)assert.ok(!blocked(entry.point(0,t),0,false),'central entrance path unobstructed')
for(const {hinge,end} of entry.leaves)assert.ok(blocked(hinge.map((p,i)=>(p+end[i])/2),0,false),'open gate leaf has a physical collider')
for(const pier of [entry.left,entry.right])assert.ok(blocked(pier,0,false),'pillar has a physical collider')
assert.ok(blocked(entry.point(9,0),0,false),'adjacent boundary remains solid')
console.log('Stadium gate: seven-metre wall break and passable centreline retained; piers and open leaves have collisions.')
