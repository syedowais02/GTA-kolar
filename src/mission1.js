import {rightDetails} from './right-frontage.js'
import {facadeDepth} from './left-frontage.js'
import {grade} from './antaragange.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {dist,mix,gap,nearby} from './roads.js'
import {createStreamer,spatialBuckets} from './streaming.js'
import {drawAtlasTile} from './city-art.js'

// Original texture palette, based on regional storefront materials rather
// than any sampled photograph. Shop names are fictional scene labels.
const signs=['#7f3930','#226c67','#275b9b','#ca742b','#704a88','#387e44','#bc4235','#dfab42','#4d4d4a']
const walls=['#e5d3b6','#e6d1b5','#bacbc1','#e7d7c7','#d8c4ae','#d9d1c2','#eee2cb','#c6b9a7','#c5c5be']
const shutters=['#bea16c','#ad5c3a','#8eaaa9','#c5b681','#9baea8','#84a3bf','#bbb5a4','#c7a94d','#798789']
const groceries=['#ba5d34','#e1b650','#89af83','#ab443f','#527c85','#ebe1b5']
function tile(g,f,i,art){
 const style=f.style??i%9,sign=signs[style%signs.length],wall=walls[style%walls.length],closed=shutters[style%shutters.length]
 const rect=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h)}
 // Rich, original photographic-style generic texture samples rather than
 // a whole flat cartoon shop. Names remain the game's fictional labels.
 if(f.panel){
  const {bg,ink,kn,en}=f.panel
  rect(0,0,512,256,bg)
  rect(6,6,500,6,ink);rect(6,244,500,6,ink)
  g.fillStyle=ink;g.textAlign='center';g.textBaseline='middle'
  const scale=1/Math.min(2.65,f.width/f.height/2)
  g.save();g.scale(1,1/scale)
  g.font='bold 29px sans-serif';g.fillText(kn,256,65*scale,490)
  g.font='bold 41px sans-serif';g.fillText(en,256,173*scale,486)
  g.restore()
  return
 }
 if(f.localSign&&drawAtlasTile(g,art?.shops,f.localSign.tile)){
  const garage=f.localSign.garage,fashion=f.label==='LADIES FASHION'
  const h=fashion?103:56
  rect(0,h,512,256-h,garage?'#141825aa':'#2d1e142b')
  rect(0,0,512,h,fashion?'#a11c28':sign)
  rect(0,h-4,512,4,'#f1d8b1')
  g.fillStyle=style===7?'#282e30':'#fff6dd';g.textAlign='center';g.textBaseline='middle'
  g.font='bold '+(fashion?38:23)+'px sans-serif';g.fillText(f.name,256,h*.26,413)
  g.font='bold '+(fashion?44:26)+'px sans-serif';g.fillText(f.label,256,h*.7,418)
  if(f.rightTrade==='bakery'){
   rect(0,0,512,56,'#eee1c6')
   g.fillStyle='#633128';g.font='bold 23px sans-serif';g.fillText(f.name,315,13,337)
   g.font='bold 31px sans-serif';g.fillText(f.label,315,38,337)
   for(let j=0;j<18;j++)rect(136+20*j,56,20,12,j%2?'#9f3a2b':'#f0d39c')
   rect(0,56,130,200,'#867967')
  }
  if(garage){
   // A recessed workshop, roller shutter, lift columns and a tool rack.
   rect(29,h,454,200,'#272529')
   rect(83,102,346,116,'#403b3b')
   rect(83,105,346,6,'#bea476')
   for(let j=0;j<6;j++)rect(29,h+j*6,454,5,j%2?'#706e69':'#85837e')
   for(const x of [138,350]){
    rect(x,102,23,128,'#274c72');rect(x,136,23,13,'#e6ad42')
    rect(x-6,226,35,6,'#18191c')
   }
   rect(198,168,104,49,'#7b3330')
   for(let j=0;j<4;j++)rect(205,174+j*11,90,3,'#332b2a')
   rect(38,240,435,16,'#726963')
  }
  if(f.label==='MEDICAL'){
   rect(188,97,136,35,'#18613d');rect(236,73,40,85,'#18613d')
  }
  if(fashion)for(const x of [0,480])rect(x,h,32,256-h,'#b42132')
  return
 }
 if(f.mode==='house'&&drawAtlasTile(g,art?.houses,style%4))return
 const label=String(f.label||'').toLowerCase()
 const shopTile=f.mode==='wood'||/timber|wood|furniture/.test(label)?3:f.mode==='shutter'?1:f.mode==='glass'||/electric|electronic|mobile|medical|pharmacy|office|bank|salon|repair|service/.test(label)?2:0
 if(!f.market&&f.mode!=='house'&&f.mode!=='textile'&&art?.shops){
  g.save();if(i%2){g.translate(512,0);g.scale(-1,1)}drawAtlasTile(g,art.shops,shopTile);g.restore()
  // Keep the generated blank sign fascia visible; use a subtle tinted
  // strip behind the fictional name, never an actual logo.
  rect(5,3,502,51,'rgba(35,31,27,.20)')
  g.fillStyle=shopTile===2?'#342d25':'#f4e9d6';g.textAlign='center';g.textBaseline='middle'
  g.font='bold 27px sans-serif';g.fillText(f.name||f.label,256,21,474)
  g.font='bold 13px sans-serif';g.fillText(f.name===f.label?'KOLAR':f.label,256,42,474)
  return
 }
 rect(0,0,512,256,wall);rect(0,240,512,16,'#a59a88')
 // Subtle original plaster mottling without photo textures.
 for(let k=0;k<92;k++){const x=(k*73+i*37)%512,y=(k*131+i*19)%256;rect(x,y,4+k%13,1+k%8,k%2?'rgba(94,82,63,.065)':'rgba(255,255,255,.12)')}
 if(f.mode==='house'){
  rect(24,68,160,132,'#b3a99a');rect(30,74,148,120,'#304750')
  for(let k=0;k<6;k++)rect(38+k*24,75,4,121,'#c9cdc5')
  rect(32,130,145,6,'#b7b8af')
  rect(295,59,138,197,'#8b765b');rect(302,65,124,191,'#644b3c')
  for(let k=0;k<3;k++)rect(312,k*43+79,102,3,'#a28260')
  rect(25,61,160,6,'#ede4d3');rect(22,199,168,9,'#bfb29b')
  rect(365,151,6,9,'#bf9e60')
  return
 }
 rect(5,55,502,188,'#352c28')
 const bayCount=style%3===0?3:2
 for(let b=0;b<bayCount;b++){
  const bw=500/bayCount,x=6+b*bw
  rect(x,58,7,191,wall)
  if(f.mode==='wood'){
   rect(x+9,65,bw-19,180,'#392a20')
   // Original plywood, stacked boards, frames and shutters; visually a
   // real timber-market typology, not claimed store-by-store inventory.
   for(let k=0;k<8;k++){
    const u=x+13+k*(bw-28)/8,wide=(bw-36)/8
    rect(u,94+(k%3)*9,wide,137-(k%3)*9,['#b99562','#d0b080','#966d40','#be9b6a'][k%4])
    rect(u+2,98+(k%3)*9,2,128-(k%3)*9,'#866240')
   }
   rect(x+10,228,bw-20,12,'#7b5b40')
   rect(x+bw*.15,114,bw*.30,118,'#684a2e')
   rect(x+bw*.18,119,bw*.24,107,'#c0a17a')
   rect(x+bw*.21,125,bw*.18,44,'#95734e')
  }else if(f.mode==='textile'){
   rect(x+9,64,bw-19,180,'#392f35')
   const cloth=['#bd4855','#8b4877','#daa84a','#429b8c','#537fba','#da7566','#efd1a5']
   for(let k=0;k<9;k++){
    const u=x+12+k*(bw-27)/9,wide=(bw-30)/9
    rect(u,70+(k%3)*5,wide,80+(k%4)*18,cloth[(i+k+b)%cloth.length])
    rect(u+wide*.78,70+(k%3)*5,wide*.19,80+(k%4)*18,'rgba(40,22,38,.16)')
   }
   for(let y=175;y<235;y+=18)for(let k=0;k<5;k++)rect(x+14+k*(bw-32)/5,y,(bw-32)/5-2,14,cloth[(k+y+i)%cloth.length])
  }else if(f.mode==='shutter'||(f.mode==='market'&&b===bayCount-1&&style%4===0)){
   rect(x+8,63,bw-19,181,closed)
   for(let y=65;y<243;y+=6)rect(x+9,y,bw-21,2,'rgba(56,56,48,.35)')
   rect(x+9,229,bw-21,5,'#6b6259')
   rect(x+bw/2-13,225,26,7,'#393834')
  }else if(f.mode==='glass'){
   rect(x+9,62,bw-20,180,'#314c57')
   rect(x+12,64,bw-25,177,'#5d7d86')
   rect(x+15,72,bw-32,14,'#a3bfbe')
   rect(x+12,137,bw-25,4,'#bdcccd')
   rect(x+bw*.50,62,4,180,'#dcdfd8')
   rect(x+14,180,bw-29,50,'#455a58')
  }else{
   rect(x+10,68,bw-22,176,'#302923')
   for(let y=98;y<=174;y+=25){
    for(let k=0;k<9;k++){
     const dw=(bw-30)/9
     rect(x+12+k*dw,y-(k+style)%5-11,dw-2,16+(i+k)%5,groceries[(k+b+style+y)%groceries.length])
    }
    rect(x+10,y+7,bw-22,4,'#b4a182')
   }
   rect(x+9,190,bw-20,48,'#9c7855');rect(x+9,187,bw-20,5,'#d4bd98')
   // Hanging snack packets and subtle vertical structural frames.
   for(let k=0;k<7;k++)rect(x+13+k*(bw-26)/7,72,7,35,groceries[(i+k)%groceries.length])
  }
 }
 rect(0,2,512,54,sign);rect(0,53,512,2,'#ead7ad')
 g.fillStyle=style===7?'#312d2a':'#fff5df';g.font='bold 28px sans-serif';g.textAlign='center'
 g.fillText(f.name||f.label,256,25,492)
 g.font='bold 16px sans-serif';g.fillText(f.market&&f.name===f.label?'KOLAR · KARNATAKA':f.label,256,45,460)
}
// Bounded texture pages avoid enormous atlases and repeatable square-window
// blocks. Every selected facade bay follows a source polygon edge.
export function missionStreet(scene,{fronts,buildings,route,scope=[],corridorWidth=62,billboards=[],tileScale=1},{streamed=false,art=null}={}){
 const cols=4,perPage=24
 function render(parent,items,boards){
  for(let page=0;page<Math.ceil(items.length/perPage);page++){
   const subset=items.slice(page*perPage,(page+1)*perPage),rows=Math.ceil(subset.length/cols)
   const atlas=document.createElement('canvas');atlas.width=Math.min(cols,subset.length)*512*tileScale;atlas.height=rows*256*tileScale
   const columns=Math.min(cols,subset.length),g=atlas.getContext('2d'),planes=[]
   for(const [j,{f,i}] of subset.entries()){
    if(f.signature)continue
    const [x,z]=f.p,base=f.baseY??grade(x,z),height=f.height??3
    g.save();g.scale(tileScale,tileScale);g.translate(j%cols*512,Math.floor(j/cols)*256);tile(g,f,i,art);g.restore()
    const plane=new T.PlaneGeometry(f.width-.06,height)
    const uv=plane.attributes.uv
    for(let k=0;k<uv.count;k++)uv.setXY(k,(j%cols+(.001+.998*uv.getX(k)))/columns,
        1-(Math.floor(j/cols)+1-(.001+.998*uv.getY(k)))/rows)
    planes.push(plane.rotateY(f.yaw).translate(x+.072*Math.sin(f.yaw),(f.panel?.y??height*.5+.025)+base,z+.072*Math.cos(f.yaw)))
   }
   const map=new T.CanvasTexture(atlas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
   if(planes.length){const mesh=new T.Mesh(mergeGeometries(planes),new T.MeshLambertMaterial({map}));mesh.receiveShadow=true;parent.add(mesh);planes.forEach(g=>g.dispose())}
  }
  for(const {f:b,i} of boards){
   const c=document.createElement('canvas');c.width=512;c.height=Math.round(512*(b.boardHeight??b.width*.48)/b.width)
   const g=c.getContext('2d');const h=c.height
   // Original fictional outdoor advertising; design varies by panel aspect
   // and mixes typography with simple graphic motifs, not copied creative.
   const palettes=[['#b56d38','#f5dfb9','#493226'],['#183f4b','#c9e0d6','#f5d991'],['#8c493d','#f2e6ce','#532d28'],['#323f58','#e9b44c','#fff6de'],['#e1cdac','#32645a','#332e27']]
   const [bg,accent,ink]=palettes[i%palettes.length];g.fillStyle=bg;g.fillRect(0,0,512,h)
   g.fillStyle=accent;g.fillRect(8,8,496,h-16)
   const names=['MANGO MARKET','HILL CITY','CEDAR HOME','SILVER FERN','LITTLE PALM']
   const subs=['Fresh finds every day','Your neighbourhood store','Furniture & home living','Styles for every day','Snacks · tea · meals']
   const wide=h<220
   g.fillStyle=bg;g.fillRect(16,16,wide?132:480,wide?h-32:h*.34)
   g.fillStyle=ink;g.textAlign=wide?'left':'center';g.textBaseline='middle'
   g.font='bold '+(wide?32:42)+'px sans-serif';g.fillText(names[i%names.length],wide?165:256,wide?h*.37:h*.49,wide?330:470)
   g.font='bold '+(wide?18:24)+'px sans-serif';g.fillText(subs[i%subs.length],wide?165:256,wide?h*.68:h*.66,wide?330:460)
   g.font='17px sans-serif';g.fillText('KOLAR',wide?165:256,wide?h*.86:h*.89)
   g.save();g.translate(wide?82:256,wide?h/2:h*.19);g.fillStyle=accent
   for(let k=0;k<5;k++){g.rotate(Math.PI*2/5);g.fillRect(-5,-38,10,29)}g.restore()
   const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
   const bh=b.boardHeight??b.width*.48,lift=b.lift??.85
   const board=new T.Mesh(new T.PlaneGeometry(b.width,bh),new T.MeshLambertMaterial({map:tex,side:T.DoubleSide}))
   board.rotation.y=b.yaw;board.position.set(b.p[0]+.095*Math.sin(b.yaw),grade(...b.p)+b.height+lift+bh/2,b.p[1]+.095*Math.cos(b.yaw));parent.add(board)
  }
 }
 const frontItems=fronts.map((f,i)=>({f,i})),boardItems=billboards.map((f,i)=>({f,i,board:true}))
 let stream=null
 if(streamed){
  const entries=spatialBuckets(frontItems.concat(boardItems),v=>v.f.p).map(b=>({
   ...b,build:()=>{const group=new T.Group();render(group,b.items.filter(v=>!v.board),b.items.filter(v=>v.board));return group}
  }))
  stream=createStreamer(scene,entries,{loadRadius:330,keepRadius:480})
 }else render(scene,frontItems,boardItems)
 const bounds=buildings.map(([,,[ring]])=>{const x=ring.map(p=>p[0]),z=ring.map(p=>p[1]);return [Math.min(...x)-6,Math.max(...x)+6,Math.min(...z)-6,Math.max(...z)+6]})
 const streetEdge={a:[290,-467],b:[331,-515],length:Math.hypot(41,48)}
 const sections=(route||[]).slice(1).map((b,i)=>({a:route[i],b,length:dist(route[i],b)})).filter(s=>s.length>0)
 const inScope=(x,z)=>{let odd=false;for(let i=0;i<scope.length;i++){const [a,b]=scope[i],[c,d]=scope[(i+1)%scope.length];if((b>z)!==(d>z)&&x<a+(c-a)*(z-b)/(d-b))odd=!odd}return odd}
 const scopeEdges=scope.map((a,i)=>({a,b:scope[(i+1)%scope.length],length:dist(a,scope[(i+1)%scope.length])})).filter(e=>e.length>.01)
 const mask=(x,z)=>inScope(x,z)||scopeEdges.some(e=>gap([x,z],e)<6)||sections.some(s=>gap([x,z],s)<corridorWidth+6)||gap([x,z],streetEdge)<8||Math.hypot(x-268,z+434)<8||
  Math.hypot(x-319.4,z+538.7)<18||bounds.some(([a,b,c,d])=>x>a&&x<b&&z>c&&z<d)
 mask.stream=stream
 mask.setTileScale=scale=>{
  if(!stream||scale===tileScale)return false
  tileScale=scale;stream.dispose();return true
 }
 return mask
}

export function routeDetails(p,box,data){
 for(const _ of detailBatches(p,box,data)){}
}
export function* detailBatches(p,box,{fronts,median,billboards=[],pavedAprons=false,realArt=false}){
 for(const [i,f] of fronts.entries()){
  const {p:point,yaw:r,width:w,label}=f
  if(i%12===0)yield
  if(dist(point,p)>165)continue
  const [x,z]=point,c=Math.cos(r),s=Math.sin(r),height=f.height??3,baseGrade=grade(x,z)
  function part(u,y,v,width,h,d,col,pitch=0,solid=false){const xx=x+c*u+s*v,zz=z-s*u+c*v;box(xx,y+baseGrade,zz,width,h,d,col,r,pitch,solid)}
  if(f.gatewayBay||f.panel||f.corner||f.signature)continue
  if(f.localSign)facadeDepth(f,part)
  if(f.rightTrade)rightDetails(f,part)
  if(f.rightTrade==='bakery')continue
  const commercial=f.mode!=='house',color=new T.Color(parseInt(signs[(f.style??i)%9].slice(1),16)).lerp(new T.Color(0x736a5c),.32).getHex()
  if(pavedAprons&&commercial&&f.projection_clear){
   // Material-only thresholds/footway slabs along existing source
   // footprints. Each slab is checked at corners against every mapped
   // road, and remains non-colliding; no new footpath/parcel asserted.
   for(let v=.23;v<=2.0;v+=.46){
    const [xx,zz]=[x+s*v,z+c*v],hw=w*.46,hd=.23
    const corners=[[-hw,-hd],[-hw,hd],[hw,-hd],[hw,hd]].map(([u,d])=>[xx+c*u+s*d,zz-s*u+c*d])
    if(corners.some(q=>nearby(q).some(t=>gap(q,t)<t.w*.5+.3)))break
    const y=grade(xx,zz),pitch=-Math.atan2(grade(xx+s*.2,zz+c*.2)-grade(xx-s*.2,zz-c*.2),.4)
    box(xx,y+.018,zz,w*.92,.034,.454,i%4===0?0xb4a195:0xa89c8b,r,pitch,false,-3)
   }
  }
  if(!commercial){
   if(f.projection_clear){part(0,.065,.23,w*.93,.12,.53,0xa49883);part(w*.22,height*.93,.30,w*.35,.10,.58,0xd3c1a8,.06)}
   continue
  }
  // Raised thresholds and slim projecting frames, varied canopy/shutter
  // treatments, shelf depth and small goods counters in the visible bays.
  part(0,height-.035,.08,w,.085,.13,color)
  if(f.projection_clear!==false){
   part(0,.085,.43,w,.16,.86,0xb69c7f)
   part(-w*.47,height*.48,.08,.11,height*.92,.17,0xb5a38a)
   part(w*.47,height*.48,.08,.11,height*.92,.17,0xb5a38a)
   if(f.awning??true){
    const y=height*.76,depth=(i%3===0?1.02:.76)
    for(let j=0;j<Math.ceil(w/.24);j++){
     const n=Math.ceil(w/.24),u=w*((j+.5)/n-.5),col=(f.style%3===0&&j%3===0)?0xf3dfb3:(f.style%3===1?0x817d72:color)
     part(u,y,.56,w/n+.02,.065,depth,col,.16)
    }
    part(0,y-.08,.56+depth/2,w,.13,.06,color)
    for(const side of [-1,1])part(side*(w*.5-.2),y-.25,.48,.06,.48,.83,0x655a4b,-.55)
   }
   if(f.mode==='wood'){
    const tones=[0xb08b5c,0xc9a575,0x987045,0xd4b281]
    for(let k=0;k<6;k++){
     const u=-w*.42+k*w*.094,h=1.25+(k%3)*.30
     part(u,h*.5+.12,.43,.21,h,.11,tones[k%tones.length],-.07)
     part(u+.035,h*.5+.12,.49,.024,h,.02,0x8a6847,-.07)
    }
    // Door and furniture frames stacked against the actual frontage,
    // not within the mapped vehicle travel lane.
    const u=w*.26,frameW=Math.min(.83,w*.28),fh=1.72
    for(const side of [-1,1])part(u+side*frameW*.47,fh*.5+.10,.62,.065,fh,.1,0xa57b4b)
    for(const y of [.13,.81,fh+.08])part(u,y,.62,frameW,.075,.1,0xa57b4b)
    part(w*.29,.39,.37,w*.28,.09,.44,0xc29c66)
    for(const side of [-1,1])part(w*.29+side*w*.10,.18,.38,.06,.35,.06,0x98724a)
   }
   if(f.mode==='textile'){
    const cloth=[0xbf4e5f,0x9964a4,0xe6be5e,0x5b9c8c,0x6384b4,0xdf8a69]
    part(0,height*.61,.32,w*.9,.045,.07,0x7d7264)
    for(let k=0;k<6;k++){
     const u=w*(-.41+k*.16),h=.72+(k%3)*.20
     part(u,height*.61-h*.5,.39,w*.11,h,.045,cloth[(k+i)%cloth.length])
    }
   }
   if(!realArt&&!f.localSign&&f.mode==='market'&&i%3===0){
    for(let j=0;j<3;j++){
     const u=-w*.32+j*w*.26
     part(u,.40,.48,.50,.72,.42,0x87613c)
     for(let k=0;k<3;k++)part(u-.16+k*.16,.82,.5,.14,.14,.15,[0xc46934,0xd5ad43,0x77994a][(j+k+i)%3])
    }
   }
   // Parked two-wheelers are illustrative roadside props, only in clear
   // physical pockets and not on the mapped road. They do not create new
   // building/parking data or interfere with driver navigation.
   if(!realArt&&!f.localSign&&!['glass','wood','textile'].includes(f.mode)&&i%4===0){
    const px=x+s*1.8,pz=z+c*1.8
    if(nearby([px,pz]).every(t=>gap([px,pz],t)>t.w/2+1.7)){
     part(-.34,.26,1.72,.42,.45,.19,0x242629)
     part(.74,.26,1.72,.42,.45,.19,0x252527)
     part(.24,.54,1.72,1.12,.32,.27,[0x5b6b78,0x8b3932,0x48534b][i%3])
     part(.58,.85,1.72,.55,.12,.29,0x222526)
     part(-.28,.84,1.72,.16,.48,.21,0x4b5454,.22)
     part(-.43,1.06,1.72,.17,.08,.48,0x353938)
    }
   }
  }
 }
 // No inferred utility poles or overhead cables: the resident reported
 // clutter and an obstructed junction. Retain the actual mapped frontages.
 for(const b of billboards){
  if(dist(p,b.p)>145)continue
  const [x,z]=b.p,y=grade(...b.p)+b.height,c=Math.cos(b.yaw),s=Math.sin(b.yaw),bh=b.boardHeight??b.width*.48,lift=b.lift??.85
  for(const side of [-1,1]){
   const u=side*b.width*.36
   box(x+c*u,y+(lift+bh)*.5,z-s*u,.12,lift+bh,.14,0x666563,b.yaw,0,false)
   box(x+c*u,y+lift*.48,z-s*u,.18,lift,.72,0x6d665b,b.yaw,0,false)
  }
  for(const yy of [lift,lift+bh])box(x,y+yy,z,b.width,.11,.13,0x6e695f,b.yaw,0,false)
 }
 for(const [i,[a,b]] of median.entries()){
  if(i%50===0)yield
  if(dist(a,p)>195)continue
  const [x,z]=mix(a,b,.5),base=grade(x,z),r=Math.atan2(b[0]-a[0],b[1]-a[1]),l=dist(a,b)
  box(x,base+.2,z,.52,.39,l+.02,i%2?0xd69f39:0x3e3c39,r)
  box(x,base+.41,z,.54,.05,l+.03,0xb7aa98,r)
  if(z< -390){
   // Paired round-top hoops on the MB Road divider.
   const s=Math.sin(r),c=Math.cos(r)
   box(x,base+.77,z,.036,.036,l+.04,0x4b4335,r)
   for(const side of [-1,1]){
    const v=side*l*.25,radius=l*.166
    for(const end of [-1,1]){
     const t=v+end*radius
     box(x+s*t,base+.755,z+c*t,.043,.69,.043,0x4b4335,r,0,false)
    }
    for(let k=0;k<5;k++){
     const a=(k+.5)*Math.PI/5,t=v-radius*Math.cos(a)
     box(x+s*t,base+1.1+radius*Math.sin(a),z+c*t,.041,.041,radius*.67,0xb28b45,r,a-Math.PI/2,false)
    }
   }
  }
 }
}
