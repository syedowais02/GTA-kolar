import {tmCustom,tmLower,tmService} from './tamaka-plan.js'
import {bpCustom,bpLower,bpService} from './bangarpet-plan.js'
import {nh75Main,nh75Service,nh75Lower} from './nh75-plan.js'
import * as T from 'three'
import {grade} from './antaragange.js'
import {gap,dist,mix} from './roads.js'
import {roadClass,pavedWidth,roadPalette} from './road-hierarchy.js'

// Render-only road cross sections. Travel widths and centreline vertices
// remain in the existing road graph. Estimated paved widths make the hierarchy
// visible without extending outside the old road/shoulder footprint or altering navigation.
const antar=new Set(['495847903','495847904','495847905','795920999','795921000','792828022','40006691'])
const bazaar=new Set(['72102109','133638065','133639078','792510366','795931586'])
const atBazaar=(s,p)=>bazaar.has(s.id)&&p[0]>295&&p[0]<850&&p[1]<-430&&p[1]>-1270
const marketLane=new Set(['133159111','792443180','792185986','792127904','792526078'])
const atMarket=(s,p)=>marketLane.has(s.id)&&p[0]>335&&p[0]<790&&p[1]<-520&&p[1]>-1090
const focus=s=>marketLane.has(s.id)||s.name==='SH99' ||antar.has(s.id)||s.id==='792925957'||bazaar.has(s.id)
const roadLevel=.031
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
const key=p=>p.join(',')
const direction=s=>[(s.b[0]-s.a[0])/s.length,(s.b[1]-s.a[1])/s.length]
const shift=(p,normal,d)=>[p[0]+normal[0]*d,p[1]+normal[1]*d]
function profile(s,p){
 const shoulder=nh75Service(s)?1.15:nh75Lower(s)?.90:(tmLower(s)||bpLower(s))?.85:(tmService(s)||bpService(s))?.75:atMarket(s,p) ? .75 : atBazaar(s,p) ? .75 : antar.has(s.id) ? 1.04 : focus(s) ? .82 : s.type==='residential' ? .46 : .52
 // On the long stadium-facing approach use a verge and low upstand, not a
 // painted stripe or a sidewalk occupying the travel lane. Leave the
 // mapped underpass approaches themselves to their own geometry.
 const stadium=s.id==='792828022'&&p[0]>-542&&p[0]<-392
 const northFacing=direction(s)[0]<0 // normal points to positive z
 // The source OSM stadium north boundary and mapped road bound the
 // grassy verge; add only an inner portion of that gap so any other
 // mapped feature / uncertain property edge is not swallowed.
 const northEdge=-599+(p[0]+531.8)*(38.9/184.1)
 const verge=stadium?clamp(northEdge-p[1]-s.w/2-shoulder-.4,.65,5.2):0
 return {shoulder,verge,curbSide:stadium?(northFacing?1:-1):0}
}
const baseColours={
 core:new T.Color(0x656563),inner:new T.Color(0x6a6a66),
 edge:new T.Color(0x82796d),dirt:new T.Color(0xb19c80),
 verge:new T.Color(0x88864d),kerb:new T.Color(0xb3afa0),
 oldPaint:new T.Color(0xbeb8a1)
}
// Neutral tinted albedo rather than baking orange stripes into paved lanes.
const photoColours={
 core:new T.Color(0xd1d0cc),inner:new T.Color(0xc9c7c3),
 edge:new T.Color(0xb8afa3),dirt:new T.Color(0xcfbfa8),
 verge:new T.Color(0x929b76),kerb:new T.Color(0xd9d5cc),
 oldPaint:new T.Color(0xbeb8a1)
}
function meshBuffer(){
 const vertices=[],uv=[],rgb=[]
 const point=(p,y,col,coords=p)=>{vertices.push(p[0],y,p[1]);uv.push(coords[0]/3.2,coords[1]/3.2);rgb.push(col.r,col.g,col.b)}
 function tri(a,b,c){
  // Keep the public face upwards, including on graded geometry.
  if((b[0][0]-a[0][0])*(c[0][1]-a[0][1])-(b[0][1]-a[0][1])*(c[0][0]-a[0][0])>0)[b,c]=[c,b]
  point(...a);point(...b);point(...c)
 }
 function quad(a,b,c,d){tri(a,b,c);tri(a,c,d)}
 function build(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.computeVertexNormals()
  return g
 }
 return {tri,quad,build}
}
// A small convex cap joins trimmed arms of a real mapped junction. It
// cannot extend beyond the shoulders of the road arms. The long road
// itself is a sectioned, continuous mesh, not adjacent rotated boxes.
function hull(input){
 const pts=[...new Map(input.map(p=>[key(p),p])).values()].sort((a,b)=>a[0]-b[0]||a[1]-b[1])
 if(pts.length<3)return pts
 const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
 const half=list=>{const h=[];for(const p of list){while(h.length>1&&cross(h.at(-2),h.at(-1),p)<=0)h.pop();h.push(p)}return h}
 return half(pts).slice(0,-1).concat(half([...pts].reverse()).slice(0,-1))
}
function vertex(p,height,col){return [p,grade(...p)+height,col]}
function fillCap(buffer,points,height,color){
 const h=hull(points)
 if(h.length<3)return
 for(let i=1;i<h.length-1;i++)buffer.tri(vertex(h[0],height,color),vertex(h[i],height,color),vertex(h[i+1],height,color))
}

