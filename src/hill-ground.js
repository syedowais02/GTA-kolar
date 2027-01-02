import * as T from 'three'
import {hillCover,hillSample} from './hill-plan.js'
let tex
export function hillTexture(){
 if(tex)return tex
 const n=128,a=new Uint8Array(n*n*4);let s=8213
 for(let i=0;i<a.length;i+=4){s=(Math.imul(s,1664525)+1013904223)>>>0;const v=163+(s>>>24)%91;a[i]=v;a[i+1]=v*.98;a[i+2]=v*.95;a[i+3]=255}
 tex=new T.DataTexture(a,n,n,T.RGBAFormat);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true;tex.userData.sharedSceneTexture=true;return tex
}
const palette={10:0x72764d,20:0x9c936e,30:0xa19f6c,40:0xa79b72,50:0xb5a185,60:0x9e9382,80:0x778c80}
export function hillGroundMaterial(){return new T.MeshLambertMaterial({vertexColors:true,map:hillTexture(),side:T.DoubleSide})}
export function colorHillGround(g){
 const p=g.attributes.position,c=new T.Color(),d=new T.Color(),rgb=[],uv=[]
 for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),type=hillCover(x,z),slope=Math.hypot(hillSample(x+5,z)-hillSample(x-5,z),hillSample(x,z+5)-hillSample(x,z-5))/10;c.set(palette[type]??palette[20]);d.set(0x938b7a);c.lerp(d,slope>.32?Math.min(.75,(slope-.32)*1.5):0).multiplyScalar(.88+.16*Math.sin(x*.035+z*.046)**2+.03*Math.sin(x*.23-z*.18));rgb.push(c.r,c.g,c.b);uv.push(x/4.4,z/4.4)}
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));return g
}
