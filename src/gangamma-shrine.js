import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Original architectural model, based on the resident-confirmed glass enclosure
// and reference  https://files.yappe.in/place/full/shree-gangamma-temple-2659061.webp
// Jan 2023 Street View, 185 MB Rd: pano 4GZCfcA9mdStmnsO-71sbw, heading 140.
// July 2019 clear frontal public photo, Google Maps place gallery #5,
// CIHM0ogKEICAgICU6MbrkwE; seated blue-clad statue and fine pale glazing grid.
// Resident confirms seven-headed snake at front, below the glass.
// Gallery's additional photographs require sign-in; rear was not visible.
// (viewed only; no source pixels used). The shrine's actual sculpture pose,
// fabric, jewellery, dimensions and ornament details have not been surveyed;
// the visible deity is an independently sculpted, interpretive representation.
// x across façade, +z toward street, all geometry inside w × d.
export function buildGangammaShrine(group,w,d,layout={}) {
  const meshBatches=new Map(), byColor=new Map()
  const material=(color,roughness=.8,metalness=0)=>{
    const key=[color,roughness,metalness].join(':')
    if(!byColor.has(key))byColor.set(key,new T.MeshStandardMaterial({color,roughness,metalness}))
    return byColor.get(key)
  }
  const add=(g,m)=>{
    if(!meshBatches.has(m))meshBatches.set(m,[])
    meshBatches.get(m).push(g)
  }
  const box=(x,y,z,a,h,b,m)=>{
    if(a<=0||b<=0||h<=0)return
    const g=new T.BoxGeometry(a,h,b)
    g.translate(x,y,z);add(g,m)
  }
  const ell=(x,y,z,a,b,c,m)=>{
    const size=Math.max(a,b,c),large=size>.27,tiny=size<.10
    const g=new T.SphereGeometry(1,large?16:tiny?8:10,large?10:tiny?4:6)
    g.scale(a,b,c);g.translate(x,y,z);add(g,m)
  }
  const cyl=(x,y,z,r0,r1,h,m,rad=16)=>{
    const g=new T.CylinderGeometry(r0,r1,h,rad)
    g.translate(x,y,z);add(g,m)
  }
  const bar=(a,b,r0,r1,m,rad=12)=>{
    const v0=new T.Vector3(...a),v1=new T.Vector3(...b),vec=v1.clone().sub(v0)
    if(vec.lengthSq()<1e-8)return
    const g=new T.CylinderGeometry(r1,r0,vec.length(),rad)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),vec.normalize()))
    g.translate(...v0.add(v1).multiplyScalar(.5).toArray());add(g,m)
  }
  const tube=(points,r,m,closed=false,segments=24)=>{
    const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),closed)
    const small=r<=.027;add(new T.TubeGeometry(path,small?Math.max(8,Math.floor(segments*.60)):segments,r,small?5:7,closed),m)
  }
  const tor=(x,y,z,r,t,m,axis='z')=>{
    const g=new T.TorusGeometry(r,t,r<.12?5:8,r<.12?12:24)
    if(axis==='y')g.rotateX(Math.PI/2)
    g.translate(x,y,z);add(g,m)
  }
  const lathe=(x,y,z,profile,m)=>{
    const g=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),24)
    g.translate(x,y,z);add(g,m)
  }
  const brick=material(0xa85f3b),ochre=material(0xc7814d),golden=material(0xb99b69),
    terra=material(0x81472d),rose=material(0xc17780),roseDark=material(0x9b5353),
    cream=material(0xd8ba96),grout=material(0x6b5646),dark=material(0x392b25),
    green=material(0x477357),deepGreen=material(0x244b3c),steel=material(0x514e48,.57,.24),
    indigo=material(0x527e8c),stone=material(0x9b8f7a),wood=material(0x75503d),
    floor=material(0x69675d),archBlue=material(0x405e83),fascia=material(0x78739c),cobraStone=material(0x896a49),cobraDark=material(0x3b3329),paleGrid=material(0xb7b4a1,.58,.25),moss=material(0x315842),agedCopper=material(0x8b7958),fadedPaint=material(0xb99478),darkerPaint=material(0x95715b)
  const gold=material(0xe2bd5d,.34,.57),goldShade=material(0xb98532,.45,.45)
  const skin=material(0xd4a06d,.74),hair=material(0x242321),sari=material(0x5595ad,.77),
    silk=material(0x306780),sariGreen=material(0x377d8d),white=material(0xf1e4c8),
    black=material(0x282124),red=material(0xb33d34),petal=material(0xe0aa29)

  // Visual frontage inferred from the unusually tall, narrow 2019 photo.
  // Source roof may include adjacent construction: preserve footprint bounds.
  const bw=Math.min(w-.22,6.25),bd=d-.18,front=bd/2-.075,back=-bd/2+.10
  const groundH=3.15,glassBottom=3.45,glassTop=10.70,upperH=glassTop-glassBottom,
    upperY=(glassTop+glassBottom)/2,wallWidth=Math.min(.23,bw*.035)
  const glassX=bw*.47,glassFront=front-.05,glassBack=back+.15
  // Ground level: real entrance occupies central bay between ornamented panels;
  // dark vestibule and layered lintel, not a single painted block.
  box(0,.11,0,bw,.22,bd,stone)
  box(0,.24,front-.18,bw,.15,.28,cream)
  box(0,groundH/2,back,bw-.04,groundH,.22,brick)
  for(const side of [-1,1]){
    box(side*(bw/2-.13),groundH/2,0,.22,groundH,bd-.16,ochre)
    const gap=Math.min(bw*.48,3.4)
    const x=side*(bw+gap)/4
    box(x,1.62,front-.20,(bw-gap)/2,2.92,.28,roseDark)
    box(x,1.64,front-.035,(bw-gap)/2-.19,2.65,.044,rose)
    box(x,.31,front-.01,(bw-gap)/2,.20,.12,cream)
    // Tall decorative pilasters and visible capital relief.
    const px=side*gap*.5
    box(px,1.64,front-.03,.4,2.72,.19,terra)
    box(px,1.64,front+.021,.28,2.66,.09,rose)
    for(let k=0;k<4;k++)cyl(px-.12+k*.08,1.63,front+.06,.025,.025,2.32,cream,8)
    for(const yy of [.33,.50,2.67,2.84])
      box(px,yy,front+.005,.44,.12,.23,golden)
    // Layered jamb relief, stylised botanical recesses.
    for(let k=0;k<6;k++){
      let yy=.72+.31*k
      ell(px+side*.43,yy,front+.027,.115,.15,.025,cream)
      ell(px+side*.43,yy,front+.05,.065,.10,.018,deepGreen)
    }
  }
  const entryW=Math.min(bw*.46,3.4)
  // Doorway set back behind the pillars.
  box(0,1.46,front-.58,entryW,2.65,.16,dark)
  box(0,.15,front-.33,entryW,.18,.48,floor)
  for(let i=0;i<2;i++){
    const x=(i-.5)*entryW*.48
    box(x,1.49,front-.92,entryW*.45,2.25,.042,wood)
    for(let j=0;j<4;j++)box(x+(j-1.5)*entryW*.105,1.51,front-.891,.025,2.13,.025,terra)
    ell(x,1.35,front-.857,.038,.055,.022,goldShade)
  }
  // Jan 2023 reference: three arched bays under a muted violet fascia. Original
  // sculpted edging around inset dark blue entrances, not copied artwork.
  const arch=(cx,width,height,groundY,rim=rose)=>{
    const radius=width/2, spring=groundY+height-radius, z=front+.008
    const g=new T.CircleGeometry(radius,22,0,Math.PI)
    g.translate(cx,spring,z-.018);add(g,archBlue)
    box(cx,(groundY+spring)/2,z-.018,width,spring-groundY,.052,archBlue)
    const inner=width*.40
    const opening=new T.CircleGeometry(inner,20,0,Math.PI)
    opening.translate(cx,spring,z+.013);add(opening,dark)
    box(cx,(groundY+spring)/2,z+.003,width*.80,spring-groundY,.025,dark)
    const points=[]
    for(let i=0;i<=12;i++){
      const a=i*Math.PI/12
      points.push([cx+Math.cos(a)*radius,spring+Math.sin(a)*radius,z+.05])
    }
    tube(points,.084,rim)
    // Layered ridges and scalloped foliate motifs rather than a plain arch.
    const outer=[]
    for(let i=0;i<=20;i++){
      const a=i*Math.PI/20
      outer.push([cx+Math.cos(a)*(radius+.085),spring+Math.sin(a)*(radius+.085),z+.018])
    }
    tube(outer,.034,golden)
    for(let k=0;k<9;k++){
      const a=(k+.5)*Math.PI/9
      const leafX=cx+Math.cos(a)*(radius+.025),leafY=spring+Math.sin(a)*(radius+.025)
      ell(leafX,leafY,z+.067,.079,.092,.027,rim)
      ell(leafX,leafY,z+.088,.038,.055,.019,cream)
    }
    for(let i=0;i<=8;i++){
      let a=i*Math.PI/8
      ell(cx+Math.cos(a)*radius,spring+Math.sin(a)*radius,z+.079,.065,.075,.037,golden)
    }
    for(const side of [-1,1])box(cx+side*radius,(groundY+spring)/2,z+.037,.13,spring-groundY,.06,rose)
  }
  const sideW=bw*.19
  arch(0,Math.min(entryW*.98,bw*.43),2.40,.24,archBlue)
  for(const side of [-1,1])arch(side*bw*.35,sideW,2.32,.27,rose)
  // Upper entrance lintel is the muted blue-purple horizontal fascia.

  for(const [y,h,c] of [[2.91,.18,fascia],[3.06,.12,fascia],[3.16,.10,terra],[3.28,.14,ochre],[3.39,.08,golden]])
    box(0,y,front-.027,bw-.015,h,.14,c)
  for(let i=0;i<19;i++){
    const x=(-.45+i*.05)*bw
    ell(x,2.995,front+.034,bw*.016,.046,.027,cream)
    ell(x,3.075,front+.046,bw*.009,.025,.024,goldShade)
  }
  // The exact archival fascia inscription is partially occluded. Use the
  // documented temple's Kannada name as a readable, original sign in-game.
  if(typeof document!=='undefined'){
    const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=128
    const ctx=canvas.getContext('2d')
    if(ctx){
      ctx.fillStyle='#655d91';ctx.fillRect(0,0,1024,128)
      ctx.fillStyle='#c09574';ctx.fillRect(0,4,1024,5);ctx.fillRect(0,119,1024,4)
      ctx.font='bold 62px "Noto Sans Kannada","Noto Sans",sans-serif'
      ctx.textAlign='center';ctx.textBaseline='middle'
      ctx.strokeStyle='#f2b167';ctx.lineWidth=8;ctx.strokeText('ಶ್ರೀ ಗಂಗಮ್ಮ ದೇವಾಲಯ',512,65,980)
      ctx.fillStyle='#b84e36';ctx.fillText('ಶ್ರೀ ಗಂಗಮ್ಮ ದೇವಾಲಯ',512,65,980)
      const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace
      const plaque=new T.Mesh(new T.PlaneGeometry(bw-.2,.29),new T.MeshStandardMaterial({map:tex,roughness:.87}))
      plaque.position.set(0,3.04,front+.056);group.add(plaque)
    }
  }
  box(0,3.35,0,bw,.17,bd,brick)
  box(0,3.29,glassBack,bw-.18,.09,bd*.13,stone)
  // The reference shows a prominent multi-hood cobra on the front ledge,
  // distinct from the giant deity behind glass. Original small relief sculpture.
  const snakeZ=glassFront+.16, snakeX=0
  // Slightly raised visible serpentine body winds along the full sill; seven
  // clearly individual hood forms fan upwards from the shared central neck.
  const snakePts=[]
  for(let i=0;i<=24;i++){
    const x=(-.47+.94*i/24)*bw
    snakePts.push([x,glassBottom+.072+Math.cos(i*Math.PI/4)*.023,snakeZ-.06+Math.sin(i*.72)*.022])
  }
  tube(snakePts,.059,golden,false,64)
  tube(snakePts.map(([x,y,z])=>[x,y+.05,z-.024]),.025,cobraStone,false,64)
  ell(snakeX,glassBottom+.092,snakeZ-.035,.33,.08,.11,cobraDark)
  for(let i=-3;i<=3;i++){
    const height=.78-.07*Math.abs(i), xx=snakeX+i*.122
    tube([[snakeX,glassBottom+.10,snakeZ-.035],[xx*.45,glassBottom+height*.62,snakeZ-.09],[xx,glassBottom+height-.12,snakeZ-.07]],.056,cobraStone)
    ell(xx,glassBottom+height,snakeZ-.075,.090,.151,.045,cobraDark)
    ell(xx,glassBottom+height+.030,snakeZ-.032,.049,.090,.021,golden)
    ell(xx,glassBottom+height-.025,snakeZ-.023,.036,.056,.014,cobraStone)
    for(const j of [-1,1])ell(xx+j*.021,glassBottom+height+.079,snakeZ-.006,.009,.010,.009,golden)
  }
  // Tall rectangular glass-fronted structure, the defining landmark.
  box(0,upperY,glassBack,bw-.30,upperH,.19,ochre)
  for(const side of [-1,1]){
    box(side*glassX,upperY,glassFront,wallWidth,upperH,.19,brick)
    box(side*glassX,upperY,glassBack,wallWidth,upperH,.19,brick)
    // Repeated green ornamental edging lightly raised over the main posts.
    box(side*(glassX-.085),upperY,glassFront+.047,.25,upperH,.035,deepGreen)
    for(let j=0;j<27;j++){
      const yy=glassBottom+.15+j*(upperH-.25)/27, xx=side*(glassX-.085)
      tor(xx,yy,glassFront+.066,.088,.017,green)
      ell(xx,yy,glassFront+.087,.051,.057,.025,golden)
      for(let k=0;k<4;k++){
        const a=k*Math.PI/2
        ell(xx+Math.sin(a)*.055,yy+Math.cos(a)*.055,glassFront+.090,.024,.026,.013,cream)
      }
      ell(xx,yy,glassFront+.112,.020,.023,.014,roseDark)
    }
    // Side wall remains framed & glazed at upper viewing level; mural attached
    // to the lower part of one side without reproducing protected artwork.
    box(side*glassX,(glassBottom+6.2)/2,(glassBack+glassFront)/2,.19,6.2-glassBottom,bd-.28,ochre)
    for(const z of [glassBack+.09,0,glassFront-.07])
      box(side*glassX,(6.2+glassTop)/2,z,.14,glassTop-6.2,.15,steel)
  }
  for(let row=0;row<=7;row++){
    const y=glassBottom+upperH*row/7
    box(0,y,glassFront,bw-.15,.043,.075,paleGrid)
    for(const side of [-1,1])box(side*glassX,y,(glassFront+glassBack)/2,.14,.105,glassFront-glassBack,brick)
  }
  // Original sculpted goddess inside enclosure, NOT a measured likeness.
  // A warm, highly legible figure with draped silk, crown, jewellery and a
  // raised blessing hand. Entire figure is genuinely three-dimensional.
  const z0=0.025*bd,sy=upperH/6.42,sx=Math.min(1.05,bw/5.95),sz=Math.min(.96,bd/4.15)
  const P=([x,y,z])=>[x*sx,glassBottom+y*sy,z0+z*sz]
  const E=(p,a,b,c,m)=>ell(...P(p),a*sx,b*sy,c*sz,m)
  const B=(a,b,r0,r1,m)=>bar(P(a),P(b),r0*Math.min(sx,sz),r1*Math.min(sx,sz),m,16)
  const U=(points,r,m)=>tube(points.map(P),r*Math.min(sx,sz),m)
  const L=(p,profile,m)=>lathe(...P(p),profile.map(([r,h])=>[r*sx,h*sy]),m)
  // The clear archival frontal view actually shows a cross-legged seated
  // goddess in slate/turquoise blue silk and warm gold trim. Model the broad
  // knee/lap silhouette, layered sari folds, individual hands and crown; fine
  // underlying sculptural detail remains an interpretation of the photo.
  const coolShadow=material(0x2d617c),coolLight=material(0x73adbb),throne=material(0x7c6753),
    throneRose=material(0xb19780),darkGold=material(0x956c2e)
  // Stone dais with carved frieze, not the old narrow standing-figure plinth.
  box(0,glassBottom+.13,z0,Math.min(bw*.82,4.95),.23,Math.min(bd*.78,3.35),stone)
  box(0,glassBottom+.32,z0,Math.min(bw*.79,4.78),.18,Math.min(bd*.73,3.13),throneRose)
  box(0,glassBottom+.43,z0,Math.min(bw*.75,4.57),.09,Math.min(bd*.68,2.97),goldShade)
  for(let i=0;i<19;i++){
    const x=(-.37+i*.041)*bw
    tor(x,glassBottom+.315,z0+bd*.345,.057,.022,throne)
    ell(x,glassBottom+.315,z0+bd*.345,.028,.034,.019,cream)
  }
  // Wide folded lotus-seat legs. Surface is formed by a sculpted cloth mesh
  // with smoothly changing pleats, not a stack of primitive cylinders.
  const lapScale=Math.min(1.25,bw/5.8)
  E([-1.07*lapScale,1.43,.10],1.12*lapScale,.67,.68,sari)
  E([ 1.07*lapScale,1.43,.10],1.12*lapScale,.67,.68,sari)
  E([0,1.41,.23],1.25*lapScale,.52,.71,sari)
  const cloth=(cols=64,rows=22)=>{
    const xyz=[],uv=[],indices=[]
    for(let j=0;j<=rows;j++){
      let v=j/rows
      for(let i=0;i<=cols;i++){
        const u=i/cols,t=2*u-1
        const pleat=.07*Math.sin(24*Math.PI*u+v*.8)+.022*Math.sin(46*Math.PI*u-v*1.7)
        const width=(1.54+.36*Math.sin(Math.PI*v*.6))*lapScale
        const x=t*width
        const y=.61+v*1.31+.12*Math.cos(t*Math.PI*.72)*v
        const z=.74+.20*Math.sqrt(Math.max(0,1-t*t))+.13*v+pleat
        xyz.push(...P([x,y,z]));uv.push(u,v)
      }
    }
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const a=j*(cols+1)+i,b=a+1,c=a+cols+1,d=c+1
      indices.push(a,b,c,b,d,c)
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(indices);g.computeVertexNormals()
    add(g,sari)
  }
  cloth()
  for(let i=0;i<=16;i++){
    const t=(i-8)/8
    const x=t*1.7*lapScale
    U([[x*.9,.64,.77],[x*.94,1.1,.84],[x*.97,1.51,.94],[x*.85,1.85,.93]],.021,i%3===0?coolLight:coolShadow)
  }
  U([[-1.52*lapScale,.64,.78],[-.90*lapScale,.65,.88],[0,.65,.93],[.90*lapScale,.65,.88],[1.52*lapScale,.64,.78]],.035,gold)
  U([[-2.0*lapScale,1.48,.26],[-1.5*lapScale,1.86,.45],[0,1.95,.71],[1.5*lapScale,1.86,.45],[2.0*lapScale,1.48,.26]],.045,goldShade)
  // Folded ankle and sari bend at either side of the sitting figure.
  for(const side of [-1,1]){
    E([side*1.35*lapScale,1.21,.42],.57,.30,.44,sari)
    U([[side*1.97*lapScale,1.43,.40],[side*1.56*lapScale,1.62,.82],[side*.85,1.71,.83]],.029,coolLight)
    U([[side*1.83*lapScale,1.24,.52],[side*1.45*lapScale,1.36,.72],[side*.85,1.52,.8]],.023,silk)
  }
  // Proportional waist, torso, shoulders, realistic diagonal drape and waist belt.
  E([0,2.25,.02],.62,.67,.43,sari)
  E([0,3.08,.00],.69,.72,.44,sariGreen)
  E([0,3.63,-.015],.57,.35,.40,sariGreen)
  for(const side of [-1,1]){
    E([side*.64,3.25,-.015],.22,.25,.24,sariGreen)
    E([side*.31,3.11,.32],.28,.30,.17,sari)
  }
  U([[-.62,3.55,.10],[-.34,3.19,.39],[.13,2.85,.46],[.40,2.40,.39],[.49,1.98,.27]],.17,sari)
  U([[-.69,3.51,.14],[-.41,3.12,.51],[.08,2.76,.59],[.37,2.34,.49],[.49,1.96,.36]],.042,gold)
  U([[-.52,3.58,.09],[-.27,3.25,.40],[.20,2.92,.48],[.45,2.50,.40]],.025,coolLight)
  L([0,1.94,0],[[.64,0],[.76,.06],[.75,.14],[.66,.20]],gold)
  E([0,2.03,.73],.21,.115,.061,darkGold)
  E([0,2.03,.79],.11,.075,.025,deepGreen)
  // Long hair, adult face, rounded chin, cheek and nose, ornate gold crown.
  B([0,3.64,0],[0,4.05,0],.24,.22,skin)
  E([0,4.47,-.16],.52,.64,.36,hair)
  E([-.34,4.12,-.18],.17,.54,.17,hair)
  E([ .34,4.12,-.18],.17,.54,.17,hair)
  E([0,4.42,.13],.37,.49,.34,skin)
  E([0,4.17,.23],.26,.19,.26,skin)
  for(const j of [-1,1]){
    E([j*.16,4.49,.426],.10,.037,.039,black)
    E([j*.16,4.493,.460],.074,.024,.014,white)
    E([j*.15,4.491,.472],.027,.027,.012,black)
    U([[j*.06,4.60,.42],[j*.15,4.63,.45],[j*.25,4.61,.41]],.014,hair)
    E([j*.358,4.42,.04],.075,.13,.065,skin)
    E([j*.408,4.22,.07],.087,.17,.065,gold)
    E([j*.408,4.08,.07],.067,.080,.055,goldShade)
    ell(...P([j*.29,4.34,.41]),.052*sx,.043*sy,.02*sz,skin)
  }
  E([0,4.37,.46],.056,.112,.078,skin)
  E([0,4.25,.478],.077,.038,.035,skin)
  E([0,4.20,.448],.088,.025,.028,red)
  E([0,4.67,.42],.041,.047,.022,red)
  E([0,4.78,.36],.035,.042,.021,goldShade)
  L([0,4.83,-.06],[[.35,0],[.47,.10],[.45,.21],[.39,.27],[.44,.36],[.37,.46],[.34,.56],[.28,.67],[.19,.79],[.10,.89],[0,.99]],gold)
  for(let i=0;i<9;i++){
    const x=(i-4)*.085
    E([x,5.00,.36],.035,.043,.020,i%2?red:deepGreen)
    E([x,5.13,.30],.027,.048,.020,golden)
  }
  E([0,5.45,.24],.115,.25,.045,goldShade)
  E([0,5.39,.29],.070,.103,.027,red)
  E([0,5.85,-.06],.085,.09,.085,gold)
  // Crown-shaped floral backplate is subtle, visible as a shadow only.
  tor(...P([0,4.48,-.46]),.70*sx,.040,goldShade)
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8
    E([Math.cos(a)*.71,4.48+Math.sin(a)*.71,-.48],.045,.075,.04,goldShade)
  }
  // Layered neck jewellery and gold waist motifs. Keep face/garments legible
  // behind glass but avoid the toy-like oversized eyes of the prior figure.
  U([[-.46,3.70,.26],[-.31,3.43,.42],[0,3.36,.45],[.31,3.43,.42],[.46,3.70,.26]],.040,gold)
  U([[-.54,3.68,.24],[-.40,3.14,.43],[0,2.84,.48],[.40,3.14,.43],[.54,3.68,.24]],.043,goldShade)
  U([[-.59,3.61,.24],[-.47,3.00,.44],[0,2.65,.49],[.47,3.00,.44],[.59,3.61,.24]],.038,gold)
  E([0,2.70,.54],.115,.18,.05,gold)
  E([0,2.66,.60],.058,.095,.022,deepGreen)
  for(const side of [-1,1]){
    for(let i=0;i<13;i++)E([side*(.51-.29*i/12),3.57-i*.073,.37+.16*Math.sin(i/12*Math.PI)],.043,.051,.035,goldShade)
  }
  // Four-armed silhouette in the photo. Two forward hands are detailed:
  // raised blessing palm on viewer-left, lowered right hand above the knee.
  // Rear arm poses are subdued, not claims about the unreadable objects.
  E([-.64,3.35,.015],.20,.25,.19,sariGreen)
  E([ .64,3.35,.015],.20,.25,.19,sariGreen)
  for(const side of [-1,1]){
    B([side*.60,3.42,-.17],[side*.99,3.34,-.19],.15,.12,skin)
    E([side*.99,3.34,-.19],.12,.13,.115,skin)
    B([side*.99,3.34,-.19],[side*1.15,3.96,-.13],.12,.085,skin)
    E([side*1.16,4.06,-.12],.09,.17,.065,skin)
    B([side*1.14,3.92,-.13],[side*1.19,4.01,-.12],.125,.125,goldShade)
    for(let i=0;i<4;i++)E([side*(1.09+i*.045),4.22,-.12],.026,.09,.026,skin)
  }
  B([-.64,3.33,.03],[-1.00,2.90,.20],.18,.145,skin)
  E([-1.00,2.90,.20],.145,.16,.145,skin)
  B([-1.00,2.90,.20],[-1.14,3.44,.48],.135,.10,skin)
  E([-1.15,3.57,.50],.125,.18,.066,skin)
  for(let i=0;i<4;i++){
    const xx=-1.26+i*.065,yy=3.74+(i===1||i===2?.047:0)
    E([xx,yy,.50],.031,.112,.034,skin)
  }
  B([-1.03,3.56,.5],[-.96,3.67,.49],.046,.032,skin)
  U([[-1.21,3.58,.55],[-1.14,3.54,.559],[-1.08,3.59,.55]],.010,red)
  B([.64,3.33,.03],[.97,2.90,.16],.18,.135,skin)
  E([.97,2.90,.16],.14,.15,.13,skin)
  B([.97,2.90,.16],[1.10,2.28,.55],.13,.095,skin)
  E([1.11,2.16,.61],.12,.15,.07,skin)
  for(let i=0;i<4;i++)E([1.03+i*.051,2.04,.64],.023,.077,.025,skin)
  // A pink floral object by the right hand is faintly visible in the photo.
  for(let i=0;i<7;i++){
    const a=i*Math.PI*2/7
    E([1.10+Math.cos(a)*.10,2.15+Math.sin(a)*.10,.69],.05,.075,.025,rose)
  }
  E([1.10,2.15,.72],.045,.047,.025,goldShade)
  for(const [a,b] of [[[ -1.10,3.28,.39],[-1.13,3.37,.44]],[[1.07,2.45,.44],[1.09,2.35,.50]],[[.82,3.15,.1],[.87,3.08,.12]],[[-.82,3.12,.07],[-.88,3.05,.1]]])
    B(a,b,.145,.145,goldShade)
  // Warm backplate contrasts with figure through the glass.
  box(0,glassBottom+3.20,glassBack+.13,bw*.56,6.30,.09,wood)
  for(const x of [-bw*.29,bw*.29])box(x,glassBottom+3.20,glassBack+.20,.09,6.30,.06,goldShade)

  // Narrow glazing frame bars, not the opaque wire-mesh wall of the old model.
  const panels=5,rows=7
  for(let i=0;i<=panels;i++){
    const x=-glassX+.08+i*(glassX*2-.16)/panels
    box(x,upperY,glassFront+.008,.038,upperH,.060,paleGrid)
  }
  // Transparent, individually divided glass panes; lightly dusty-green tint.
  // Glass renders after the sculpture and avoids writing to the depth buffer.
  const glass=new T.MeshStandardMaterial({
    color:0xb8c3be,transparent:true,opacity:.19,
    roughness:.19,metalness:.02,depthWrite:false,side:T.FrontSide
  })
  const glassGroups=new Map()
  const glassPlane=(x,y,z,width,height,rotation=0)=>{
    const g=new T.PlaneGeometry(width,height)
    g.rotateY(rotation);g.translate(x,y,z)
    if(!glassGroups.has(rotation))glassGroups.set(rotation,[])
    glassGroups.get(rotation).push(g)
  }
  for(let i=0;i<panels;i++){
    let span=(glassX*2-.16)/panels
    for(let row=0;row<rows;row++)
      glassPlane(-glassX+.08+span*(i+.5),glassBottom+upperH/rows*(row+.5),glassFront+.03,span-.035,upperH/rows-.042)
  }
  for(const side of [-1,1]){
    const bottom=side===1?8.86:6.2
    glassPlane(side*(glassX+.025),(bottom+glassTop)/2,(glassBack+glassFront)/2,glassFront-glassBack-.14,glassTop-bottom-.08,side*Math.PI/2)
  }

  // Merge panes on each side: 3 transparent draw calls rather than 20.
  for(const list of glassGroups.values()){
    const merged=mergeGeometries(list);list.forEach(g=>g.dispose())
    const mesh=new T.Mesh(merged,glass);mesh.renderOrder=20
    mesh.userData.glassEnclosure=true;group.add(mesh)
  }

  // Flat overhanging eaves with a low sculptural crest, as seen in the photo.
  box(0,glassTop+.11,0,bw+.03,.22,bd+.02,terra)
  box(0,glassTop+.27,0,bw-.05,.12,bd-.05,brick)
  box(0,glassTop+.38,0,bw-.18,.10,bd-.17,golden)
  // Low parapet with pastel sculpted arches and central colourful floral crest.
  for(let i=0;i<8;i++){
    const side=i<4?-1:1,k=i%4
    const x=side*(bw*.18+k*bw*.075)
    box(x,glassTop+.47,glassFront-.14,bw*.045,.11,.23,roseDark)
    box(x,glassTop+.56,glassFront-.14,bw*.030,.14,.18,cream)
    ell(x,glassTop+.65,glassFront-.14,.075,.09,.065,green)
    for(const j of [-1,1])ell(x+j*.069,glassTop+.60,glassFront-.05,.036,.062,.02,rose)
  }
  const crestBase=glassTop+.43,crestZ=glassFront-.12
  box(0,crestBase+.08,crestZ,1.27,.16,.35,roseDark)
  for(const [r,c] of [[.62,cream],[.54,rose],[.45,green],[.35,golden],[.25,indigo],[.17,roseDark]]){
    const pts=[]
    for(let i=0;i<=20;i++){
      const a=i*Math.PI/20
      pts.push([Math.cos(a)*r,crestBase+.1+Math.sin(a)*r,crestZ+.10])
    }
    tube(pts,.046,c)
  }
  for(let i=0;i<=10;i++){
    const a=Math.PI*i/10,x=Math.cos(a)*.68,y=crestBase+.10+Math.sin(a)*.68
    ell(x,y,crestZ+.13,.05,.069,.042,i%2?rose:green)
  }
  ell(0,crestBase+.8,crestZ,.085,.08,.055,green)
  // Simple blue decorative mural panel and compact access stair on the side;
  // only generic abstract floral bands, no copied painting or signage.
  // The actual mid-level west elevation has a large, faded teal mural panel.
  // Original relief shapes evoke its colours without recreating the painting.
  const muralWidth=bd*.76, muralY=7.45, muralHeight=2.72
  box(glassX-.045,muralY,0,.14,muralHeight,muralWidth,ochre)
  box(glassX+.025,muralY,0,.06,muralHeight-.18,muralWidth-.16,indigo)
  for(const y of [muralY-muralHeight*.45,muralY+muralHeight*.45])
    box(glassX+.058,y,0,.035,.065,muralWidth-.17,golden)
  // Shallow symmetrical floral arch motif cut from original geometry.
  const muralX=glassX+.075, archPts=[]
  for(let i=0;i<=14;i++){
    const a=i*Math.PI/14
    archPts.push([muralX,muralY+.18+Math.sin(a)*.87,Math.cos(a)*muralWidth*.36])
  }
  tube(archPts,.040,golden)
  for(const j of [-1,1]){
    box(muralX,muralY-.30,j*muralWidth*.36,.025,.96,.043,golden)
    for(let i=0;i<6;i++)ell(muralX,muralY-.78+i*.17,j*muralWidth*.36,.035,.052,.041,cream)
  }
  ell(muralX,muralY+.35,0,.032,.22,.12,cream)
  ell(muralX,muralY-.15,0,.033,.35,.25,goldShade)
  ell(muralX,muralY-.52,0,.037,.22,.47,rose)
  box(glassX-.03,4.95,.06,.13,1.93,Math.min(1.9,bd*.46),ochre)
  // A line of baluster silhouettes over the side stair, contained within roof.
  for(let i=0;i<11;i++){
    const z=-bd*.36+i*bd*.073,y=4.24+i*.158
    box(glassX-.45,y,z,.64,.15,bd*.074,stone)
    bar([glassX-.14,y+.07,z],[glassX-.14,y+.58,z],.022,.022,steel)
    if(i<10)bar([glassX-.14,y+.58,z],[glassX-.14,y+.738,z+bd*.073],.032,.032,steel)
  }

  // Rear façade was not available in the limited photo gallery. Keep a
  // restrained aged service wall, roof slab seams and simple downpipe rather
  // than inventing a second shrine or elaborate rear architecture.
  // Place surface seams and rain pipes on the EXTERIOR of the backing
  // wall (negative local Z), not inside the shrine. The material is
  // a procedural painted-plaster interpretation, not a verified rear façade.
  const rearZ=glassBack-.107,baseRear=back-.111
  for(const side of [-1,1]){
    box(side*(bw/2-.24),upperY-.02,rearZ,.14,upperH-.2,.086,terra)
    box(side*(bw/2-.29),upperY-.02,rearZ-.041,.026,upperH-.2,.021,golden)
    box(side*(bw/2-.18),1.65,baseRear,.18,2.95,.042,terra)
  }
  for(let i=1;i<4;i++)box(0,glassBottom+i*upperH*.24,rearZ-.032,bw-.48,.072,.055,terra)
  box(0,3.27,rearZ-.016,bw-.24,.16,.10,brick)
  box(0,10.64,rearZ-.016,bw-.24,.12,.10,terra)
  box(0,.40,baseRear-.008,bw-.18,.26,.022,darkerPaint)
  bar([bw*.40,.45,baseRear-.029],[bw*.40,glassTop-.21,rearZ-.081],.044,.044,steel)
  for(let i=0;i<7;i++)box(bw*.40,.73+i*1.47,rearZ-.049,.12,.075,.033,agedCopper)
  // One 128 x 128 original paint surface, with worn plaster streaks
  // and mottling. No photo is reproduced and no extra network asset.
  const paintSize=128,pixels=new Uint8Array(paintSize*paintSize*4)
  let pat=369
  const rndPaint=()=>((pat=(Math.imul(pat,1664525)+1013904223)>>>0)/4294967296)
  const columns=Array.from({length:paintSize},()=>rndPaint())
  for(let y=0;y<paintSize;y++)for(let x=0;x<paintSize;x++){
    let d=(rndPaint()-.5)*.08
    d+=.045*Math.sin(x*.16+y*.065)+.025*Math.sin(x*.49-y*.17)
    d-=Math.max(0,columns[x]-.77)*.18*(y/paintSize+.24)
    const idx=(y*paintSize+x)*4
    pixels[idx]=Math.min(255,Math.max(0,183*(1+d)))
    pixels[idx+1]=Math.min(255,Math.max(0,126*(1+d)))
    pixels[idx+2]=Math.min(255,Math.max(0,78*(1+d)))
    pixels[idx+3]=255
  }
  const paint=new T.DataTexture(pixels,paintSize,paintSize,T.RGBAFormat);paint.colorSpace=T.SRGBColorSpace
  paint.magFilter=T.LinearFilter;paint.minFilter=T.LinearMipmapLinearFilter;paint.generateMipmaps=true;paint.needsUpdate=true
  const panel=new T.Mesh(new T.PlaneGeometry(bw-.34,upperH-.2),new T.MeshStandardMaterial({map:paint,roughness:.94}))
  panel.rotation.y=Math.PI;panel.position.set(0,upperY,rearZ+.003);panel.receiveShadow=true;group.add(panel)
  // Original restrained chipped-paint and runoff marks on solid side walls.
  // Small low-cost geometry strips remain visible in offline preview render.
  let salt=213
  const rand=()=>{salt=(Math.imul(salt,1664525)+1013904223)>>>0;return salt/4294967296}
  for(const side of [-1,1]){
    for(let i=0;i<55;i++){
      const y=.40+rand()*2.3,z=(rand()-.5)*(bd-.45)
      box(side*(bw/2-.124),y,z,.016,.025+rand()*.14,.04+rand()*.17,i%3===0?darkerPaint:fadedPaint)
    }
    for(let i=0;i<14;i++){
      const y=3.56+rand()*2.42,z=(rand()-.5)*(bd-.44)
      box(side*glassX+side*.095,y,z,.008,.055+rand()*.28,.022+rand()*.055,i%4===0?grout:fadedPaint)
    }
  }

  // One draw call per material rather than per ornament. Separate glass.
  let triangles=0
  for(const [m,list] of meshBatches){
    const geo=mergeGeometries(list)
    for(const g of list)g.dispose()
    if(!geo)throw new Error('Gangamma shrine geometry merge failed')
    triangles+=(geo.index?geo.index.count:geo.attributes.position.count)/3
    const mesh=new T.Mesh(geo,m)
    mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh)
  }
  group.userData.shrineGeometryTriangles=triangles
  group.userData.glassEnclosure=true
  group.userData.observedSnakeHoods=7
  group.userData.sculpture='Seated blue-clad statue observed July 2019; detailed reconstructed geometry is interpretive'
  return group
}
