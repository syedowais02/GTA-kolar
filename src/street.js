import {grade,dividerTrees} from './antaragange.js'
import {tunnelReserved} from './underpass.js'
import {stadiumCenter} from './stadium.js'
import {stadiumFrontageLot,stadiumContextLot} from './stadium-frontage.js'
import {eidgahPoint} from './eidgah.js'
import {localPoint,yaw} from './passage.js'
import {island} from './circle.js'
import {bazaar} from './pilot.js'
import {reserved} from './junction.js'
import {inside,zones} from './places.js'
import {clearTrack} from './bridge.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {dist,gap} from './roads.js'
import {spatialBuckets,createStreamer} from './streaming.js'
import {foliageAssets,barkAssets} from './foliage.js'

export function footprints(scene,buildings,{streamed=false}={}){
 const valid=buildings.filter(([points])=>![[-61.8,-32.1],[1361,-680.1],[705,936.4]].some(pt=>dist(pt,points[0])<.3))
 const material=new T.MeshLambertMaterial({color:0xeacba6})
 function batch(list){
  const shapes=[]
  for(const [points,h] of list){
   const shape=new T.Shape(points.slice(0,-1).map(([x,z])=>new T.Vector2(x,-z)))
   const geometry=new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false})
   const [x,z]=points.reduce((acc,v)=>[acc[0]+v[0]/points.length,acc[1]+v[1]/points.length],[0,0])
   shapes.push(geometry.rotateX(-Math.PI/2).translate(0,grade(x,z),0))
  }
  const group=new T.Group()
  if(shapes.length){const m=new T.Mesh(mergeGeometries(shapes),material);m.castShadow=m.receiveShadow=true;group.add(m);shapes.forEach(g=>g.dispose())}
  return group
 }
 if(!streamed){scene.add(batch(valid));return}
 const entries=spatialBuckets(valid,([points])=>points[0]).map(b=>{
  // Actual polygon extent, not just the bucket's first point; retain large buildings.
  const points=b.items.flatMap(([ring])=>ring),xs=points.map(p=>p[0]),zs=points.map(p=>p[1])
  return {...b,bounds:[Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs)],build:()=>batch(b.items)}
 })
 return createStreamer(scene,entries,{loadRadius:330,keepRadius:480,disposeMaterials:false})
}

