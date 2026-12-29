import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {modelParts} from './model-parts.js'
import {width,height,length,wheelRadius,wheelbase} from './vehicle.js'

// Rings describe the taper of the fabric hood, waist and pressed metal body.
export function rickshaw(auto,scene){
 const {add,box,rod,oval,mesh}=modelParts(),wheels=[],lamps=[]
 const rubber=0x16191e,chrome=0xbfc6bb,green=0x008451,saffron=0xffbd19
 function shell(rings,c){
  const points=[],indices=[],n=32
  for(const [y,w,front,rear] of rings)for(let i=0;i<n;i++){
   const a=i*2*Math.PI/n,curve=t=>Math.sign(t)*Math.pow(Math.abs(t),.34)
   points.push(w*curve(Math.sin(a)),y,(rear+front)/2+curve(Math.cos(a))*(rear-front)/2)
   const k=points.length/3-1,j=i===n-1?k-n+1:k+1
   if(k>=n)indices.push(k-n,j-n,k,j-n,j,k)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setIndex(indices)
  g.computeVertexNormals();add(g,c)
 }
 const w=width/2
 const bumperEnd=1.3055,guardRadius=.241,guardArc=1.27
 const front=bumperEnd-length+guardRadius*Math.sin(guardArc),rear=front+wheelbase
 // Open side entry, raised floor, rear engine compartment and seat cushions.
 box(0,.265,.13,1.12,.126,1.95,rubber,.04)
 box(0,.34,.12,1.24,.095,1.96,green,.03)
 box(0,.577,.835,width,.453,.696,green,.085)
 // Pressed side panels, dark tread mat and the curved rail around the bench.
 box(0,.394,-.151,1.19,.022,1.23,0x292b29)
 for(const i of [-1,1]){
  box(i*.636,.318,-.042,.025,.026,1.22,0x4b514b)
  box(i*.639,.36,-.042,.016,.025,1.22,0xf9b723)
  box(i*.627,.82,.835,.038,.092,.57,green,.015)
  box(i*.63,.871,.827,.034,.023,.55,chrome)
  box(i*.626,.787,-.923,.039,.059,.316,green)
  rod([i*.598,.434,-.77],[i*.572,.872,-.767],.021,chrome)
  rod([i*.583,.427,.11],[i*.603,.897,.11],.015,rubber)
  rod([i*.6,.892,.107],[i*.6,.892,.565],.016,chrome)
  // Rolled rain curtain, straps, stitched edge and canopy snaps.
  rod([i*.59,1.423,-.833],[i*.59,1.423,.566],.043,0xf7ac14)
  for(const z of [-.64,-.15,.355])rod([i*.59,1.423,z],[i*.59,1.423,z+.035],.046,0x493421)
  for(let k=0;k<5;k++)rod([i*.611,.933,.62+k*.104],[i*.628,.933,.62+k*.104],.013,chrome)
  rod([i*.621,.928,.579],[i*.621,.928,1.085],.009,0x985d1a)
  rod([i*.619,.913,1.06],[i*.619,1.426,1.06],.011,0xb77719)
  box(i*.616,.541,.835,.065,.134,.437,0x006b44,.018)
  for(let k=0;k<3;k++)box(i*.647,.50+k*.04,.835,.005,.01,.38,0x249366)
 }
 // Soft canvas between the side panels and rear hatch.
 for(const i of [-1,1]){
  box(i*.538,.833,1.079,.145,.08,.122,green,.027)
  rod([i*.577,.884,1.133],[i*.577,1.44,1.088],.012,0xa56515)
 }
 box(0,1.427,1.108,1.145,.018,.014,0xc68418)
 box(0,1.403,1.114,.353,.036,.026,0x922621)
 for(let i=-4;i<=4;i++)rod([i*.124,.899,1.14],[i*.124,.899,1.153],.011,chrome)
 box(0,.84,.768,1.11,.11,.44,0x362d29,.047)
 box(0,1,.977,1.117,.29,.09,0x382d29,.04)
 box(0,.476,-.201,.51,.226,.39,green,.056)
 box(0,.626,-.2,.54,.107,.42,rubber,.044)
 box(0,.826,.018,.5,.407,.09,rubber,.036)
 box(0,.836,1.116,1.25,.073,.096,rubber,.023)
 // The rear window is a real opening through to the driver.
 box(0,.944,1.112,1.205,.16,.063,saffron,.027)
 box(0,1.433,1.071,1.174,.145,.078,saffron,.03)
 for(const i of [-1,1]){
  box(i*.52,1.2,1.089,.159,.418,.066,saffron,.03,-.094)
  box(i*.577,1.17,.824,.09,.642,.529,saffron,.042)
  box(i*.576,.668,-.924,.083,.394,.346,green,.033)
  box(i*.61,.806,-.932,.043,.042,.341,saffron)
  box(i*.594,.79,.824,.044,.039,.522,saffron)
  rod([i*.622,.884,.575],[i*.622,1.453,.575],.013,0x80501a)
  box(i*.58,1.457,.25,.074,.082,1.638,saffron,.03)
  box(i*.604,.502,.081,.087,.31,.12,green,.03)
  box(i*.608,.308,-.042,.068,.06,1.25,chrome)
  rod([i*.611,.49,.115],[i*.57,1.527,.115],.021,chrome)
  rod([i*.54,.85,-1.11],[i*.55,1.505,-.872],.034,rubber)
  rod([i*.558,.89,-1.077],[i*.56,1.477,-.85],.018,saffron)
  rod([i*.58,.418,.548],[i*.58,1.49,.572],.023,rubber)
  rod([i*.592,1.404,-.84],[i*.592,1.404,1],.033,0xe49112)
  box(i*.615,.63,.824,.067,.315,.643,green,.029)
  box(i*.605,.899,.805,.06,.04,.61,0x1f2724)
 }
 shell([[1.458,.602,-.933,1.092],[1.511,.605,-.943,1.10],[1.607,.569,-.88,1.02],[1.68,.455,-.77,.901],[height,.31,-.62,.79],[height,0,0,0]],saffron)
 shell([[1.45,.607,-.945,1.105],[1.476,.609,-.949,1.108]],0x392820)
 // Windshield, brow, wiper and instrument shelf.
 box(0,1.483,-.91,1.157,.111,.141,saffron,.035)
 box(0,.857,-.979,1.114,.111,.266,rubber,.038)
 box(0,.742,-1.055,1.153,.335,.217,green,.082)
 box(0,.545,-.994,.91,.286,.195,green,.064)
 box(0,.646,-1.176,.471,.089,.021,0xffc642)
 box(0,.77,-1.167,.101,.052,.012,chrome,.006)
 for(let j=0;j<3;j++)box(0,.49+j*.031,-1.096,.41,.014,.015,0x073a2d)
 for(const i of [-1,1]){
  rod([i*.191,1.18,-.225],[i*.058,1.203,-.328],.025,0x8b623c)
  rod([i*.094,.888,front+.12],[i*.092,.54,front],.023,rubber)
  box(i*.541,1.44,-.846,.074,.152,.182,saffron,.032,.26)
 }
 for(const i of [-1,1]){
  oval(i*.408,.708,-1.152,.129,.122,.058,chrome)
  oval(i*.408,.708,-1.179,.101,.093,.045,0xfff5cc)
  box(i*.45,.842,-1.141,.128,.054,.05,0xf79c25,.02)
  rod([i*.092,.216,front],[i*.092,.69,-.994],.022,chrome)
 }
 rod([-.29,.91,-1.123],[.103,1.242,-1.002],.011,rubber)
 rod([-.084,1.135,-1.036],[.29,1.353,-.956],.016,rubber)
 const wind=new T.Mesh(new T.PlaneGeometry(1.094,.645),new T.MeshBasicMaterial({color:0x7293a6,transparent:true,opacity:.26,side:T.DoubleSide,depthWrite:false}))
 wind.position.set(0,1.18,-.989);wind.rotation.x=.35;auto.add(wind)
 // Meter, steering column, rider in khaki and hands on the grips.
 box(.41,.981,-.821,.184,.151,.14,rubber,.016)
 box(.41,.991,-.746,.137,.058,.015,0x70b494)
 rod([0,.39,-.914],[0,.99,-.676],.037,chrome)
 rod([-.367,.986,-.665],[.367,.986,-.665],.018,chrome)
 const skin=0x985838,hair=0x231b19,shirt=0xba8b54,pants=0x544333
 rod([0,.706,-.207],[0,1.167,-.279],.157,shirt,.201,12)
 oval(0,1.139,-.271,.234,.086,.149,shirt)
 rod([0,1.145,-.272],[0,1.257,-.278],.069,skin)
 oval(0,1.339,-.29,.107,.136,.119,skin)
 oval(0,1.41,-.275,.117,.088,.135,hair)
 oval(0,1.354,-.209,.103,.098,.064,hair)
 oval(0,1.32,-.41,.021,.029,.026,skin)
 oval(0,1.292,-.401,.065,.016,.012,hair)
 for(const i of [-1,1]){
  oval(i*.106,1.327,-.273,.022,.038,.024,skin)
  oval(i*.044,1.35,-.4,.012,.008,.009,hair)
  rod([i*.17,1.149,-.268],[i*.247,1.034,-.382],.075,shirt,.06)
  rod([i*.245,1.045,-.375],[i*.265,.961,-.439],.05,skin,.04)
  rod([i*.265,.961,-.439],[i*.273,.99,-.656],.04,skin,.031)
  rod([i*.228,.986,-.665],[i*.363,.986,-.665],.029,rubber)
  oval(i*.273,.99,-.665,.047,.042,.047,skin)
  rod([i*.106,.73,-.215],[i*.178,.728,-.591],.094,pants,.075)
  rod([i*.178,.728,-.591],[i*.148,.423,-.562],.073,pants,.051)
  box(i*.148,.421,-.617,.129,.072,.235,rubber,.03)
 }
 box(0,.285,1.209,1.25,.1,.17,rubber,.04)
 box(0,.31,bumperEnd-.0065,1.12,.021,.013,chrome)
 box(0,.861,1.166,1.134,.024,.028,chrome)
 box(0,.767,1.182,1.1,.036,.037,0xffcf4b)
 box(0,.585,1.183,.68,.206,.041,0x046143)
 for(let i=0;i<5;i++)box(0,.54+i*.035,1.207,.575,.019,.015,rubber)
 for(const side of [-1,1]){
  box(side*.544,.235,1.086,.171,.283,.033,rubber)
  box(side*.478,.566,1.158,.154,.317,.071,rubber,.035)
  box(side*.478,.659,1.201,.12,.072,.03,0xff8813)
  box(side*.478,.467,1.201,.12,.048,.03,0xede4cd)
  box(side*.677,1.15,-.876,.224,.022,.025,rubber)
  box(side*.767,1.226,-.876,.138,.195,.073,rubber,.032)
  box(side*.767,1.226,-.836,.11,.16,.012,0x9ab5be)
  const lamp=new T.Mesh(new RoundedBoxGeometry(.121,.11,.034,1,.015),new T.MeshLambertMaterial({color:0xde2024}))
  lamp.position.set(side*.478,.561,1.203);auto.add(lamp);lamps.push(lamp)
 }
 // Raised hatch rim and latch, split grille, reflectors and bumper overriders.
 for(const i of [-1,1]){
  box(i*.365,.584,1.18,.018,.27,.023,0x00472f)
  box(i*.159,.607,1.219,.012,.187,.01,green)
  box(i*.481,.385,1.182,.113,.03,.02,0x9f1919)
  box(i*.396,.282,1.27,.078,.142,.067,0x343637,.016)
 }
 box(0,.715,1.195,.149,.028,.031,chrome)
 box(0,.74,1.198,.072,.019,.037,rubber)
 rod([-.321,.206,1.04],[-.321,.181,1.268],.032,0x54504d)
 const body=mesh()
 // Bake contact shading into the existing vertex colours for low graphics.
 const {position,color}=body.geometry.attributes
 for(let k=0;k<position.count;k++){
  const x=Math.abs(position.getX(k)),y=position.getY(k),z=position.getZ(k)
  let shade=.78+.22*Math.min(1,y/.86)
  if(y<1.45&&z<1.06&&z>-.99&&x<.55)shade*=.64
  if(y>1.38&&y<1.48)shade*=.83
  color.setXYZ(k,color.getX(k)*shade,color.getY(k)*shade,color.getZ(k)*shade)
 }
 body.material=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0x24231e,shininess:24})
 body.name='Chacha and passenger cabin'
 auto.add(body)
 const wheelModel=modelParts()
 // Revolve a rounded tyre section around the axle.
 const section=[[.119,-.075],[.169,-.076],[.2,-.059],[wheelRadius,-.035],[wheelRadius,.035],[.2,.059],[.169,.076],[.119,.075]]
 wheelModel.add(new T.LatheGeometry(section.map(([r,x])=>new T.Vector2(r,x)),24).rotateZ(Math.PI/2),rubber)
 for(const i of [-1,1]){
  wheelModel.rod([i*.076,0,0],[i*.082,0,0],.126,chrome,.126,16)
  wheelModel.rod([i*.082,0,0],[i*.092,0,0],.073,0x50524c)
  wheelModel.rod([i*.092,0,0],[i*.098,0,0],.04,chrome)
  wheelModel.add(new T.TorusGeometry(.14,.004,4,24).rotateY(Math.PI/2).translate(i*.077,0,0),0x303132)
  for(let j=0;j<5;j++){
   const a=2*Math.PI*j/5
   wheelModel.oval(i*.084,.097*Math.sin(a),.097*Math.cos(a),.005,.013,.013,rubber)
  }
 }
 const tyre=wheelModel.mesh()
 for(const i of [-1,0,1]){
  const wheel=tyre.clone()
  wheel.position.set(i*.546,wheelRadius,i?rear:front)
  wheel.rotation.order='YXZ'
  auto.add(wheel);wheels.push(wheel)
 }
 const mudguard=new T.Mesh(new T.CylinderGeometry(guardRadius,guardRadius,.218,24,1,true,-guardArc,2*guardArc).rotateZ(Math.PI/2).rotateX(-Math.PI/2),new T.MeshLambertMaterial({color:green,side:T.DoubleSide}))
 mudguard.position.copy(wheels[1].position);auto.add(mudguard)
 function panel(width,height,y,z,draw,tilt=0){
  const c=document.createElement('canvas');c.width=512;c.height=256
  draw(c.getContext('2d'))
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
  const m=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map,alphaTest:.45}))
  if(z<0)m.rotation.y=Math.PI
  m.position.set(0,y,z);m.rotation.x=tilt;auto.add(m)
 }
 panel(.96,.398,1.19,1.153,g=>{
  g.beginPath();g.roundRect(0,0,512,256,56);g.clip()
  g.fillStyle='#1c1c19';g.fillRect(0,0,512,256)
  g.globalCompositeOperation='destination-out'
  g.beginPath();g.roundRect(15,13,482,201,46);g.fill()
  g.globalCompositeOperation='source-over'
  g.strokeStyle='#b2ab8e';g.lineWidth=3;g.strokeRect(46,229,420,3)
 },-.085)
 function plate(g){
  g.fillStyle='#ffbd22';g.fillRect(0,0,512,256)
  g.fillStyle='#201d18';g.font='900 168px sans-serif';g.textAlign='center';g.fillText('KA 07 A 0007',256,190,487)
 }
 panel(.46,.119,.411,1.216,plate)
 panel(.455,.084,.646,-1.189,plate)
 const pad=document.createElement('canvas');pad.width=pad.height=128
 const ctx=pad.getContext('2d'),shade=ctx.createRadialGradient(64,64,4,64,64,64)
 shade.addColorStop(0,'#030302ed');shade.addColorStop(.6,'#030301ac');shade.addColorStop(1,'#00000000')
 ctx.fillStyle=shade;ctx.fillRect(0,0,128,128)
 const shadow=new T.Mesh(new T.PlaneGeometry(2.52,3.94),new T.MeshBasicMaterial({map:new T.CanvasTexture(pad),transparent:true,depthWrite:false}))
 shadow.rotation.x=-Math.PI/2;scene.add(shadow)
 return {shadow,lamps,wheels,mudguard}
}