export function buildRoadSurface(segments,allSegments=segments,{photo=false}={}){
 segments=segments.filter(s=>!nh75Main(s)&&!bpCustom(s)&&!tmCustom(s))
 const colours=photo?photoColours:baseColours
 const asphalt=meshBuffer(),serviceAsphalt=meshBuffer(),serviceShoulders=meshBuffer(),shoulders=meshBuffer(),kerbs=meshBuffer(),marks=meshBuffer()
 const nodes=new Map()
 for(const s of segments)for(const end of ['a','b']){
  const k=key(s[end])
  if(!nodes.has(k))nodes.set(k,{p:s[end],arms:[],asphalt:[],shoulders:[]})
  nodes.get(k).arms.push(s)
 }
 const cuts=new Map()
 for(const k of nodes.keys()){
  const node=nodes.get(k)
  if(node.arms.length<2)continue
  const widest=Math.max(...node.arms.map(pavedWidth))
  // On sharp corners or narrow streets use a cap no farther than a
  // single carriageway width. Short mapped segments keep their centres.
  cuts.set(k,Math.min(3.0,widest*.55))
 }
 for(const s of segments){
  if(!(s.length>.025&&s.w>0))continue
  const start=nodes.get(key(s.a)),end=nodes.get(key(s.b)),sourceHalf=Math.max(s.w/2,(nh75Service(s)||nh75Lower(s))?pavedWidth(s)/2:0),half=pavedWidth(s)/2
  const unit=direction(s),normal=[unit[1],-unit[0]]
  const trim=n=>Math.min(n||0,s.length*.28)
  const from=start.arms.length===1?-.14:trim(cuts.get(key(s.a))),to=end.arms.length===1?s.length+.14:s.length-trim(cuts.get(key(s.b)))
  const n=Math.max(1,Math.ceil((to-from)/1.35))
  const pAt=d=>mix(s.a,s.b,d/s.length)
  const sections=[]
  for(let j=0;j<=n;j++){
   const d=from+(to-from)*j/n,mid=pAt(d),style=profile(s,mid)
   // Fade the small central crown into junctions and into special roads.
   const crown=.018*clamp(Math.min(d-from,to-d)/1.5,0,1)
   // The road edge's last strip is dust-coloured but remains asphalt.
   const edgeWidth=Math.min(.29,half*.23),offsets=[-half,-half+edgeWidth,-half*.57,0,half*.57,half-edgeWidth,half]
   const palette=roadPalette(s).map(c=>new T.Color(c))
   const top=offsets.map((offset,i)=>{
    const pt=shift(mid,normal,offset)
    const capColour=dist(pt,[0,0])<41?colours.inner:palette[i]
    return vertex(pt,roadLevel+crown*(1-Math.abs(offset)/half),capColour)
   })
   const edges=[]
   for(const k of [-1,1]){
    const curb=style.curbSide===k,off=k*(sourceHalf+style.shoulder)
    const edge=shift(mid,normal,off)
    const paved=clamp((38-dist(mid,[0,0]))/6,0,1)
    const scoped=nh75Service(s)||nh75Lower(s)
    const color=scoped?new T.Color(0xb5a38b):roadClass(s)==='arterial'?new T.Color(0x9c9183).lerp(colours.inner,paved):colours.dirt.clone().lerp(colours.inner,paved)
    const outer=shift(mid,normal,off+k*(curb?style.verge:0))
    edges.push({inner:vertex(shift(mid,normal,k*half),roadLevel-.012,scoped?new T.Color(0xa6a194):paved===1?colours.inner:colours.edge),
     edge:vertex(edge,-.012+.035*paved,color),
     outer:vertex(outer,-.02,curb?colours.verge:colours.dirt),curb,off})
   }
   sections.push({mid,top,edges,d})
  }
  for(let j=1;j<sections.length;j++){
   const a=sections[j-1],b=sections[j]
   for(let k=1;k<a.top.length;k++)(nh75Service(s)||nh75Lower(s)?serviceAsphalt:asphalt).quad(a.top[k-1],a.top[k],b.top[k],b.top[k-1])
   for(let k=0;k<2;k++){
    const u=a.edges[k],v=b.edges[k];
    (nh75Service(s)||nh75Lower(s)?serviceShoulders:shoulders).quad(u.inner,u.edge,v.edge,v.inner)
    if(u.curb||v.curb)shoulders.quad([u.edge[0],u.edge[1],colours.verge],u.outer,v.outer,[v.edge[0],v.edge[1],colours.verge])
    // Physical curb only in the stadium-side visual verge; omit at side
    // road intersections. Every sample is beyond the mapped asphalt.
    if(u.curb&&v.curb&&a.d-from>2&&to-b.d>2){
     const q=mix(a.mid,b.mid,.5),off=(u.off+v.off)/2
     const center=shift(q,normal,off)
     if(!allSegments.some(t=>t!==s&&gap(center,t)<t.w/2+.32)){
      const color=colours.kerb.clone().multiplyScalar(.91+(.09*Math.sin(a.d*.51+q[0])))
      for(const [lo,hi,base,top] of [[-.10,.10,.015,.135]]){
       const l=shift(a.mid,normal,u.off+lo),r=shift(a.mid,normal,u.off+hi)
       const ll=shift(b.mid,normal,v.off+lo),rr=shift(b.mid,normal,v.off+hi)
       const A=vertex(l,top,color),B=vertex(r,top,color),C=vertex(rr,top,color),D=vertex(ll,top,color)
       kerbs.quad(A,B,C,D)
       // Double-sided vertical risers catch sunlight and read as stone.
       kerbs.quad(vertex(l,base,color),A,D,vertex(ll,base,color))
       kerbs.quad(vertex(r,base,color),B,C,vertex(rr,base,color))
      }
     }
    }
   }
  }
  for(const [node,section,cut] of [[start,sections[0],from],[end,sections.at(-1),s.length-to]])if(cut>0){
   node.asphalt.push(section.top[0][0],section.top.at(-1)[0]);node.shoulders.push(...section.edges.map(e=>e.edge[0]))
  }
  // Preserve the existing centreline convention outside the studied
  // corridors only, and keep it discontinuous and faded. The observed
  // MB Road and Antaragange alignments have uncertain paint: no invented
  // zebra crossings, arrows, stop lines or solid edge stripes.
  if(!nh75Service(s)&&!nh75Lower(s)&&!focus(s)&&s.w>=6&&s.oneway!==true&&s.length>15){
   for(let d=from+4;d+1.8<to-4;d+=7){
    const p=pAt(d),q=pAt(d+1.8),w=.055
    marks.quad(vertex(shift(p,normal,-w),roadLevel+.023,colours.oldPaint),vertex(shift(p,normal,w),roadLevel+.023,colours.oldPaint),vertex(shift(q,normal,w),roadLevel+.023,colours.oldPaint),vertex(shift(q,normal,-w),roadLevel+.023,colours.oldPaint))
   }
  }
 }
 for(const n of nodes.values())if(n.arms.length>1){
  const paved=clamp((38-dist(n.p,[0,0]))/6,0,1)
  fillCap(n.arms.some(s=>nh75Service(s)||nh75Lower(s))?serviceShoulders:shoulders,n.shoulders.concat([n.p]),-.012+.035*paved,n.arms.some(s=>nh75Service(s)||nh75Lower(s))?new T.Color(0xb0a28b):colours.dirt.clone().lerp(colours.inner,paved))
  const dominant=[...n.arms].sort((a,b)=>pavedWidth(b)-pavedWidth(a))[0]
  fillCap(nh75Service(dominant)||nh75Lower(dominant)?serviceAsphalt:asphalt,n.asphalt.concat([n.p]),roadLevel,dist(n.p,[0,0])<41?colours.inner:new T.Color(roadPalette(dominant)[3]))
 }
 // The photographed lower Malur junction is an open paved apron beneath
 // the two elevated source decks. Fill only the mapped lower-road envelope.
 if(segments.some(s=>s.id==="793000649"||s.id==="1049927585"))fillCap(serviceAsphalt,[[-1410,724.9],[-1395.5,718],[-1413.1,682.3],[-1427.2,690]],roadLevel-.006,new T.Color(0xa19c8f))
 // The OSM roundabout is a closed centreline, not a narrow floating
 // ring of black boxes. Fill the interior up to the existing fenced
 // plinth with original continuous asphalt. The apron does not modify
 // any route or invent a wider mapped right-of-way.
 const loop=segments.filter(s=>s.id==='172959137')
 if(loop.length>=10){
  fillCap(asphalt,loop.flatMap(s=>[s.a,s.b]),roadLevel-.005,colours.inner)
  // The three approach centrelines share a paved apron by the bus stop.
  // Cover the gaps between ribbons without changing routing or collisions.
  fillCap(asphalt,[[-41,6],[-40,22],[-7,5],[-8,-7]],roadLevel+.021,colours.inner)
  const base=Array.from({length:64},(_,i)=>[4.94*Math.cos(i*Math.PI/32),4.94*Math.sin(i*Math.PI/32)])
  fillCap(kerbs,base,.075,colours.kerb)
 }
 return {asphalt:asphalt.build(),serviceAsphalt:serviceAsphalt.build(),serviceShoulders:serviceShoulders.build(),shoulders:shoulders.build(),kerbs:kerbs.build(),marks:marks.build()}
}

