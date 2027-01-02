import {hillBase,hillApproach,hillViewName,hillStepViewName,hillLookName,hillViews} from '../src/hill-plan.js'
import {tmNearest} from '../src/tamaka-plan.js'
import {bpNearest} from '../src/bangarpet-plan.js'
import {mekkeBuildings} from '../src/mekke-context.js'
// Exercise the actual world startup + Explore-equivalent jumps using real
// Three.js meshes, source data and Driver, with a CPU-only renderer stub.
// This does NOT measure GPU frame rate or validate shader compilation.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {performance} from 'node:perf_hooks'
import * as T from 'three'
import {world} from '../src/world.js'
import {Driver} from '../src/drive.js'
import {init} from '../src/roads.js'
import {grade} from '../src/antaragange.js'
import {nh75Nearest} from '../src/nh75-plan.js'
import {onStadiumHardscape} from '../src/stadium.js'
import {stadiumContextBuildings} from '../src/stadium-frontage.js'
import {yardBuildings,yardCanopy} from '../src/tankyard.js'
import {gangammaRoad} from '../src/gangamma-temple.js'
import {jamiaRoad} from '../src/jamia-barline.js'
import {bilalRoad,bilalContextRoofs} from '../src/bilal.js'
import {bridgeCenter} from '../src/bilal-drain-plan.js'
import {bilalApartmentRoad} from '../src/bilal-route-apartments.js'
import {gangammaBilalPoint,gangammaBilalLength} from '../src/east-terrain.js'
import {amarapeteTempleRoad} from '../src/amarapete-temple.js'
const load=p=>JSON.parse(fs.readFileSync('public/'+p))
const gradient={addColorStop(){}}
const ctx=new Proxy({createLinearGradient:()=>gradient,createRadialGradient:()=>gradient}, {get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)})
const dom={addEventListener(){},setAttribute(){},checked:true,setPointerCapture(){},getContext:()=>ctx}
globalThis.document={createElement:()=>({getContext:()=>ctx}),querySelector:()=>dom,getElementById:()=>dom,body:{classList:{toggle(){}}},dispatchEvent(){}}
globalThis.window={addEventListener(){}}
globalThis.innerWidth=1000;globalThis.innerHeight=650
globalThis.matchMedia=()=>({matches:false})
const [roads,places,features,buildings]=load('kolar.json'),lots=fs.readFileSync('public/lots.bin')
const data=load('places.json'),pilot=load('pilot/buildings.json'),canopy=load('pilot/canopy.json'),conflicts=new Set(load('pilot/conflicts.json'))
const city=load('city.json'),stadium=load('landmarks/stadium-layout.json'),bus=load('landmarks/ksrtc-layout.json'),mountain=load('mountains.json')
const mission=load('mission1/street.json'),detail=load('mission1/street-detail-fronts.json')
mission.fronts=detail.fronts.filter(f=>f.ref!=='SHOP-024');mission.styles=detail.styles;mission.mbRoadside=load('mission1/mb-roadside.json');mission.billboards=detail.billboards.concat(mission.mbRoadside.boards);mission.gangamma=load('landmarks/gangamma-temple.json')
mission.route=detail.route;mission.corridorWidth=detail.corridorWidth
mission.buildings=mission.buildings.concat(load('mission1/street-detail-roofs.json').buildings)
const antar=load('landmarks/antaragange-context.json'),amara=load('landmarks/amarapete-context.json')
const quarters=mission.policeQuarters=load('landmarks/police-quarters.json'),quartersIds=new Set(quarters.sourceIds)
const bms=mission.bms=load('landmarks/bms-school.json'),bmsIds=new Set(bms.sourceIds)
const church=mission.immaculateChurch=load('landmarks/immaculate-church.json'),churchIds=new Set(church.sourceIds)
const miniVidhana=mission.miniVidhana=load('landmarks/mini-vidhana.json'),miniVidhanaIds=new Set(miniVidhana.sourceIds)
const baldwin=mission.baldwin=load('landmarks/baldwin-school.json'),baldwinIds=new Set(baldwin.sourceIds)
const ranga=mission.rangamandira=load('landmarks/rangamandira.json'),rangaIds=new Set(ranga.sourceIds)
const mekke=mission.mekke=load('landmarks/mekke-context.json'),mekkeIds=new Set(mekke.sourceIds)
const oldStand=mission.oldStand=load('landmarks/old-bus-stand.json'),oldStandIds=new Set(oldStand.sourceIds)
const heritage=mission.heritage=load('landmarks/heritage-temples.json')
const nh75=mission.nh75=load('landmarks/nh75-context.json')
const apmc=mission.apmc=load('landmarks/apmc-market.json')
const bp=mission.bangarpet=load('landmarks/bangarpet-highway.json')
const tm=mission.tamaka=load('landmarks/tamaka-highway.json')
const hill=mission.hill=load('landmarks/antaragange-hill.json')
const rearIds=new Set(mission.gangamma.jamia.rearSections.map(s=>s.id))
mission.bilalRoute=amara.bilalRoute;mission.bilalApartment=amara.bilalApartment
const replacements=new Set(mission.bilalApartment?.replaceIds||[]),frontIds=new Set(mission.bilalRoute?.sourceIds||[])
const generic=b=>!rearIds.has(b[0])&&!replacements.has(b[0])&&!quartersIds.has(b[0])&&!bmsIds.has(b[0])&&!churchIds.has(b[0])&&!oldStandIds.has(b[0])&&!mekkeIds.has(b[0])&&!rangaIds.has(b[0])&&!baldwinIds.has(b[0])&&!miniVidhanaIds.has(b[0]),amaraBuildings=amara.buildings.filter(generic),routeReview=mission.bilalRoute.reviewBuildings
const styles={...amara.styles,...mission.gangamma.contextStyles};for(const id of frontIds)styles[id]={...styles[id],style:4,commercial:true}
mission.antar={...antar,median:[],billboards:[],tileScale:.5}
mission.amara={...amara,buildings:amaraBuildings.concat(mission.gangamma.context.filter(generic),routeReview),fronts:amara.fronts.filter(f=>!rearIds.has(f.building)&&!replacements.has(f.building)&&!frontIds.has(f.building)).concat(mission.gangamma.contextFronts||[]),styles,median:[],billboards:[],tileScale:.5,pavedAprons:true}
const bilal=mission.bilal=load('landmarks/bilal-layout.json');mission.temple=load('landmarks/amarapete-temple.json')
const market=load('landmarks/market-corridor.json'),marketRoofIds=new Set(market.fronts.map(f=>f.building))
mission.amara.fronts=mission.amara.fronts.filter(f=>!marketRoofIds.has(f.building))
mission.market={...market,styles:market.styles,pavedAprons:true}
const removed=new Set([...antar.replaceOuter,...amara.replaceOuter,...bilal.replaceOuter,...mission.gangamma.replaceOuter,...market.replaceOuter,...quarters.replaceOuter,...bms.replaceOuter,...church.replaceOuter,...oldStand.replaceOuter,...mekke.replaceOuter,...ranga.replaceOuter,...baldwin.replaceOuter,...miniVidhana.replaceOuter,...heritage.replaceOuter,...nh75.replaceOuter,...apmc.replaceOuter,...bp.replaceOuter,...tm.replaceOuter,...hill.replaceOuter,...(mission.bilalRoute.replaceOuter||[]),...(mission.bilalApartment.replaceOuter||[])])
const outer=buildings.filter((_,i)=>!removed.has(i))
const bilalBuildings=bilalContextRoofs(bilal).filter(generic).map(([id,h,r])=>[id,bilal.renderOverrides?.[id]?.height_m??h,r]).concat((bilal.visuallyCorroborated||[]).filter(b=>!replacements.has(b.id)).map(b=>[b.id,b.render_height_m,[b.ring]]))
const roofs=yardBuildings(pilot.concat(mission.buildings,stadiumContextBuildings(load('landmarks/stadium-context.json')),antar.buildings,amaraBuildings,bilalBuildings,mission.gangamma.context.filter(generic),routeReview,market.buildings,bms.context,baldwin.context,mekkeBuildings(mekke),heritage.context,nh75.context,apmc.context,bp.context,tm.context,hill.context,oldStand.context.filter(b=>!mekkeIds.has(b[0])&&!quartersIds.has(b[0])&&!baldwinIds.has(b[0])&&!rangaIds.has(b[0])&&!miniVidhanaIds.has(b[0]))))
const trees=canopy.filter((p,i)=>!conflicts.has(i)&&yardCanopy(p)).concat(load('landmarks/eidgah-canopy.json'),load('landmarks/stadium-canopy.json').filter(p=>!onStadiumHardscape(p)),load('landmarks/stadium-context-canopy.json').filter(p=>!onStadiumHardscape(p,.5)),load('landmarks/kuvempu-canopy.json'),load('mission1/street-detail-canopy.json'),antar.canopy,amara.canopy,bilal.canopy,nh75.trees,bp.trees,tm.trees)
let renders=0,size,verifiedShader=false
const rendererFactory=options=>({domElement:options.canvas,shadowMap:{},info:{render:{calls:0,triangles:0},memory:{geometries:0,textures:0}},setPixelRatio(){},setSize(w,h){size=[w,h]},render(scene,camera){renders++;assert.ok(scene instanceof T.Scene&&camera instanceof T.PerspectiveCamera);assert.ok(camera.position.toArray().every(Number.isFinite));scene.updateMatrixWorld(true)
 if(!verifiedShader){scene.traverse(o=>{const m=o.material;if(!m||Array.isArray(m)||!m.onBeforeCompile.toString().includes('artSoil'))return
 const shader={uniforms:{},vertexShader:T.ShaderLib.lambert.vertexShader,fragmentShader:T.ShaderLib.lambert.fragmentShader}
 m.onBeforeCompile(shader);assert.ok(shader.uniforms.artSoil&&shader.fragmentShader.includes('texture2D(artSoil'));verifiedShader=true})}
}})
init(roads)
const fakeImage={width:1024,height:1024},art={materials:fakeImage,shops:fakeImage,houses:fakeImage}
const t=performance.now(),draw=world(places,features,outer,new Int16Array(lots.buffer,lots.byteOffset,lots.byteLength/2),data,roofs,trees,city,stadium,bus,mountain,mission,{rendererFactory,art,roads})
const d=new Driver();draw(d,0);const first=performance.now()-t
assert.equal(renders,1);assert.ok(verifiedShader);assert.ok(draw.metrics().landmarks.resident<6)
draw.skipIntro();draw.setQuality('phone');assert.ok(size[0]<1000&&!draw.metrics().shadows)
const teleports=[hillApproach,hillBase,[3484.1,181.5],[3584.05,117.35],[3509.2,133.8],[3521.8,189.1],[3362.3,142.6],[1095.1,1868.1],[1374,1887.9],[1196.6,1838.5],[1371.7,2039.5],[1357.3,1862.4],[-1736.2,893.4],[-1592.1,962.5],[-1657.8,1077.6],[-1655.7,831.4],[-1647.6,840.7],[-1426.3,700.95],[-1736.2,893.4],[-1410.3,735.7],[1320.7,-584.2],[1377.14,-696.4],[1264.5,-630.3],[234,-546],[362.4,-569.2],[399.1,-704.2],[435.3,-815],[466.1,-888.9],[451.1,-914.1],[-305.1,-465.7],amarapeteTempleRoad,gangammaRoad,jamiaRoad,[824.4,-892],[999,-932.7],[805,-789.88],[1040,-944.22],[1074.2,-834],[1052, -947.65],[1059.3, -723],[1077.5, -871.1],[1146.7, -972.8],gangammaBilalPoint(65),gangammaBilalPoint(gangammaBilalLength/2),bilalApartmentRoad,bilalRoad,bridgeCenter,[749.8,-1191.8],[-29.6,9.1]]
const culling=[]
for(const p of teleports){
 const e=new Driver();e.p=p;const nh=nh75Nearest(p),bh=bpNearest(p),th=tmNearest(p);e.height=grade(...p)+(th&&th.d<.25?th.lift:nh&&nh.d<.25?nh.lift:bh&&bh.d<.25?bh.lift:0);draw(e,1/60)
 const metrics=draw.metrics();assert.ok(metrics.terrain.resident<=metrics.terrain.total)
 const t=metrics.boxTiles;assert.ok(t.visibleInstances<=t.instances&&t.visibleTiles<=t.tiles);if(t.instances&&t.visibleInstances<t.instances)culling.push([t.instances,t.visibleInstances])
}
assert.ok(culling.length>=5);console.log("Box tile camera candidate counts",JSON.stringify(culling));
for(const name of [hillStepViewName,hillViewName,hillLookName]){const scenic=new Driver();scenic.p=hillBase;scenic.height=grade(...hillBase);scenic.site={name,p:hillBase,scenic:hillViews[name]};draw(scenic,1/60);assert.deepEqual(scenic.p,hillBase)}
assert.equal(renders,teleports.length+4);assert.ok(draw.metrics().landmarks.evictions>0)
console.log('Full CPU world smoke: first frame submission',Math.round(first),'ms; '+(teleports.length+3)+' teleports including KSRTC–Jawa market, intro skip, quality switch and evictions passed (no GPU).')
