import * as T from 'three'
import {modelParts} from './model-parts.js'
import {grade} from './antaragange.js'
import {gap,nearby} from './roads.js'
import {motorcycle} from './traffic.js'

// Exterior reconstructions. Roof geometry and the front anchors remain tied
// to the licensed/approximately associated market-layout records. Signs
// are drawn from scratch; no reference photographs or logo artwork are used.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
function random(seed=91){
 return ()=>{seed=Math.imul(seed,1664525)+1013904223|0;return (seed>>>8)/16777216}
}
function canvasMap(w,h,draw,repeat=false){
 if(typeof document==='undefined')return null
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
 const c=canvas.getContext('2d');if(!c)return null
 draw(c,w,h)
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 if(repeat)map.wrapS=map.wrapT=T.RepeatWrapping
 return map
}
function matte(c,map,extra={}){return new T.MeshLambertMaterial({color:map?0xffffff:c,map:map||null,...extra})}
function addMesh(root,g,mat,x=0,y=0,z=0){
 const mesh=new T.Mesh(g,mat);mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);return mesh
}
function plane(root,w,h,x,y,z,mat){return addMesh(root,new T.PlaneGeometry(w,h),mat,x,y,z)}
function paintTexture(base,seed,weather=.5){
 return canvasMap(512,256,(c,w,h)=>{
  const rand=random(seed);c.fillStyle=base;c.fillRect(0,0,w,h)
  // Mottled limewash: fine grain and small, low-contrast washed patches.
  for(let i=0;i<14000;i++){
   let s=1+rand()*2.2;c.fillStyle=rand()<.5?'rgba(84,70,44,.040)':'rgba(255,247,218,.067)'
   c.fillRect(rand()*w,rand()*h,s,s)
  }
  for(let i=0;i<75;i++){
   c.fillStyle=rand()<.5?'rgba(104,86,58,.045)':'rgba(255,247,230,.045)';c.beginPath()
   c.ellipse(rand()*w,rand()*h,4+rand()*20,2+rand()*10,rand()*Math.PI,0,Math.PI*2);c.fill()
  }
  if(weather>0){
   const top=c.createLinearGradient(0,0,0,h*.25);top.addColorStop(0,'rgba(62,53,31,'+(.24*weather)+')');top.addColorStop(1,'rgba(62,53,31,0)');c.fillStyle=top;c.fillRect(0,0,w,h*.25)
   const bot=c.createLinearGradient(0,h*.67,0,h);bot.addColorStop(0,'rgba(66,65,48,0)');bot.addColorStop(1,'rgba(76,73,52,'+(.42*weather)+')');c.fillStyle=bot;c.fillRect(0,h*.67,w,h*.33)
   for(let i=0;i<43;i++){
    let x=rand()*w,y=rand()<.7?0:rand()*h,l=8+rand()*52
    const grad=c.createLinearGradient(0,y,0,y+l);grad.addColorStop(0,'rgba(84,74,50,'+(.17*weather)+')');grad.addColorStop(1,'rgba(84,74,50,0)')
    c.fillStyle=grad;c.fillRect(x,y,1+rand()*5,l)
   }
   // Small exposed flakes; varied irregular outlines, mostly at bottom.
   for(let i=0;i<22;i++){
    const x=rand()*w,y=h*(.48+rand()*.52),r=(2+rand()*9)*weather
    c.fillStyle=rand()<.55?'rgba(139,111,80,.29)':'rgba(113,100,72,.18)'
    c.beginPath();for(let j=0;j<7;j++){const a=j*Math.PI*2/7,d=r*(.55+rand()*.55);let xx=x+Math.cos(a)*d,yy=y+Math.sin(a)*d*.58;j?c.lineTo(xx,yy):c.moveTo(xx,yy)}c.closePath();c.fill()
   }
  }
 },true)
}
function text(ctx,word,x,y,w,size,color,weight='bold',family='sans-serif'){
 ctx.fillStyle=color
 // Explicit Latin faces avoid NAPI choosing the separately registered
 // Kannada face for Latin. Browsers without these use standard fallbacks.
 if(!/[\u0c80-\u0cff]/u.test(word)){family=family==='serif'?'DejaVu Serif, Georgia, serif':'DejaVu Sans, Arial, sans-serif'}
 ctx.font=weight+' '+size+'px '+family;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(word,x,y,w)
}
function shopSign(kind){
 return canvasMap(1024,192,(c,w,h)=>{
  const rand=random(30+kind.length)
  const band=(a,b)=>{let grad=c.createLinearGradient(0,0,0,h);grad.addColorStop(0,a);grad.addColorStop(1,b);c.fillStyle=grad;c.fillRect(0,0,w,h)}
  if(kind==='riti'){
   band('#f9cf53','#f4b738')
   c.fillStyle='#a33125';c.fillRect(w*.38,h*.54,w*.58,h*.39)
   text(c,'ಮಣಪ್ಪುರಂ',w*.19,h*.28,w*.34,53,'#b52920','bold','Noto Sans Kannada, sans-serif')
   text(c,'JEWELLERS LTD',w*.67,h*.74,w*.54,55,'#fff3d0')
   text(c,'MANAPPURAM',w*.67,h*.28,w*.55,72,'#ad3026')
   text(c,'RITI',w*.19,h*.74,w*.30,58,'#982f22','italic')
  }else if(kind==='honda'){
   band('#c9494c','#b7383d');text(c,'HONDA',w*.26,h*.50,w*.44,126,'#fffbef','bold','sans-serif')
   text(c,'SRI KAUSTHUBH',w*.74,h*.41,w*.45,64,'#fff9eb')
   text(c,'MOTORCYCLES  •  SCOOTERS  •  SERVICE',w*.74,h*.75,w*.46,23,'#fff4e3')
  }else{
   band('#ce9479','#b47b67')
   text(c,'ಜಾವಾ ಯೆಜ್ಡಿ',w*.19,h*.32,w*.32,42,'#fff8ed','bold','Noto Sans Kannada, sans-serif')
   text(c,'ಮೋಟಾರ್‌ಸೈಕಲ್ಸ್',w*.19,h*.69,w*.33,31,'#fff8ed','bold','Noto Sans Kannada, sans-serif')
   text(c,'JAWA YEZDI',w*.65,h*.30,w*.58,76,'#fff8ed')
   c.fillStyle='#a93332';c.fillRect(w*.40,h*.54,w*.51,8);c.fillRect(w*.44,h*.62,w*.43,5)
   text(c,'MOTORCYCLES',w*.65,h*.78,w*.54,39,'#fff8ed')
  }
  // A little surface dust on signs, not photographic pixels.
  for(let i=0;i<1100;i++){c.fillStyle='rgba(255,255,230,.025)';c.fillRect(rand()*w,rand()*h,1+rand()*2,.8+rand()*2)}
 },false)
}
function ritiBillboard(){
 return canvasMap(768,320,(c,w,h)=>{
  const g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,'#773b42');g.addColorStop(.6,'#a65c60');g.addColorStop(1,'#572b37');c.fillStyle=g;c.fillRect(0,0,w,h)
  c.strokeStyle='#dfb77b';c.lineWidth=3;c.strokeRect(12,12,w-24,h-24)
  // Original necklace illustration: not the real photographed advertisement.
  c.strokeStyle='#f7d78f';c.lineWidth=4;c.beginPath();c.ellipse(210,63,126,152,-.08,.12,Math.PI-.12);c.stroke()
  for(let i=0;i<21;i++){let a=.16+i*(Math.PI-.32)/20,x=210+126*Math.cos(a),y=63+152*Math.sin(a);c.fillStyle=i%3===0?'#f2d18a':'#be8447';c.beginPath();c.ellipse(x,y,4.5+i%3,7,Math.cos(a),0,Math.PI*2);c.fill()}
  c.fillStyle='#f2d795';c.beginPath();c.ellipse(209,223,10,23,0,0,Math.PI*2);c.fill()
  text(c,'RITI',w*.71,104,w*.48,100,'#fff1ce','italic','serif')
  text(c,'GOLD & JEWELLERY',w*.70,195,w*.48,36,'#f5d79b')
  text(c,'KOLAR',w*.70,244,w*.44,24,'#e7d0a0')
 },false)
}
// Original artwork inspired by the Nov 2025 photo of the white upper
// entrance banner. No dealer photo, logo image or ad art copied.
function jawaPoster(){
 return canvasMap(768,192,(c,w,h)=>{
  c.fillStyle='#edeae4';c.fillRect(0,0,w,h);c.fillStyle='#d4d1ca';c.fillRect(0,h-9,w,9)
  text(c,'JAWA YEZDI',w*.16,h*.29,w*.27,36,'#42484a')
  text(c,'ROADSTER',w*.39,h*.53,w*.39,56,'#41474b','italic')
  text(c,'CLASSIC MOTORCYCLES',w*.39,h*.77,w*.42,23,'#626461')
  const a=515,b=685,y=137
  for(const x of [a,b]){c.fillStyle='#333738';c.beginPath();c.arc(x,y,37,0,Math.PI*2);c.fill();c.strokeStyle='#9c9e9b';c.lineWidth=3;c.beginPath();c.arc(x,y,24,0,Math.PI*2);c.stroke()}
  c.strokeStyle='#2e3431';c.lineWidth=11;c.beginPath();c.moveTo(a,y);c.lineTo(585,84);c.lineTo(b-13,82);c.lineTo(b,y);c.stroke()
  c.fillStyle='#597964';c.beginPath();c.ellipse(607,74,49,22,-.08,0,Math.PI*2);c.fill();c.fillStyle='#2f3435';c.fillRect(538,79,55,9)
  c.strokeStyle='#777e79';c.lineWidth=5;c.beginPath();c.moveTo(660,89);c.lineTo(652,40);c.lineTo(676,33);c.stroke()
 },false)
}
// Jan 1 resident identifies a newly installed rooftop billboard that
// postdates the 2025 listing photos. Its design is original placeholder
// motorcycle artwork; no claim of measured size, colour or exact campaign.
function jawaRoofPoster(){
 return canvasMap(896,384,(c,w,h)=>{
  const g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,'#222b2e');g.addColorStop(.58,'#454c48');g.addColorStop(1,'#6d4435');c.fillStyle=g;c.fillRect(0,0,w,h)
  c.fillStyle='#bd8b5d';c.fillRect(0,h-9,w,9)
  c.fillStyle='#b7a38d';c.fillRect(w*.05,h*.10,w*.10,4)
  text(c,'JAWA YEZDI',w*.245,h*.24,w*.39,56,'#f4e7cf')
  text(c,'ROADSTER',w*.245,h*.46,w*.39,69,'#fff1d8','italic')
  text(c,'CLASSIC MOTORCYCLES',w*.245,h*.62,w*.38,28,'#d4c5ad')
  text(c,'AFFINE AUTOMOTIVES  •  KOLAR',w*.245,h*.83,w*.43,25,'#e4d4b8')
  // Original side-profile drawing with dark tyre, metallic rims, tank,
  // seat, engine, forks and exhaust; low-res generated canvas only.
  for(const x of [505,777]){
   c.fillStyle='#1b2021';c.beginPath();c.arc(x,274,67,0,Math.PI*2);c.fill()
   c.strokeStyle='#a8a39a';c.lineWidth=7;c.beginPath();c.arc(x,274,46,0,Math.PI*2);c.stroke()
   c.strokeStyle='#686d6b';c.lineWidth=2;for(let a=0;a<Math.PI*2;a+=Math.PI/7){c.beginPath();c.moveTo(x,274);c.lineTo(x+Math.cos(a)*43,274+Math.sin(a)*43);c.stroke()}
   c.fillStyle='#b3b1a4';c.beginPath();c.arc(x,274,11,0,Math.PI*2);c.fill()
  }
  c.strokeStyle='#1c2525';c.lineWidth=16;c.beginPath();c.moveTo(505,274);c.lineTo(598,161);c.lineTo(699,165);c.lineTo(651,268);c.lineTo(505,274);c.stroke()
  c.fillStyle='#2f544b';c.beginPath();c.ellipse(664,150,79,36,-.07,0,Math.PI*2);c.fill()
  c.fillStyle='#b5aa86';c.beginPath();c.ellipse(651,149,22,11,0,0,Math.PI*2);c.fill()
  c.fillStyle='#222b29';c.fillRect(529,145,90,17);c.fillStyle='#a6aaa0';c.fillRect(603,206,69,59);c.fillStyle='#535b59'
  for(let y=211;y<253;y+=8)c.fillRect(607,y,59,3)
  c.strokeStyle='#b5b5a9';c.lineWidth=8;c.beginPath();c.moveTo(716,156);c.lineTo(777,274);c.moveTo(720,158);c.lineTo(717,94);c.lineTo(751,84);c.stroke()
  c.fillStyle='#eee0b1';c.beginPath();c.arc(737,146,18,0,Math.PI*2);c.fill()
  c.strokeStyle='#a7aaa2';c.lineWidth=10;c.beginPath();c.moveTo(653,267);c.lineTo(574,294);c.lineTo(486,293);c.stroke()
 },false)
}
function storefrontGlass(kind,seed){
 return canvasMap(1024,320,(c,w,h)=>{
  // Opaque baked glazing depth: dark recess, softly lit interior display,
  // subdued sky/road reflections, sill and track. No real inventory artwork.
  const rand=random(seed),g=c.createLinearGradient(0,0,0,h)
  g.addColorStop(0,'#283537');g.addColorStop(.23,'#53635d');g.addColorStop(.7,'#3d4848');g.addColorStop(1,'#222c2f');c.fillStyle=g;c.fillRect(0,0,w,h)
  const bays=kind==='honda'?7:kind==='jawa'?4:4
  for(let b=0;b<bays;b++){
   let x=b*w/bays,bw=w/bays
   c.fillStyle=b%3===0?'#343c37':'#55594a';c.fillRect(x+5,45,bw-10,h-94)
   c.fillStyle='#9c9573';c.fillRect(x+8,56,bw*.83,4)
   // Long interior strip lights and ceiling reflection.
   c.fillStyle='#f3dfae';c.fillRect(x+bw*.15,70,bw*.7,3)
   if(kind==='riti'){
    for(let j=0;j<3;j++){
     let sx=x+bw*(.12+j*.26),sy=159+rand()*12
     c.fillStyle='#232e2a';c.fillRect(sx,sy,25,44);c.strokeStyle='#c3a676';c.lineWidth=2;c.beginPath();c.arc(sx+12,sy+11,9,.1,Math.PI-.1);c.stroke()
    }
    c.fillStyle='#ba9c70';c.fillRect(x+10,212,bw-20,5)
    c.fillStyle='#63594a';c.fillRect(x+10,218,bw-20,31)
   }else{
    // Profiles of motorbikes as seen through dark glass.
    for(let j=0;j<2;j++){
     let cx=x+bw*(.29+j*.46),cy=242,r=17,body=(b+j)%3===0?'#955347':(j?'#878780':'#505e61')
     c.fillStyle='#20282a';for(const dx of [-17,17]){c.beginPath();c.ellipse(cx+dx,cy,r*.57,r*.85,0,0,Math.PI*2);c.fill()}
     c.strokeStyle='#a5a097';c.lineWidth=2.0;for(const dx of [-17,17]){c.beginPath();c.ellipse(cx+dx,cy,r*.35,r*.53,0,0,Math.PI*2);c.stroke()}
     c.fillStyle=body;c.beginPath();c.ellipse(cx,cy-20,20,7,-.12,0,Math.PI*2);c.fill()
     c.fillStyle='#252a29';c.fillRect(cx-17,cy-31,22,4);c.strokeStyle='#aba99a';c.lineWidth=2;c.beginPath();c.moveTo(cx+13,cy-10);c.lineTo(cx+11,cy-34);c.lineTo(cx+23,cy-37);c.stroke()
    }
    c.fillStyle='#807e68';c.fillRect(x+8,272,bw-16,3)
   }
   const reflect=c.createLinearGradient(x,0,x+bw,h);reflect.addColorStop(0,'rgba(178,192,178,.22)');reflect.addColorStop(.55,'rgba(164,186,183,.10)');reflect.addColorStop(1,'rgba(30,58,61,.18)');c.fillStyle=reflect;c.fillRect(x+2,0,bw-4,h)
   // Faint real-world-style sky bands, not bright reflective panels.
   c.fillStyle='rgba(200,217,202,.075)';c.fillRect(x+3,95,bw-6,5);c.fillRect(x+3,114,bw-6,2)
  }
 },false)
}
function pavingTexture(seed=811,old=false){
 return canvasMap(384,384,(c,w,h)=>{
  const rand=random(seed),step=32
  c.fillStyle=old?'#918770':'#aaa296';c.fillRect(0,0,w,h)
  const cols=old?['#b1a28b','#a79b84','#b2aa9b','#9d988b']:['#a8a29a','#baafa3','#b5a096','#a9a69c','#ba9c8d','#b0ada2']
  for(let y=0;y<h;y+=step)for(let x=-step;x<w;x+=step*2){
   const shift=((y/step)%2)*step,xx=x+shift
   c.fillStyle=cols[Math.floor(rand()*cols.length)];c.fillRect(xx+.65,y+.75,step*2-1.6,step-1.65)
   c.fillStyle='rgba(255,243,214,.17)';c.fillRect(xx+1,y+1,step*2-2,1)
  }
  for(let i=0;i<15500;i++){c.fillStyle=rand()<.5?'rgba(75,63,45,.04)':'rgba(250,240,225,.07)';c.fillRect(rand()*w,rand()*h,.8+rand()*2,1+rand()*2)}
 },true)
}
function earthTexture(){
 return canvasMap(384,384,(c,w,h)=>{
  const r=random(92);c.fillStyle='#aa9880';c.fillRect(0,0,w,h)
  for(let i=0;i<180;i++){let x=r()*w,y=r()*h,a=8+r()*40,b=5+r()*15;c.fillStyle=r()<.5?'rgba(94,84,55,.085)':'rgba(211,198,156,.08)';c.beginPath();c.ellipse(x,y,a,b,r()*3.14,0,Math.PI*2);c.fill()}
  for(let i=0;i<21000;i++){c.fillStyle=['rgba(77,68,44,.070)','rgba(210,192,158,.10)','rgba(43,49,31,.050)'][i%3];c.fillRect(r()*w,r()*h,1+r()*1.7,1+r()*1.6)}
 },true)
}
function clearance(p,pad=.2){return nearby(p).every(r=>gap(p,r)>r.w*.5+pad)}
function pointIn(p,ring){
 let v=false
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  let a=ring[i],b=ring[j]
  if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<((b[0]-a[0])*(p[1]-a[1]))/(b[1]-a[1])+a[0])v=!v
 }
 return v
}
function nearBuildings(p,layout,except){
 if(!layout?.buildings)return false
 return layout.buildings.some(([id,h,[ring]])=>id!==except&&pointIn(p,ring))
}
// Build a thin, slope-following paved apron. Each lane-facing cell is
// clipped against source-road carriageway and all adjacent source roofs.
// It is deliberately visual only; no invented surveyed parcel boundary.
function apron(root,f,layout,m){
 if(!f.projection_clear)return
 const [x,z]=f.p,c=Math.cos(f.yaw),s=Math.sin(f.yaw),base=grade(x,z),w=f.width
 const pos=(u,v)=>[x+c*u+s*v,z-s*u+c*v],safe=(u,v)=>{const p=pos(u,v);return clearance(p,.24)&&!nearBuildings(p,layout,f.building)}
 const n=Math.ceil(w/.42),x0=-w*.5+.09,dx=(w-.18)/n,dv=.46,depth=f.apronDepth??(f.signature==='honda'?10.5:16.8),vertices=[],uv=[],edges=[]
 const height=(u,v)=>grade(...pos(u,v))-base+.042
 for(let i=0;i<n;i++){
  const a=x0+i*dx,b=a+dx;let last=.25
  for(let v=.25;v+dv<=depth;v+=dv){
   if(![[a,v],[b,v],[a,v+dv],[b,v+dv]].every(([u,v])=>safe(u,v)))break
   const q=[[a,v],[b,v],[b,v+dv],[a,v+dv]]
   for(const k of [0,2,1,0,3,2]){const [u,v]=q[k];vertices.push(u,height(u,v),v);uv.push(u/1.85,v/1.85)}
   last=v+dv
  }
  if(last>.65)edges.push([a,b,last])
 }
 if(!vertices.length)return
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals()
 addMesh(root,geo,matte(0xb1a699,pavingTexture(f.signature==='riti'?901:231),{side:T.DoubleSide}))
 // Kerb/gutter line at the roadway-facing end; keep a clear vehicle entry
 // break in the center of the motorcycle-showroom forecourt.
 for(const [a,b,v] of edges){
  const u=(a+b)/2
  if(f.signature!=='riti'&&Math.abs(u)<w*.27)continue
  if(!safe(u,v-.09))continue
  m.box(u,height(u,v)-.006,v-.07,b-a,.11,.18,[0xbeb5a2,0xaea89c][Math.abs(Math.round(u*7))%2])
 }
 // A modest two-riser threshold at the visible glazed entrance.
 for(let i=0;i<2;i++){
  const v=.40+i*.31,u=0,ww=w*(f.signature==='riti'?.72:.88)
  if(![[-ww/2,v],[ww/2,v],[-ww/2,v+.32],[ww/2,v+.32]].every(([u,v])=>safe(u,v)))continue
  m.box(0,.135-i*.043,v,ww,.17-i*.055,.35,f.signature==='riti'?(i%2?0x8aa786:0x5c9a6e):(i%2?0xb3aba0:0xc3baa7))
 }
 // Keep adjacent service-road edge visually defined but do not invent a
 // continuous barrier across entrances. Low paving bands hug the footprint.
 for(const side of [-1,1])for(let v=.6;v<4;v+=.66){
  const u=side*(w*.5-.16);if(!safe(u,v)||!safe(u,v+.6))continue
  m.box(u,height(u,v)+.02,v,.13,.12,.62,0xada18e)
 }
 // Decorative parked bikes only in proved clear apron pockets, never in
 // lane space or adjacent source roofs. Generic scene props, not observed IDs.
 if(f.signature==='jawa'){
  // March 2025 photo: brick paving and two open dark vertical-bar
  // gates, withdrawing into the forecourt. Respect the mapped roads:
  // keep a clear middle entry and omit any unsafe side rail.
  const gd=Math.min(depth-.3,6.25),side=w*.46
  const bar=(a,b,y)=>m.rod([a[0],height(...a)+y,a[1]],[b[0],height(...b)+y,b[1]],.027,0x272a28,.027,4)
  for(const sign of [-1,1]){
   const u=sign*side
   for(const v of [gd,gd-1.0,gd-2.0,gd-3.0]){
    if(v<.5||!safe(u,v))continue
    m.box(u,height(u,v)+.77,v,.09,1.52,.09,0x333734)
   }
   for(let i=0;i<12;i++){
    const v=gd-i*.25
    if(!safe(u,v))continue
    m.box(u,height(u,v)+.66,v,.032,1.25,.032,0x292d2a)
   }
   for(const y of [.15,1.27])if(safe(u,gd)&&safe(u,gd-2.75))bar([u,gd],[u,gd-2.75],y)
   // Open gate leaf makes a short return at the entrance, as photographed.
   const end=[sign*(side-.75),gd-.92],start=[u,gd]
   if(safe(...start)&&safe(...end)){
    for(let k=0;k<=5;k++){
     const t=k/5,q=[start[0]+(end[0]-start[0])*t,start[1]+(end[1]-start[1])*t]
     if(safe(...q))m.box(q[0],height(...q)+.69,q[1],.035,1.32,.035,0x262b28)
    }
    for(const y of [.13,1.30])bar(start,end,y)
   }
  }
 }
 if(f.signature!=='riti'){
  const candidates=f.signature==='honda'?[[-w*.35,2.2],[w*.30,2.6],[w*.04,3.0]]:[[-w*.24,2.45],[w*.14,2.65]]
  let mesh
  for(const [u,v] of candidates){
   if(![[-.5,-1.05],[.5,-1.05],[-.5,1.05],[.5,1.05]].every(([a,b])=>safe(u+a,v+b)))continue
   if(!mesh)mesh=motorcycle(true)
   const copy=mesh.clone();copy.position.set(u,height(u,v),v);copy.rotation.y=Math.PI/2;copy.scale.setScalar(.96);copy.castShadow=true;root.add(copy)
  }
 }
}
// Two unbranded rear roofs behind Jawa: resident and qualitative aerial
// corroboration of built depth, not licensed footprint/ownership evidence.
// Keep the generic body/collider (and map footprint) data-driven while
// adding original sheet-metal detailing and a conservative shallow ridge.
function rearContextRoofs(root,f,layout){
 const sections=layout.jawaRearContext?.sections||[]
 if(!sections.length)return
 const group=new T.Group();group.name='Approximate rear roof context · ownership unverified';root.add(group)
 const ca=Math.cos(f.yaw),sa=Math.sin(f.yaw),base=grade(...f.p)
 const local=([x,z],y)=>[(x-f.p[0])*ca-(z-f.p[1])*sa,y-base,(x-f.p[0])*sa+(z-f.p[1])*ca]
 const sheet=canvasMap(256,256,(c,W,H)=>{
  c.fillStyle='#859fac';c.fillRect(0,0,W,H)
  for(let k=0;k<16;k++){
   const x=k*16
   const g=c.createLinearGradient(x,0,x+16,0)
   g.addColorStop(0,'#6c8795');g.addColorStop(.17,'#a7bac0');g.addColorStop(.5,'#8fa8b5');g.addColorStop(1,'#8098a5')
   c.fillStyle=g;c.fillRect(x,0,16,H)
  }
  c.fillStyle='rgba(60,74,76,.18)';c.fillRect(0,0,W,2)
  c.fillStyle='rgba(231,239,237,.21)';c.fillRect(0,3,W,1)
  const rnd=random(435);for(let i=0;i<650;i++){c.fillStyle=rnd()<.5?'rgba(54,65,67,.045)':'rgba(228,234,237,.06)';c.fillRect(rnd()*W,rnd()*H,1+rnd()*2,1+rnd()*4)}
 },true)
 const roofMat=matte(0x8ba5b2,sheet,{side:T.DoubleSide})
 const edgeMat=matte(0x70838c,null,{side:T.DoubleSide})
 const sideMat=matte(0xbfc4bb,paintTexture('#c3c7bd',827,.3),{side:T.DoubleSide})
 const trim=modelParts()
 function mesh(pos,uv,mat,name){
  if(!pos.length)return
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals()
  const o=addMesh(group,geo,mat);o.name=name
 }
 // Piecewise roof planes need ridge vertices; clip ring at x midpoint
 // so triangulation preserves both slopes instead of bridging the apex.
 function half(r,m,sign){let out=[]
  for(let j=0;j<r.length;j++){const a=r[j],b=r[(j+1)%r.length],insideA=(a[0]-m)*sign>=0,insideB=(b[0]-m)*sign>=0
   if(insideA)out.push(a)
   if(insideA!==insideB){const k=(m-a[0])/(b[0]-a[0]);out.push([m,a[1]+k*(b[1]-a[1])])}
  }return out
 }
 for(const section of sections){
  const r=layout.buildings.find(b=>b[0]===section.id)
  if(!r)continue
  const rr=r[2][0],center=rr.reduce((p,q)=>[p[0]+q[0]/rr.length,p[1]+q[1]/rr.length],[0,0])
  const xs=rr.map(p=>p[0]),lo=Math.min(...xs),hi=Math.max(...xs),mid=(lo+hi)/2
  const y0=grade(...center)+r[1]+.055,dy=Number(section.riseM)||.5
  const roofY=p=>y0+dy*Math.max(0,1-Math.abs(p[0]-mid)/((hi-lo)/2))
  const roofPos=[],roofUV=[],fasciaPos=[],fasciaUV=[],wallPos=[],wallUV=[]
  for(const sign of [-1,1]){
   const ring=half(rr,mid,sign)
   for(const tri of T.ShapeUtils.triangulateShape(ring.map(p=>new T.Vector2(...p)),[])){
    // Reverse a clockwise x/z triangle for upward facing roof normals.
    const order=tri.map(i=>ring[i])
    const [a,b,c]=order
    if((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])>0)order.reverse()
    for(const p of order){roofPos.push(...local(p,roofY(p)));roofUV.push(p[0]/2.4,p[1]/4.6)}
   }
  }
  const polyArea=rr.reduce((sum,a,j)=>{const b=rr[(j+1)%rr.length];return sum+a[0]*b[1]-b[0]*a[1]},0)
  for(let j=0;j<rr.length;j++){
   const a=rr[j],b=rr[(j+1)%rr.length],len=Math.hypot(b[0]-a[0],b[1]-a[1])
   const points=[a]
   if((a[0]-mid)*(b[0]-mid)<0){let t=(mid-a[0])/(b[0]-a[0]);points.push([mid,a[1]+t*(b[1]-a[1])])}
   points.push(b)
   // A thin weathered gable/fascia encloses roof above source-style
   // body. Additional neutral paint skirt covers generic window motif.
   const sign=polyArea>0?1:-1,out=[(b[1]-a[1])*sign/len,(a[0]-b[0])*sign/len]
   for(let i=1;i<points.length;i++){
    const u=points[i-1],v=points[i],l=Math.hypot(v[0]-u[0],v[1]-u[1])
    const shift=p=>[p[0]+out[0]*.035,p[1]+out[1]*.035]
    const aa=shift(u),bb=shift(v)
    const ap=local(aa,roofY(u)),bp=local(bb,roofY(v)),ac=local(aa,y0-.24),bc=local(bb,y0-.24)
    fasciaPos.push(...ap,...ac,...bp,...ac,...bc,...bp);fasciaUV.push(0,1,0,0,l,1,0,0,l,0,l,1)
    const ag=local(aa,grade(...u)-.015),bg=local(bb,grade(...v)-.015)
    wallPos.push(...ac,...ag,...bc,...ag,...bg,...bc);wallUV.push(0,1,0,0,l/3,1,0,0,l/3,0,l/3,1)
    trim.rod(ap,bp,.035,0x71838a,.035,4)
   }
  }
  mesh(roofPos,roofUV,roofMat,'Corrugated rear roof '+section.id)
  mesh(fasciaPos,fasciaUV,edgeMat,'Neutral gable closure '+section.id)
  mesh(wallPos,wallUV,sideMat,'Unbranded rear wall '+section.id)
 }
 const edging=trim.mesh();edging.name='Rear roof sheet edges';edging.castShadow=edging.receiveShadow=true;group.add(edging)
}
// One enhanced showroom per signature f. Replace the first-pass generic
// signature branch with this; do not change the map footprint/collider.
export function buildSignatureShowroom(f,layout){
 const root=new T.Group();root.name='Refined '+f.name
 root.position.set(f.p[0],grade(...f.p),f.p[1]);root.rotation.y=f.yaw
 const m=modelParts(),b=m.box,w=f.width,kind=f.signature
 // pilot() flattens the roof at the arithmetic mean of the source ring's
 // vertices. Align this fascia top to exactly that level, not to the
 // potentially sloping street-facing edge; threshold remains front grade.
 const roofRecord=layout?.buildings?.find(q=>q[0]===f.building)
 const ring=roofRecord?.[2]?.[0],roofCenter=ring?.length?ring.reduce((p,q)=>[p[0]+q[0]/ring.length,p[1]+q[1]/ring.length],[0,0]):f.p
 const h=Math.max(kind==='jawa'?3.65:4.25,(roofRecord?.[1]??f.roofHeight)+grade(...roofCenter)-grade(...f.p))
 const facade=kind==='riti'?0x35383d:kind==='jawa'?0x4b5153:0xc1c5c3
 const black=0x303437,steel=0xa3aaa6,glass=0x495e60,white=0xd8d6ce
 // A shallow façade system over the source building: backing is dark,
 // frame/piers project forward, glass sits back in the reveal.
 b(0,h*.5,.09,w,h,.14,facade)
 const entranceH=kind==='riti'?2.76:kind==='honda'?3.28:2.72
 const glassW=(kind==='riti'?.57:.91)*w
 const glassX=kind==='riti'?-.025*w:0
 b(glassX,entranceH/2+.10,.173,glassW+.17,entranceH+.10,.09,black)
 const glazing=matte(glass,storefrontGlass(kind,Math.round(w*807)))
 plane(root,glassW-.10,entranceH-.16,glassX,entranceH/2+.10,.234,glazing)
 let bays=kind==='honda'?6:kind==='jawa'?4:4
 for(let j=0;j<=bays;j++)b(glassX+(j/bays-.5)*glassW,entranceH/2+.10,.268,j===0||j===bays?.087:.045,entranceH+.025,.13,kind==='jawa'?0x282e30:steel)
 b(glassX,.14,.28,glassW,.10,.15,black);b(glassX,entranceH+.08,.25,glassW,.10,.17,steel)
 for(const u of [-.045,.045])b(glassX+glassW*u,entranceH*.46,.337,.033,.50,.065,0xc5c1b6)
 // Distinct concrete/metal corner piers create shadows and architectural
 // depth; projection remains modest and wholly attached to front face.
 for(const side of [-1,1]){
  b(side*(w*.49-.05),h*.50,.18,.18,h,.22,kind==='riti'?0x23282d:0xa8afad)
  b(side*(w*.49-.05),.23,.26,.22,.41,.25,0x747670)
 }
 const fasciaH=kind==='riti'?.86:kind==='honda'?.83:.72
 const fasciaY=kind==='riti'?3.13:kind==='honda'?3.82:3.47
 const fasciaColor=kind==='riti'?0xf3ba41:kind==='honda'?0xc74849:0xb77d67
 b(0,fasciaY,.31,w,fasciaH,.28,fasciaColor)
 b(0,fasciaY-fasciaH/2-.03,.30,w,.075,.30,kind==='riti'?0x70372e:black)
 plane(root,w-.11,fasciaH-.10,0,fasciaY,.462,matte(fasciaColor,shopSign(kind)))
 if(kind==='riti'){
  // Photo shows the upper charcoal cladding, horizontal white strips,
  // narrow decorative perforated panel and oversized roof advertisement.
  const lower=fasciaY+fasciaH/2+.09,uh=h-lower
  const leftW=w*.77
  b(-w*.10,lower+uh*.5,.19,leftW,uh,.13,0x34393d)
  // ACP panel joints beneath the upper slat decoration.
  for(let j=0;j<4;j++)b(-w*.44+j*w*.24,lower+uh*.50,.265,.012,uh-.15,.008,0x24282d)
  for(let j=0;j<3;j++)b(-w*.105,lower+uh*.14+j*uh*.29,.267,leftW,.014,.008,0x262a30)
  for(let j=0;j<12;j++)b(w*.025,lower+.10+j*(uh-.30)/11,.28,w*.58,.045,.11,0xe5e2d9)
  b(-w*.22,lower+uh*.55,.355,w*.31,uh*.54,.14,0x3a3a3c)
  plane(root,w*.29,uh*.48,-w*.22,lower+uh*.55,.429,matte(0x303337,canvasMap(480,220,(c,W,H)=>{c.fillStyle='#353a40';c.fillRect(0,0,W,H);text(c,'Riti',W*.5,H*.52,W*.89,132,'#eee4c9','italic','serif')})))
  // Repeating original floral/screen panel design, not a traced pattern.
  b(w*.40,lower+uh*.50,.225,w*.16,uh-.10,.12,0xdedbd3)
  plane(root,w*.145,uh-.26,w*.40,lower+uh*.49,.291,matte(0xd9d7d0,canvasMap(192,384,(c,W,H)=>{
   c.fillStyle='#deddd5';c.fillRect(0,0,W,H);c.strokeStyle='#92918a';c.lineWidth=2.5
   for(let y=24;y<H;y+=48)for(let x=24;x<W;x+=48)for(let i=0;i<4;i++){let a=i*Math.PI/2; c.beginPath();c.ellipse(x+Math.cos(a)*9,y+Math.sin(a)*9,10,4.9,a,0,Math.PI*2);c.stroke()}
  })))
  for(const side of [-1,1]){
   // Dark natural-stone plinth at the sides of the glass.
   b(side*(w*.39),1.37,.184,w*.20,2.58,.11,0x5b534b)
   for(let y=.35;y<2.60;y+=.21)b(side*w*.39,y,.249,w*.20,.012,.007,0x746c60)
  }
  b(0,h-.05,.25,w+.08,.20,.33,0xa6aba9)
  b(0,h+.13,.24,w,.09,.37,0xe4e5dd)
  const bh=2.25,by=h+1.34
  for(const u of [-w*.33,w*.33]){b(u,h+.94,.19,.08,2.00,.12,0x5f605c);m.rod([u,h+.12,-.42],[u,h+1.40,.20],.038,0x656761)}
  b(0,by,.17,w*.88,bh,.14,0x653942)
  plane(root,w*.865,bh-.08,0,by,.245,matte(0x7d4545,ritiBillboard()))
 }else if(kind==='honda'){
  const uh=Math.max(.45,h-fasciaY-fasciaH/2)
  b(0,fasciaY+fasciaH/2+uh*.50,.16,w-.16,uh-.12,.10,0xc3c8c6)
  // Aluminum-clad showroom with one lobby frontage. Upper openings are
  // restrained dark panes rather than extra tenant advertisements.
  for(let j=0;j<4;j++){
   const u=(j-1.5)*w*.20,y=fasciaY+fasciaH/2+uh*.46,ww=w*.16,hh=Math.min(1.16,uh*.61)
   b(u,y,.237,ww+.07,hh+.09,.085,0x9da8a7);b(u,y,.294,ww,hh,.045,0x41575a);b(u,y,.326,.042,hh,.045,0xaaaead)
  }
  for(let j=0;j<9;j++)b((j-4)*w*.112,fasciaY+fasciaH/2+uh*.5,.222,.013,uh,.01,0xa5adaa)
  b(0,h-.06,.225,w,.18,.32,0xbcc4c0)
  b(0,fasciaY-fasciaH*.50-.14,.42,w,.18,.55,0xa8aea9)
  // The showroom photo shows a low veranda/parking apron. Short metal
  // side rail, leaving the broad central entrance open.
  if(f.projection_clear)for(const side of [-1,1]){
   const u=side*w*.43
   for(const v of [.55,1.55,2.55])b(u,.43,v,.068,.73,.068,0xacaca2)
   for(const y of [.34,.74])b(u,y,1.55,.045,.052,2.02,0x9ea19a)
  }
 }else{
  b(0,h-.04,.23,w,.16,.28,0x9ca2a0)
  b(0,2.97,.32,w,.13,.35,0x44494c)
  b(0,3.17,.42,w,.07,.45,0x363b3d)
  // November 2025 photo confirms a wide white advertising banner over
  // the entrance, projecting below the fascia rather than a free-standing
  // roof hoarding. Dimensions and original poster artwork are approximate.
  const posterW=w*.66,posterH=.62,posterX=w*.14,posterY=2.98
  b(posterX,posterY,.61,posterW,posterH,.27,0xe2ded6)
  plane(root,posterW-.05,posterH-.045,posterX,posterY,.753,matte(0xece9df,jawaPoster()))
  b(posterX,posterY-posterH*.5,.60,posterW,.055,.32,0x434641)
  // Separate new rooftop hoarding from the entrance banner. Keep it
  // supported on the source roof, behind the facade's leading edge.
  const roofBoard=f.roofBillboard
  if(roofBoard){
   const bw=w*roofBoard.widthFraction,bh=roofBoard.heightM,by=h+roofBoard.bottomAboveRoofM+bh*.5,z=-.29
   for(const u of [-bw*.36,bw*.36]){
    b(u,h+roofBoard.bottomAboveRoofM+.55,z-.08,.09,roofBoard.bottomAboveRoofM+1.1,.11,0x555b57)
    m.rod([u,h+.02,-1.18],[u,h+roofBoard.bottomAboveRoofM+.82,z-.10],.045,0x555b57,.045,4)
   }
   b(0,by,z,bw,bh,.16,0x343b39)
   plane(root,bw-.075,bh-.075,0,by,z+.085,matte(0x3c4842,jawaRoofPoster())).name='Jawa rooftop hoarding · resident-confirmed, approximate artwork'
   for(const yy of [by-bh*.5,by+bh*.5])b(0,yy,z+.075,bw,.045,.12,0x89908a)
  }
  rearContextRoofs(root,f,layout)
  // Narrow low single-floor frontage attached to the rear candidate roof.
  for(const u of [-w*.45,w*.45])b(u,.10,.38,.17,.20,.45,0xa4a59c)
 }
 apron(root,f,layout,m)
 const merged=m.mesh();merged.castShadow=merged.receiveShadow=true;root.add(merged)
 return root
}

