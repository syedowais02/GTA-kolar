import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

// Bake paint and transforms once. Only independently moving parts need draws.
export function modelParts(){
 const parts=[],up=new T.Vector3(0,1,0)
 function add(g,c){
  const shape=g.index?g.toNonIndexed():g
  shape.deleteAttribute('uv')
  const attr=new T.BufferAttribute(new Float32Array(shape.attributes.position.count*3),3)
  const color=new T.Color(c)
  for(let i=0;i<attr.count;i++)attr.setXYZ(i,color.r,color.g,color.b)
  shape.setAttribute('color',attr);parts.push(shape)
 }
 function box(x,y,z,w,h,d,c,r=0,pitch=0){
  const shape=r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d)
  add(shape.rotateX(pitch).translate(x,y,z),c)
 }
 function oval(x,y,z,w,h,d,c){
  add(new T.SphereGeometry(1,10,7).scale(w,h,d).translate(x,y,z),c)
 }
 function rod(a,b,r,c,top=r,n=8){
  const start=new T.Vector3(...a),v=new T.Vector3(...b).sub(start)
  const mid=start.addScaledVector(v,.5)
  const shape=new T.CylinderGeometry(top,r,v.length(),n)
  shape.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,v.normalize()))
  add(shape.translate(mid.x,mid.y,mid.z),c)
 }
 function mesh(){
  const geometry=mergeGeometries(parts.splice(0))
  return new T.Mesh(geometry,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
 }
 return {add,box,oval,rod,mesh,count:()=>parts.length}
}
