import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {grade} from './antaragange.js'
import {gap,nearby} from './roads.js'
import {modelParts} from './model-parts.js'

// Original exterior-only architecture. Geometry is attached to the source
// street-facing edges in market-corridor.json; no parcel/tenant additions.
// Distinct facade materials, recessed-looking glass, weathered painted
// plaster, corrugated shutters, tiled plinths and structural trim are
// procedural and not photographic reproduction.
const palettes=[
 {wall:'#ddcdad',trim:'#b1a18a',dark:'#695e50',sign:'#873c30',ink:'#f5eada',steel:'#817f72'},
 {wall:'#d9c6b1',trim:'#b39078',dark:'#6d5345',sign:'#274e63',ink:'#f8f2e4',steel:'#8f9d9b'},
 {wall:'#cecfc7',trim:'#b9bab3',dark:'#696b66',sign:'#405f51',ink:'#f4e9cf',steel:'#8c8d87'},
 {wall:'#e2d3b3',trim:'#ae9e7b',dark:'#71644d',sign:'#8a552e',ink:'#fff0d6',steel:'#a2957c'},
 {wall:'#cad0c7',trim:'#a5aca2',dark:'#55615c',sign:'#333e54',ink:'#f2e8d5',steel:'#70807b'},
 {wall:'#ddc4b7',trim:'#ac9383',dark:'#71605a',sign:'#6b4254',ink:'#fae9d7',steel:'#a3a39b'},
 {wall:'#e4dac7',trim:'#bcb5a7',dark:'#756f64',sign:'#4e5e63',ink:'#faf1dc',steel:'#777c78'}
]
// Kannada category lettering gives generic bays a locally appropriate sign
// language without inventing an operating business or claiming a current logo.
const kannada={
 ELECTRICALS:'ಎಲೆಕ್ಟ್ರಿಕಲ್ಸ್',MEDICALS:'ಮೆಡಿಕಲ್ಸ್',TAILORS:'ಟೈಲರ್ಸ್',
 'GENERAL STORE':'ಜನರಲ್ ಸ್ಟೋರ್','AUTO REPAIRS':'ವಾಹನ ರಿಪೇರಿ',HARDWARE:'ಹಾರ್ಡ್‌ವೇರ್',
 MEALS:'ಊಟ',HOMEWARE:'ಗೃಹೋಪಯೋಗಿ ವಸ್ತುಗಳು',FINANCE:'ಫೈನಾನ್ಸ್',
 MOBILES:'ಮೊಬೈಲ್ಸ್',MENSWEAR:'ಪುರುಷರ ಉಡುಪುಗಳು',BAKERY:'ಬೇಕರಿ',
 ELECTRONICS:'ಎಲೆಕ್ಟ್ರಾನಿಕ್ಸ್','AUTO SERVICE':'ವಾಹನ ಸರ್ವಿಸ್',
 JEWELLERY:'ಆಭರಣಗಳು',CLINIC:'ಕ್ಲಿನಿಕ್',FITNESS:'ಫಿಟ್ನೆಸ್',
 GROCERIES:'ದಿನಸಿ ಅಂಗಡಿ',BANK:'ಬ್ಯಾಂಕ್',PAINTS:'ಬಣ್ಣಗಳು',
 'MOTORCYCLE SHOWROOM':'ದ್ವಿಚಕ್ರ ವಾಹನಗಳು'
}
const hex=s=>Number.parseInt(s.slice(1),16)
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const hash=s=>Array.from(String(s)).reduce((h,c)=>Math.imul(h,31)+c.charCodeAt(0)|0,1973)>>>0
function random(seed){
 return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
}
function terrainSafe(q,pad=.23){return nearby(q).every(r=>gap(q,r)>r.w*.5+pad)}
function hitRing(p,ring){
 let hit=false
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const [a,b]=ring[i],[c,d]=ring[j]
  if((b>p[1])!==(d>p[1])&&p[0]<(c-a)*(p[1]-b)/(d-b)+a)hit=!hit
 }return hit
}
const local=(f,u,v)=>[f.p[0]+Math.cos(f.yaw)*u+Math.sin(f.yaw)*v,f.p[1]-Math.sin(f.yaw)*u+Math.cos(f.yaw)*v]
function footprintMap(buildings){
 const map=new Map()
 for(const [id,height,[ring]] of buildings||[]){
  if(ring.length<3)continue
  const center=ring.reduce((s,p)=>[s[0]+p[0]/ring.length,s[1]+p[1]/ring.length],[0,0])
  map.set(id,{height,ring,base:grade(...center),bounds:[Math.min(...ring.map(p=>p[0])),Math.max(...ring.map(p=>p[0])),Math.min(...ring.map(p=>p[1])),Math.max(...ring.map(p=>p[1]))]})
 }
 return map
}
function palette(f){
 const q={...palettes[(f.style??hash(f.building))%palettes.length]}
 // Public business names are preserved as plain-text identifiers.
 // Colour combinations below are illustrative where not observed.
 if(/POORVIKA/i.test(f.name)){q.wall='#e4ddd1';q.trim='#dbd1c2';q.dark='#a1998a';q.sign='#e56923';q.ink='#fff7eb'}
 else if(f.name==='SANGEETHA GADGETS'){q.wall='#e1e1db';q.trim='#b5bcc0';q.sign='#244c8d';q.ink='#fff'}
 else if(f.name==='PHONORANGE'){q.wall='#dedad2';q.trim='#9b938a';q.sign='#d35c2a';q.ink='#fff'}
 else if(f.name==='SARA MOBILES'){q.wall='#d5d9d9';q.trim='#a8aeb0';q.sign='#232f41';q.ink='#fff'}
 else if(f.name==='APOLLO PHARMACY'){q.wall='#dee1d7';q.sign='#197970';q.ink='#f6fff2'}
 else if(f.name==='ROYAL FURNITURES'){q.wall='#b6534b';q.trim='#8b4247';q.sign='#962c34';q.ink='#fff'}
 else if(f.name==='MEDPLUS'){q.sign='#9c3834';q.ink='#f9f4e5'}
 else if(f.name==='AIRTEL STORE'){q.sign='#ae4238';q.ink='#fff5e9'}
 else if(f.name==='SATHYA'){q.wall='#bf302c';q.trim='#9d2926';q.dark='#592a2b';q.sign='#bc2428';q.ink='#fff5e7';q.steel='#a89e9a'}
 else if(f.name==='UNILET APPLIANCES'){q.sign='#295a72';q.ink='#fff5e5'}
 else if(/MOBILE|MOBILES/.test(f.name)){q.sign='#2a4862';q.ink='#faf4e7'}
 else if(f.name==='JUST BAKE'){q.sign='#5e343d';q.ink='#f9ead6'}
 else if(/HOTEL|MEALS|MEHFIL/.test(f.name)){q.sign='#7f493d';q.ink='#ffeac1'}
 else if(/AUTO SERVICE|AUTO REPAIRS|AUTOMOBILES/.test(f.name)){q.sign='#525d59';q.ink='#f2e7ce'}
 return q
}
function kind(f){
 if(f.mode==='shutter')return 'shutter'
 if(/MEALS|HOTEL|MEHFIL|BAKERY/.test(f.label+' '+f.name))return 'food'
 if(/AUTO |AUTOMOBILES|REPAIR|HARDWARE/.test(f.label+' '+f.name))return 'service'
 if(f.mode==='textile')return 'textile'
 if(f.mode==='glass'||/MOBILE|ELECTRIC|MEDICAL|ELECTRONICS|PAINTS|PHARMACY/.test(f.label))return 'glass'
 return 'market'
}
function design(f,map){
 const ground=grade(...f.p),source=map.get(f.building),roof=(source?.base??ground)+(source?.height??f.roofHeight??f.height)
 const H=Math.max(2.2,roof-ground)
 const floor=Math.min(H-.05,Math.max(2.3,Math.min(3.65,(source?.base??ground)+f.height-ground)))
 const k=kind(f),q=palette(f),seed=hash(f.building+':'+f.p)
 return {f,ground,roof,H,floor,k,q,seed}
}