// Seeded, original aggregate texture: no source image copied. The UV is
// anchored in world metres so road bends and joined arms share the same
// speckles. Fine stones, mottled asphalt and broad repair patches fade
// into distance using trilinear mipmaps.
function aggregateTexture(){
 const size=256,data=new Uint8Array(size*size*4)
 let seed=36273
 const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)>>>8)/16777216
 const lattice=Array.from({length:16*16},rnd)
 const smooth=(t)=>t*t*(3-2*t)
 function cloud(x,y){
  const u=x/16,v=y/16,a=Math.floor(u),b=Math.floor(v),s=smooth(u-a),t=smooth(v-b)
  const at=(i,j)=>lattice[(i&15)+(j&15)*16]
  return (1-t)*(at(a,b)*(1-s)+at(a+1,b)*s)+t*(at(a,b+1)*(1-s)+at(a+1,b+1)*s)
 }
 for(let z=0;z<size;z++)for(let x=0;x<size;x++){
  const i=(z*size+x)*4,n=rnd(),c=cloud(x,z)
  const stone=n>.91?39:n<.09?-34:0
  const value=clamp(205+stone+(n-.5)*32+(c-.5)*33,105,255)
  data[i]=value;data[i+1]=value;data[i+2]=value;data[i+3]=255
 }
 const texture=new T.DataTexture(data,size,size,T.RGBAFormat)
 texture.colorSpace=T.SRGBColorSpace;texture.wrapS=texture.wrapT=T.RepeatWrapping
 texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter
 texture.generateMipmaps=true;texture.needsUpdate=true
 return texture
}
export function roadSurface(scene,textures={},createWorker,shade){
 const photo=!!textures.asphalt,map=textures.asphalt||aggregateTexture()
 const asphaltMat=new T.MeshLambertMaterial({vertexColors:true,map,side:T.DoubleSide})
 asphaltMat.name='Asphalt · road material'
 // Low-frequency irregular repairs and tonal changes are independent of
 // road segment IDs; they never paint rectangle-shaped end-caps.
 asphaltMat.onBeforeCompile=s=>{
  s.uniforms.streetShade={value:shade}
  s.vertexShader='varying vec2 roadWorld;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nroadWorld=position.xz;')
  s.fragmentShader='uniform sampler2D streetShade; varying vec2 roadWorld;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 p=roadWorld;
   float base=sin(p.x*.19+p.y*.14)+.34*sin(p.x*.7-p.y*.83)+.23*sin(p.x*1.42+p.y*.63);
   float weatherPatch=smoothstep(-.24,.39,base);
   float narrow=1.-smoothstep(.025,.09,abs(sin(p.x*.81+p.y*.56+.28*sin(p.y*.74))));
   float fade=smoothstep(.56,1.1,sin(p.x*.43-p.y*.31)+sin(p.x*.14+p.y*.19)*.42);
   diffuseColor.rgb*=.93+.14*weatherPatch;
   diffuseColor.rgb*=1.-narrow*fade*.07;
   vec2 uvShade=(p+vec2(180.,650.))/768.;
   vec2 edge=min(uvShade,1.-uvShade);
   float mask=texture2D(streetShade,uvShade).r*smoothstep(0.,.026,min(edge.x,edge.y));
   diffuseColor.rgb*=mix(vec3(1.22,1.16,1.09),vec3(.39,.51,.69),mask);
  `)
 }
 const mats={asphalt:asphaltMat,serviceAsphalt:new T.MeshLambertMaterial({vertexColors:true,map:aggregateTexture(),side:T.DoubleSide}),serviceShoulders:new T.MeshLambertMaterial({vertexColors:true,map:aggregateTexture(),side:T.DoubleSide}),
  shoulders:new T.MeshLambertMaterial({vertexColors:true,map:textures.soil||map,side:T.DoubleSide}),
  kerbs:new T.MeshLambertMaterial({vertexColors:true,map:textures.pavers||map,side:T.DoubleSide}),
  marks:new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})}
 // In the documented paved Clock Tower forecourt, keep shoulders grey
 // instead of rendering a continuous orange dirt band through the junction.
 if(photo){
  const m=mats.shoulders; m.onBeforeCompile=s=>{
   s.uniforms.artPaved={value:textures.asphalt}
   s.vertexShader='varying vec2 roadWorld;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nroadWorld=position.xz;')
   s.fragmentShader='uniform sampler2D artPaved; varying vec2 roadWorld;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    float paved=1.-smoothstep(30.,42.,length(roadWorld));
    vec3 grey=texture2D(artPaved,roadWorld/3.2).rgb*.82;
    diffuseColor.rgb=mix(diffuseColor.rgb,grey,paved);
   `)
  }
 }
 mats.shoulders.name='Weathered roadside shoulder';mats.kerbs.name='Concrete kerbs';mats.marks.name='Painted road markings'
 const meshes={}
 for(const [k,mat] of Object.entries(mats)){
  const m=new T.Mesh(new T.BufferGeometry(),mat)
  m.receiveShadow=true;m.castShadow=k==='kerbs';scene.add(m);meshes[k]=m
 }
 function install(buffers){
  for(const [k,g] of Object.entries(buffers)){
   meshes[k].geometry.dispose();meshes[k].geometry=g
  }
 }
 let worker,busy=false,pending=null,version=0,latest
 function send(job){
  busy=true
  worker.postMessage(job)
 }
 function fallback(){
  worker?.terminate()
  worker=null
  pending=null
  if(latest)install(buildRoadSurface(latest.segments,latest.roads))
 }
 if(createWorker)try{
  worker=createWorker()
  worker.onerror=fallback
  worker.onmessageerror=fallback
  worker.onmessage=({data:{id,result}})=>{
   busy=false
   if(id===version){
    const buffers={}
    for(const [key,{attributes,sphere}] of Object.entries(result)){
     const g=new T.BufferGeometry()
     for(const [name,{array,itemSize}] of Object.entries(attributes)){
      g.setAttribute(name,new T.BufferAttribute(array,itemSize))
     }
     g.boundingSphere=new T.Sphere(new T.Vector3().copy(sphere.center),sphere.radius)
     buffers[key]=g
    }
    install(buffers)
   }
   if(pending){send(pending);pending=null}
  }
 }catch{fallback()}
 return (segments,roads,immediate=false)=>{
  latest={segments,roads,id:++version}
  // A teleport cannot borrow the previous neighbourhood. Normal driving
  // has over 100 m of overlap, so keep the old surfaces until the swap.
  if(immediate||!worker){
   pending=null
   install(buildRoadSurface(segments,roads))
  }else if(busy)pending=latest
  else send(latest)
 }
}
