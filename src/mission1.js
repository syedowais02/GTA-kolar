import {grade} from './antaragange.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {dist,mix,gap,nearby} from './roads.js'

// Original texture palette, based on regional storefront materials rather
// than any sampled photograph. Shop names are fictional scene labels.
const signs=['#7f3930','#226c67','#275b9b','#ca742b','#704a88','#387e44','#bc4235','#dfab42','#4d4d4a']
const walls=['#e5d3b6','#e6d1b5','#bacbc1','#e7d7c7','#d8c4ae','#d9d1c2','#eee2cb','#c6b9a7','#c5c5be']
const shutters=['#bea16c','#ad5c3a','#8eaaa9','#c5b681','#9baea8','#84a3bf','#bbb5a4','#c7a94d','#798789']
const groceries=['#ba5d34','#e1b650','#89af83','#ab443f','#527c85','#ebe1b5']
function tile(g,f,i){
 const style=f.style??i%9,sign=signs[style%signs.length],wall=walls[style%walls.length],closed=shutters[style%shutters.length]
 const rect=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h)}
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
  if(f.mode==='shutter'||(f.mode==='market'&&b===bayCount-1&&style%4===0)){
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
 g.font='bold 16px sans-serif';g.fillText(f.label,256,45,460)
}
// Bounded texture pages avoid enormous atlases and repeatable square-window
// blocks. Every selected facade bay follows a source polygon edge.
export function missionStreet(scene,{fronts,buildings,route,corridorWidth=62,billboards=[]}){
 const cols=4,rows=6,perPage=cols*rows
 for(let page=0;page<Math.ceil(fronts.length/perPage);page++){
  const subset=fronts.slice(page*perPage,(page+1)*perPage)
  const atlas=document.createElement('canvas');atlas.width=cols*512;atlas.height=rows*256
  const g=atlas.getContext('2d'),planes=[]
  for(const [j,f] of subset.entries()){
   const [x,z]=f.p,base=grade(x,z),height=f.height??3
   g.save();g.translate(j%cols*512,Math.floor(j/cols)*256);tile(g,f,page*perPage+j);g.restore()
   const plane=new T.PlaneGeometry(f.width-.06,height)
   const uv=plane.attributes.uv
   // Slight inward tile UV inset prevents adjacent-page colour bleeding.
   for(let k=0;k<uv.count;k++)uv.setXY(k,(j%cols+(.001+.998*uv.getX(k)))/cols,
       1-(Math.floor(j/cols)+1-(.001+.998*uv.getY(k)))/rows)
   planes.push(plane.rotateY(f.yaw).translate(x+.072*Math.sin(f.yaw),height*.5+.025+base,z+.072*Math.cos(f.yaw)))
  }
  const map=new T.CanvasTexture(atlas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  if(planes.length){const mesh=new T.Mesh(mergeGeometries(planes),new T.MeshLambertMaterial({map}));mesh.receiveShadow=true;scene.add(mesh);planes.forEach(g=>g.dispose())}
 }
 // Generic rooftop hoardings: original typography, frames sit on known
 // building footprints. The exact billboards are not geographical data.
 for(const [i,b] of billboards.entries()){
  const c=document.createElement('canvas');c.width=512;c.height=256
  const g=c.getContext('2d');g.fillStyle=['#ceae43','#276b91','#ba6a45'][i%3];g.fillRect(0,0,512,256)
  g.fillStyle='#f6e7c7';g.fillRect(10,12,492,232)
  g.fillStyle='#32465a';g.textAlign='center';g.font='bold 44px sans-serif'
  g.fillText(['LOCAL MARKETS','CITY LIFE','SHOP & EAT'][i%3],256,104,470)
  g.font='bold 24px sans-serif';g.fillText('KOLAR',256,170)
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
  const board=new T.Mesh(new T.PlaneGeometry(b.width,b.width*.48),new T.MeshLambertMaterial({map:tex,side:T.DoubleSide}))
  board.rotation.y=b.yaw;board.position.set(b.p[0],grade(...b.p)+b.height+2.25,b.p[1]);scene.add(board)
 }
 const bounds=buildings.map(([,,[ring]])=>{const x=ring.map(p=>p[0]),z=ring.map(p=>p[1]);return [Math.min(...x)-6,Math.max(...x)+6,Math.min(...z)-6,Math.max(...z)+6]})
 const streetEdge={a:[290,-467],b:[331,-515],length:Math.hypot(41,48)}
 const sections=(route||[]).slice(1).map((b,i)=>({a:route[i],b,length:dist(route[i],b)})).filter(s=>s.length>0)
 return (x,z)=>sections.some(s=>gap([x,z],s)<corridorWidth+6)||gap([x,z],streetEdge)<8||Math.hypot(x-268,z+434)<8||
  Math.hypot(x-319.4,z+538.7)<18||bounds.some(([a,b,c,d])=>x>a&&x<b&&z>c&&z<d)
}

export function routeDetails(p,box,{fronts,median,poles=[],billboards=[]}){
 for(const [i,f] of fronts.entries()){
  const {p:point,yaw:r,width:w,label}=f
  if(dist(point,p)>165)continue
  const [x,z]=point,c=Math.cos(r),s=Math.sin(r),height=f.height??3
  function part(u,y,v,width,h,d,col,pitch=0,solid=false){const xx=x+c*u+s*v,zz=z-s*u+c*v;box(xx,y+grade(x,z),zz,width,h,d,col,r,pitch,solid)}
  const commercial=f.mode!=='house',color=parseInt(signs[(f.style??i)%9].slice(1),16)
  if(!commercial){
   if(f.projection_clear){part(0,.065,.23,w*.93,.12,.53,0xa49883);part(w*.22,height*.93,.30,w*.35,.10,.58,0xd3c1a8,.06)}
   continue
  }
  // Raised thresholds and slim projecting frames, varied canopy/shutter
  // treatments, shelf depth and small goods counters in the visible bays.
  part(0,height-.26,.08,w,.44,.13,color)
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
   if(f.mode==='market'&&i%3===0){
    for(let j=0;j<3;j++){
     const u=-w*.32+j*w*.26
     part(u,.40,.48,.50,.72,.42,0x87613c)
     for(let k=0;k<3;k++)part(u-.16+k*.16,.82,.5,.14,.14,.15,[0xc46934,0xd5ad43,0x77994a][(j+k+i)%3])
    }
   }
   // Parked two-wheelers are illustrative roadside props, only in clear
   // physical pockets and not on the mapped road. They do not create new
   // building/parking data or interfere with driver navigation.
   if(f.mode!=='glass'&&i%4===0){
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
 // Concrete utility posts, crossbars and overhead sagging cable bundles.
 // Approximate scene accessories placed only in source-map clear pockets.
 for(const [i,post] of poles.entries()){
  const [x,z]=post.p;if(dist(p,post.p)>175)continue
  const base=grade(x,z),h=post.height
  box(x,base+h/2,z,.22,h,.20,0x95918a,0,0,false)
  box(x,base+h-.32,z,1.12,.075,.12,0x6b6862,0,0,false)
  for(const u of [-.47,0,.47])box(x+u,base+h-.21,z,.075,.18,.075,0x3d4642,0,0,false)
  const prev=poles[post.previous];if(!prev)continue
  for(const off of [-.41,0,.41]){
   const pts=Array.from({length:7},(_,k)=>{const t=k/6,[u,v]=mix(prev.p,post.p,t),y=(grade(...prev.p)+prev.height-.16)*(1-t)+(base+h-.16)*t-.38*Math.sin(Math.PI*t);return [u+off,y,v]})
   for(let k=1;k<pts.length;k++){
    const a=pts[k-1],b=pts[k],dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],l=Math.hypot(dx,dz)
    box((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,.031,.031,Math.hypot(l,dy)+.04,0x343538,Math.atan2(dx,dz),-Math.atan2(dy,l),false)
   }
  }
 }
 for(const b of billboards){
  if(dist(p,b.p)>145)continue
  const [x,z]=b.p,y=grade(...b.p)+b.height,c=Math.cos(b.yaw),s=Math.sin(b.yaw)
  for(const side of [-1,1]){
   const u=side*b.width*.36
   box(x+c*u,y+1.15,z-s*u,.105,2.3,.105,0x666563,b.yaw,0,false)
  }
 }
 for(const [i,[a,b]] of median.entries()){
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