// Complete replacement for the old cinema mesh. The source roof polygon,
// approximate original forecourt line and geographic orientation are unchanged.
export function buildTalkiesEnhanced(scene,record){
 const center=record.center??[647,-916.15],base=grade(...center),root=new T.Group()
 root.name='Sri Venkateshwara Talkies · weathered exterior';root.position.set(center[0],base,center[1])
 const m=modelParts(),b=m.box,wall=0xd0bd93,trim=0xd2bf9d,peach=0xc89b87,dark=0x514c3e
 const F=14.42,half=8.75,corner=1.75,fenceZ=-892.7-center[1],fenceW=24
 const oldPlaster=matte(wall,paintTexture('#cbb890',792,.95)),oldTrim=matte(trim,paintTexture('#d7c39a',131,.77))
 const centralPaint=matte(peach,paintTexture('#bf8f78',916,.85))
 // The accepted roof ring defines the extents of the deeper rear hall.
 const outline=record.ring.map(([x,z])=>new T.Vector2(x-center[0],-Math.min(z-center[1],F-3.1)))
 const rearShape=new T.Shape(outline)
 addMesh(root,new T.ExtrudeGeometry(rearShape,{depth:5.88,bevelEnabled:false,steps:1}).rotateX(-Math.PI/2),oldPlaster)
 function frontShell(width,depth,r,y,hh,material){
  const sh=new T.Shape(),b0=F-depth
  sh.moveTo(-width/2,-b0);sh.lineTo(width/2,-b0);sh.lineTo(width/2,-(F-r))
  sh.quadraticCurveTo(width/2,-F,width/2-r,-F);sh.lineTo(-width/2+r,-F);sh.quadraticCurveTo(-width/2,-F,-width/2,-(F-r));sh.closePath()
  return addMesh(root,new T.ExtrudeGeometry(sh,{depth:hh,bevelEnabled:false,steps:1,curveSegments:8}).rotateX(-Math.PI/2),material,0,y,0)
 }
 frontShell(17.52,6.2,corner,0,5.96,oldPlaster)
 // Round Deco slab projections and weathered cream/terracotta courses.
 frontShell(17.85,6.36,corner+.13,5.79,.17,oldTrim)
 frontShell(18.03,6.4,corner+.19,5.96,.24,oldTrim)
 frontShell(17.76,6.32,corner+.11,6.20,.065,matte(0x98765c))
 frontShell(17.38,6.05,corner,6.27,.36,oldTrim)
 frontShell(17.60,6.15,corner+.04,6.61,.09,matte(0xb29a76))
 // Distinct inset peach upper panel with projecting border and deeper,
 // shadowed lower balcony ledge. Texture is original weathered plaster.
 addMesh(root,new T.BoxGeometry(8.58,2.85,.12),centralPaint,0,4.28,F+.045)
 for(const u of [-4.37,4.37]){
  b(u,4.28,F+.13,.17,2.96,.20,0xcca98b)
  b(u,4.28,F+.245,.044,2.82,.035,0x9c7660)
 }
 b(0,2.77,F+.18,8.76,.18,.52,0xa4866a);b(0,2.85,F+.26,8.81,.08,.49,0xca9c80)
 b(0,5.77,F+.16,8.72,.12,.36,0xdaaf8d)
 // Broken or faded metal poster framework, as observed rather than new ad.
 for(const u of [-4.20,4.20])b(u,4.37,F+.32,.045,2.82,.036,dark)
 for(const y of [3.01,5.72])b(0,y,F+.30,8.41,.047,.036,dark)
 b(0,4.61,F+.31,8.35,.033,.037,0x665245)
 // Entrance has a weathered green structural surround and deep-set
 // closed dark grille. Preserve actual street-facing gate, no fake interior.
 b(0,1.34,F+.09,4.12,2.65,.13,0x4c6760)
 b(0,1.31,F+.174,3.50,2.43,.039,0x2b3630)
 for(const side of [-1,1]){
  b(side*1.87,1.29,F+.22,.36,2.65,.31,0x517464)
  b(side*.045,1.33,F+.25,.064,2.40,.075,0x6e7768)
  for(let j=0;j<10;j++)b(side*(.09+j*.162),1.29,F+.257,.026,2.355,.040,0x687468)
 }
 for(const y of [.25,.84,1.62,2.41])b(0,y,F+.254,3.42,.038,.055,0x626d61)
 for(const u of [-.10,.10])b(u,1.09,F+.32,.027,.28,.04,0x938e77)
 b(0,2.68,F+.20,4.05,.19,.33,0x54726a)
 b(0,.14,F+.47,4.25,.23,.80,0x9d937d)
 b(0,.055,F+.99,4.48,.11,.42,0xaca38e)
 // Window surrounds, dark uneven glazing, thin metal grids and rain sills.
 function window(x,y,z,ww,hh,nx=2,ny=4,rot=0){
  const group=new T.Group();group.position.set(x,y,z);group.rotation.y=rot;root.add(group)
  const a=modelParts(),box=a.box
  box(0,0,.04,ww+.19,hh+.18,.09,0xb4aa91)
  box(0,0,.105,ww,hh,.045,0x323a36)
  // Slightly varied old pane colour and opaque dark broken-looking panels.
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
   const wx=ww/nx,hy=hh/ny
   box((i+.5-nx/2)*wx,(j+.5-ny/2)*hy,.133,wx-.040,hy-.039,.011,[0x47504a,0x3d4542,0x4d5350,0x38403b][(i+2*j)%4])
  }
  for(let j=0;j<=nx;j++)box((j/nx-.5)*ww,0,.164,.044,hh+.025,.037,0x9b967f)
  for(let j=0;j<=ny;j++)box(0,(j/ny-.5)*hh,.160,ww+.025,.036,.04,0x9c9781)
  box(0,-hh/2-.077,.135,ww+.28,.10,.20,0xb8aa88)
  box(0,hh/2+.071,.11,ww+.23,.09,.17,0xc0ae8d)
  const mesh=a.mesh();mesh.castShadow=mesh.receiveShadow=true;group.add(mesh)
 }
 for(const i of [-1,1]){
  window(i*5.91,4.40,F+.01,1.24,2.10,2,5)
  window(i*3.43,4.56,F+.13,1.03,1.87,2,5)
  window(i*1.12,4.45,F+.14,.80,.80,2,3)
  // Thin openings follow the round lobby wings and side return.
  window(i*7.67,4.23,F-.37,.38,2.20,1,4,i*.44)
  window(i*(half+.006),4.02,F-2.25,.46,2.03,1,4,i*Math.PI/2)
 }
 // Roof crown: old low curved cinema sign, not invented gables or floors.
 b(0,6.70,F-.20,8.20,.17,.24,0xc5b192)
 const crown=new T.Shape();crown.moveTo(-2.36,6.76);crown.lineTo(-2.36,7.04);crown.lineTo(-1.46,7.04);crown.quadraticCurveTo(0,7.50,1.46,7.04);crown.lineTo(2.36,7.04);crown.lineTo(2.36,6.76);crown.closePath()
 addMesh(root,new T.ExtrudeGeometry(crown,{depth:.15,curveSegments:8,bevelEnabled:false}),matte(0xaab9a4),0,0,F-.23)
 plane(root,4.53,.27,0,6.91,F-.05,matte(0xa7b8a2,canvasMap(768,96,(c,W,H)=>{c.fillStyle='#a9b9a4';c.fillRect(0,0,W,H);text(c,'ಶ್ರೀ ವೆಂಕಟೇಶ್ವರ',W*.5,H*.48,W*.92,69,'#3d5145','bold','Noto Sans Kannada, sans-serif')})))
 plane(root,6.20,.26,0,5.42,F+.117,matte(0xc2917b,canvasMap(768,84,(c,W,H)=>{c.fillStyle='#c2917b';c.fillRect(0,0,W,H);text(c,'VENKATESHWARA TALKIES',W*.5,H*.52,W*.96,41,'#66554b','normal','serif')})))
 // Thin grime/streak plate at ground-floor base and beneath sill.
 for(const side of [-1,1])for(let j=0;j<8;j++)b(side*(4.48+j*.38),.13,F+.047,.32,.19+(j%3)*.07,.035,[0xb2a085,0xb9a78c,0xc0b096][j%3])
 for(const j of [-1,1]){m.rod([j*8.63,5.72,F-2.4],[j*8.63,.43,F-2.4],.038,0x8c8370,.037,8)}
 // The original front fence is an approximate observed line, not legal
 // parcel geometry. Surface follows the slope and stays off mapped lanes.
 const G=(u,v)=>grade(center[0]+u,center[1]+v)-base
 const terrain=(texture,u0,u1,v0,v1,step,raise)=>{
  const verts=[],uv=[]
  for(let x=u0;x<u1-.05;x+=step)for(let z=v0;z<v1-.05;z+=step){
   const b=Math.min(x+step,u1),d=Math.min(z+step,v1),q=[[x,z],[b,z],[b,d],[x,d]]
   if(!q.every(([u,v])=>clearance([center[0]+u,center[1]+v],.18)))continue
   for(const k of [0,2,1,0,3,2]){const [u,v]=q[k];verts.push(u,G(u,v)+raise,v);uv.push(u/2.7,v/2.7)}
  }
  if(!verts.length)return
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals()
  addMesh(root,g,texture)
 }
 terrain(matte(0xaa9880,earthTexture(),{side:T.DoubleSide}),-11.92,11.92,F+.08,fenceZ-.10,1.05,.045)
 terrain(matte(0xb2aa98,pavingTexture(327,true),{side:T.DoubleSide}),-2.04,2.04,F+.58,fenceZ-.08,.68,.071)
 const rand=random(93)
 for(let i=0;i<=6;i++){
  const x=-12+i*4,y=G(x,fenceZ)
  b(x,y+.64,fenceZ,.41,1.28,.43,[0xb1a38d,0xbab09b,0xa59d8b][i%3])
  b(x,y+1.29,fenceZ,.48,.11,.50,0xc6b9a1);b(x,y+.07,fenceZ,.47,.14,.50,0xa49a83)
  if(i===6)break
  const a=x+.235,d=x+3.765,mid=(a+d)/2
  b(mid,G(mid,fenceZ)+.115,fenceZ,d-a,.21,.21,0x9d9584)
  for(const yy of [.27,1.13])m.rod([a,G(a,fenceZ)+yy,fenceZ],[d,G(d,fenceZ)+yy,fenceZ],.023,0x4b4d43,.023,5)
  // Fan-shaped rails visible in the actual street photo; central panels
  // read as hinged gate leaves, with low horizontal and vertical bracing.
  for(let k=0;k<8;k++){
   const u=a+(d-a)*(k+.25)/7.5
   m.rod([mid,G(mid,fenceZ)+.28,fenceZ+.014],[u,G(u,fenceZ)+1.11,fenceZ+.014],.017,[0x43483d,0x545347,0x474b43][k%3],.017,5)
  }
  for(const u of [a,d])m.rod([u,G(u,fenceZ)+.22,fenceZ],[u,G(u,fenceZ)+1.22,fenceZ],.027,0x56574b,.027,6)
 }
 // A continuous footway edge, with worn concrete slab seams and visible
 // kerb. Keep this out of road using actual per-corner checks.
 for(let i=0;i<24;i++){
  const u=-11.52+i*1.00,v=fenceZ+.57
  if(![[-.48,-.49],[.48,-.49],[-.48,.49],[.48,.49]].every(([dx,dz])=>clearance([center[0]+u+dx,center[1]+v+dz],.45)))continue
  b(u,G(u,v)+.067,v,.965,.12,.96,[0xb0a99b,0xb8b2a5,0xa49f92][i%3])
 }
 // Weed clumps: flat irregular leafy blades with variation, not sticks.
 const grassVerts=[],grassCols=[]
 function blade(u,v,height,angle,col){
  const y=G(u,v)+.08,dx=Math.cos(angle)*.038,dz=Math.sin(angle)*.038
  const tip=[u+Math.cos(angle)*height*.24,y+height,v+Math.sin(angle)*height*.24]
  for(const q of [[u-dz,y,v+dx],[u+dz,y,v-dx],tip]){grassVerts.push(...q);grassCols.push(col.r,col.g,col.b)}
 }
 for(let i=0;i<95;i++){
  const u=(rand()-.5)*22.9,v=F+.50+rand()*(fenceZ-F-.76)
  if(Math.abs(u)<2.35)continue
  if(i%5<3){for(let j=0;j<6;j++){const col=new T.Color([0x68784f,0x8a9461,0x78824a,0x96926d][j%4]);blade(u+(rand()-.5)*.48,v+(rand()-.5)*.45,.10+rand()*.27,rand()*Math.PI*2,col)}}
  else {const z=G(u,v)+.058;b(u,z,v,.07+rand()*.18,.024,.08+rand()*.19,[0xb9b3a0,0x938473,0x72695c,0xc3bda8][i%4])}
 }
 const grass=new T.BufferGeometry();grass.setAttribute('position',new T.Float32BufferAttribute(grassVerts,3));grass.setAttribute('color',new T.Float32BufferAttribute(grassCols,3));grass.computeVertexNormals()
 const gm=addMesh(root,grass,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));gm.castShadow=false
 // Recognizable tall ice-cream advertising frame. Graphic is a genuinely
 // original ice-cream drawing and neutral lettering, not copied artwork.
 const bx=-10.72,bz=F-1.38,by=8.82,bw=5.55,bh=3.6
 for(const u of [bx-2.60,bx+2.60]){
  m.rod([u,0,bz],[u,by+bh*.66,bz],.056,0x666761,.055,6)
  m.rod([u,2.70,bz-2.45],[u,by-1.20,bz],.043,0x666761,.043,6)
 }
 b(bx,by,bz,bw,bh,.12,0xc5bda4)
 const ad=canvasMap(624,384,(c,W,H)=>{
  c.fillStyle='#e6ddca';c.fillRect(0,0,W,H);text(c,'Arun',W*.53,67,W*.84,92,'#a24a46','italic','serif')
  text(c,'ICE CREAMS',W*.56,125,W*.75,42,'#8a5652')
  // Simple original chocolate-coated popsicle and waffle cone.
  c.save();c.translate(190,249);c.rotate(-.40);c.fillStyle='#d2a76d';c.fillRect(-8,36,16,68);c.fillStyle='#735039';c.beginPath();c.moveTo(-16,-85);c.lineTo(16,-85);c.quadraticCurveTo(43,-85,43,-58);c.lineTo(43,21);c.quadraticCurveTo(43,48,16,48);c.lineTo(-16,48);c.quadraticCurveTo(-43,48,-43,21);c.lineTo(-43,-58);c.quadraticCurveTo(-43,-85,-16,-85);c.closePath();c.fill();c.fillStyle='#997456';c.fillRect(-36,-55,5,76);c.restore()
  c.save();c.translate(435,250);c.rotate(.30);c.fillStyle='#bb8b51';c.beginPath();c.moveTo(-42,-25);c.lineTo(44,-25);c.lineTo(1,88);c.closePath();c.fill();c.fillStyle='#c18c70';c.beginPath();c.ellipse(0,-36,44,40,0,0,Math.PI*2);c.fill();c.restore()
 })
 plane(root,bw-.09,bh-.08,bx,by,bz+.075,matte(0xe1d4b9,ad))
 const mesh=m.mesh();mesh.castShadow=mesh.receiveShadow=true;root.add(mesh)
 scene?.add(root);return root
}
