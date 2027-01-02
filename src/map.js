import {tmBridgeIds} from './tamaka-plan.js'
import {bpBridgeIds} from './bangarpet-plan.js'
import {fieldCenter,fieldEdge} from './alameen.js'
import {worshipOutline,pinNotes,dargah,masjid,frontagePoint} from './passage.js'
import {tunnelCenter} from './underpass.js'
import {stadiumCenter,trackRing} from './stadium.js'
import {eidgahOutline,eidgahPoint} from './eidgah.js'
import {median} from './median.js'
import {sites} from './places.js'
import {project,landColor} from './city.js'
import {crossing} from './bridge.js'
import {nearby,gap,isVehicleRoad,dist} from './roads.js'
import {roadClass,roadClassLabel,pavedWidth,roadMapColor} from './road-hierarchy.js'
import {bilalCourtRing} from './bilal.js'
import {drainPlanRing,bridgePlanRing,bridgeCenter,drainReserved} from './bilal-drain-plan.js'
import {bilalApartmentReserved} from './bilal-route-apartments.js'
export function setupMap(roads,features,buildings,pins,canopy,[areas,labels,paths,edits],rail,outer,driver,visit,bilalLayout=null,marketLayout=null){
 const jump=document.querySelector('#jump')
 buildings=buildings.concat(outer.filter(([ring])=>ring.every(pt=>Math.hypot(...pt)>500)).map(([ring])=>['osm:outer',null,[ring]]))
 const names=areas.filter(([,kind,name])=>name&&kind!=='railway').map(([,,name,[ring]])=>[name,ring[0]])
 const tracks=Object.values(rail).filter(([kind])=>kind==='rail')
 const roadOrder={service:0,local:1,collector:2,arterial:3}
 const mapRoads=roads.filter(isVehicleRoad).sort((a,b)=>roadOrder[roadClass({type:a[0]})]-roadOrder[roadClass({type:b[0]})])
 const canvas=document.querySelector('#overview'),ctx=canvas.getContext('2d')
 const info=document.querySelector('#info'),dialog=document.querySelector('dialog')
 const select=document.querySelector('#visit')
 for(const [i,[name]] of sites.entries())select.add(new Option(name,i))
 select.onchange=()=>{
  if(!select.value)return
  dialog.close();visit(sites[Number(select.value)]);select.value=''
 }
 let center,scale,detail,wide,regional
 function render(city,all=false,focus=null,region=false){
  jump.hidden=true;regional=region
  wide=all
  for(const id of ['local','city','radius'])document.getElementById(id).setAttribute('aria-pressed',String(id===((city||region)?'city':all?'radius':'local')))
  const {width:w,height:h}=canvas.getBoundingClientRect()
  canvas.width=w;canvas.height=h
  const d=driver()
  detail=!city
  center=city?[640,-310]:all?[0,0]:focus||d.p
  scale=city?Math.min(w/9600,h/9500):Math.min(w,h)/(region?1550:all?1050:215)
  ctx.translate(w/2,h/2);ctx.scale(scale,scale);ctx.translate(-center[0],-center[1])
  ctx.lineCap='round';ctx.lineJoin='round'
  function trace(pts){
   ctx.beginPath()
   for(const [x,z] of pts)ctx.lineTo(x,z)
  }
  if(all){
   ctx.beginPath();ctx.arc(0,0,500,0,Math.PI*2)
   ctx.fillStyle='#234b4d';ctx.fill();ctx.lineWidth=1/scale;ctx.strokeStyle='#d6b273';ctx.stroke()
  }
  for(const [,kind,,rings] of areas){
   ctx.beginPath()
   for(const ring of rings){
    ctx.moveTo(...ring[0]);for(const point of ring)ctx.lineTo(...point)
    ctx.closePath()
   }
   ctx.fillStyle=landColor(kind);ctx.fill('evenodd')
  }
  trace(eidgahOutline);ctx.closePath();ctx.fillStyle='#777550';ctx.fill();ctx.setLineDash([3/scale,2/scale]);ctx.lineWidth=1/scale;ctx.strokeStyle='#e4d4a9';ctx.stroke();ctx.setLineDash([])
  if(detail){
   trace(fieldEdge);ctx.fillStyle='#a97040';ctx.fill()
   trace(trackRing(49.61));ctx.closePath();ctx.fillStyle='#c35a42';ctx.fill();trace(trackRing(36.5));ctx.closePath();ctx.fillStyle='#769f50';ctx.fill()
   ctx.fillStyle='#548a50'
   ctx.beginPath()
   for(const [x,z,,r] of canopy){
    if(bilalLayout&&(drainReserved(x,z)||bilalApartmentReserved(x,z)))continue
    if(Math.abs(x-center[0])>w/(2*scale)+r||Math.abs(z-center[1])>h/(2*scale)+r)continue
    ctx.moveTo(x+r,z);ctx.arc(x,z,r,0,2*Math.PI)
   }
   ctx.fill()
   if(bilalLayout?.landmarks?.mosque){
    trace(bilalCourtRing(bilalLayout.landmarks.mosque));ctx.closePath();ctx.fillStyle='#9f805a';ctx.fill();ctx.strokeStyle='#e3d4a4';ctx.lineWidth=.75/scale;ctx.stroke()
   }
   ctx.fillStyle='#b99965';ctx.strokeStyle='#b99965';ctx.lineWidth=.85/scale
   for(const [id,height,[ring]] of buildings){
    trace(ring);ctx.closePath()
    if(id===worshipOutline){
     ctx.save();ctx.strokeStyle='#ffb56c';ctx.lineWidth=2/scale
     ctx.setLineDash([5/scale,3/scale]);ctx.stroke();ctx.restore()
    }else if(height===null)ctx.stroke()
    else ctx.fill()
   }
  }
  for(const [kind,pts] of features){
   if(kind==='tower')continue
   trace(pts);ctx.fillStyle=ctx.strokeStyle='#42c8ed';ctx.lineWidth=Math.max(3,1/scale)
   if(kind==='water')ctx.fill()
   else ctx.stroke()
  }
  if(detail&&bilalLayout?.landmarks?.mosque){
   // The detailed reach is no longer represented as a single blue line.
   // Same bank/water/bridge plan as the streamed 3D geometry.
   trace(drainPlanRing('bank'));ctx.closePath();ctx.fillStyle='#63765a';ctx.fill()
   trace(drainPlanRing('water'));ctx.closePath();ctx.fillStyle='#43766d';ctx.fill()
   trace(bridgePlanRing);ctx.closePath();ctx.fillStyle='#b8a78e';ctx.fill();ctx.strokeStyle='#d3c7ae';ctx.lineWidth=.55/scale;ctx.stroke()
  }
  if(detail){
   ctx.setLineDash([3/scale,3/scale]);ctx.strokeStyle='#bfac87';ctx.lineWidth=1/scale
   for(const [,pts] of paths){trace(pts);ctx.stroke()}
   ctx.setLineDash([])
  }
  ctx.lineWidth=1.4/scale;ctx.strokeStyle='#af9890'
  for(const [,pts] of tracks){trace(pts);ctx.stroke()}
  for(const [type,pts,w,source,id,name,oneway] of mapRoads){
   const road={type,w,source,oneway};trace(pts);ctx.strokeStyle=id==='792828021'?'#b99be4':(crossing.has(id)||bpBridgeIds.has(id)||tmBridgeIds.has(id))?'#f0aa47':roadMapColor(road)
   ctx.lineWidth=Math.max(.45/scale,pavedWidth(road));ctx.stroke()
  }
  if(detail){trace(median);ctx.strokeStyle="#e2b15e";ctx.lineWidth=Math.max(1,1/scale);ctx.stroke()}
  if(detail&&marketLayout){
   if(marketLayout.burialGround){ctx.beginPath();for(const ring of [marketLayout.burialGround.ring,...(marketLayout.burialGround.holes||[])]){ctx.moveTo(...ring[0]);for(const q of ring)ctx.lineTo(...q);ctx.closePath()}ctx.fillStyle='#70815d';ctx.fill('evenodd');ctx.strokeStyle='#b1b99a';ctx.setLineDash([3/scale,2/scale]);ctx.lineWidth=.7/scale;ctx.stroke();ctx.setLineDash([])
    const cemetery=marketLayout.burialGround
    if(cemetery.walkway){trace(cemetery.walkway.points);ctx.lineWidth=Math.max(cemetery.walkway.width,.9/scale);ctx.strokeStyle='#d6c3a0';ctx.setLineDash([3/scale,2/scale]);ctx.stroke();ctx.setLineDash([])}
    if(cemetery.gates?.length){ctx.fillStyle='#ead7a3';for(const gate of cemetery.gates){ctx.beginPath();ctx.arc(...gate.center,2/scale,0,Math.PI*2);ctx.fill()}}
   }
   ctx.beginPath();for(const [a,b] of marketLayout.medianPieces){ctx.moveTo(...a);ctx.lineTo(...b)}
   ctx.strokeStyle='#d1a24b';ctx.lineWidth=Math.max(.48,1/scale);ctx.stroke()
  }
  if(detail&&!regional&&!wide){
   for(const site of [dargah,masjid]){
    trace([-1,1].map(side=>frontagePoint(site,side*site.width/2,0)))
    ctx.strokeStyle='#7dd8ef';ctx.lineWidth=2/scale;ctx.stroke()
   }
  }
  trace([d.p,...d.path]);ctx.lineWidth=2/scale;ctx.strokeStyle='#ffdf52';ctx.stroke()
  ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(...d.p,5/scale,0,7);ctx.fill()
  ctx.font='600 '+(city?11:12)/scale+'px system-ui'
  const used=[],shown=new Set()
  function label(name,[x,z],color='#fff'){
   if(shown.has(name))return
   const left=(x-center[0])*scale+w/2,top=(z-center[1])*scale+h/2
   const width=ctx.measureText(name).width*scale
   if(top<12||top>h-3||left<0||left+width>w)return
   if(used.some(([l,t,r])=>Math.abs(top-t)<15&&left<r+4&&left+width+4>l))return
   shown.add(name)
   used.push([left,top,left+width])
   ctx.lineWidth=3/scale;ctx.strokeStyle='#143338';ctx.strokeText(name,x,z)
   ctx.fillStyle=color;ctx.fillText(name,x,z)
  }
  label('Clock Tower',[6/scale,0],'#ffdc78')
  if(!city)label('SH99 bridge',[-265,96])
  if(detail&&!regional){
   label('Al Ameen Ground',fieldCenter,'#ffe4b2')
   label('School / college',[-220,-102],'#ffe4b2')
  }
  label('Shahi Eidgah · approx.',eidgahPoint,'#ffe1a0')
  label('Visvesvaraya Stadium',stadiumCenter,'#ffe1a0')
  label('Antaragange underpass',tunnelCenter,'#ffe1a0')
  if(detail&&bilalLayout?.landmarks){label('Bilal Masjid',bilalLayout.landmarks.mosque.ring[0],'#ffe1a0');label('Drain bridge',bridgeCenter,'#c6e8cc')}
  if(detail&&marketLayout){
   label('Venkateshwara Talkies',marketLayout.theatre.center,'#ffe2a3')
   if(marketLayout.burialGround)label('Muslim burial ground · approx.',marketLayout.burialGround.center,'#c9e9dc')
   if(!regional&&!wide)for(const item of marketLayout.named){
    label(item.name,item.p,'#c9e9dc')
    ctx.beginPath();ctx.arc(...item.p,2.5/scale,0,Math.PI*2);ctx.fillStyle='#addec8';ctx.fill()
   }
  }
  if(city)for(const [name,pt,kind] of labels)if(kind==='suburb'||name==='Tamaka')label(name,pt)
  for(const [k,pts,name] of features)if(k==='water'&&name)label(name,pts[0],'#83ebff')
  for(const [name,pt] of names)label(name,pt,'#ffe1a0')
  for(const [name,pt] of labels)label(name,pt)
  if(!city)for(const [,pts,,,id,name] of mapRoads)if(name&&pts.length>1)label(name,pts[Math.floor(pts.length/2)],'#cddcde')
  if(detail)for(const [,pt,,id] of pins){
   ctx.beginPath();ctx.arc(...pt,(all?3:5)/scale,0,2*Math.PI)
   if(pinNotes[id]&&!all&&!region){
    ctx.strokeStyle='#193f42';ctx.lineWidth=3/scale;ctx.fillStyle='#73ffe3'
    ctx.strokeText(pinNotes[id][0],pt[0]+6/scale,pt[1]+4/scale)
    ctx.fillText(pinNotes[id][0],pt[0]+6/scale,pt[1]+4/scale)
   }
   ctx.fillStyle='#73ffe3';ctx.fill();ctx.strokeStyle='#122827';ctx.lineWidth=1.5/scale;ctx.stroke()
  }
  info.textContent=region?'Tap a neighbourhood to see individual streets.':all?'Green = estimated canopy · Outlines = unknown height · Tap to zoom.':detail?'Tap a mint pin for its name, a gold building for height or a road for its class and width.':'Tap an area to zoom · OSM snapshot checked 28 Dec 2026'
 }
 document.querySelector('#map').onclick=()=>{dialog.showModal();render(false)}
 document.querySelector('#radius').onclick=()=>render(false,true)
 document.querySelector('#city').onclick=()=>render(true)
 document.querySelector('#local').onclick=()=>render(false)
 document.querySelector('#close').onclick=()=>dialog.close()
 canvas.onclick=e=>{
  const p=[center[0]+(e.offsetX-canvas.width/2)/scale,center[1]+(e.offsetY-canvas.height/2)/scale]
  jump.hidden=true
  if(!detail){render(false,false,p,true);return}
  if(regional){render(false,false,p);return}
  if(wide){if(Math.hypot(...p)<=505)render(false,false,p);return}
  if(detail){
   const path=marketLayout?.burialGround?.walkway
   if(path?.points?.slice(1).some((b,i)=>gap(p,{a:path.points[i],b,length:dist(path.points[i],b)})<Math.max(2,3/scale))){
    info.textContent='Cemetery pedestrian path · gated internal walking path, not a vehicle route.';return
   }
   const shop=marketLayout?.named.find(item=>Math.hypot(item.p[0]-p[0],item.p[1]-p[1])*scale<8)
   if(shop){info.textContent=shop.name+' · Approximate storefront association; not a surveyed tenant position.';return}
   const pin=pins.find(([,pt])=>Math.hypot(pt[0]-p[0],pt[1]-p[1])*scale<9)
   if(pin){info.textContent=pin[0]+' · '+(pinNotes[pin[3]]||'Overture point, unverified');return}
   const hit=buildings.find(([,,[ring]])=>{
    let inside=false
    for(let i=0,j=ring.length-1;i<ring.length;j=i++){
     const [x,z]=ring[i],[u,v]=ring[j]
     if((z>p[1])!==(v>p[1])&&p[0]<x+(u-x)*(p[1]-z)/(v-z))inside=!inside
    }
    return inside
   })
   if(hit?.[0]===marketLayout?.theatre?.id){info.textContent='Venkateshwara Talkies · source roof, 2026 exterior reference.';return}
   if(hit?.[0]===worshipOutline){info.textContent='Worship site · Roof, courtyard and entrances unresolved.';return}
   if(hit){info.textContent=(hit[0].startsWith('osm:')?'OSM':'Overture')+' footprint · '+(hit[1]===null?'Height unknown':hit[1]+' m estimated height');return}
  }
  const s=nearby(p,2).sort((a,b)=>gap(p,a)-gap(p,b))[0]
  if(s&&gap(p,s)<Math.max(10,6/scale)){
   const pt=project(p,s)
   if(pt[0]>=-3950&&pt[0]<=5240&&pt[1]>=-4750&&pt[1]<=4110){
    render(false,false,center)
    ctx.beginPath();ctx.arc(...pt,7/scale,0,2*Math.PI)
    ctx.lineWidth=3/scale;ctx.strokeStyle='#ffdc58';ctx.stroke()
    jump.hidden=false
    jump.onclick=()=>{dialog.close();visit([s.name||s.type,pt,[pt[0]+s.b[0]-s.a[0],pt[1]+s.b[1]-s.a[1]]])}
   }
  }
  info.textContent=s&&gap(p,s)<Math.max(10,6/scale)?(s.name||roadClassLabel(s))+' · '+pavedWidth(s).toFixed(1)+' m modeled paved width · '+s.w+' m source width · '+({lanes:'estimated from lanes',OSM:'OSM width',estimate:'estimated by type',survey:'local survey'})[s.source]+' · way '+s.id+' · OSM edit '+edits[s.id]:'No nearby road'
 }
}