// Paint a small per-bay atlas rather than every detail as a draw call.
// Coordinates in metres map to a full-height wall; sign + window glass
// textures are generated in the same atlas page. The underlying city
// envelope stays unchanged so the model does not invent upper floor plans.
function drawReddyFacade(ctx,d,W,P){
 const {f,H}=d,w=f.width,Y=y=>P-y/H*P
 const rect=(x,y,a,b,col)=>{ctx.fillStyle=col;ctx.fillRect(x*W,Y(y*H+b*H),a*W,b*P)}
 const text=(word,x,y,h,max,col='#fff7eb')=>{ctx.fillStyle=col;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold '+Math.round(h*P)+'px sans-serif';ctx.fillText(word,x*W,Y(y*H),max*W)}
 // Jan 2026 photo: pale piers, dark glass floor, red fascia, large warm
 // billboard with small product panels; corrugated metal above.
 rect(0,0,1,1,'#ded9c9')
 rect(.025,.035,.95,.26,'#333c3b')
 for(let j=0;j<5;j++){
  const x=.055+j*.185
  rect(x,.05,.16,.245,j%2?'#495653':'#354340')
  rect(x+.008,.068,.143,.10,'#999a8f')
  if(j===0||j===4){
   for(let k=0;k<3;k++){rect(x+.012+k*.046,.075,.039,.065,['#c4c8bf','#e4ddd3','#858e8d'][k]);rect(x+.015+k*.046,.127,.033,.007,'#6c706d')}
  }else{rect(x+.02,.07,.12,.055,'#b0a897');rect(x+.035,.145,.09,.071,'#6e8b91');rect(x+.04,.149,.08,.061,'#26383d')}
  rect(x-.016,.035,.009,.265,'#b0b2ab')
 }
 for(const x of [.03,.315,.677,.96])rect(x,.034,.018,.27,'#d8d7cd')
 rect(.01,.01,.98,.035,'#8a8c84')
 rect(0,.315,1,.094,'#b93834');rect(0,.311,1,.008,'#722d28')
 text('REDDY',.37,.362,.048,.62);text('ELECTRONICS & HOME APPLIANCES',.72,.359,.022,.52)
 rect(.02,.418,.96,.37,'#d4c8b7');rect(.195,.427,.63,.351,'#c88066')
 text('REDDY',.51,.56,.065,.58);text('ELECTRONICS & HOME APPLIANCES',.51,.495,.025,.60);text('ಎಲೆಕ್ಟ್ರಾನಿಕ್ಸ್',.51,.687,.040,.55)
 const labels=['TV','HOME AUDIO','REFRIGERATORS','WASHERS','MOBILES','LAPTOPS','KITCHEN','COOLERS']
 for(let side=0;side<2;side++)for(let j=0;j<8;j++){
  const x=side?.845:.037,y=.447+j*.039
  rect(x,y,.119,.031,j%2?'#e7e3d9':'#f0eee8')
  text(labels[j],x+.0595,y+.015,.014,.114,j%3?'#304e64':'#b04d3d')
 }
 rect(.058,.795,.884,.194,'#51575a')
 for(let j=0;j<44;j++){
  const x=.065+j*.0197;rect(x,.812,.018,.165,j%8<4?'#a2a9a7':'#505a60')
  rect(x,.812,.003,.165,'#cdcfca')
 }
 rect(.05,.784,.9,.022,'#8a4033');rect(.05,.978,.9,.018,'#8a4033')
 // Shop posters, original generic product shapes, not copied ads/logos.
 for(const x of [.315,.628]){
  rect(x,.063,.049,.231,'#e2a628');text('OFFER',x+.024,.27,.018,.047,'#7d221c')
  for(let k=0;k<3;k++){rect(x+.009,.084+k*.052,.031,.035,['#c1c6c5','#7a8790','#e9e9d6'][k]);rect(x+.010,.113+k*.052,.028,.006,'#454747')}
 }
}
function drawFacade(ctx,d,W,P){
 const {f,H,floor,k,q,seed}=d,rnd=random(seed),w=f.width
 if(f.feature==='reddy'){drawReddyFacade(ctx,d,W,P);return}
 const xs=W/w,ys=P/H,Y=y=>P-y*ys
 const r=(x,y,width,height,c)=>{ctx.fillStyle=c;ctx.fillRect(x*xs,Y(y+height),width*xs,height*ys)}
 const text=(word,y,size,color,bold=true)=>{ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=(bold?'bold ':'')+Math.max(8,Math.round(size*ys))+'px '+(/[\u0C80-\u0CFF]/.test(word)?'KolarKannada, "Noto Sans Kannada", sans-serif':'sans-serif');ctx.fillText(word,W*.5,Y(y),W*.91)}
 const gradient=(x,y,width,height,stops)=>{
  const g=ctx.createLinearGradient(0,Y(y+height),0,Y(y));for(const [s,c] of stops)g.addColorStop(s,c)
  r(x,y,width,height,g)
 }
 const noise=(n,ymax=H)=>{
  for(let i=0;i<n;i++){
   const xx=rnd()*w,yy=rnd()*ymax,sz=.018+rnd()*.055
   r(xx,yy,sz,sz*(1+rnd()*1.5),rnd()<.5?'rgba(80,70,53,.075)':'rgba(255,248,227,.16)')
  }
 }
 r(0,0,w,H,q.wall)
 gradient(0,0,w,H,[[0,'rgba(255,255,255,.12)'],[.68,'rgba(0,0,0,0)'],[1,'rgba(82,71,53,.16)']])
 noise(260)
 // Distinct leased opening, retained source width. The dark interior is an
 // illustrative painted recess, rather than a navigable room.
 const signH=clamp(floor*.22,.52,.84),signY=floor-signH-.10
 const lx=.12,openingW=w-.24,plinth=.18,openingH=signY-plinth-.07
 r(0,0,w,plinth,'#777771');r(0,.02,w,.11,'#a19b8b')
 r(.08,plinth,w-.16,openingH+.08,q.dark)
 r(.13,plinth+.045,w-.26,openingH-.03,'#292b2a')
 r(.13,signY-.04,w-.26,.045,'#1c2425')
 if(k==='shutter'){
  gradient(lx+.035,plinth+.04,openingW-.07,openingH-.05,[[0,q.steel],[.43,'#9da39d'],[.92,q.steel],[1,'#75756b']])
  const count=Math.ceil(openingH/.097)
  for(let j=0;j<count;j++){
   const y=plinth+.065+j*.097
   r(lx+.04,y,openingW-.08,.014,'rgba(44,51,50,.52)')
   r(lx+.04,y+.014,openingW-.08,.018,'rgba(231,226,205,.22)')
  }
  if(w>4){r(w*.5-.025,plinth+.05,.05,openingH-.07,'#666d67');r(w*.5+.025,plinth+.05,.025,openingH-.07,'#a8aaa0')}
  r(w*.5-.09,.38,.18,.06,'#3c403b');r(lx+.06,plinth+.04,openingW-.12,.095,'#585b54')
  for(let j=0;j<20;j++)r(lx+rnd()*openingW,plinth+rnd()*.37,.015+rnd()*.06,.03+rnd()*.15,'rgba(107,81,59,.19)')
 }else if(k==='glass'||k==='food'){
  gradient(lx+.03,plinth+.03,openingW-.06,openingH-.06,[[0,'#555f59'],[.15,'#b6b3a2'],[.31,'#61716e'],[.69,'#2f3c38'],[1,'#424d46']])
  // A commercial display rhythm behind the glass - no invented product
  // logos or brand names. Low warm wood, white appliances and stacked boxes.
  const n=w>5?4:3,pw=openingW/n
  if(k==='food'){
   for(let j=0;j<n;j++){
    const x=lx+pw*j+.15
    r(x,plinth+.08,pw-.28,.65,'#61493a');r(x-.035,.79,pw-.21,.08,'#c6af86')
    r(x+.04,.9,pw-.35,.48,'#c9bba5')
    for(let a=0;a<3;a++){r(x+.08+a*(pw-.37)/3,.94,(pw-.40)/3,.32,['#b39c72','#d1bfa0','#8e7d62'][a]);r(x+.09+a*(pw-.37)/3,1.25,(pw-.40)/3,.025,'#ece1c6')}
   }
   for(let j=0;j<n;j++){const x=lx+pw*j+.15;r(x,signY-.73,pw-.26,.42,'#ded2b9');r(x+.04,signY-.68,pw-.34,.34,'#756252');for(let t=0;t<3;t++)r(x+.09,signY-.6+t*.072,pw*.56,.016,'#e5c9a0')}
  }else{
   for(let j=0;j<n;j++){
    const x=lx+j*pw+.13
    r(x,plinth+.06,pw-.24,.53,'#8a7b68')
    r(x+.05,.78,pw-.33,.59,['#c5c5b8','#a9b4b1','#92948f','#d5cbb5'][j%4])
    if(/MOBILES|MEDICAL/.test(f.label)){
     for(let l=0;l<2;l++){r(x+.06,1.38+l*.39,pw-.3,.035,'#d1c5b1');for(let a=0;a<3;a++)r(x+.07+a*(pw-.33)/3,1.42+l*.39,(pw-.38)/3,.22,['#a7b7ad','#c7cbb8','#a4906d'][a])}
    }else{r(x+.1,1.16,pw-.44,.065,'#454e47');r(x+.09,1.63,pw-.4,.3,'#858f84')}
   }
  }
  // Reflections: subtle angled light from opposite sky/buildings.
  ctx.save();ctx.beginPath();ctx.rect((lx+.03)*xs,Y(plinth+openingH), (openingW-.06)*xs,openingH*ys);ctx.clip()
  ctx.fillStyle='rgba(197,214,209,.29)';ctx.beginPath();ctx.moveTo(W*.12,Y(plinth+openingH));ctx.lineTo(W*.41,Y(plinth+openingH));ctx.lineTo(W*.83,Y(plinth));ctx.lineTo(W*.53,Y(plinth));ctx.closePath();ctx.fill()
  ctx.fillStyle='rgba(243,235,207,.07)';ctx.beginPath();ctx.moveTo(W*.01,Y(plinth+openingH));ctx.lineTo(W*.05,Y(plinth+openingH));ctx.lineTo(W*.47,Y(plinth));ctx.lineTo(W*.4,Y(plinth));ctx.closePath();ctx.fill();ctx.restore()
  const frame='#a5a69c'
  for(let j=0;j<=n;j++)r(lx+j*pw-.035,plinth,.07,openingH,frame)
  r(lx,plinth+openingH-.08,openingW,.065,frame)
  r(lx,plinth+.025,openingW,.045,frame)
  r(lx,plinth+openingH*.72,openingW,.038,'#a2a69b')
  r(w*.5-.04,plinth+.12,.08,openingH*.72,'#777e75')
  r(w*.5+.045,plinth+openingH*.43,.038,.25,'#d2cec0')
 }else{
  // Shelved open shops or repaired/shuttered workshop, lit near threshold.
  gradient(lx+.03,plinth+.03,openingW-.06,openingH-.06,[[0,'#474039'],[.34,'#554941'],[.68,'#6a5947'],[1,'#423a31']])
  const n=w>4.6?3:2,pw=openingW/n
  if(k==='service'){
   r(lx+.07,.25,openingW-.14,openingH-.08,q.steel)
   for(let j=0;j<Math.floor(openingH/.11);j++)r(lx+.08,plinth+.07+j*.11,openingW-.16,.017,'rgba(57,62,58,.44)')
   r(lx+.13,.23,openingW*.53,openingH-.15,'#363d3b')
   r(lx+.19,.3,openingW*.17,1.46,'#555b52')
   for(let j=0;j<4;j++){r(lx+.23,.6+j*.3,openingW*.41,.045,'#977b54');for(let a=0;a<4;a++)r(lx+.23+a*openingW*.096,.65+j*.30,openingW*.08,.15,['#a1a19a','#b38566','#666b5c','#b5ac84'][a])}
  }else{
   for(let j=0;j<n;j++){
    const x=lx+j*pw+.055
    r(x,plinth+.08,pw-.12,openingH-.14,'#473d34')
    if(k==='textile'){
     const colors=['#a34b50','#50778a','#a8965f','#a57881','#7e9379','#a35b49','#d0bfa5']
     for(let a=0;a<6;a++){const sz=(pw-.2)/6;r(x+.04+a*sz,.84,sz*.85,Math.max(.4,openingH-.9-rnd()*.33),colors[(a+j)%colors.length]);r(x+.04+a*sz+.04,.84,.02,Math.max(.3,openingH-.9-rnd()*.33),'rgba(35,20,25,.23)')}
     for(let l=0;l<3;l++){r(x+.04,.42+l*.19,pw-.18,.03,'#ccb797');for(let a=0;a<4;a++)r(x+.08+a*(pw-.2)/4,.45+l*.19,(pw-.24)/4,.13,colors[(a+l+j)%colors.length])}
    }else{
     for(let l=0;l<4;l++){
      const yy=plinth+.52+l*openingH*.165
      r(x+.04,yy,pw-.19,.04,'#ba9c73')
      for(let a=0;a<6;a++){const ww=(pw-.22)/6;r(x+.05+a*ww,yy+.05,ww*.72,.14+rnd()*.1,['#a38b56','#b17c5d','#718d75','#bcba90','#b4aa94','#846a60'][(a+l+j)%6]);r(x+.06+a*ww,yy+.1,ww*.57,.04,'rgba(230,226,200,.42)')}
     }
     r(x+.05,.23,pw-.21,.5,'#8c7158');r(x+.04,.73,pw-.19,.07,'#cdb18d')
    }
   }
  }
  r(lx,.19,.08,openingH,'#9f907c');r(w-lx-.08,.19,.08,openingH,'#9f907c')
 }
 // Sign band, plain typography with category/record names, no copied
 // logos. Border moulding and hand-painted imperfections.
 r(.035,signY,w-.07,signH,q.sign);r(.07,signY+.035,w-.14,.035,'rgba(241,227,201,.52)')
 r(.07,signY+signH-.07,w-.14,.03,'rgba(0,0,0,.25)')
 const word=f.unlabelled||f.name==='SHUTTERED UNIT'?'':f.name||f.label
 if(word){
  const actual=f.name!==f.label
  const localName=kannada[f.label]
  if(localName){
   text(localName,signY+signH*.72,Math.min(.19,signH*.29),q.ink)
   text(word,signY+signH*.36,Math.min(.27,signH*.36),q.ink)
  }else{
   text(word,signY+signH*(actual?.63:.52),Math.min(.32,signH*.40),q.ink)
   if(actual)text(f.label,signY+signH*.235,Math.min(.14,signH*.23),q.ink,false)
  }
 }else r(.1,signY+.09,w-.2,signH-.18,q.wall)
 // Upper levels preserve the source top elevation. Different architectural
 // typologies are tied to building, not randomized per storefront.
 let y0=floor+.08
 if(H-y0>.43){
  const seedB=hash(f.building),rB=random(seedB),remaining=H-y0
  const floors=Math.max(1,Math.round(remaining/3.0)),fh=remaining/floors
  const glassUpper=(f.name==='SATHYA'||seedB%5===0||k==='glass'&&w>4.4||k==='food'&&w>4.5)
  for(let level=0;level<floors;level++){
   const bottom=y0+level*fh,top=bottom+fh,wh=Math.min(1.55,fh*.58),wy=bottom+Math.max(.38,fh*.17)
   r(0,bottom,w,.075,q.trim);r(.02,top-.085,w-.04,.085,q.trim)
   // Building-level architectural treatment rather than a random finish
   // per shop. Thin panel lines, masonry pilasters and ventilators.
   const architectural=seedB%6
   if(architectural===0||architectural===4){
    for(const x of [.10,w-.23]){r(x,bottom,.18,fh,q.trim);r(x+.025,bottom,.035,fh,'rgba(255,255,245,.28)')}
    for(let z=0;z<4;z++)r(.31,bottom+.18+z*.105,w-.62,.014,'rgba(114,110,94,.23)')
   }else if(architectural===1){
    r(.12,bottom+.13,w-.24,.22,'rgba(220,211,194,.43)')
    for(let z=0;z<5;z++)r(.12,bottom+.16+z*.045,w-.24,.009,'rgba(91,88,73,.13)')
   }else if(architectural===5){
    // Small textured honeycomb-type ventilation screen on upper spandrel.
    const xx=.15,ww=Math.min(w-.30,1.14)
    r(xx,top-.34,ww,.20,q.trim)
    for(let j=0;j<Math.floor(ww/.10);j++){r(xx+.04+j*.10,top-.30,.05,.04,q.dark);r(xx+.01+j*.10,top-.21,.05,.04,q.dark)}
   }
   const nc=w>5?3:w>3?2:1,bw=w/nc
   if(glassUpper&&fh>1.4){
    r(.20,wy,w-.4,wh+.10,q.dark)
    gradient(.23,wy+.04,w-.46,wh-.025,[[0,'#718783'],[.28,'#b0bcb4'],[.38,'#809791'],[.85,'#394e4d'],[1,'#526763']])
    r(.24,wy+wh*.64,w-.48,.055,'#c2c6b9')
    for(let i=0;i<=nc;i++)r(.22+i*(w-.44)/nc-.025,wy,.05,wh+.10,'#afb0a5')
   }else if(fh>.95){
    for(let j=0;j<nc;j++){
     const cx=bw*(j+.5),ww=Math.min(bw*.65,1.37)
     r(cx-ww*.5-.1,wy-.04,ww+.2,wh+.12,q.dark)
     gradient(cx-ww*.5,wy,ww,wh,[[0,'#728785'],[.22,'#82938b'],[.38,'#526b65'],[1,'#364846']])
     r(cx-.026,wy,.052,wh,'#a8ad9f')
     r(cx-ww*.5,wy+wh*.5,ww,.04,'#8e9687')
     if(seedB%3!==1)for(let p=1;p<5;p++)r(cx-ww*.5+p*ww/5,wy,.021,wh,'#686e63')
     r(cx-ww*.5-.11,wy-.085,ww+.22,.065,q.trim)
     // A few shop-house bays have security grilles and bracketed window
     // shades; represent this as painted detail on unchanged roof volume.
     if(architectural===2){r(cx-ww*.5-.13,wy+wh+.06,ww+.26,.10,'#918d7d');r(cx-ww*.5-.13,wy+wh+.01,ww+.26,.045,'rgba(50,47,42,.28)')}
     if(architectural===3){
      r(cx-ww*.5-.12,wy-.09,ww+.24,.06,'#5c615b')
      r(cx-ww*.5-.12,wy+.43,ww+.24,.04,'#72766a')
      for(let z=0;z<7;z++)r(cx-ww*.5-.10+z*(ww+.2)/6,wy-.05,.025,.50,'#62685e')
     }
     if(architectural===4&&j===0){
      const acX=Math.max(.13,cx-.35),acY=wy-.36
      if(acY>bottom+.06){
       r(acX-.04,acY-.04,.73,.34,'rgba(50,49,43,.21)')
       r(acX,acY,.65,.29,'#c0bfb4');r(acX+.06,acY+.045,.30,.195,'#777e77')
       for(let z=0;z<4;z++)r(acX+.085,acY+.065+z*.04,.25,.016,'#aaa99d')
       for(let z=0;z<4;z++)r(acX+.42,acY+.05+z*.05,.16,.018,'#8e9289')
      }
     }
    }
   }
   // Realistic rain streaks at lintels, gentle signs of age without
   // turning anonymous, potentially occupied premises into derelicts.
   for(let j=0;j<9;j++){const xx=rB()*w;r(xx,bottom+fh*.55,.018+rB()*.055,fh*(.08+rB()*.27),'rgba(89,82,65,.08)')}
  }
 }
 r(0,H-.13,w,.105,q.trim);r(0,H-.035,w,.035,'#a59f90')
 // Ground-facing edge and worn vertical jamb; retained tenant bay alignment.
 r(0,0,.075,H,'rgba(85,77,62,.24)');r(w-.065,0,.065,H,'rgba(85,77,62,.19)')
}
function addAtlases(root,records,high=true){
 if(typeof document==='undefined')return
 const W=high?384:256,P=W,cols=4,page=12
 for(let from=0;from<records.length;from+=page){
  const ds=records.slice(from,from+page),rows=Math.ceil(ds.length/cols),columns=Math.min(cols,ds.length)
  // Pixel gutters keep adjacent signage/roof pixels out of mip levels.
  const cvs=document.createElement('canvas');cvs.width=columns*(W+4);cvs.height=rows*(P+4)
  const ctx=cvs.getContext('2d'),geos=[]
  for(const [j,d] of ds.entries()){
   const {f,H,ground}=d,col=j%cols,row=Math.floor(j/cols),x=col*(W+4)+2,y=row*(P+4)+2
   ctx.save();ctx.translate(x,y);ctx.scale(W/384,P/384);drawFacade(ctx,d,384,384);ctx.restore()
   const q=new T.PlaneGeometry(Math.max(.05,f.width-.025),H)
   const uv=q.getAttribute('uv')
   for(let n=0;n<uv.count;n++)uv.setXY(n,(x+(.003+.994*uv.getX(n))*W)/cvs.width,1-(y+(1-(.003+.994*uv.getY(n)))*P)/cvs.height)
   q.rotateY(f.yaw).translate(...[f.p[0]+Math.sin(f.yaw)*.091,ground+H*.5,f.p[1]+Math.cos(f.yaw)*.091]);geos.push(q)
  }
  if(geos.length){
   const t=new T.CanvasTexture(cvs);t.colorSpace=T.SRGBColorSpace;t.anisotropy=2
   const mesh=new T.Mesh(mergeGeometries(geos),new T.MeshLambertMaterial({map:t}))
   mesh.name='Original full-height market facade atlas';mesh.receiveShadow=true;root.add(mesh);for(const g of geos)g.dispose()
  }
 }
}

function frontageRelief(root,records,source){
 const m=modelParts(),rawPos=[],rawColor=[]
 const stats={frontages:records.length,apronCells:0,awnings:0,upperWindows:0,roadClearanceChecks:0}
 const roadsAt=f=>nearby(f.p)
 for(const d of records){
  const {f,H,floor,ground,k,q,seed}=d,w=f.width,base=ground,c=Math.cos(f.yaw),s=Math.sin(f.yaw),roads=roadsAt(f)
  const nearFootprints=[...source.entries()].filter(([id,r])=>id!==f.building&&f.p[0]>r.bounds[0]-w-4&&f.p[0]<r.bounds[1]+w+4&&f.p[1]>r.bounds[2]-w-4&&f.p[1]<r.bounds[3]+w+4)
  function clearRect(a,b,v0,v1,pad=.25){
   if(f.projection_clear!==true)return false
   for(const u of [a,(a+b)*.5,b])for(const v of [v0,(v0+v1)*.5,v1]){
    const p=local(f,u,v);stats.roadClearanceChecks++
    if(roads.some(t=>gap(p,t)<t.w*.5+pad)||nearFootprints.some(([,r])=>hitRing(p,r.ring)))return false
   }return true
  }
  function part(u,y,v,a,b,depth,col,pitch=0,force=false){
   if(![u,y,v,a,b,depth].every(Number.isFinite)||Math.min(a,b,depth)<=.005)return false
   if(!force&&v+depth*.5>.18&&!clearRect(u-a*.5,u+a*.5,Math.max(.02,v-depth*.5),v+depth*.5))return false
   const g=new T.BoxGeometry(a,b,depth)
   if(pitch)g.rotateX(pitch)
   g.rotateY(f.yaw).translate(f.p[0]+c*u+s*v,base+y,f.p[1]-s*u+c*v);m.add(g,col);return true
  }
  function rod(a,b,r,col,n=6){
   const aa=[...local(f,a[0],a[2])],bb=[...local(f,b[0],b[2])]
   m.rod([aa[0],base+a[1],aa[1]],[bb[0],base+b[1],bb[1]],r,col,r,n)
  }
  if(f.feature==='reddy'){
   // Large original showroom frontage (billboard, roof cladding, wide
   // entrance). Same roof/road alignment; no additional parking assumption.
   const glassTop=.30*H
   for(const u of [-.46,-.19,.19,.46])part(u*w,glassTop*.50,.16,.17,glassTop,.21,0xd3d3c8)
   for(let j=0;j<6;j++)part(-w*.45+j*w*.18,glassTop*.50,.136,.043,glassTop-.20,.08,0x9ba5a2)
   part(0,.317*H,.23,w-.06,.08,.25,0x7a332b)
   // Keep painted atlas in front of solid backing; model only shallow
   // support ribs outside the painted area to avoid z-fighting.
   for(const u of [-w*.45,w*.45])part(u,.888*H,.153,.075,.19*H,.11,0x8a4033)
   for(const y of [.79*H,.988*H])part(0,y,.155,w*.90,.09,.13,0x8a4033)
   for(let j=0;j<3;j++){
    const v=.22+j*.25;part(0,.13-j*.032,v,w*.95,.22-j*.06,.25,0x97958b)
   }
   continue
  }
  const trim=hex(q.trim),wall=hex(q.wall),dark=hex(q.dark),sign=hex(q.sign),metal=k==='shutter'?0x83887d:0xb3b0a2
  const signH=clamp(floor*.22,.52,.84),signY=floor-signH-.1
  // Physically layered outer jambs, thresholds, recessed-looking openings.
  // The main facade is still a source-edge shell, and no building is enlarged.
  for(const side of [-1,1]){
   const u=side*(w*.5-.085)
   part(u,(signY+.06)*.5,.112,.15,signY+.06,.13,wall)
   part(u,.5*H,.102,.095,H,.10,trim)
  }
  part(0,.12,.113,w-.15,.13,.13,0x8a8578)
  part(0,signY+.012,.133,w-.09,.065,.085,0xb1a492)
  part(0,signY+signH-.008,.133,w-.09,.07,.085,0xc9bc9d)
  part(0,floor-.035,.132,w-.04,.14,.085,trim)
  if(k==='glass'||k==='food'){
   const n=w>5?4:3,edge=w*.5-.19,openingH=signY-.25
   for(let j=0;j<=n;j++)part(-edge+2*edge*j/n,.18+openingH*.5,.139,.055,openingH,.06,metal)
   part(0,.185+openingH*.71,.139,w-.36,.045,.06,metal)
   part(0,.2,.139,w-.35,.07,.06,metal)
   // Narrow handles, jamb and sill. Use actual facade width and floor height.
   part(-.035,.18+openingH*.49,.166,.027,.26,.055,0xd3d0c2)
   part(.072,.18+openingH*.49,.166,.027,.26,.055,0xd3d0c2)
   part(0,.45,.123,w-.34,.085,.065,0x827e70)
  }else if(k==='shutter'||k==='service'){
   // Corrugated shutter relief only at structural dividers, detailed slats
   // stay in facade texture to limit triangles and z-fighting.
   for(const side of [-1,1])part(side*(w*.5-.16),signY*.52,.134,.07,signY-.19,.07,dark)
   if(w>4.2)part(0,signY*.49,.133,.045,signY-.18,.07,metal)
   part(0,.205,.132,w-.31,.075,.09,0x575d53)
   part(0,signY-.065,.134,w-.3,.105,.09,metal)
  }else{
   // A simple timber/steel frame in front of the drawn shelves.
   const n=w>4.6?3:2
   for(let j=1;j<n;j++)part(-w*.5+w*j/n,signY*.49,.138,.06,signY-.17,.076,0x958b78)
   part(0,signY-.04,.128,w-.3,.07,.075,dark)
  }
  // Structural upper windows and lintels overlay the full-height painted
  // facade, using the same source floors/centroid as the backing model.
  if(H-floor>.55){
   const remaining=H-floor-.08,levels=Math.max(1,Math.round(remaining/3.0)),fh=remaining/levels
   const seedB=hash(f.building),glassUpper=f.name==='SATHYA'||seedB%5===0||k==='glass'&&w>4.4||k==='food'&&w>4.5
   for(let lev=0;lev<levels;lev++){
    const bottom=floor+.08+lev*fh,wh=Math.min(1.55,fh*.58),wy=bottom+Math.max(.38,fh*.17)
    part(0,bottom+.015,.125,w-.055,.13,.12,trim)
    const nc=w>5?3:w>3?2:1,bw=w/nc
    if(glassUpper&&fh>1.4){
     part(0,wy-.05,.137,w-.30,.105,.11,trim)
     part(0,wy+wh+.06,.134,w-.26,.09,.09,wall)
     for(let j=0;j<=nc;j++)part(-w*.5+.22+j*(w-.44)/nc,wy+wh*.5,.138,.05,wh+.075,.08,0xb2b4a7)
     stats.upperWindows+=nc
    }else if(fh>.95){
     for(let j=0;j<nc;j++){
      const u=-w*.5+bw*(j+.5),ww=Math.min(bw*.65,1.37)
      part(u,wy-.045,.143,ww+.22,.095,.12,trim)
      part(u,wy+wh+.018,.133,ww+.18,.09,.10,wall)
      for(const side of [-1,1])part(u+side*ww*.5,wy+wh*.5,.136,.044,wh,.070,trim)
      stats.upperWindows++
     }
    }
   }
  }
  // Roof-facing cap follows the mapped roof height, not invented storeys.
  part(0,H-.065,.103,w-.03,.12,.15,trim)
  // Thin wall rainwater streak pipe on select bay ends (not utility poles).
  if((seed%5)===0&&H>4.5)part(w*.5-.12,H*.54,.118,.048,H-.34,.055,0x777d74)
  // Sparse original switch boxes, conduit and external AC units sit on
  // the existing facade envelope. They are attached to clear bays only and
  // are illustrative fixtures, not a survey of utility installations.
  if(seed%4===0&&f.projection_clear){
   const u=w*.5-.27
   if(part(u,1.36,.155,.27,.35,.13,0x858779)){
    part(u,1.4,.230,.17,.15,.025,0x455452)
    part(u,1.71,.132,.034,.38,.046,0x777c70)
   }
  }
  if(seed%7===0&&H-floor>2.1&&f.projection_clear){
   const u=-w*.25,y=floor+.55
   if(part(u,y,.28,.63,.32,.34,0xc4c2b7)){
    part(u-.13,y,.458,.29,.22,.026,0x7c8179)
    for(let j=0;j<4;j++)part(u-.13,y-.08+j*.05,.48,.27,.017,.02,0xafb1a5)
    part(u,y-.22,.19,.54,.065,.18,0x838378)
   }
  }
  // Physical canopies are actual-looking modest corrugated shop shades.
  // Only records with clearance allow projects over the source edge.
  if(f.awning&&f.projection_clear&&k!=='glass'){
   const D=k==='food'?.98:.78,Y=signY-.12
   if(clearRect(-w*.465,w*.465,.07,D+.10,.34)){
    const n=Math.max(4,Math.round(w/.22)),dw=w*.93/n
    // Corrugated profile via 1 low-poly sheet, alternating narrow raised ribs.
    part(0,Y-.06,D*.50,w*.93,.06,D,sign,.15)
    for(let j=0;j<n;j++)part(-w*.465+(j+.5)*dw,Y-.015,D*.50,.035,.025,D*.95,0x9c998e,.15)
    part(0,Y-.13,D*.98,w*.94,.075,.07,0x74766c)
    for(const side of [-1,1])rod([side*w*.42,Y-.33,.10],[side*w*.42,Y-.11,D*.87],.023,0x72736a)
    stats.awnings++
   }
  }else if((k==='glass'||k==='food')&&f.projection_clear&&w>3.0){
   if(part(0,signY+.10,.32,w*.94,.13,.52,trim))part(0,signY+.035,.32,w*.92,.045,.50,0x5c5e57)
  }
  // Build a small graded paver/threshold apron only in the clearly empty
  // frontage gap. No new property boundary asserted; breaks at lanes and
  // any neighbouring source footprint. Never touches mapped travel lanes.
  const row=.30,n=Math.max(2,Math.round(w/.55)),dx=w*.94/n,a=-w*.47,b=w*.47
  let rows=0
  while(rows<6&&clearRect(a,b,.10+rows*row,.10+(rows+1)*row,.42))rows++
  if(rows){
   for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
    const offset=(j%2?dx*.5:0),u0=Math.max(a,a+i*dx-offset),u1=Math.min(b,a+(i+1)*dx-offset),v0=.10+j*row,v1=v0+row
    if(u1-u0<.045)continue
    const pts=[[u0+.012,v0+.010],[u1-.012,v0+.010],[u1-.012,v1-.010],[u0+.012,v1-.010]]
    const colors=[0xb6a99a,0xb3a696,0xb9ad9f,0xb1a499,0xb7aa9b,0xaea497],t=new T.Color(colors[(i*3+j*5+seed)%colors.length])
    for(const idx of [0,2,1,0,3,2]){
     const p=local(f,...pts[idx]);rawPos.push(p[0],grade(...p)+.027,p[1]);rawColor.push(t.r,t.g,t.b)
    }stats.apronCells++
   }
   // Fine edge line/kerb follows local grade and stays between wall/road.
   const outer=.1+rows*row
   for(let j=0;j<n;j++){
    const u0=a+j*dx,u1=a+(j+1)*dx,pts=[[u0,outer-.04],[u1,outer-.04],[u1,outer],[u0,outer]]
    const t=new T.Color(j%2===0?0x8b8172:0x9a9080)
    for(const idx of [0,2,1,0,3,2]){const p=local(f,...pts[idx]);rawPos.push(p[0],grade(...p)+.044,p[1]);rawColor.push(t.r,t.g,t.b)}
   }
   // One narrow step/ramp nearest sill. Ground gradient can vary, so keep
   // the low thresholds close to terrain rather than raising entire parcels.
   if(rows>=2)part(0,.067,.23,w*.91,.13,.30,0xa49b8b)
  }
 }
 if(rawPos.length){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(rawPos,3));g.setAttribute('color',new T.Float32BufferAttribute(rawColor,3));g.computeVertexNormals()
  const apron=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}))
  apron.name='Graded segmented shop aprons';apron.receiveShadow=true;root.add(apron)
 }
 if(m.count()){
  const mesh=m.mesh();mesh.castShadow=true;mesh.receiveShadow=true;mesh.name='Street-facing masonry, shutter edges and shop trim';root.add(mesh)
 }
 root.userData.marketDetailStats=stats
}

// Caller passes the same bucket.items (raw frontage records) and source
// buildings used by the world. Signature landmarks are independently
// modelled and intentionally excluded. Keep one draw per atlas page plus
// shared relief and pavement mesh for a tile.
export function enhancedFrontages(items,buildings=[],{high=true}={}){
 const root=new T.Group();root.name='Kolar market aligned full-height frontage enhancement'
 const source=footprintMap(buildings)
 const records=items.filter(f=>f.market&&!f.signature).map(f=>design(f,source))
 if(records.length){
  addAtlases(root,records,high)
  frontageRelief(root,records,source)
 }
 return root
}
