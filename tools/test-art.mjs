import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as T from 'three'
import {facadeGeometry,facadeStreaming} from '../src/facade-kit.js'
import {foliageAssets,barkAssets} from '../src/foliage.js'
import {surfaceTextures,drawAtlasTile,finishLandmark} from '../src/city-art.js'
import {createStreamer} from '../src/streaming.js'
import {missionStreet} from '../src/mission1.js'
import {buildRoadSurface,roadSurface} from '../src/road-surface.js'
import {init,nearby,gap} from '../src/roads.js'
const files=['materials','shops','houses']
let bytes=0
for(const name of files){
 const data=fs.readFileSync('public/art/'+name+'.webp')
 assert.equal(data.subarray(0,4).toString(),'RIFF');assert.equal(data.subarray(8,12).toString(),'WEBP')
 bytes+=data.length
}
assert.ok(bytes<1_200_000,'Art payload must stay compact')
let draws=0
const ctx=new Proxy({drawImage(){draws++}},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)})
globalThis.document={createElement:()=>({getContext:()=>ctx})}
const fake={width:1024,height:1024},art={materials:fake,shops:fake,houses:fake}
const textures=surfaceTextures(art);assert.deepEqual(Object.keys(textures),['asphalt','pavers','plaster','soil'])
assert.equal(draws,4);assert.equal(textures.asphalt.colorSpace,T.SRGBColorSpace)
assert.ok(!drawAtlasTile(ctx,null,0))
const sharedScene=new T.Scene(),sharedTex=textures.plaster;let disposed=0;sharedTex.addEventListener('dispose',()=>disposed++)
const shared=createStreamer(sharedScene,[{key:'masonry',bounds:[0,1,0,1],build:()=>{const m=new T.Mesh(new T.BoxGeometry(),new T.MeshLambertMaterial({color:0xe4d5c0}));return finishLandmark(m,textures)}}],{loadRadius:10,keepRadius:20})
shared.update([0,0]);assert.equal(sharedScene.children[0].material.map,sharedTex);shared.update([100,100]);assert.equal(disposed,0,'Evicting a landmark must not dispose the shared art texture')

const ring=[[0,0],[0,10],[8,10],[8,0],[0,0]],record=['example',6,[ring]]
const g=facadeGeometry([record])
assert.ok(g.userData.windows>0&&g.userData.sills===g.userData.windows)
assert.ok(g.attributes.position.array.every(Number.isFinite))
for(let i=0;i<g.attributes.position.count;i++){
 const x=g.attributes.position.getX(i),z=g.attributes.position.getZ(i)
 assert.ok(x>=-.161&&x<=8.161&&z>=-.161&&z<=10.161,'Facade projecting too far from source edge')
}
const closed=facadeGeometry([record],new Set(['example']));assert.ok(closed.userData.windows<g.userData.windows,'Shop ground-level fronts must not receive duplicate windows')
const fsScene=new T.Scene(),stream=facadeStreaming(fsScene,[record],new Set())
stream.update([1,1]);assert.equal(stream.stats().resident,1);stream.update([1000,1000]);assert.equal(stream.stats().resident,0)
const foliage=foliageAssets(2),bark=barkAssets();assert.ok(foliage.geometry.attributes.position.array.every(Number.isFinite))
assert.ok(foliage.geometry.attributes.normal.array.every(Number.isFinite));assert.equal(foliage.material.map.image.width,128)
assert.ok(bark.geometry.attributes.position.count>0)
const [roads]=JSON.parse(fs.readFileSync('public/kolar.json'));init(roads)
const segs=nearby([0,0],2).filter(s=>gap([0,0],s)<50)
const a=buildRoadSurface(segs),b=buildRoadSurface(segs,segs,{photo:true})
for(const k of Object.keys(a))assert.deepEqual(a[k].attributes.position.array,b[k].attributes.position.array,'Material must not change mapped road geometry')
assert.notDeepEqual(a.asphalt.attributes.color.array,b.asphalt.attributes.color.array)
const s=new T.Scene(),drawRoad=roadSurface(s,textures);drawRoad(segs,segs,'test')
assert.ok(s.children.some(o=>o.material.map===textures.asphalt))
const shoulder=s.children.find(o=>o.material.name==='Weathered roadside shoulder').material
const shader={uniforms:{},vertexShader:T.ShaderLib.lambert.vertexShader,fragmentShader:T.ShaderLib.lambert.fragmentShader}
shoulder.onBeforeCompile(shader);assert.ok(shader.uniforms.artPaved.value===textures.asphalt&&shader.fragmentShader.includes('texture2D(artPaved'))
const front=JSON.parse(fs.readFileSync('public/mission1/street-detail-fronts.json'))
const before=draws;const shopsScene=new T.Scene();missionStreet(shopsScene,{...front,buildings:[],route:[]},{art})
assert.ok(draws>before+30,'New facade atlas must be painted onto actual frontage tiles')
console.log('Visual assets:',Math.round(bytes/1024),'KiB; source-ring exterior detail, unchanged roads, texture binding, canopy assets and atlas composition tests passed.')
