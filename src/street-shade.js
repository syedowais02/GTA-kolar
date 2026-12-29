import * as T from 'three'

// One world-aligned mask for the Clock Tower–KSRTC corridor. +Z is south.
// Project static roofs and tree crowns onto the street once at load time.
export function streetShade(buildings,canopy){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=1536
 const g=canvas.getContext('2d')
 g.scale(2,2);g.translate(180,650)
 g.fillStyle='black';g.fillRect(-180,-650,768,768)
 g.fillStyle='white'
 function polygon(ring){
  g.beginPath()
  for(const [x,z] of ring)g.lineTo(x,z)
  g.closePath();g.fill()
 }
 function project(ring,h){
  const top=ring.map(([x,z])=>[x+.84*h,z+1.23*h])
  polygon(top)
  for(let i=0,j=ring.length-1;i<ring.length;j=i++)polygon([ring[j],ring[i],top[i],top[j]])
 }
 for(const [,h,[ring]] of buildings){
  const [x,z]=ring[0]
  if(h>0&&x>-220&&x<590&&z>-690&&z<120)project(ring,h)
 }
 project([[-2,-2],[2,-2],[2,2],[-2,2]],13)
 project([[-27,-2],[-36,2],[-36,4],[-27,0]],3)
 let seed=47
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(const [x,z,h,r] of canopy){
  if(x< -205||x>590||z< -675||z>120)continue
  g.strokeStyle='#aaa';g.lineWidth=.27
  g.beginPath();g.moveTo(x,z);g.lineTo(x+.84*h,z+1.23*h);g.stroke()
  for(let i=0;i<23;i++){
   const a=rand()*6.28,d=Math.sqrt(rand())*r
   g.beginPath();g.arc(x+h*.84+Math.cos(a)*d,z+h*1.23+Math.sin(a)*d*1.35,r*(.14+rand()*.34),0,Math.PI*2)
   g.fill()
  }
 }
 const map=new T.CanvasTexture(canvas)
 map.flipY=false
 return map
}
