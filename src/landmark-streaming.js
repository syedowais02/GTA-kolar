import {hillEntries} from './hill-scene.js'
import {tmEntries} from './tamaka-highway.js'
import {bpEntries} from './bangarpet-highway.js'
import {apmcEntries} from './apmc-market.js'
import {nh75Entries} from './nh75-highway.js'
import {heritageEntries} from './heritage-temples.js'
import {oldStandEntries} from './old-bus-stand.js'
import {mekkeEntries} from './mekke-context.js'
import {rangaEntries} from './rangamandira.js'
import {baldwinEntries} from './baldwin-school.js'
import {miniVidhanaEntries} from './mini-vidhana.js'
import {immaculateEntries} from './immaculate-church.js'
import {bmsEntries} from './bms-school.js'
import {quartersEntries} from './barline-quarters.js'
import {marketEntries} from './market-corridor.js'
import {gangammaLandmark,gangammaCenter} from './gangamma-temple.js'
import {gangammaMarketLandmark,gangammaMarketRing,barlineMedianLandmark,barlineMedianLine} from './gangamma-market.js'
import {jamiaLandmark,jamiaRing} from './jamia-barline.js'
import {barlineStreetLandmark} from './barline-street.js'
import {bilalLandmark,bilalBounds} from './bilal.js'
import {bilalRouteEntries} from './bilal-route-street.js'
import {bilalDrainEntries} from './bilal-drain.js'
import {bilalApartmentLandmark,bilalApartmentRing,bilalApartmentApronRing} from './bilal-route-apartments.js'
import {amarapeteTempleLandmark,amarapeteTempleCenter} from './amarapete-temple.js'
import {busStandLandmark,busStandCenter} from './busstand.js'
import {stadiumLandmark,stadiumCenter} from './stadium.js'
import {parkLandmark,parkBoundary} from './kuvempu-park.js'
import {eidgahLandmark,eidgahOutline} from './eidgah.js'
import {createStreamer} from './streaming.js'
import {finishLandmark} from './city-art.js'

// The camera far plane is 250m. A 320m distance to each conservative
// envelope also covers the third-person camera and the 64m update cell.
// The bus and temple builders initialize local collider specs before
// world.build's collision pass. Eviction never deletes source data.
export function landmarkStreaming(scene,stadiumLayout,busLayout,mission,textures={},roofRecords=[],{high=true}={}){
 const around=([x,z],r)=>[x-r,x+r,z-r,z+r]
 const bounds=ring=>[Math.min(...ring.map(p=>p[0])),Math.max(...ring.map(p=>p[0])),Math.min(...ring.map(p=>p[1])),Math.max(...ring.map(p=>p[1]))]
 const entries=[...nh75Entries({high}),...bpEntries({high,layoutData:mission.bangarpet}),...tmEntries({high,layoutData:mission.tamaka}),...hillEntries(mission.hill,{high}),
  {key:'eidgah',bounds:bounds(eidgahOutline),build:()=>eidgahLandmark(scene)},
  {key:'stadium',bounds:around(stadiumCenter,140),build:()=>stadiumLandmark(scene,stadiumLayout)},
  {key:'park',bounds:bounds(parkBoundary),build:()=>parkLandmark(scene)},
  {key:'ksrtc',bounds:around(busStandCenter,116),build:()=>busStandLandmark(scene,busLayout)}
 ]
 if(mission.bilal)entries.push({key:'bilal',bounds:[bilalBounds[0],bilalBounds[2],bilalBounds[1],bilalBounds[3]],build:()=>bilalLandmark(scene,mission.bilal)},...bilalDrainEntries(scene))
 if(mission.bilalRoute)entries.push(...bilalRouteEntries(scene,mission.bilalRoute))
 if(mission.bilalApartment)entries.push({key:'bilal-apartment',bounds:bounds(bilalApartmentRing.concat(bilalApartmentApronRing)),build:()=>bilalApartmentLandmark(scene)})
 if(mission.market)entries.push(...marketEntries(scene,mission.market,roofRecords,{high}))
 if(mission.policeQuarters)entries.push(...quartersEntries(mission.policeQuarters,{high}))
 if(mission.bms)entries.push(...bmsEntries(mission.bms,{high}))
 if(mission.immaculateChurch)entries.push(...immaculateEntries(mission.immaculateChurch,{high}))
 if(mission.oldStand)entries.push(...oldStandEntries(mission.oldStand,{high}))
 if(mission.mekke)entries.push(...mekkeEntries(mission.mekke,{high}))
 if(mission.rangamandira)entries.push(...rangaEntries(mission.rangamandira,{high}))
 if(mission.baldwin)entries.push(...baldwinEntries(mission.baldwin,{high}))
 if(mission.miniVidhana)entries.push(...miniVidhanaEntries(mission.miniVidhana,{high}))
 if(mission.apmc)entries.push(...apmcEntries(mission.apmc,{high}))
 if(mission.heritage)entries.push(...heritageEntries(mission.heritage,{high}))
 if(mission.temple)entries.push({key:'temple',bounds:around(amarapeteTempleCenter,11),build:()=>amarapeteTempleLandmark(scene,mission.temple)})
 if(mission.gangamma){
  entries.push({key:'gangamma',bounds:around(gangammaCenter,9),build:()=>gangammaLandmark(scene,mission.gangamma)})
  if(mission.gangamma.market)entries.push({key:'gangamma-market',bounds:bounds(gangammaMarketRing),build:()=>gangammaMarketLandmark(scene)})
  if(mission.gangamma.jamia){entries.push({key:'jamia-barline',bounds:bounds(jamiaRing.concat(...(mission.gangamma.jamia.rearSections||[]).map(s=>s.ring))),build:()=>jamiaLandmark(scene,mission.gangamma.jamia)});entries.push({key:'barline-divider',bounds:bounds(barlineMedianLine),build:()=>barlineMedianLandmark(scene)});entries.push({key:'barline-street',bounds:bounds(jamiaRing),build:()=>barlineStreetLandmark(scene,mission.gangamma)})}
 }
 return createStreamer(scene,entries.map(e=>({...e,build:()=>finishLandmark(e.build(),textures)})),{loadRadius:320,keepRadius:540})
}
