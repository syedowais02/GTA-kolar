import * as T from 'three'
// Original, deterministic leaf pattern. A single tiny reusable map and
// the existing instanced crown draw call; no per-tree image or model load.
export function foliageAssets(detail=1){
 const n=128,bytes=new Uint8Array(n*n*4)
 let seed=9541
 const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)>>>8)/16777216
 // Overlapping small foliage clusters baked into the albedo. Vertex colors
 // supply local species hues and lighting provides the larger canopy shadows.
 const rgb=new Float32Array(n*n),blob=new Float32Array(n*n)
 for(let i=0;i<rgb.length;i++)rgb[i]=.58+rnd()*.16
 for(let i=0;i<1050;i++){
  const x=Math.floor(rnd()*n),y=Math.floor(rnd()*n),w=1.4+rnd()*3.4,h=.8+rnd()*2,theta=rnd()*Math.PI,cs=Math.cos(theta),sn=Math.sin(theta),shade=.65+rnd()*.35
  const r=Math.ceil(Math.max(w,h))
  for(let v=-r;v<=r;v++)for(let u=-r;u<=r;u++){
   const a=(u*cs+v*sn)/w,b=(-u*sn+v*cs)/h
   if(a*a+b*b>1)continue
   const k=((y+v+n)%n)*n+(x+u+n)%n
   rgb[k]=shade;blob[k]=a*a+b*b
  }
 }
 for(let i=0;i<rgb.length;i++){
  const v=Math.round(255*Math.min(1,rgb[i]+(blob[i]>.75?.05:0)))
  bytes[4*i]=v;bytes[4*i+1]=Math.min(255,v+8);bytes[4*i+2]=Math.max(0,v-17);bytes[4*i+3]=255
 }
 const map=new T.DataTexture(bytes,n,n);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping
 map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.needsUpdate=true
 const geometry=new T.IcosahedronGeometry(1,detail),pos=geometry.attributes.position,uv=geometry.attributes.uv
 const vertexColors=new Float32Array(pos.count*3)
 // Continuous radial perturbation avoids seam cracks or an artificial globe.
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
  const r=.92+.12*Math.sin(8*x+2*y)*Math.cos(7*z-2*y)+.08*Math.sin(5*z+4*y)*Math.sin(9*x+2*z)
  pos.setXYZ(i,x*r,y*r,z*r)
  uv.setXY(i,uv.getX(i)*2,uv.getY(i)*2)
  const d=.72+.28*(.5+.5*y);vertexColors[i*3]=d;vertexColors[i*3+1]=d;vertexColors[i*3+2]=d*.93
 }
 geometry.setAttribute('color',new T.BufferAttribute(vertexColors,3))
 // Icosahedra are non-indexed; radial normals make neighboring faces light
 // continuously instead of reading as flat toy polygons.
 const normals=geometry.attributes.normal,v=new T.Vector3()
 for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i).normalize();normals.setXYZ(i,v.x,v.y,v.z)}
 normals.needsUpdate=true
 const material=new T.MeshLambertMaterial({map,vertexColors:true,flatShading:false})
 return {geometry,material}
}

export function barkAssets(){
 const w=64,h=128,data=new Uint8Array(w*h*4)
 let seed=731
 const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)>>>8)/16777216
 const streak=Array.from({length:w},()=>.65+.35*rnd())
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=4*(y*w+x),column=(x+Math.round(1.6*Math.sin(y*.08+x*.21))+w)%w
  const v=Math.round(188*streak[column]*(.82+.18*rnd()))
  data[i]=v;data[i+1]=Math.round(v*.79);data[i+2]=Math.round(v*.62);data[i+3]=255
 }
 const map=new T.DataTexture(data,w,h);map.colorSpace=T.SRGBColorSpace
 map.wrapS=map.wrapT=T.RepeatWrapping;map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.needsUpdate=true
 return {geometry:new T.CylinderGeometry(.72,1,1,7),material:new T.MeshLambertMaterial({map})}
}
