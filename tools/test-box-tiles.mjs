import * as T from 'three'
import assert from 'node:assert/strict'
import {boxTiles} from '../src/box-tiles.js'
const scene=new T.Scene(),mat=new T.MeshLambertMaterial(),batch=boxTiles(scene,mat),o=new T.Object3D(),c=new T.Color(0x88aacc)
function add(x,z,w=0){o.position.set(x,1,z);o.scale.set(1,2,1);o.updateMatrix();batch.add(x,z,o.matrix,c,w)}
batch.begin()
for(let i=0;i<17000;i++)add((i%100)*.22,Math.floor(i/100)*.22,i%8)
add(100,0,4);batch.publish()
assert.equal(batch.stats().instances,17001,'no hard instance cap')
assert.equal(batch.stats().tiles,2)
let first=batch.group.children.find(m=>m.count===17000)
assert.ok(first.frustumCulled&&first.boundingSphere.radius>0&&first.boundingBox.containsPoint(new T.Vector3(0,0,0)))
assert.equal(first.geometry.getAttribute('surfaceWidth').getX(17),1)
const cam=new T.PerspectiveCamera(65,1,.1,35);cam.position.set(0,2,4);cam.lookAt(0,1,-10);cam.updateMatrixWorld(true);cam.updateProjectionMatrix();scene.updateMatrixWorld(true)
const f=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
assert.ok(!f.intersectsObject(batch.group.children.find(m=>m.count===1)),'offscreen tile can be culled')
batch.begin();add(5,5);batch.publish()
assert.equal(batch.group.children[0],first,'resident capacity reused')
assert.equal(batch.stats().tiles,1);assert.equal(batch.stats().instances,1);assert.equal(first.boundingBox.max.x,5.5)
batch.dispose();assert.equal(scene.children.length,0)
console.log('Box tiles: 17,001 instances submitted without clipping; reuse, per-tile frustum culling and exact bounds passed.')
