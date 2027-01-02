import {hillBase,hillApproach,hillGate,hillViews,hillViewName,hillStepViewName,hillLookName} from './hill-plan.js'
import {talkiesRoad,talkiesCenter,burialCenter,burialRoad} from './market-corridor.js'
import {gangammaCenter,gangammaRoad} from './gangamma-temple.js'
import {jamiaCenter,jamiaRoad} from './jamia-barline.js'
import {bilalRoad,bilalTarget} from './bilal.js'
import {bilalApartmentRoad,bilalApartmentCenter} from './bilal-route-apartments.js'
import {amarapeteTempleCenter,amarapeteTempleRoad} from './amarapete-temple.js'
import {bankFace} from './bank.js'
import {fork,signalTurn,lowerJoin} from './antaragange.js'
import {fieldView,fieldCenter} from './alameen.js'
import {tunnelStart,tunnelEnd} from './underpass.js'
import {stadiumCenter,stadiumRoad,stadiumGate} from './stadium.js'
import {mouth,dargah,masjid} from './passage.js'
import {eidgahPoint,eidgahRoad} from './eidgah.js'
import {approach,gateway} from './circle.js'
import * as T from 'three'
import {dist,mix,gap} from './roads.js'
import {rails} from './bridge.js'
import {parkRoadView,parkView,schoolRoadView,schoolPoint} from './kuvempu-park.js'

