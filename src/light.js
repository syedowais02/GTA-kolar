import * as T from 'three'

// Reuse a small sun shadow map while the player remains in the same block.
export function daylight(scene,renderer,city,mat){
 const sky=new T.Mesh(new T.SphereGeometry(212,32,20),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,
  vertexShader:'varying vec3 ray; void main(){ray=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 ray;
  void main(){
   vec3 d=normalize(ray);
   float t=smoothstep(-.045,.55,d.y);
   vec3 c=mix(vec3(1.,.735,.49),vec3(.129,.455,.75),pow(t,.52));
   float a=max(0.,dot(d,normalize(vec3(.96,.29,-.045))));
   c+=vec3(1.,.63,.32)*(.56*pow(a,16.)+.82*pow(a,240.)+1.5*pow(a,2500.));
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
  }`
 }))
 sky.renderOrder=-1;scene.add(sky)
 scene.fog=new T.FogExp2(0xf6d8b7,.011)
 const sun=new T.DirectionalLight(0xffdeb2,2.85)
 const fill=new T.HemisphereLight(0xd9eaff,0xf0b08a,1.43)
 scene.add(sun,sun.target,fill)
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFShadowMap
 renderer.shadowMap.autoUpdate=false
 sun.castShadow=true
 sun.shadow.mapSize.set(768,768)
 Object.assign(sun.shadow.camera,{left:-44,right:44,top:44,bottom:-44,near:1,far:160})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.normalBias=.075;sun.shadow.bias=-.00035
 city.castShadow=true;city.receiveShadow=true
 for(const m of scene.children)if(m.isMesh&&m!==sky&&m!==city&&m.material?.isMeshLambertMaterial){
  m.castShadow=true;m.receiveShadow=true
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
 mat.onBeforeCompile=shader=>{
  shader.uniforms.grain={value:noise}
  shader.vertexShader='varying vec3 pos;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   pos=(instanceMatrix*vec4(position,1.)).xyz;`)
  shader.fragmentShader='uniform sampler2D grain; varying vec3 pos;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 uvw=pos.xz+vec2(.37,1.)*pos.y;
   float grainy=texture2D(grain,uvw*.21).r-.5;
   float grit=texture2D(grain,uvw*.017).r-.5;
   float surface=pos.y<.04?1.:.28;
   diffuseColor.rgb*=1.+surface*(.58*grainy+.22*grit);
   if(pos.y>.08)diffuseColor.rgb*=.72+.28*smoothstep(.0,2.,pos.y);`)
 }
 let cx=Infinity,cz=Infinity
 return (p,cam,rebuild)=>{
  sky.position.copy(cam.position)
  if(rebuild||Math.hypot(cx-p[0],cz-p[1])>16){
   ;[cx,cz]=p
   sun.position.set(cx+58,52,cz-9)
   sun.target.position.set(cx,0,cz)
   renderer.shadowMap.needsUpdate=true
  }
 }
}
