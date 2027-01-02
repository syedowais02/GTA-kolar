import {grade} from './antaragange.js'
import {campusBlocks} from './alameen.js'
import {schoolContextIds} from './kuvempu-park.js'
import {worshipOutline} from './passage.js'
import * as T from 'three'
import {dist,mix} from './roads.js'
import {drawAtlasTile} from './city-art.js'

// Each facade tile covers one bay and one storey. Roof UVs sample the plaster.
function plaster(art){
 const c=document.createElement('canvas')
 c.width=c.height=256
 const g=c.getContext('2d')
 function rect(x,y,w,h,col){g.fillStyle=col;g.fillRect(x,y,w,h)}
 if(!drawAtlasTile(g,art?.materials,2,0,0,256,256))rect(0,0,256,256,'#fff')
 else {rect(0,0,256,256,'rgba(255,255,255,.26)')}
 rect(0,0,256,6,'#b6a89d')
 rect(0,6,256,21,'#dbd3c8')
 rect(0,235,256,12,'#d6cbbc')
 rect(61,65,145,131,'#a79a91')
 rect(55,57,144,132,'#5b5550')
 rect(62,64,130,118,'#304754')
 rect(62,64,130,22,'#16272e')
 rect(62,92,130,5,'#a8b6b7')
 rect(124,64,6,118,'#c3cac7')
 for(let i=0;i<6;i++)rect(62+i*25,96,2,86,'#879493')
 rect(43,46,169,13,'#f7eee0')
 rect(49,186,158,10,'#f9efdd')
 const map=new T.CanvasTexture(c)
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.colorSpace=T.SRGBColorSpace
 return map
}
export const bazaar=[]
const walls=[],roofDetails=[]
// Main school block is corroborated by Overture education POI inside OSM way.
export const motherSchoolId="osm:way/496076053"
export const motherCampusIds=new Set([motherSchoolId,"overture:7335ffab-b497-49b4-831d-7befcea6c82d","overture:befa99b4-1f48-4afc-8100-11dc37603574","overture:42ca59b0-d223-4932-bcd6-cd1f237bc6a0","overture:2764ca5e-b5e0-48ef-8ab1-c63ca3bace93"])
const fronts=new Map([
 ['overture:7d15df31-6b15-4b48-ac1f-f4321e3b3769',[0,1]],
 ['overture:229a26ca-9aa4-442f-9896-af65c074cabb',[4,5,7]]
])
export function pilot(scene,buildings,shops=new Set(),styles={},art=null){
 const cells=new Map(),palette=[0xe2d4b6,0xd6d4c6,0xc3d0c3,0xeae5d7,0xd0b0a1,0xbdc6cb,0xe1d6ad]
 const mat=new T.MeshLambertMaterial({map:plaster(art),vertexColors:true,side:T.FrontSide})
 bazaar.length=walls.length=roofDetails.length=0
 for(const [id,estimate,[originalRing]] of buildings){
  const ring=originalRing.slice()
  if(id===worshipOutline||estimate===null||id==='osm:way/510645556')continue // existing tomb compound model
  const key=ring[0].map(n=>Math.floor(n/128)).join()
  if(!cells.has(key))cells.set(key,{pos:[],uv:[],rgb:[]})
  const {pos,uv,rgb}=cells.get(key)
  const h=estimate,school=schoolContextIds.has(id),mother=motherCampusIds.has(id),mainSchool=id===motherSchoolId
  const center=ring.reduce((a,b)=>[a[0]+b[0]/ring.length,a[1]+b[1]/ring.length],[0,0]),base=grade(...center),style=styles[id]
  const tint=new T.Color(palette[Array.from(id).reduce((n,c)=>n+c.charCodeAt(0),0)%palette.length])
  if(style?.industrial)tint.set(0xb9bab1);else if(style)tint.set([0xd9ccad,0xe1ad93,0xadaeac,0xa3bfaf,0xf0e0ca,0xbed0bf,0xc9baca][style.style%7])
  if(campusBlocks.has(id))tint.set(0xffe0ae)
  // Near the directory-reported government school: neutral cream/pink
  // context treatment. Exact school block identity is not confirmed.
  if(school)tint.set(0xefdcca)
  if(mother)tint.set(mainSchool?0xd8d1be:0xe0d5bf)
  function vertex([x,z],y,u=.1,v=.65,shade=1){
   pos.push(x,y===0?grade(x,z)-.08:base+y,z);uv.push(u,v);rgb.push(tint.r*shade,tint.g*shade,tint.b*shade)
  }
  if(style&&!style.customStreetFacade&&!school&&!mother&&h>4.4&&ring.length>=4){
   const cross=([x,z])=>{let odd=false;for(let i=0;i<ring.length;i++){const [a,b]=ring[i],[c,d]=ring[(i+1)%ring.length];if((b>z)!==(d>z)&&x<a+(c-a)*(z-b)/(d-b))odd=!odd}return odd}
   if([[-.8,-.8],[.8,-.8],[.8,.8],[-.8,.8]].every(([x,z])=>cross([center[0]+x,center[1]+z])))roofDetails.push({center,h:base+h,style})
  }
  const points=ring.map(([x,z])=>new T.Vector2(x,z))
  if(!T.ShapeUtils.isClockWise(points)){ring.reverse();points.reverse()}
  for(const triangle of T.ShapeUtils.triangulateShape(points,[])){
   for(const i of triangle.reverse())vertex(ring[i],h)
  }
  for(let i=0;i<ring.length;i++){
   const a=ring[i],b=ring[(i+1)%ring.length],length=dist(a,b)
   const u=Math.max(1,Math.round(length/3.55)),v=school?1:Math.max(1,Math.round(h/3.4))
   if(length>3){
    const [x,z]=mix(a,b,.5)
    walls.push([x,z,h,length,Math.atan2(a[1]-b[1],b[0]-a[0]),fronts.has(id)||shops.has(id),campusBlocks.has(id),base,style,school,mother,mainSchool])
   }
   const blank=length<2.4||style?.industrial
   const U=blank ? .1 : u,V=blank ? .65 : v
   function wall(pt,top,right){vertex(pt,top?h:0,blank||right?U:0,blank||top?V:0,top?1:.82)}
   wall(a,false,false);wall(b,false,true);wall(b,true,true)
   wall(a,false,false);wall(b,true,true);wall(a,true,false)
   if(fronts.has(id)&&length>8&&a[1]+b[1]>-1){
    const types=fronts.get(id),r=Math.atan2(a[1]-b[1],b[0]-a[0])
    const angle=Math.cos(r)<0?r+Math.PI:r
    for(let j=0;j<types.length;j++){
     const [x,z]=mix(a,b,(j+.5)/types.length)
     bazaar.push([x,z,types[j],angle,length/types.length])
    }
   }
  }
 }
 for(const {pos,uv,rgb} of cells.values()){
  const geo=new T.BufferGeometry()
  for(const [key,values,size] of [['position',pos,3],['uv',uv,2],['color',rgb,3]])geo.setAttribute(key,new T.Float32BufferAttribute(values,size))
  geo.computeVertexNormals()
  const mesh=new T.Mesh(geo,mat);mesh.castShadow=mesh.receiveShadow=true
  scene.add(mesh)
 }
}