const types=['TEA STALL','BAKERY','MEDICAL STORE','FRUIT MARKET','TAILORS','GENERAL STORE','AUTO GARAGE','HOTEL','MOBILE STORE','PROVISION STORE']
function facade(name,i){
 const c=document.createElement('canvas')
 c.width=512;c.height=256
 const g=c.getContext('2d')
 function rect(x,y,w,h,color){g.fillStyle=color;g.fillRect(x,y,w,h)}
 rect(0,0,512,256,'#ead4ae')
 rect(12,58,488,198,'#352e31')
 for(let col=0;col<3;col++){
  const x=16+col*162
  if((i+col)%3===2||i===4||i===9&&col===1){
   rect(x,65,155,190,'#6e888b')
   for(let y=70;y<255;y+=7)rect(x,y,155,2,'#405357')
  }else{
   for(let y=96;y<210;y+=39){
    for(let k=0;k<11;k++)rect(x+6+k*13,y-13,10,18,['#db7a45','#98ae89','#e2be6d','#b85b47'][(i+k+y)%4])
    rect(x,y+5,155,6,'#9e7756')
   }
   rect(x,190,155,66,'#987052');rect(x,184,155,8,'#fff1c8')
  }
 }
 rect(0,0,512,68,['#a02818','#97482b','#086d52','#237043','#284772','#b94329','#143545','#125a71','#127353','#794730'][i])
 rect(6,5,500,2,'#ffc86e');rect(6,60,500,2,'#ffc86e')
 const kannada=['ಚಹಾ ಅಂಗಡಿ','ಬೇಕರಿ','ಔಷಧಾಲಯ','ಹಣ್ಣಿನ ಅಂಗಡಿ','ಟೈಲರ್ಸ್','ಜನರಲ್ ಸ್ಟೋರ್','ಆಟೋ ಗ್ಯಾರೇಜ್','ಹೋಟೆಲ್','ಮೊಬೈಲ್ ಅಂಗಡಿ','ದಿನಸಿ ಅಂಗಡಿ']
 g.fillStyle='#fff6dc';g.textAlign='center'
 g.font='bold 39px "Noto Sans Kannada",sans-serif';g.fillText(kannada[i],186,44,316)
 g.font='bold 24px sans-serif';g.fillText(name,417,41,158)
 const shade=g.createLinearGradient(0,68,0,256)
 shade.addColorStop(0,'#140f15ef');shade.addColorStop(.42,'#20101255');shade.addColorStop(1,'#37272624')
 rect(0,68,512,188,shade)
 if(i===2){
  rect(176,68,155,188,'#c7c2af')
  for(let j=76;j<250;j+=8)rect(176,j,155,2,'#ada997')
  g.strokeStyle='#1c653f';g.lineWidth=7;g.beginPath();g.arc(252,161,56,0,2*Math.PI);g.stroke()
  rect(243,108,18,106,'#1c653f');rect(199,152,106,18,'#1c653f')
 }
 const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace
 return new T.MeshBasicMaterial({map:texture})
}
export function street(scene,lots,box,lines,canopy,areaAt,missionLot,{high=false}={}){
 const excluded=new Int8Array(lots.length/3)
 const blocks=new Map(),key=(i,j)=>i*1000+j
 for(let i=0;i<lots.length;i+=3){
  const k=key(Math.floor(lots[i]/320),Math.floor(lots[i+1]/320))
  if(!blocks.has(k))blocks.set(k,[])
  blocks.get(k).push(i)
 }
 const plane=new T.PlaneGeometry(8.65,3.5),obj=new T.Object3D()
 // Only the live meshes enter the scene. Keep partial neighbourhoods
 // invisible until the city and its collision index are ready to swap.
 const batches=[]
 function stage(live){
  live.frustumCulled=false
  scene.add(live)
  const next=new T.InstancedMesh(live.geometry,live.material,live.count)
  batches.push({live,next})
  return next
 }
 const shops=types.map((name,i)=>{
  const m=new T.InstancedMesh(plane,facade(name,i),256)
  return stage(m)
 })
 const foliage=foliageAssets(high?2:1)
 const farCrown=new T.IcosahedronGeometry(1,0)
 farCrown.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(3*farCrown.attributes.position.count).fill(1),3))
 const crowns=[farCrown,foliage.geometry].map(g=>stage(new T.InstancedMesh(g,foliage.material,1024)))
 const bark=barkAssets(),trunks=stage(new T.InstancedMesh(bark.geometry,bark.material,1800))
 const branchObj=new T.Object3D(),axis=new T.Vector3(0,1,0),direction=new T.Vector3()
 let origin,total
 const tint=new T.Color()
 function branch(a,b,r,c){
  if(trunks.count>=1800)return
  direction.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);const h=direction.length()
  if(h<.04)return
  branchObj.position.set((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2)
  branchObj.quaternion.setFromUnitVectors(axis,direction.normalize());branchObj.scale.set(r,h,r);branchObj.updateMatrix()
  trunks.setMatrixAt(trunks.count,branchObj.matrix);trunks.setColorAt(trunks.count++,tint.set(c))
 }
 function crown(x,y,z,r,c,vertical=r*.83){
  if(total>=1024)return
  total++
  const close=(x-origin[0])**2+(z-origin[1])**2<72**2
  const leaves=crowns[close&&vertical>.05?1:0]
  obj.position.set(x,y,z);obj.scale.set(r,vertical,r);obj.rotation.y=x
  obj.updateMatrix();leaves.setMatrixAt(leaves.count,obj.matrix)
  leaves.setColorAt(leaves.count++,tint.set(c));obj.scale.setScalar(1)
 }
 // Share branch supports across adjacent samples so the raster grid does
 // not turn into rows of trunks. These visual supports have no physics.
 const supports=new Map(),groups=new Map()
 for(const sample of [...canopy].sort((a,b)=>b[3]-a[3])){
  const [x,z,h,r]=sample,i=Math.floor(x/9),j=Math.floor(z/9)
  let base=sample,best=9
  for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){
   for(const q of groups.get(key(a,b))||[]){
    const d=dist(q,sample)
    if(d<best&&d<1.42*(q[3]+r)&&Math.abs(q[2]-h)<6){best=d;base=q}
   }
  }
  if(base===sample){
   if(!groups.has(key(i,j)))groups.set(key(i,j),[])
   groups.get(key(i,j)).push(base)
  }
  supports.set(sample,base)
 }
 const canopyBuckets=spatialBuckets(canopy,p=>p,128)
 const paint=[0xe5a886,0x97c2b4,0xffda99,0xe5b7aa,0xdac4a0,0x99bbcd,0xefdfc0]
 // Resolve static exclusions for new lots in small batches before
 // changing any visible instance counts.
 function* prepareLots(p){
  if(!document.getElementById('lots').checked)return
  const [a,b]=p.map(v=>Math.floor(v/64))
  let checked=0
  for(let i=a-3;i<=a+3;i++)for(let j=b-3;j<=b+3;j++){
   for(const t of blocks.get(key(i,j))||[]){
    if(excluded[t/3])continue
    const x=lots[t]/5,z=lots[t+1]/5
    if(dist(p,[x,z])>185)continue
    const skip=Math.hypot(x,z)<506||stadiumContextLot(x,z)||areaAt(x,z)||missionLot(x,z)
    excluded[t/3]=skip?1:-1
    if(++checked%20===0)yield
   }
  }
 }
 function* prepare(p){
  yield* prepareLots(p)
  origin=p;total=0
  for(const mesh of [trunks,...crowns,...shops])mesh.count=0
  for(const [i,[x,z]] of dividerTrees.entries()){
   if(i%10===0)yield
   if(dist(p,[x,z])>205)continue
   const h=grade(x,z),height=8.4+1.45*Math.sin(i*2.13)
   const radius=.98+.12*Math.cos(i*3.7)
   crown(x,h+height*.69,z,radius*.84,0x274731,height*.32)
   for(let j=0;j<14;j++){
    const a=j*2.4+i,t=j/14,r=radius*(1-t*.47)
    crown(x+Math.cos(a)*r*.64,h+2.95+(height-2.95)*t,z+Math.sin(a)*r*.64,
     r*.62,[0x38562d,0x496538,0x557140,0x304b29][(i+j)%4],1.05-.31*t)
   }
  }
  const local=lines.filter(s=>gap(p,s)<200)
  // Nearby canopy patches share the foliage draw call. No trunk collisions.
  {
   const range=Math.min(dist(p,stadiumCenter),dist(p,eidgahPoint))<190?235:150
   const visible=canopyBuckets.filter(({bounds:[l,r,t,b]})=>p[0]+range>=l&&p[0]-range<=r&&p[1]+range>=t&&p[1]-range<=b).flatMap(b=>b.items).filter(([x,z])=>(x-p[0])**2+(z-p[1])**2<range**2)
   const squared=q=>(q[0]-p[0])**2+(q[1]-p[1])**2
   visible.sort((a,b)=>squared(a)-squared(b))
   yield
   let samples=0
   for(const sample of visible){
    if(++samples%32===0)yield
    const [x,z,h,r]=sample,baseGrade=grade(x,z)
    if(total>=915)break
    const shade=Math.abs(Math.floor(x*31+z*19))%4
    const size=Math.min(r,h*.52)
    crown(x,baseGrade+h-size*.83,z,size,[0x668754,0x789357,0x8ea263,0x587a50][shade])
    if(r>.75){
     const y=baseGrade+h-size*.93
     const base=supports.get(sample),[u,v,top,width]=base
     const fork=grade(u,v)+Math.min(top*.48,top-width*.83)
     if(base===sample){
      const w=.13+size*.12
      branch([x,grade(x,z),z],[x,fork,z],w*.55,0x8a745c)
      crown(x,grade(x,z)+.004,z,r*.98,shade%2?0x87834a:0x8f895d,.024)
     }
     branch([u,fork,v],[x,y,z],.105,0x857152)
     if((x-p[0])**2+(z-p[1])**2<85**2){
      crown(x+size*.38,y,z-size*.34,size*.79,0x52744a)
      crown(x-size*.27,baseGrade+h-size*.61,z+size*.18,size*.66,shade%2?0x91a464:0x799357)
     }
    }
   }
  }
  yield
  // Locally reported low shop rows flanking the gateway. Keep the arch open.
  if(dist(p,[28,-39])<165){
   for(const side of [-1,1])for(let i=0;i<4;i++){
    const index=(side<0?[9,1,2,0]:[8,3,4,9])[i]
    const w=4.45,u=side*(6.4+i*w),v=side<0?4.35-i*.19:6.38+i*.19
    const [x,z]=localPoint(u,v),h=3.45+(index%4)*.19
    function part(a,y,b,width,height,depth,color,pitch=0){
     const [px,pz]=localPoint(u+a,v+b)
     box(px,y+grade(x,z),pz,width,height,depth,color,yaw,pitch)
    }
    part(0,h/2,-1.95,w,h,3.85,[0xcab698,0xe8d8b3,0xb3baac][index%3])
    part(0,h,-1.91,w+.04,.14,4.12,0x9a8b77)
    part(0,.1,.42,w,.18,.99,0xb39c84)
    part(0,2.59,.61,w,.08,1.43,[0x9e6b47,0xe2caa0,0xb88a67][index%3],.21)
    for(let k=0;k<14;k++)part((k-6.5)*w/14,2.43,1.29,w/14,.18,.065,index%2===0?0xb79877:k%2?0xe5cfaa:0x965943)
    for(const k of [-1,1])part(k*(w/2-.1),1.34,1,.055,2.46,.055,0x65503c)
   }
  }
  if(dist(p,[-32,-5])<165){
   for(const [x,z,index,r,w] of bazaar){
    const c=Math.cos(r),s=Math.sin(r)
    function part(u,y,v,width,h,l,color){box(x+s*v+c*u,y+grade(x,z),z+c*v-s*u,width,h,l,color,r)}
    const shop=shops[index]
    obj.position.set(x+s*.06,1.76+grade(x,z),z+c*.06)
    obj.rotation.y=r;obj.scale.set((w-.05)/8.65,.96,1);obj.updateMatrix()
    shop.setMatrixAt(shop.count++,obj.matrix);obj.scale.setScalar(1)
    part(0,.09,.52,w,.18,1.12,0xbaab99)
    part(0,2.65,.61,w-.05,.14,1.32,index%2?0x207575:0xaf452c)
    for(const k of [-1,1])part(k*(w/2-.13),1.4,1.2,.065,2.65,.065,0x4e4841)
   }
  }
  if(Math.hypot(p[0]-25,p[1]+22)<155){
   for(const [x,z,h,r,flower] of [[island[0]-2.4,island[1]+1.25,4.7,2.15,false]]){
    box(x,h*.5,z,.5,h,.46,0x624738)
    for(let j=0;j<10;j++){
     const a=j*2.4,offset=r*Math.sqrt(j/10)
     const u=x+Math.sin(a)*offset,v=z+Math.cos(a)*offset,y=h+r*.88-offset*.75
     if(j%2)box((u+x)/2,h*.84,(v+z)/2,.19,.19,offset+.3,0x5d4939,a,-.45)
     crown(u,y,v,r*.68,[0x36552b,0x4d6c2d,0x718745,0x526b26][j%4])
     if(flower)for(let k=0;k<3;k++)crown(u+Math.sin(k*2),y+1.72,v+Math.cos(k*2),.82,k%2?0xac4733:0xc65a35)
    }
   }
  }
  const [a,b]=p.map(v=>Math.floor(v/64))
  if(document.getElementById('lots').checked)for(let i=a-3;i<=a+3;i++)for(let j=b-3;j<=b+3;j++){
   yield
   for(const t of blocks.get(key(i,j))||[]){
    const x=lots[t]/5,z=lots[t+1]/5,r=lots[t+2]/10000
    const distance=dist(p,[x,z])
    if(distance>185||excluded[t/3]===1)continue

    if(Math.hypot(x-98,z-18)<19||Math.hypot(x+61,z+3)<19||Math.hypot(x-1338,z+680)<14||Math.hypot(x-1445,z+987)<31)continue
    if(tunnelReserved(x,z)||reserved(x,z)||clearTrack(x,z)||local.some(s=>gap([x,z],s)<7))continue
    if(['496076059','496076075','868202181','510645556'].some(id=>inside(x,z,zones[id])))continue
    if(Math.hypot(x-698,z-913)<19||Math.hypot(x+2351,z+1047)<23)continue
    const dx=Math.sin(r),dz=Math.cos(r),n=Math.abs(17*lots[t]+31*lots[t+1])
    function part(u,y,v,w,h,l,c){box(x+dx*v+dz*u,y+grade(x,z),z+dz*v-dx*u,w,h,l,c,r)}
    if(n%6===0||Math.hypot(x,z)>2350||(x>1300&&z< -800&&n%3!==0)){
     part(0,2,0,.46,4,.46,0x754b31)
     crown(x,grade(x,z)+4.4,z,2.7,0x467a42)
     crown(x+.8,grade(x,z)+6,z,2.2,0x77a146);crown(x-1.6,grade(x,z)+5,z+.6,1.85,0x62953f)
     continue
    }
    // Keep the reported stadium frontage clear of generated houses.
    if(stadiumFrontageLot(x,z))continue
    const h=3.8+(n%3)*3.1
    part(0,h/2,0,9,h,7,paint[n%7])
    part(0,h,0,9.3,.25,7.3,0xffedd3)
    if(distance>107)continue
    if(Math.hypot(x,z)>680&&n%4!==0){
     part(0,1.36,3.58,1.35,2.72,.18,0x714831)
     for(const u of [-2.65,2.65])part(u,1.82,3.56,1.56,1.32,.16,0x345261)
     part(0,3.05,3.84,8,.21,.96,0xeaddc5)
     part(-2,h+.7,0,1.55,1.4,1.55,0x23323a)
     continue
    }
    const shop=shops[n%8]
    obj.position.set(x+dx*3.53,1.78+grade(x,z),z+dz*3.53);obj.rotation.y=r;obj.updateMatrix()
    if(shop.count<256)shop.setMatrixAt(shop.count++,obj.matrix)
    part(0,.08,3.98,9.1,.16,.96,0xbda995)
    part(0,2.67,3.97,8.7,.16,.94,n%2?0xd07039:0x30857e)
    if(n%4===1)part(-2,h+.77,0,1.45,1.38,1.45,0x27323b)
    for(let y=5.25;y<h;y+=3.1){
     for(const u of [-2.7,0,2.7])part(u,y,3.53,1.68,1.85,.1,0x294453)
     part(0,y-.88,3.9,8.7,.18,1.04,0xf0e8d6)
     part(0,y-.42,4.34,8.7,.58,.1,0x60777a)
    }
   }
  }
 }
 function publish(){
  for(const {next,live} of batches){
   live.count=next.count
   if(!live.count)continue
   if(next.instanceColor&&!live.instanceColor)live.setColorAt(0,tint)
   for(const key of ['instanceMatrix','instanceColor']){
    const attr=live[key]
    if(!attr)continue
    const size=live.count*attr.itemSize
    attr.array.set(next[key].array.subarray(0,size))
    attr.clearUpdateRanges()
    attr.addUpdateRange(0,size)
    attr.needsUpdate=true
   }
  }
 }
 function populate(p){
  for(const _ of prepare(p)){}
  publish()
 }
 populate.prepare=prepare
 populate.publish=publish
 return populate
}
