import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

// Interior attached to the driver camera. Size in camera-space metres.
export function cab(camera){
 const frame=new T.Group()
 camera.add(frame)
 function box(x,y,z,w,h,d,c,angle=0){
  const m=new T.Mesh(new RoundedBoxGeometry(w,h,d,2,.025),new T.MeshLambertMaterial({color:c}))
  frame.add(m);m.position.set(x,y,z);m.rotation.z=angle;return m
 }
 const black=0x172027,gold=0xffaa05
 box(0,-.38,-.54,4,.32,.4,black)
 box(0,-.24,-.64,4,.08,.18,gold)
 box(0,-.31,-.5,.46,.23,.12,0x242d31)
 box(0,.37,-.56,4,.13,.2,black)
 box(0,.31,-.59,4,.023,.07,gold)
 for(const side of [-1,1]){
  box(side*.6,0,-.61,.055,.85,.07,black,side*.26)
  box(side*.63,0,-.61,.018,.85,.07,gold,side*.26)
  box(side*.24,-.18,-.49,.28,.024,.026,0xa2adb1,side*.17)
  box(side*.39,-.16,-.49,.17,.047,.047,black)
  for(let j=0;j<6;j++)box(side*(.35+j*.017),-.16,-.49,.004,.05,.05,0x404345)
 }
 const dial=document.createElement('canvas');dial.width=dial.height=256
 const g=dial.getContext('2d')
 g.translate(128,128)
 for(const [rad,c] of [[128,'#13171c'],[121,'#b1b9b7'],[112,'#252e32']]){
  g.beginPath();g.arc(0,0,rad,0,7);g.fillStyle=c;g.fill()
 }
 g.textAlign='center';g.textBaseline='middle';g.font='bold 19px sans-serif'
 for(let i=0;i<=30;i++){
  const a=(i/30-.5)*4
  g.fillStyle=i>24?'#ff6931':'#fff5c9'
  g.save();g.rotate(a);g.fillRect(-1,-102,3,i%5?6:15);g.restore()
  if(i%5===0)g.fillText(i*2,71*Math.sin(a),-71*Math.cos(a))
 }
 g.fillStyle='#ffffff';g.fillText('km/h',0,55)
 const map=new T.CanvasTexture(dial);map.colorSpace=T.SRGBColorSpace
 const face=new T.Mesh(new T.CircleGeometry(.078,48),new T.MeshBasicMaterial({map}))
 face.position.set(0,-.19,-.42);frame.add(face)
 const pointer=new T.Group();pointer.position.set(0,-.19,-.415);frame.add(pointer)
 const needle=box(0,.024,0,.003,.062,.002,0xff4e16)
 needle.material=new T.MeshBasicMaterial({color:0xff4e16});pointer.add(needle)
 const toggle=document.querySelector('#camera')
 let active=false
 function switchView(){
  active=!active;toggle.setAttribute('aria-pressed',String(active))
  toggle.title=active?'Chase camera':'Driver camera'
  document.body.classList.toggle('inside',active)
 }
 toggle.onclick=switchView
 window.addEventListener('keydown',e=>{if(e.code==='KeyC'&&!e.repeat)switchView()})
 return (speed,lean)=>{
  frame.visible=active
  if(active){
   pointer.rotation.z=2-4*Math.min(1,Math.abs(speed)*.06)
   frame.rotation.z=lean*.023
   frame.scale.x=Math.min(1.4,camera.aspect/1.8)
   frame.scale.y=camera.aspect<.85?1.35:1
  }
  return active
 }
}
