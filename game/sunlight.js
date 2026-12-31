'use strict';
// A light-space depth pass shared by the asphalt, buildings and lens.
// The camera follows the player but remains aligned to an absolute texel grid.
class CitySun{
 constructor(world){
  this.world=world;
  this.casterScene=new T.Scene();
  this.camera=new T.OrthographicCamera(-44,44,30,-30,.1,338);
  this.casters=new WeakMap();
  this.amber=new T.Color(0xffbb72);
  this.depthMaterials=new WeakMap();
  this.solid=new T.MeshDepthMaterial({side:T.DoubleSide,colorWrite:false});
  const r=world.renderer;
  this.depthSupport=r.capabilities.isWebGL2||r.extensions.has('WEBGL_depth_texture');
  const depthTex=new T.DepthTexture(1,1,T.UnsignedIntType);
  this.rt=new T.WebGLRenderTarget(1,1,{depthTexture:depthTex,depthBuffer:true});
  const sky=world.sky.material.uniforms,atlas=world.tourMat.map.image;
  this.u={
   cityLightDir:{value:new T.Vector3()},cityLightMatrix:{value:new T.Matrix4()},
   cityDepth:{value:this.depthSupport?depthTex:null},cityPixel:{value:new T.Vector2()},
   citySunPower:{value:0},cityWarmth:{value:0},cityMoving:{value:0},
   cityAtlasRows:{value:8*atlas.height/atlas.width},
   cityClock:world.mat.uniforms.elapsed
  };
  this.shadow=`
   uniform vec3 cityLightDir;
   uniform mat4 cityLightMatrix;
   uniform vec2 cityPixel;
   uniform sampler2D cityDepth;
   uniform float citySunPower, cityWarmth;
   vec3 sunProject(vec3 p){return (cityLightMatrix*vec4(p,1.)).xyz*.5+.5;}
   float cityShadow(vec3 p){
    if(citySunPower<=.001) return 1.;
    vec3 q=sunProject(p);
    float fade=smoothstep(0.,.12,.5-max(abs(q.x-.5),abs(q.y-.5)));
    if(fade<=0.) return 1.;
    float z=q.z-.0003;
    vec2 grid=q.xy/cityPixel-.5;
    vec2 f=fract(grid),a=(floor(grid)+.5)*cityPixel;
    vec2 z00=vec2(texture2D(cityDepth,a).r,texture2D(cityDepth,a+vec2(cityPixel.x,0.)).r);
    vec2 z01=vec2(texture2D(cityDepth,a+vec2(0.,cityPixel.y)).r,texture2D(cityDepth,a+cityPixel).r);
    vec2 bottom=step(vec2(z),z00),top=step(vec2(z),z01);
    vec2 rows=mix(bottom,top,f.y);
    return mix(1.,mix(rows.x,rows.y,f.x),fade);
   }
  `;
  Object.assign(world.mat.uniforms,this.u);
  world.mat.fragmentShader=this.shadow+world.mat.fragmentShader;
  this.skyLight();
  this.facadeLight();
  this.makeLens();
  this.center=new T.Vector3();this.front=new T.Vector3();
 }
 skyLight(){
  const m=this.world.sky.material;
  Object.assign(m.uniforms,this.u);
  m.fragmentShader=`uniform vec3 cityLightDir;uniform float citySunPower,cityWarmth;\n`+
   m.fragmentShader.replace('gl_FragColor=vec4(col,1.);',`
    float angDist=length(ray-cityLightDir);
    float disk=1.-smoothstep(.012,.0145,angDist);
    vec3 sunlight=mix(vec3(1.,.925,.74),vec3(1.,.54,.18),cityWarmth);
    float scatter=1./(1.+angDist*angDist*116.);
    col+=citySunPower*(sunlight*(.48*scatter+1.03*pow(scatter,7.))+vec3(4.,3.25,2.3)*disk);
    gl_FragColor=vec4(col,1.);`);
 }
 facadeLight(){
  const m=this.world.tourMat;
  m.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,this.u);
   shader.vertexShader='varying vec3 cityPoint;\n'+shader.vertexShader.replace(
    '#include <begin_vertex>','#include <begin_vertex>\ncityPoint=(modelMatrix*vec4(position,1.)).xyz;');
   shader.fragmentShader=this.shadow+`
    varying vec3 cityPoint;
    
    uniform float cityAtlasRows,cityClock;
    uniform samplerCube districtMap;
    vec3 cityReflection(vec3 dir){
     return textureCube(districtMap,dir).rgb;
    }
   `+shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 n=normalize(cross(dFdx(cityPoint),dFdy(cityPoint)));
    vec3 eye=normalize(cameraPosition-cityPoint);
    n*=sign(dot(n,eye));
    float t=floor((1.-vMapUv.y)*cityAtlasRows)*8.+floor(vMapUv.x*8.);
    bool glass=(t>=24.&&t<=27.)||(t>=90.&&t<=93.);
    bool shop=(t>=35.&&t<=37.)||(t>=64.&&t<=69.);
    bool signBoard=t<23.||t==51.||t==54.||t==55.||t==56.||(t>=72.&&t<=89.);
    float lit=cityShadow(cityPoint+n*.168);
    float facing=max(0.,dot(n,cityLightDir));
    float occlusion=(.19+.81*facing)*lit;
    vec3 warm=mix(vec3(1.45,1.37,1.19),vec3(1.84,1.17,.69),cityWarmth);
    vec3 shade=vec3(.46,.56,.70);
    if(signBoard)occlusion=.49+.26*occlusion;
    outgoingLight*=mix(vec3(1.),mix(shade,warm,occlusion),citySunPower);
    if(glass||shop){
     vec3 bounced=normalize(reflect(-eye,n));
     float fresnel=pow(1.-abs(dot(n,eye)),3.);
     float tint=glass?1.:.2;
     float bright=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
     float amount=tint*(.224+.43*fresnel)*(1.-smoothstep(.23,.73,bright));
     vec3 reflected=cityReflection(bounced);
     float gleam=pow(max(0.,dot(bounced,cityLightDir)),190.);
     outgoingLight=mix(outgoingLight,reflected*vec3(.91,.99,1.05),amount);
     outgoingLight+=warm*gleam*citySunPower*lit*tint*.73;
    }
    if(t==53.){
     vec2 harbor=cityPoint.xz;
     float wave=sin(harbor.x*.93+harbor.y*2.1+cityClock*1.74)*.48+sin(harbor.y*4.1-harbor.x*.43-cityClock*1.69)*.29+sin(harbor.x*6.5+harbor.y*12.3+cityClock*2.1)*.23;
     vec3 reflectedSky=cityReflection(normalize(reflect(-eye,normalize(vec3(.023*wave,1.,.062*wave)))));
     outgoingLight=mix(outgoingLight,reflectedSky,.54);
     outgoingLight+=max(.0,wave-.41)*vec3(.163,.238,.286);
    }
    // Warm rim scatter on leaves and textured buildings facing the sunset.
    if(citySunPower<.15){
     float lamp=max(0.,1.-distance(cityPoint,cameraPosition)*.0135);
     outgoingLight*=signBoard?.76:shop?.92:glass?.91:.72;
     outgoingLight+=vec3(.004,.007,.01)*lamp;
    }
    float glow=pow(max(0.,-dot(eye,cityLightDir)),18.);
    outgoingLight+=vec3(1.,.58,.27)*citySunPower*glow*(.033+.093*lit);
    #include <opaque_fragment>
   `);
  };
 }
 // Dissolve distant scenery into the matching part of the panorama. Using one
 // constant fog colour across high roofs makes the far skyline appear cut off.
 atmosphere(mat,leaves=false){
  const previous=mat.onBeforeCompile;
  mat.customProgramCacheKey=()=>leaves?'foliage-depth-1':'tower-depth-1';
  mat.onBeforeCompile=(shader,renderer)=>{
   previous.call(mat,shader,renderer);
   Object.assign(shader.uniforms,this.u,{skyRain:this.world.sky.material.uniforms.storm,cityHaze:this.world.sky.material.uniforms.haze});
   if(leaves){
    shader.vertexShader='varying vec3 cityPoint;\n'+shader.vertexShader.replace(
     '#include <begin_vertex>','#include <begin_vertex>\ncityPoint=(modelMatrix*vec4(position,1.)).xyz;');
    shader.fragmentShader=this.shadow+`
     
     
     varying vec3 cityPoint;
    `+shader.fragmentShader.replace('#include <opaque_fragment>',`
     float leavesLit=cityShadow(cityPoint+cityLightDir*.22);
     vec3 sunTint=mix(vec3(1.23,1.15,1.05),vec3(1.61,1.08,.63),cityWarmth);
     outgoingLight*=mix(vec3(1.),mix(vec3(.49,.62,.72),sunTint,leavesLit),citySunPower);
     #include <opaque_fragment>
    `);
   }
   shader.fragmentShader='uniform vec3 cityHaze; uniform float skyRain;\n'+shader.fragmentShader.replace('#include <fog_fragment>',`
     float atmosphereDist=length(cityPoint-cameraPosition);
     float depthFactor=1.-exp(-max(.0,atmosphereDist-12.)*(.00228+skyRain*.00146));
     vec3 distant=cityHaze*.65;
     gl_FragColor.rgb=mix(gl_FragColor.rgb,linearToOutputTexel(vec4(distant,1.)).rgb,depthFactor);
     // Transparent dither keeps the distant buildings visible through the streaming fringe.
     float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
     if(atmosphereDist>292.&&grain<smoothstep(292.,404.,atmosphereDist))discard;
   `);
  };
 }
 makeLens(){
  // Read the sun depth at the eye, never the CPU. A small penumbra softens
  // the flare as the disc slips behind foliage, a roofline or a bridge.
  const lens=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
   depthWrite:false,depthTest:false,transparent:true,blending:T.AdditiveBlending,
   uniforms:this.u,
   vertexShader:this.shadow+`
    varying vec2 lensUV, sunUV;
    varying float exposure;
    void main(){
     vec4 pin=projectionMatrix*viewMatrix*vec4(cameraPosition+cityLightDir*75.,1.);
     sunUV=pin.xy/max(pin.w,.001);
     float inFrame=1.-smoothstep(.84,1.16,max(abs(sunUV.x),abs(sunUV.y)));
     float aspect=projectionMatrix[1][1]/projectionMatrix[0][0];
     sunUV.x*=aspect;
     lensUV=position.xy*vec2(aspect,1.);
     float open=cityShadow(cameraPosition)*.4;
     open+=.15*cityShadow(cameraPosition+vec3(.21,.03,0.));
     open+=.15*cityShadow(cameraPosition+vec3(-.21,-.02,0.));
     open+=.15*cityShadow(cameraPosition+vec3(.03,.13,.04));
     open+=.15*cityShadow(cameraPosition+vec3(-.03,-.13,-.04));
     exposure=open*inFrame*step(.1,cameraPosition.y)*step(0.,pin.w)*citySunPower;
     gl_Position=vec4(position.xy,0.,1.);
    }
   `,
   fragmentShader:`
    varying vec2 lensUV, sunUV;
    varying float exposure;
    uniform float cityWarmth;
    float ghost(vec2 uv,float radius){
      float d=length(uv)/radius;
      return (1.-smoothstep(.74,1.,d))*(.28+smoothstep(.42,.96,d));
    }
    void main(){
     vec2 offset=lensUV-sunUV;
     float d=length(offset);
     float core=1./(1.+d*d*68.);
     float scatter=1./(1.+d*d*4.);
     float streak=1./(1.+abs(offset.y)*155.+offset.x*offset.x*7.);
     vec3 color=mix(vec3(1.,.84,.61),vec3(1.,.51,.19),cityWarmth)*(.345*core+.152*scatter);
     color+=vec3(.23,.125,.062)*streak;
     color+=vec3(.037,.056,.024)*ghost(lensUV-sunUV*.41,.086);
     color+=vec3(.018,.064,.093)*ghost(lensUV+sunUV*.46,.068);
     color+=vec3(.049,.023,.013)*ghost(lensUV+sunUV*.91,.225);
     color+=vec3(.065,.037,.016)*ghost(lensUV+sunUV*1.18,.082);
     gl_FragColor=vec4(color*exposure,1.);
    }
   `
  }));
  lens.frustumCulled=false;lens.renderOrder=1000;
  this.world.scene.add(lens);this.lens=lens;
 }
 cast(source,vehicle){
  source.updateWorldMatrix(true,true);
  source.traverseVisible(o=>{
   if(!o.isMesh||!o.material||o.material.transparent&&!o.material.alphaTest)return;
   if(vehicle&&!/Pearl|Glass|Composite|Solar glass/.test(o.material.name))return;
   let proxy=this.casters.get(o);
   if(!proxy){
    let depth=this.solid,m=o.material;
    if(m.alphaTest>0&&m.map){
     depth=this.depthMaterials.get(m);
     if(!depth){
      depth=new T.MeshDepthMaterial({map:m.map,alphaTest:m.alphaTest,side:T.DoubleSide,colorWrite:false});
      this.depthMaterials.set(m,depth);
     }
    }
    proxy=new T.Mesh(o.geometry,depth);proxy.matrixAutoUpdate=false;
    this.casters.set(o,proxy);
   }
   proxy.matrix.copy(o.matrixWorld);
   proxy.matrixWorldNeedsUpdate=true;
   this.casterScene.add(proxy);
  });
 }
 update(dt,run,garage,storm=0){
  const w=this.world,u=this.u,r=w.renderer,id=w.road.index,q=w.quality;
  const sunDir=u.cityLightDir.value;
  // Each course has a fixed azimuth in world coordinates. The sun stays
  // put as the car turns. Coastal tracks catch the last low evening light.
  const cfg=[
   [.17,.263,1],null,[-.13,.30,.96],null,null,null,[-.51,.238,1],
   [.86,.63,.97],[-.18,.205,.75],null,[.54,.391,1],[-.7,.56,.45],
   [1.25,.84,.46],[-.53,.59,1],[.34,.245,.96],[-.39,.275,.94],null,
   [-.75,.51,.91],[.645,.36,.92]
  ][id];
  const intensity=cfg&&!garage?cfg[2]*(1-storm*.89):0;
  sunDir.set(cfg?cfg[0]:.3,cfg?cfg[1]:.54,-1).normalize();
  u.cityWarmth.value=cfg?clamp(1.64-3.07*cfg[1],0,1):0;
  u.cityMoving.value=garage||!w.road.closed?0:1;
  u.citySunPower.value=this.depthSupport?intensity:0;
  if(garage||!cfg){
   w.sun.position.set(4,8,2);
   if(garage){w.sun.intensity=2.3;w.sun.color.setHex(0xffe1c7)}
   else {w.sun.intensity=1.43;w.sun.color.setHex(0xffd6ba)}
  }else{
   w.sun.position.copy(sunDir).multiplyScalar(10);
   w.sun.color.setHex(0xfff2de).lerp(this.amber,u.cityWarmth.value);
   w.sun.intensity=1.12+intensity*2.12;
  }
  this.lens.visible=u.citySunPower.value>.08;
  this.casterScene.clear();
  if(!u.citySunPower.value)return;
  const width=[768,1280,2048][q],height=Math.round(width*.6875);
  this.rt.setSize(width,height);
  u.cityPixel.value.set(1/width,1/height);
  const lc=this.camera;
  w.camera.getWorldDirection(this.front);this.front.y=0;
  this.center.copy(w.camera.position).addScaledVector(this.front.normalize(),21);
  this.center.y=2.4;
  lc.position.copy(this.center).addScaledVector(sunDir,232);
  lc.lookAt(this.center);lc.updateMatrixWorld();
  const e=lc.matrixWorldInverse.elements;
  // Remove sub-texel camera movement from the projection.
  const px=88/width,py=60/height;
  e[12]=Math.round(e[12]/px)*px;e[13]=Math.round(e[13]/py)*py;
  lc.matrixWorld.copy(lc.matrixWorldInverse).invert();
  lc.matrixWorldAutoUpdate=false;
  u.cityLightMatrix.value.multiplyMatrices(lc.projectionMatrix,lc.matrixWorldInverse);
  for(const group of w.chunks.values())this.cast(group,false);
  for(const car of w.cars)if(car.visible)this.cast(car,true);
  const target=r.getRenderTarget();
  r.setRenderTarget(this.rt);
  r.render(this.casterScene,lc);
  r.setRenderTarget(target);
 }
}