// Projecting ledges and entrance details along the actual polygon edges.
export function* trim(p,box){
 let visible=0
 if(Math.hypot(...p)>930&&!(p[0]>280&&p[0]<950&&p[1]<-400&&p[1]>-1370))return
 for(const {center:[x,z],h,style} of roofDetails){
  if(dist([x,z],p)>138||style.style%3!==0)continue
  box(x,h+.46,z,1.24,.92,1.11,style.style%2?0x322d28:0xc7a243,0,0,false)
  box(x,h+.95,z,1.3,.13,1.16,style.style%2?0x46413b:0xb99a43,0,0,false)
 }
 for(const [x,z,h,w,r,isShop,campus,base,style,school,mother,mainSchool] of walls){
  if((x-p[0])**2+(z-p[1])**2>(campus||mother||school?245:135)**2)continue
  if(++visible%90===0)yield
  if(style?.customStreetFacade)continue // dedicated photo-based facade supplies all relief
  const c=Math.cos(r),s=Math.sin(r)
  function beam(u,y,v,width,height,depth,color,solid=true){
   box(x+c*u+s*v,y+base,z-s*u+c*v,width,height,depth,color,r,0,solid)
  }
  // Institution façades are original exterior-only interpretations of
  // published public street/front photos. Building outlines and heights
  // remain the licensed source shapes; no interiors or access geometry.
  if(mother){
   const levels=Math.max(1,Math.round(h/3.5));
   const courtyardSide=mainSchool&&w>50&&s>0.6
   beam(0,h+.17,0,w,.42,.20,0xb9b4a9,false)
   beam(0,.30,.02,w,.55,.13,0x989587,false)
   for(let f=1;f<levels;f++){
    const y=h*f/levels
    beam(0,y,.035,w,.22,.23,courtyardSide?0xe7d8b8:0xc7c3b8,false)
    if(courtyardSide){
     // Dark recessed-corridor appearance and pale balustrade, shallow
     // exterior detail within the mapped outline tolerance.
     beam(0,y+1.30,.072,w*.985,2.35,.055,0x444841,false)
     beam(0,y+.46,.16,w*.99,.88,.12,0xe5d9bd,false)
     const cols=Math.max(3,Math.round(w/4.0))
     for(let k=0;k<=cols;k++)beam(-w*.49+w*.98*k/cols,y+1.7,.17,.28,2.85,.25,0xdfd6ba,false)
     for(let k=0;k<cols*3;k++)beam(-w*.49+w*.98*(k+.5)/(cols*3),y+.47,.23,.07,.65,.035,0x958a73,false)
    }
   }
   if(mainSchool&&!courtyardSide&&w>50){
    // Long pale-gray street-facing elevation visible from road.
    const cols=Math.max(2,Math.round(w/4.1));
    for(let k=0;k<cols;k++)for(let f=0;f<levels;f++){
      const y=(f+.58)*h/levels;
      beam(-w/2+w*(k+.5)/cols,y,.07,1.58,.98,.055,0x465255,false)
      beam(-w/2+w*(k+.5)/cols,y+.52,.10,1.83,.10,.2,0xbcbcae,false)
    }
   }
   continue
  }
  if(school){
   beam(0,h,.01,w,.27,.38,0xf0e1d1,false)
   beam(0,.33,.04,w,.64,.13,0xc19b8f,false)
   const bays=Math.max(1,Math.round(w/5.5))
   for(let k=0;k<bays;k++){
    const u=-w/2+w*(k+.5)/bays
    beam(u+.48,1.85,.075,1.28,.98,.07,0x5a625f,false)
    beam(u-.72,1.12,.09,.84,2.16,.09,0x715949,false)
   }
   continue
  }
  beam(0,h,.02,w+.14,.22,.42,style?0xc2b7a5:0xffedd0)
  if(style){
   beam(0,h+.24,0,w,.47,.18,0xb0a79a)
   if(h>6&&w>4.5&&style.style%3===0){
    const floors=Math.max(2,Math.round(h/3.2))
    for(let f=1;f<floors;f++){
     const y=f*h/floors
     beam(0,y,.32,w*.78,.16,.64,0xd2c7b5)
     beam(0,y+.42,.55,w*.75,.64,.09,0x637174)
    }
   }
  }
  if(campus){
   beam(0,h+.19,0,w,.43,.28,0x974d3e)
   beam(0,.37,0,w,.68,.21,0x874839)
   const levels=Math.max(1,Math.round(h/3.5))
   for(let i=1;i<=levels;i++)beam(0,h*i/levels-.28,0,w+.18,.18,1.02,0xf5eee1)
   for(let k=0;k<=Math.round(w/7);k++)beam(-w/2+w*k/Math.max(1,Math.round(w/7)),h/2,0,.34,h,.42,0xb36349)
  }
  if(isShop)continue
  const floors=Math.max(1,Math.round(h/3.4))
  for(let f=1;f<floors;f++)beam(0,h*f/floors,.09,w,.17,.32,0xe8dbc2)
  if(w>5&&!style&&h<6){
   beam(-w*.29,1.1,.046,1.32,2.2,.1,0x624230)
   beam(-w*.29,2.28,.3,1.8,.13,.75,0xeee0c4)
   beam(-w*.29,.08,.28,1.77,.17,.58,0x988874)
  }
 }
}
