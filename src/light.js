import * as T from 'three'
import campusCover from './campus-landcover-grid.json' with { type: 'json' }

// Reuse a small sun shadow map while the player remains in the same block.
export function daylight(scene,renderer,city,mat,patch,field,textures={}){
 const sky=new T.Mesh(new T.SphereGeometry(212,32,20),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,
  vertexShader:'varying vec3 ray; void main(){ray=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 ray;
  void main(){
   vec3 d=normalize(ray);
   float t=smoothstep(-.045,.55,d.y);
   vec3 c=mix(vec3(.92,.87,.77),vec3(.22,.50,.76),pow(t,.61));
   float a=max(0.,dot(d,normalize(vec3(.96,.29,-.045))));
   c+=vec3(1.,.78,.50)*(.22*pow(a,16.)+.35*pow(a,240.)+.55*pow(a,2500.));
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
  }`
 }))
 sky.renderOrder=-1;scene.add(sky)
 scene.fog=new T.FogExp2(0xe3d9c3,.0075)
 const sun=new T.DirectionalLight(0xffedda,2.15)
 const fill=new T.HemisphereLight(0xe0ebf4,0xb0a18d,1.5)
 scene.add(sun,sun.target,fill)
 renderer.shadowMap.enabled=false
 renderer.shadowMap.type=T.PCFShadowMap
 renderer.shadowMap.autoUpdate=false
 sun.castShadow=false
 sun.shadow.mapSize.set(768,768)
 Object.assign(sun.shadow.camera,{left:-44,right:44,top:44,bottom:-44,near:1,far:160})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.normalBias=.075;sun.shadow.bias=-.00035
 city.castShadow=true;city.receiveShadow=true
 for(const m of scene.children)if(m.isMesh&&m!==sky&&m!==city&&m.material?.isMeshLambertMaterial){
  m.castShadow=!m.userData.terrain;m.receiveShadow=true
 }
 const data=new Uint8Array(256*256)
 let seed=173
 for(let i=0;i<data.length;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  data[i]=seed>>>24
 }
 const noise=new T.DataTexture(data,256,256,T.RedFormat)
 noise.wrapS=noise.wrapT=T.RepeatWrapping
 noise.generateMipmaps=true;noise.minFilter=T.LinearMipMapLinearFilter;noise.magFilter=T.LinearFilter;noise.needsUpdate=true
 // Separate ESA WorldCover categorical vegetation context for exposed
 // lower-campus soil. No individual plant or surveyed grass outline.
 const mask=new Uint8Array(campusCover.classes.map((k,i)=>{
  const u=i%campusCover.width,v=Math.floor(i/campusCover.width)
  const fade=Math.min(1,u/2,v/2,(campusCover.width-1-u)/2,(campusCover.height-1-v)/2)
  return Math.round(fade*({10:170,20:158,30:170,40:120,90:125}[k]||0))
 }))
 const cover=new T.DataTexture(mask,campusCover.width,campusCover.height,T.RedFormat)
 cover.minFilter=cover.magFilter=T.LinearFilter;cover.needsUpdate=true
 // Anchor all grain to the same metre grid, including the underpass cutout.
 for(const material of [mat,patch,field])material.onBeforeCompile=shader=>{
  shader.uniforms.grain={value:noise}
  shader.uniforms.campusCover={value:cover}
  shader.uniforms.coverPatch={value:material===patch?1:0}
  const varying='varying vec3 pos; varying vec4 road;\n'
  shader.uniforms.soilKind={value:material===field?-2:-1}
  const instanced=material===mat
  const hasArt=!!(textures.soil&&textures.asphalt&&textures.pavers&&textures.plaster)
  if(hasArt){shader.uniforms.artSoil={value:textures.soil};shader.uniforms.artAsphalt={value:textures.asphalt};shader.uniforms.artPavers={value:textures.pavers};shader.uniforms.artPlaster={value:textures.plaster}}
  shader.vertexShader='uniform float soilKind;\n'+varying+(instanced?'attribute float surfaceWidth;\n':'')+
   shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   #ifdef USE_INSTANCING
    pos=(instanceMatrix*vec4(position,1.)).xyz;
    float span=length(instanceMatrix[2].xyz);
    road=vec4(surfaceWidth,position.x*surfaceWidth,span,position.z*span);
   #else
    pos=position;
    road=vec4(soilKind,0.,0.,0.);
   #endif`)
  shader.fragmentShader='uniform sampler2D grain; uniform sampler2D campusCover; uniform float coverPatch; '+(hasArt?'uniform sampler2D artSoil; uniform sampler2D artAsphalt; uniform sampler2D artPavers; uniform sampler2D artPlaster; ':'')+varying+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 uvw=pos.xz+vec2(.37,1.)*pos.y;
   float grainy=texture2D(grain,uvw*.21).r-.5;
   float grit=texture2D(grain,uvw*.017).r-.5;
   if(road.x==0.){
    diffuseColor.rgb*=1.+(pos.y<.04?1.:.28)*(.58*grainy+.22*grit);
    if(pos.y>.08)diffuseColor.rgb*=.80+.20*smoothstep(.0,2.,pos.y);
    ${hasArt?'vec3 wallSample=texture2D(artPlaster,uvw/2.7).rgb; diffuseColor.rgb*=mix(vec3(1.),min(vec3(1.2),wallSample*1.6),.24);':''}
   }else{
    // Broad clay patches, broken clods and flecks of pale gravel.
    vec2 soilUV=pos.xz;
    float clay=texture2D(grain,soilUV*.0014).r-.5;
    float clods=texture2D(grain,soilUV*.064).r-.5;
    float dry=smoothstep(-.43,.44,clay+.6*grit+.32*clods);
    vec3 earth=mix(vec3(.265,.105,.05),vec3(.47,.245,.126),dry);
    earth*=1.+.57*grainy+.34*clods+.16*grit;
    earth+=vec3(.21,.165,.12)*smoothstep(.25,.47,grainy+.25*clods);
    ${hasArt?'vec3 soilSample=texture2D(artSoil,soilUV/2.8).rgb; earth=mix(earth,soilSample,.82);':''}
    if(road.x<0.){
     if(coverPatch>.5 && pos.x>=-350. && pos.x<=-20. && pos.z>=-810. && pos.z<=-500.){
      vec2 cv=(pos.xz+vec2(355.,815.))/vec2(340.,320.);
      float greenWeight=texture2D(campusCover,cv).r;
      earth=mix(earth,vec3(.20,.245,.081)*(1.+.42*grainy+.27*grit),greenWeight);
     }
     diffuseColor.rgb=road.x< -1.5?mix(earth,diffuseColor.rgb,.55):earth;
     ${hasArt?'if(road.x < -2.5) diffuseColor.rgb=texture2D(artPavers,soilUV/.92).rgb*.92;':''}
    }else{
     float edge=road.x*.5-abs(road.y);
     float dust=1.-smoothstep(-.07,.5,edge+.36*grit+.19*clods+.09*grainy);
     // Let adjoining streets meet without a hard line of dust across the junction.
     float endDistance=road.z*.5-abs(road.w);
     dust*=mix(1.,smoothstep(.75,3.6,endDistance),smoothstep(4.,8.,road.z));
     float wheel=abs(abs(road.y)-min(.88,road.x*.23));
     float wear=1.-smoothstep(.05,.47,wheel);
     // Fine aggregate and broad weathered bands follow world metres,
     // including through bridge/ramp/tunnel segment joins.
     float fine=texture2D(grain,uvw*.75).r-.5;
     float repairs=smoothstep(-.16,.22,texture2D(grain,uvw*.006).r-.5+.37*clods);
     diffuseColor.rgb*=.91+.12*repairs+.24*grainy+.28*fine+.18*grit+.12*clay-.06*wear;
     ${hasArt?'diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(artAsphalt,soilUV/3.2).rgb,.78);':''}
     diffuseColor.rgb=mix(diffuseColor.rgb,earth,.36*dust+.02*dry);
    }
   }`)
 }
 let cx=Infinity,cz=Infinity
 return (p,cam,rebuild,shadows)=>{
  sky.position.copy(cam.position)
  // Avoid periodic extra scene renders during the default drive.
  const changed=shadows!==sun.castShadow
  if(changed)renderer.shadowMap.enabled=sun.castShadow=shadows
  if(changed||!Number.isFinite(cx)||(sun.castShadow&&(rebuild||Math.hypot(cx-p[0],cz-p[1])>16))){
   ;[cx,cz]=p
   sun.position.set(cx-36,43,cz-53)
   sun.target.position.set(cx,0,cz)
   renderer.shadowMap.needsUpdate=sun.castShadow
  }
 }
}