// Each viewpoint starts on a mapped road and looks towards the named site.
export const sites=[
 ['Clock Tower',[-29.6,9.1],[0,0]],
 ['Antaragange · hill approach',hillApproach,[-2233.3,-955.2]],
 ['Antaragange · base entrance',hillBase,hillGate],
 ...[hillStepViewName,hillViewName,hillLookName].map(name=>[name,hillBase,hillViews[name].position]),
 ['NH75 · APMC eastbound approach',[-1655.7,831.4],[-1597.7,801.7]],
 ['NH75 · APMC westbound approach',[-1647.6,840.7],[-1709.1,868.2]],
 ['NH75 · viaduct deck',[-1426.3,700.95],[-1389.4,681.9]],
 ['NH75 · APMC lower service road',[-1736.2,893.4],[-1697.3,879.5]],
 ['Bangarpet crossing · NH75 eastbound',[1095.1,1868.1],[1167.5,1886.9]],
 ['Bangarpet crossing · NH75 westbound',[1374,1887.9],[1277,1901.2]],
 ['Bangarpet Road · lower crossing',[1196.6,1838.5],[1269.8,1932.3]],
 ['Bangarpet Road · southern approach',[1371.7,2039.5],[1277.1,1926.4]],
 ['Bangarpet Road · north slip ramp',[1357.3,1862.4],[1361.6,1854.5]],
 ['Tamaka · NH75 eastbound',[3484.1,181.5],[3524.7,139.8]],
 ['Tamaka · NH75 westbound',[3584.05,117.35],[3548.3,137.1]],
 ['Tamaka · SH96 lower underpass',[3509.2,133.8],[3543.3,164.8]],
 ['Tamaka · industrial service road',[3521.8,189.1],[3484.1,227.4]],
 ['Tamaka · city approach',[3362.3,142.6],[3464.0,121.3]],
 ['Malur Road · beneath NH75',[-1410.3,735.7],[-1427.2,690]],
 ['APMC · street entrance',[-1736.2,893.4],[-1737.82,911]],
 ['APMC · wholesale trading road',[-1592.1,962.5],[-1570.74,1007.52]],
 ['APMC · southern auction shed',[-1657.8,1077.6],[-1684.33,1094.11]],
 ['Clock Tower bus stop',[-10.1,-2.8],[-21,15.8]],
 ['Shahi Eidgah',eidgahRoad,eidgahPoint],
 ['Eidgah · east view',[-379.9,228.2],[-478,297]],
 ['SH99 bridge',[-40.9,21.6],[-230,100]],
 ['MB Road · Gumbaz approach',[9.6,-16.2],[33.9,-28.4]],
 ['MB Road · bazaar',[69.5,-47.3],[110.7,-81.4]],
 ['MB Road · central shops',[130.7,-100.9],[157.5,-154.2]],
 ['MB Road · mid-route',[175.4,-215.8],[186.5,-254.2]],
 ['MB Road · downhill shops',[204.5,-300.7],[240.8,-370.8]],
 ['MB Road · KSRTC market',[333.6,-505.8],[356.9,-571.2]],
 ['MB Road · double tanks',[175.4,-215.8],[159,-249]],
 ['MB Road · electronics',[180.7,-235.8],[196,-244]],
 ['Tempo stand',[174,-235.8],[151,-235.8]],
 ['MB Road · bank',[235.2,-360],bankFace],
 ['Lower road · bank approach',[215.7,-348.7],[224,-366]],
 ['KSRTC · left fork',fork,[178.1,-259.9]],
 ['KSRTC · signal turn',signalTurn,lowerJoin],
 ['Antaragange · lower junction',lowerJoin,[257.1,-445.8]],
 ['KSRTC bus stand',[246.6,-556.9],[226,-542]],
 ['KSRTC entrance',[312.8,-481.7],[277.27,-497.79]],
 ['Antaragange Road · station approach',[101.2,-477.4],[40.7,-489.2]],
 ['Antaragange Road · park frontage',[-101.0,-520.2],[-183.2,-535.4]],
 ['Mother Teresa campus · roadside view',[-250.0,-547.25],[-187.65,-597.79]],
 ['Antaragange Road · stadium approach',[-339.0,-563.04],[-390.4,-579.8]],
 ['KSRTC · rear wall',[151.4,-547.4],[183,-546]],
 ['KSRTC · vehicle approach',[302.2,-604.9],[262.3,-576.9]],
 ['KSRTC · platform and stalls',[235,-528.1],[258.7,-506.275]],
 ['Kalamma Temple Street · shops',[392.8,-513.3],[445.5,-504.8]],
 ['Amarapete · left turn downhill',[551.6,-509.9],[553.3,-573.2]],
 ['Sri Kalikamba · gold shrine',amarapeteTempleRoad,amarapeteTempleCenter],
 ['MB Road · KSRTC showroom stretch',[362.4,-569.2],[390.7,-656.5]],
 ['MB Road · Santhe Gate shops',[399.1,-704.2],[430.3,-804.7]],
 ['MB Road · Kumbarpet Circle',[435.3,-815],[468.7,-880.1]],
 ['MB Road · Honda and TVS showrooms',[479.4,-889.9],[493,-912]],
 ['Manappuram Riti Jewellers · MB Road bend',[466.1,-888.9],[472.35,-895.58]],
 ['Jawa showroom and downhill V-cross',[451.1,-914.1],[465.58,-908.1]],
 ['Muslim burial ground · roadside',burialRoad,burialCenter],
 ['Venkateshwara Talkies',talkiesRoad,talkiesCenter],
 ['MB Road · theatre restaurants',[641.6,-883.3],[646,-865]],
 ['Shree Gangamma Temple',gangammaRoad,gangammaCenter],
 ['Jamia Barline Masjid',jamiaRoad,jamiaCenter],
 ['MB Road · quarters frontage',[824.4,-892.0],[839,-870]],
 ['Shathashrunga Police Bhavana',[999.0,-932.7],[992,-907.8]],
 ['Mini Vidhana Soudha',[1146.7, -972.8],[1137, -925]],
 ['Baldwin School · public roadside view',[1078.91, -887.5],[1140, -884]],
 ['T. Channaiah Rangamandira',[1059.3, -723],[1030.65, -723.05]],
 ['Mekke Circle · church junction',[1052, -947.65],[1078, -943]],
 ['Old Bus Stand · private buses and flower market',[1074.2,-834],[1022.6,-822.86]],
 ['Immaculate Heart of Mary Church',[1040,-944.22],[1041,-923]],
 ['BMS · old and new school blocks',[805,-789.88],[809,-803]],
 ['Gangamma Temple & Barline shops',[749.7,-876.1],[751,-866.6]],
 ['Ammavaripet · market',[699.8,-782.6],[720.3,-869.9]],
 ['Gangamma → Bilal · downhill start',[720,-879],[731.4,-960.2]],
 ['Gangamma → Bilal · downhill section',[731.4,-960.2],[739.5,-1017.7]],
 ['Bamboo Bazar · end of descent',[739.5,-1017.7],[748.5,-1098.1]],
 ['Bilal approach · nearly level',[748.5,-1098.1],[756,-1153.3]],
 ['Bamboo Bazar · timber shops',[742.2,-1040.6],[754.8,-1144]],
 ['Bilal Masjid · white mosque',[756,-1153.3],[713,-1154]],
 ['White commercial apartments · opposite Bilal',bilalApartmentRoad,bilalApartmentCenter],
 ['Khaki Shah dargah · green dome',[751.6,-1124.4],[713,-1130]],
 ['Bilal Masjid & Khaki Shah dargah',bilalRoad,bilalTarget],
 ['Bilal sewage channel · bridge',[750.8,-1180.3],[709,-1174]],
 ['Tippu Sultan Road · after bridge',[749.8,-1191.8],[738.1,-1218.4]],
 ['Kolar railway station',[710.3,908.5],[694,918]],
 ['Someshwara Temple',[1320.7,-584.2],[1304.5,-602.5]],
 ['Someshwara Temple · west approach',[1264.5,-630.3],[1267,-602.5]],
 ['Kolaramma Temple',[1377.14,-696.4],[1358,-695.9]],
 ['Kolaramma Temple · south view',[1327,-676.5],[1329,-695.9]],
 ['Kolaramma Kere',[1439.4,-1005.6],[1445,-960]],
 ['Antaragange steps',[-2341.3,-1036.7],[-2351,-1046.8]],
 ['Masjid-e-Quba',[109.3,19.4],[90,18]],
 ['Historic tomb area',[-57,14.4],[-56,-4]],
 ['Clock Tower shops',[-8.2,3.6],[-38,-3]],
 ['Bridge approach',approach,[4,-6]],
 ['Green gumbaz',mouth,gateway],
 ['Dargah Mohalla · dargah',[-10.3,-67.4],dargah.front],
 ['Dargah Mohalla · masjid',[-14.6,-70.4],masjid.front],
 ['Dargah Mohalla · bend',[-21.4,-75.2],[-28.7,-90.8]],
 [fieldView,[-228.6,99.8],fieldCenter],
 ['Dargah Mohalla · north junction',[-28.9,-119.4],[-28.7,-90.8]],
 ["Tamaka",[4083.7,86.1],[4085.5,80.5]],
 ["Harohalli",[-240.2,892.2],[-250.7,894]],
 ["Vibhutipura",[-1000.7,-462.4],[-1002.4,-485.1]],
 ["Khadripura",[-854.6,-1096.6],[-851.4,-1092.8]],
 ["Gandhinagara",[1918.3,-1107.9],[1925.1,-1117.2]],
 ["Tippasandra",[-1209.8,279.9],[-1204.6,258.4]],
 ["Kuvempu Park",[-58.5,-454.8],[-75,-485]],
 ["Kuvempu Park · Main Road",parkRoadView,parkView],
 ["Government school area · provisional",schoolRoadView,schoolPoint],
 ["Visvesvaraya Stadium",stadiumRoad,stadiumCenter],
 ["Stadium · Antaragange frontage",[-460,-594.1],stadiumCenter],
 ["Stadium · entrance",stadiumRoad,stadiumGate],
 ["Stadium · west stands",[-466.6,-396.7],stadiumCenter],
 ["Antaragange railway underpass",tunnelStart,tunnelEnd],
 ["Bus Depot",[973.6,-1452.8],[930,-1450]],
 ["Kolar RTO",[956.9,1407.5],[935,1400]],
 ["Tamaka Industrial Area",[3473.9,398.7],[3450,400]],
 ["Bangalore North University",[4607.2,-353.2],[4570,-350]],
 ["CEN Police Station",[4836.3,-235.4],[4885,-250]],
 ["Government First Grade College",[917.8,-345.7],[947,-416]],
 ["District Hospital",[881.4,334.8],[843,342]],
 ["Kodikannuru Kere",[795.5,-1598.9],[787.35,-1593.1]],
 ["Honnenahalli Kere",[3726.83,1652.92],[3735.4,1647.43]],
 ["Ammerahalli Kere",[-3107.66,1216.5],[-3104.62,1226.16]],
 ['SH99 · Gumbaz shops',[24.3,-11.38],[19.8,-35]],
 ['SH99 · Divider',[39.2,-31.1],[69.5,-47.3]]
]
export const zones={}
export function prepare(data){
 const lines=[]
 for(const [id,[kind,pts]] of Object.entries(data)){
  if(kind==='rail'){
   for(let i=1;i<pts.length;i++){
    const a=pts[i-1],b=pts[i],length=dist(a,b)
    if(length)lines.push({a,b,length})
   }
  }else zones[id]=pts
 }
 return lines
}
export function inside(x,z,pts){
 let yes=false
 for(let i=1;i<pts.length;i++){
  const [a,b]=pts[i-1],[c,d]=pts[i]
  if((b>z)!==(d>z)&&x<a+(c-a)*(z-b)/(d-b))yes=!yes
 }
 return yes
}
export function skyline(scene){
 const group=new T.Group()
 scene.add(group)
 const white=0xfaf5df
 function dome(x,y,z,r,color,parent=group){
  const m=new T.Mesh(new T.SphereGeometry(r,24,10,0,Math.PI*2,0,Math.PI/2),new T.MeshLambertMaterial({color}))
  m.position.set(x,y,z);parent.add(m)
 }
 dome(0,13,0,1.86,white)
 const face=document.createElement('canvas');face.width=face.height=256
 const g=face.getContext('2d')
 g.fillStyle='#222c30';g.fillRect(0,0,256,256)
 g.translate(128,128);g.beginPath();g.arc(0,0,118,0,Math.PI*2);g.fillStyle='#fff4d7';g.fill()
 g.fillStyle='#242526';g.font='bold 31px serif';g.textAlign='center';g.textBaseline='middle'
 for(let i=1;i<=12;i++)g.fillText(i,93*Math.sin(i*Math.PI/6),-93*Math.cos(i*Math.PI/6))
 g.rotate(.5);g.fillRect(-5,-72,10,80);g.rotate(-1.3);g.fillRect(-6,-53,12,62)
 const tex=new T.CanvasTexture(face);tex.colorSpace=T.SRGBColorSpace
 const clock=new T.Mesh(new T.PlaneGeometry(1.84,1.84),new T.MeshBasicMaterial({map:tex}))
 for(let i=0;i<4;i++){
  const c=clock.clone(),a=i*Math.PI/2
  c.position.set(1.845*Math.sin(a),11,1.845*Math.cos(a));c.rotation.y=a;group.add(c)
 }
 const sign=document.createElement('canvas');sign.width=512;sign.height=256
 const pen=sign.getContext('2d')
 pen.fillStyle='#ffbf16';pen.fillRect(0,0,512,256);pen.strokeStyle='#282222';pen.lineWidth=12;pen.strokeRect(0,0,512,256)
 pen.fillStyle='#161713';pen.textAlign='center'
 pen.font='bold 72px sans-serif';pen.fillText('ಕೋಲಾರ',256,82,474)
 pen.font='bold 66px sans-serif';pen.fillText('कोलार',256,155,470)
 pen.font='bold 85px sans-serif';pen.fillText('KOLAR',256,236)
 const board=new T.CanvasTexture(sign);board.colorSpace=T.SRGBColorSpace
 const panel=new T.Mesh(new T.PlaneGeometry(5,2.5),new T.MeshBasicMaterial({map:board}))
 panel.position.set(697.5,3.2,915);panel.rotation.y=1.87;scene.add(panel)
 dome(-80,8,-13,4.2,0xf1e9cf,scene)
 dome(90,7.2,18,3.2,0x6eab90,scene)

}
export function tower(box){
 const ivory=0xf5f1e3
 for(let i=0;i<40;i++){
  const r=i*Math.PI/20,x=Math.sin(r)*5,z=Math.cos(r)*5
  box(x,.21,z,.81,.42,.32,ivory,r)
  box(x,.85,z,.055,1,.055,ivory,r)
  box(x,1.32,z,.82,.065,.08,ivory,r)
 }
 for(const [y,w,h,c] of [[2.15,4.35,4.3,ivory],[4.2,4.55,.22,ivory],[6.15,3.85,3.8,ivory],[8.25,3.8,.61,0x087346],[8.87,3.8,.64,ivory],[9.5,3.8,.64,0xef772d],[11.26,3.65,2.9,ivory],[12.78,4.32,.32,ivory],[14.93,.22,.6,0xb98436],[15.5,.09,.8,0xad832c]])box(0,y,0,w,h,w,c)
 for(let i=0;i<4;i++){
  const a=i*Math.PI/2,c=Math.cos(a),s=Math.sin(a)
  function panel(u,y,d,w,h,col){box(d*s+u*c,y,d*c-u*s,w,h,.046,col,a)}
  for(const [y,d] of [[1.65,2.19],[6.05,1.94]]){
   panel(0,y,d,1.03,2.23,0x6a7974)
   for(let j=-3;j<=3;j++)panel(j*.14,y,d+.05,.06,2.23,ivory)
   for(let k=-5;k<=5;k++)panel(0,y+k*.2,d+.07,1.05,.07,ivory)
   for(let j=-5;j<=5;j++)panel(j*.1,y+1.09+Math.sqrt(25-j*j)*.05,d,.11,.35,0x81918d)
  }
 }
}
export function district(p,box,lines){
 const close=(x,z)=>dist(p,[x,z])<190
 rails(p,box,lines)
 for(const id of ['510645556']){
  const path=zones[id]
  for(let i=1;i<path.length;i++){
   const a=path[i-1],b=path[i],r=Math.atan2(b[0]-a[0],b[1]-a[1])
   const [x,z]=mix(a,b,.5)
   if(close(x,z))box(x,.82,z,.38,1.64,dist(a,b),0xd3ac7d,r)
  }
 }
 if(close(-78,-15)){
  box(-80,3.8,-13,14,7.6,14,0xece1c7)
  box(-80,7.6,-13,15,.56,15,0xfdf5eb)
  for(const side of [-1,1])for(const k of [-1,1]){
   box(-80+side*6.7,5,-13+k*6.7,.94,10,.94,0xf6f1dc)
   box(-80+side*6.7,10,-13+k*6.7,1.2,.75,1.2,0xc6974c)
  }
  for(let j=-1;j<=1;j++)box(-72.95,2.5,-13+4*j,.14,4.6,2.3,0x665843)
 }
 if(close(90,18)){
  for(const k of [-1,1]){
   box(94,5,18+4*k,1,10,1,0xfbf6e8)
   box(94,9,18+4*k,1.5,.5,1.5,0x438266)
  }
  for(let j=-1;j<=1;j++)box(94.1,2.2,18+2.4*j,.24,4,1.4,0x346658)
 }
 if(close(698,913)){
  for(const t of [-2.25,2.25])box(697.5+.3*t,1.1,915+t,.17,2.2,.17,0x342f2b)
  for(let i=-32;i<32;i++)box(699.2+i*.3,.36,915+i,.45,.72,1.05,i%2?0xc34739:0xfff7dd,.3)
  box(696,.31,915,6,.62,68,0x9d907c,.3)
  for(const z of [880,905,930]){
   const x=690+(z-913)*.31
   box(x,4.5,z,6,.4,23,0x34718c,.3)
   for(const t of [-8,0,8])box(x+t*.31,2.2,z+t,.32,4.4,.32,0x444848)
  }
 }
 if(close(-2351,-1047)){
  const path=zones['72098813']
  for(let i=1;i<path.length;i++){
   const a=path[i-1],b=path[i],l=dist(a,b)
   for(let t=0;t<l;t+=.7){
    const [x,z]=mix(a,b,t/l)
    box(x,.2,z,3,.45,.61,0xc2ab83,Math.atan2(b[0]-a[0],b[1]-a[1]))
   }
  }
 }
}
